import { supabaseAdmin } from "@/integrations/supabase/client.server";
import {
  type AdjustBalanceInput,
  type CreateUserInput,
  type UpdateTransactionInput,
  normalizeIsoDateTime,
} from "./admin-actions";

type AdminDb = typeof supabaseAdmin;

function generateAccountNumber(): string {
  const digits = Math.floor(Math.random() * 10_000_000_000);
  return `CW${String(digits).padStart(10, "0")}`;
}

async function allocateAccountNumber(db: AdminDb): Promise<string> {
  for (let attempt = 0; attempt < 10; attempt += 1) {
    const candidate = generateAccountNumber();
    const { data, error } = await db
      .from("accounts")
      .select("id")
      .eq("account_number", candidate)
      .maybeSingle();
    if (error) throw error;
    if (!data) return candidate;
  }
  throw new Error("Could not allocate a unique account number");
}

/** Verifies the caller holds the admin role in user_roles before running privileged operations. */
export async function assertAdmin(userId: string, db: AdminDb = supabaseAdmin): Promise<void> {
  const { data, error } = await db
    .from("user_roles")
    .select("id")
    .eq("user_id", userId)
    .eq("role", "admin")
    .maybeSingle();
  if (error) throw error;
  if (!data) throw new Error("Administrators only");
}

export async function createCustomerUser(
  adminId: string,
  input: CreateUserInput,
  db: AdminDb = supabaseAdmin,
) {
  await assertAdmin(adminId, db);

  const { data: created, error: createError } = await db.auth.admin.createUser({
    email: input.email,
    password: input.password,
    email_confirm: true,
    user_metadata: {
      full_name: input.full_name,
      phone: input.phone || null,
      country: input.country || null,
    },
  });
  if (createError) throw createError;
  const userId = created.user.id;

  const { error: profileError } = await db.from("profiles").upsert({
    id: userId,
    email: input.email,
    full_name: input.full_name,
    phone: input.phone || null,
    country: input.country || null,
    address: input.address || null,
    status: input.status,
  });
  if (profileError) throw profileError;

  let accountNumber: string | null = null;
  if (input.status === "active") {
    accountNumber = await allocateAccountNumber(db);
    const { error: accountError } = await db.from("accounts").insert({
      user_id: userId,
      account_number: accountNumber,
      account_type: input.account_type,
      status: "active",
    });
    if (accountError) throw accountError;
  }

  await db.from("audit_logs").insert({
    actor_id: adminId,
    action: "insert",
    entity: "profiles",
    entity_id: userId,
    details: {
      email: input.email,
      status: input.status,
      account_number: accountNumber,
      account_type: input.status === "active" ? input.account_type : null,
    },
  });

  return { id: userId, email: input.email, accountNumber };
}

export async function deleteCustomerUser(
  adminId: string,
  userId: string,
  db: AdminDb = supabaseAdmin,
) {
  await assertAdmin(adminId, db);

  if (userId === adminId) {
    throw new Error("You cannot delete your own administrator account");
  }

  const { data: roleRow, error: roleError } = await db
    .from("user_roles")
    .select("id")
    .eq("user_id", userId)
    .eq("role", "admin")
    .maybeSingle();
  if (roleError) throw roleError;
  if (roleRow) {
    throw new Error("Administrator accounts cannot be deleted here");
  }

  const { error: deleteError } = await db.auth.admin.deleteUser(userId);
  if (deleteError) throw deleteError;

  await db.from("audit_logs").insert({
    actor_id: adminId,
    action: "delete",
    entity: "profiles",
    entity_id: userId,
    details: {},
  });

  return { id: userId };
}

export async function adjustAccountBalance(
  adminId: string,
  input: AdjustBalanceInput,
  db: AdminDb = supabaseAdmin,
) {
  await assertAdmin(adminId, db);

  const createdAt = input.createdAt ? normalizeIsoDateTime(input.createdAt) : new Date().toISOString();

  const { data: account, error: accountError } = await db
    .from("accounts")
    .select("id, user_id, account_number, balance_cents, status")
    .eq("id", input.accountId)
    .maybeSingle();
  if (accountError) throw accountError;
  if (!account) throw new Error("Account not found");

  if (input.direction === "debit" && account.balance_cents < input.amountCents) {
    throw new Error("Balance is too low for this debit");
  }

  const nextBalance =
    input.direction === "credit"
      ? account.balance_cents + input.amountCents
      : account.balance_cents - input.amountCents;

  const { error: updateError } = await db
    .from("accounts")
    .update({ balance_cents: nextBalance })
    .eq("id", account.id);
  if (updateError) throw updateError;

  const kind = input.direction === "credit" ? "deposit" : "withdrawal";
  const { data: tx, error: txError } = await db
    .from("transactions")
    .insert({
      account_id: account.id,
      user_id: account.user_id,
      kind,
      amount_cents: input.amountCents,
      status: "completed",
      description: input.narration,
      reviewed_by: adminId,
      reviewed_at: new Date().toISOString(),
      created_at: createdAt,
    })
    .select("id")
    .single();
  if (txError) throw txError;

  await db.from("audit_logs").insert({
    actor_id: adminId,
    action: input.direction,
    entity: "accounts",
    entity_id: account.id,
    details: {
      amount_cents: input.amountCents,
      narration: input.narration,
      previous_balance_cents: account.balance_cents,
      new_balance_cents: nextBalance,
      transaction_id: tx.id,
      created_at: createdAt,
    },
  });

  return { transactionId: tx.id, balanceCents: nextBalance };
}

export async function updateTransactionDetails(
  adminId: string,
  input: UpdateTransactionInput,
  db: AdminDb = supabaseAdmin,
) {
  await assertAdmin(adminId, db);

  const createdAt = normalizeIsoDateTime(input.createdAt);

  const { data: updated, error } = await db
    .from("transactions")
    .update({
      description: input.description,
      created_at: createdAt,
    })
    .eq("id", input.id)
    .select("id, description, created_at")
    .maybeSingle();
  if (error) throw error;
  if (!updated) throw new Error("Transaction not found");

  await db.from("audit_logs").insert({
    actor_id: adminId,
    action: "update",
    entity: "transactions",
    entity_id: updated.id,
    details: {
      description: updated.description,
      created_at: updated.created_at,
    },
  });

  return updated;
}
