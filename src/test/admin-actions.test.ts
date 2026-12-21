import { describe, expect, it, vi } from "vitest";
import { normalizeIsoDateTime, toDateTimeLocalValue } from "@/lib/admin-actions";
import {
  adjustAccountBalance,
  createCustomerUser,
  deleteCustomerUser,
  updateTransactionDetails,
} from "@/lib/admin-actions.server";
import { invitationRedirect } from "@/lib/site-origin";

interface MockState {
  adminIds: Set<string>;
  accounts: Record<string, { id: string; user_id: string; account_number: string; balance_cents: number; status: string }>;
  transactions: Record<string, { id: string; description: string; created_at: string }>;
  insertedTransactions: Record<string, unknown>[];
  auditLogs: Record<string, unknown>[];
  deletedUsers: string[];
  storedAvatars: string[];
  events: string[];
  upsertedProfiles: Record<string, unknown>[];
  insertedAccounts: Record<string, unknown>[];
}

function makeMockDb(initial?: Partial<MockState>) {
  const state: MockState = {
    adminIds: initial?.adminIds ?? new Set(["admin-1"]),
    accounts: initial?.accounts ?? {
      "acct-1": { id: "acct-1", user_id: "user-1", account_number: "CW0000000001", balance_cents: 50_000, status: "active" },
    },
    transactions: initial?.transactions ?? {
      "tx-1": { id: "tx-1", description: "Original narration", created_at: "2026-12-01T10:00:00.000Z" },
    },
    insertedTransactions: [],
    auditLogs: [],
    deletedUsers: [],
    storedAvatars: initial?.storedAvatars ?? [],
    events: [],
    upsertedProfiles: [],
    insertedAccounts: [],
  };

  const createUser = vi.fn(async () => ({ data: { user: { id: "new-user-1" } }, error: null }));
  const inviteUserByEmail = vi.fn(async () => ({ data: { user: { id: "new-user-1" } }, error: null }));

  const db = {
    auth: {
      admin: {
        createUser,
        inviteUserByEmail,
        deleteUser: vi.fn(async (id: string) => {
          state.events.push("delete-user");
          state.deletedUsers.push(id);
          return { data: {}, error: null };
        }),
      },
    },
    storage: {
      from: () => ({
        list: async (folder: string) => ({
          data: state.storedAvatars
            .filter((path) => path.startsWith(`${folder}/`))
            .map((path) => ({ name: path.slice(folder.length + 1) })),
          error: null,
        }),
        remove: async (paths: string[]) => {
          state.events.push("remove-avatars");
          state.storedAvatars = state.storedAvatars.filter((path) => !paths.includes(path));
          return { data: [], error: null };
        },
      }),
    },
    from: (table: string) => {
      if (table === "user_roles") {
        let roleFilter = "";
        let userFilter = "";
        const builder = {
          select: () => builder,
          eq: (col: string, val: string) => {
            if (col === "role") roleFilter = val;
            if (col === "user_id") userFilter = val;
            return builder;
          },
          maybeSingle: async () => ({
            data: roleFilter === "admin" && state.adminIds.has(userFilter) ? { id: "role-1" } : null,
            error: null,
          }),
        };
        return builder;
      }

      if (table === "profiles") {
        return {
          upsert: async (row: Record<string, unknown>) => {
            state.upsertedProfiles.push(row);
            return { error: null };
          },
        };
      }

      if (table === "accounts") {
        const filters: Record<string, string> = {};
        return {
          select: () => ({
            eq: (col: string, val: string) => {
              filters[col] = val;
              return {
                maybeSingle: async () => {
                  if (col === "id") return { data: state.accounts[val] ?? null, error: null };
                  const match = Object.values(state.accounts).find((a) => a.account_number === val) ?? null;
                  return { data: match, error: null };
                },
              };
            },
          }),
          insert: async (row: Record<string, unknown>) => {
            state.insertedAccounts.push(row);
            return { error: null };
          },
          update: (patch: { balance_cents?: number }) => ({
            eq: async (_col: string, id: string) => {
              if (state.accounts[id] && typeof patch.balance_cents === "number") {
                state.accounts[id].balance_cents = patch.balance_cents;
              }
              return { error: null };
            },
          }),
        };
      }

      if (table === "transactions") {
        return {
          insert: (row: Record<string, unknown>) => ({
            select: () => ({
              single: async () => {
                state.insertedTransactions.push(row);
                return { data: { id: "tx-new-1" }, error: null };
              },
            }),
          }),
          update: (patch: { description: string; created_at: string }) => ({
            eq: (_col: string, id: string) => ({
              select: () => ({
                maybeSingle: async () => {
                  const existing = state.transactions[id];
                  if (!existing) return { data: null, error: null };
                  existing.description = patch.description;
                  existing.created_at = patch.created_at;
                  return { data: existing, error: null };
                },
              }),
            }),
          }),
        };
      }

      if (table === "audit_logs") {
        return {
          insert: async (row: Record<string, unknown>) => {
            state.auditLogs.push(row);
            return { error: null };
          },
        };
      }

      throw new Error(`Unexpected table ${table}`);
    },
  };

  const typedDb: Parameters<typeof deleteCustomerUser>[2] = Object.assign(
    Object.create(null),
    db,
  );
  return { db: typedDb, state, createUser, inviteUserByEmail };
}

