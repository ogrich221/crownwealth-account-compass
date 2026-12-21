import { supabaseAdmin } from "@/integrations/supabase/client.server";
import {
  type AdjustBalanceInput,
  type CreateUserInput,
  type UpdateTransactionInput,
  normalizeIsoDateTime,
} from "./admin-actions";

type AdminDb = typeof supabaseAdmin;

async function holdsAdminRole(userId: string, db: AdminDb): Promise<boolean> {
  const { data, error } = await db
    .from("user_roles")
    .select("id")
    .eq("user_id", userId)
    .eq("role", "admin")
    .maybeSingle();
  if (error) throw error;
  return data !== null;
}

/** Verifies the caller holds the admin role in user_roles before running privileged operations. */
export async function assertAdmin(userId: string, db: AdminDb = supabaseAdmin): Promise<void> {
  if (!(await holdsAdminRole(userId, db))) throw new Error("Administrators only");
}

/**
 * Invites a customer by email. The administrator never chooses or sees a password:
 * only the person who receives the invitation can set one, so an administrator cannot
 * hold the sign-in of a customer they later approve or credit.
 */
export async function createCustomerUser(
  adminId: string,
  input: CreateUserInput,
  redirectTo: string,
  db: AdminDb = supabaseAdmin,
) {
  await assertAdmin(adminId, db);

  const { data: created, error: createError } = await db.auth.admin.inviteUserByEmail(input.email, {
    redirectTo,
    data: {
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
    status: "pending",
  });
  if (profileError) throw profileError;

  await db.from("audit_logs").insert({
    actor_id: adminId,
    action: "insert",
    entity: "profiles",
    entity_id: userId,
    details: {
      email: input.email,
      status: "pending",
    },
  });

  return { id: userId, email: input.email, status: "pending" as const };
}

/** Deletes every profile picture stored under the customer's folder. */
async function removeStoredAvatars(userId: string, db: AdminDb): Promise<void> {
  const bucket = db.storage.from("avatars");
  for (;;) {
    const { data: files, error: listError } = await bucket.list(userId, { limit: 100 });
    if (listError) throw listError;
    if (files.length === 0) return;
    const { error: removeError } = await bucket.remove(files.map((file) => `${userId}/${file.name}`));
    if (removeError) throw removeError;
  }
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

  // Remove the customer's stored photos first, so no link to them keeps working afterwards.
  await removeStoredAvatars(userId, db);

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

  // Independence: an administrator can never move money on an account they, or any administrator, own.
  if (account.user_id === adminId || (await holdsAdminRole(account.user_id, db))) {
    throw new Error("Administrators cannot adjust the balance of an administrator's account");
  }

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
