import { queryOptions } from "@tanstack/react-query";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";

export const adminCustomersQuery = queryOptions({
  queryKey: ["admin", "customers"],
  queryFn: async () => {
    // The administrator is staff, not a customer, so their record never appears among users.
    const [profiles, roles] = await Promise.all([
      supabase.from("profiles").select("*").order("created_at", { ascending: false }).limit(1000),
      supabase.from("user_roles").select("user_id").eq("role", "admin"),
    ]);
    if (profiles.error) throw profiles.error;
    if (roles.error) throw roles.error;
    const staff = new Set(roles.data.map((r) => r.user_id));
    return profiles.data.filter((p) => !staff.has(p.id));
  },
});

export const adminAccountsQuery = queryOptions({
  queryKey: ["admin", "accounts"],
  queryFn: async () => {
    const { data, error } = await supabase
      .from("accounts").select("*, profiles(full_name, email)").order("created_at", { ascending: false }).limit(1000);
    if (error) throw error;
    return data;
  },
});

export const adminTransactionsQuery = queryOptions({
  queryKey: ["admin", "transactions"],
  queryFn: async () => {
    const { data, error } = await supabase
      .from("transactions").select("*, profiles(full_name, email)").order("created_at", { ascending: false }).limit(500);
    if (error) throw error;
    return data;
  },
});

export const adminSupportQuery = queryOptions({
  queryKey: ["admin", "support"],
  queryFn: async () => {
    const { data, error } = await supabase
      .from("support_requests").select("*, profiles(full_name, email)").order("created_at", { ascending: false }).limit(300);
    if (error) throw error;
    return data;
  },
});

export const adminCardRequestsQuery = queryOptions({
  queryKey: ["admin", "card-requests"],
  queryFn: async () => {
    const { data, error } = await supabase
      .from("card_requests").select("*, profiles(full_name, email)").order("created_at", { ascending: false }).limit(300);
    if (error) throw error;
    return data;
  },
});

export const adminAuditQuery = queryOptions({
  queryKey: ["admin", "audit"],
  queryFn: async () => {
    const { data, error } = await supabase.from("audit_logs").select("*").order("created_at", { ascending: false }).limit(200);
    if (error) throw error;
    return data;
  },
});

export const adminRolesQuery = queryOptions({
  queryKey: ["admin", "roles"],
  queryFn: async () => {
    const { data, error } = await supabase.from("user_roles").select("id, user_id, created_at").eq("role", "admin");
    if (error) throw error;
    return data;
  },
});

export const adminPlansQuery = queryOptions({
  queryKey: ["admin", "plan-names"],
  queryFn: async () => {
    const { data, error } = await supabase.from("pricing_plans").select("name").order("sort");
    if (error) throw error;
    return data.map((p) => p.name);
  },
});

const rowsSchema = z.array(z.record(z.string(), z.unknown()));

export const adminContentQuery = (table: string) =>
  queryOptions({
    queryKey: ["admin", "content", table],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("admin_list_content", { _table: table });
      if (error) throw error;
      return rowsSchema.parse(data);
    },
  });

export function dateTime(iso: string): string {
  return new Date(iso).toLocaleString("en-US", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
}