describe("admin actions", () => {
  it("rejects non-admin callers", async () => {
    const { db } = makeMockDb();
    await expect(
      deleteCustomerUser("not-admin", "user-1", db),
    ).rejects.toThrow("Administrators only");
  });

  it("creates a new customer user in pending approval status without an active account", async () => {
    const { db, state, createUser, inviteUserByEmail } = makeMockDb();
    const res = await createCustomerUser(
      "admin-1",
      {
        full_name: "Ada Lovelace",
        email: "ada@example.com",
        phone: "+1 555 0100",
        country: "United Kingdom",
        address: "10 Downing St",
        status: "pending",
      },
      "https://bank.example/reset-password",
      db,
    );

    // The administrator never sets a password: the customer is invited by email instead.
    expect(createUser).not.toHaveBeenCalled();
    expect(inviteUserByEmail).toHaveBeenCalledWith(
      "ada@example.com",
      expect.objectContaining({ redirectTo: "https://bank.example/reset-password" }),
    );
    expect(res.id).toBe("new-user-1");
    expect(res.status).toBe("pending");
    expect(state.upsertedProfiles).toHaveLength(1);
    expect(state.upsertedProfiles[0]).toMatchObject({ status: "pending" });
    expect(state.insertedAccounts).toHaveLength(0);
    expect(state.auditLogs).toHaveLength(1);
  });

  it("deletes a customer user but blocks deleting admins or self", async () => {
    const { db, state } = makeMockDb({ adminIds: new Set(["admin-1", "admin-2"]) });

    await expect(deleteCustomerUser("admin-1", "admin-1", db)).rejects.toThrow(
      "You cannot delete your own administrator account",
    );
    await expect(deleteCustomerUser("admin-1", "admin-2", db)).rejects.toThrow(
      "Administrator accounts cannot be deleted here",
    );

    const res = await deleteCustomerUser("admin-1", "user-1", db);
    expect(res.id).toBe("user-1");
    expect(state.deletedUsers).toEqual(["user-1"]);
  });

  it("removes a deleted customer's stored photos before the account goes", async () => {
    const { db, state } = makeMockDb({ storedAvatars: ["user-1/a.png", "user-1/b.jpg", "user-2/c.png"] });

    await deleteCustomerUser("admin-1", "user-1", db);

    expect(state.storedAvatars).toEqual(["user-2/c.png"]);
    expect(state.events).toEqual(["remove-avatars", "delete-user"]);
  });

  it("only ever points invitation links at the bank's own addresses", () => {
    expect(invitationRedirect("https://evil.example")).toBe("https://crownwealth.click/reset-password");
    expect(invitationRedirect(null)).toBe("https://crownwealth.click/reset-password");
    expect(invitationRedirect("https://crownwealth.click.evil.example")).toBe(
      "https://crownwealth.click/reset-password",
    );
    expect(invitationRedirect("https://www.crownwealth.click")).toBe(
      "https://www.crownwealth.click/reset-password",
    );
  });

  it("credits and debits accounts and enforces sufficient balance", async () => {
    const { db, state } = makeMockDb();

    const credit = await adjustAccountBalance(
      "admin-1",
      {
        accountId: "acct-1",
        direction: "credit",
        amountCents: 25_000,
        narration: "Manual wire credit",
        createdAt: "2026-12-09T14:30:00.000Z",
      },
      db,
    );
    expect(credit.balanceCents).toBe(75_000);
    expect(state.insertedTransactions[0]).toMatchObject({
      kind: "deposit",
      amount_cents: 25_000,
      description: "Manual wire credit",
      created_at: "2026-12-09T14:30:00.000Z",
    });

    const debit = await adjustAccountBalance(
      "admin-1",
      {
        accountId: "acct-1",
        direction: "debit",
        amountCents: 15_000,
        narration: "Service charge",
      },
      db,
    );
    expect(debit.balanceCents).toBe(60_000);

    await expect(
      adjustAccountBalance(
        "admin-1",
        {
          accountId: "acct-1",
          direction: "debit",
          amountCents: 100_000,
          narration: "Too large",
        },
        db,
      ),
    ).rejects.toThrow("Balance is too low for this debit");
  });

  it("refuses to adjust the balance of an administrator's own account", async () => {
    const { db, state } = makeMockDb({
      accounts: {
        "acct-admin": { id: "acct-admin", user_id: "admin-1", account_number: "CW0000000009", balance_cents: 1_000, status: "active" },
      },
    });
    await expect(
      adjustAccountBalance(
        "admin-1",
        { accountId: "acct-admin", direction: "credit", amountCents: 500_000, narration: "Self credit" },
        db,
      ),
    ).rejects.toThrow("Administrators cannot adjust the balance of an administrator's account");
    expect(state.accounts["acct-admin"]?.balance_cents).toBe(1_000);
    expect(state.insertedTransactions).toEqual([]);
  });

  it("refuses to adjust the balance of another administrator's account", async () => {
    const { db, state } = makeMockDb({
      adminIds: new Set(["admin-1", "admin-2"]),
      accounts: {
        "acct-admin": { id: "acct-admin", user_id: "admin-2", account_number: "CW0000000009", balance_cents: 1_000, status: "active" },
      },
    });
    await expect(
      adjustAccountBalance(
        "admin-1",
        { accountId: "acct-admin", direction: "credit", amountCents: 500_000, narration: "Colleague credit" },
        db,
      ),
    ).rejects.toThrow("Administrators cannot adjust the balance of an administrator's account");
    expect(state.accounts["acct-admin"]?.balance_cents).toBe(1_000);
  });

  it("updates transaction narration and date/time", async () => {
    const { db, state } = makeMockDb();
    const updated = await updateTransactionDetails(
      "admin-1",
      {
        id: "tx-1",
        description: "Updated wire narration",
        createdAt: "2026-12-08T09:15:00.000Z",
      },
      db,
    );

    expect(updated).toEqual({
      id: "tx-1",
      description: "Updated wire narration",
      created_at: "2026-12-08T09:15:00.000Z",
    });
    expect(state.auditLogs).toHaveLength(1);
  });

  it("normalizes and formats datetime-local values", () => {
    const iso = normalizeIsoDateTime("2026-12-10T12:30:00.000Z");
    expect(iso).toBe("2026-12-10T12:30:00.000Z");
    expect(toDateTimeLocalValue(iso)).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/);
    expect(() => normalizeIsoDateTime("not-a-date")).toThrow("Enter a valid date and time");
  });
});
