import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

async function uid(): Promise<string> {
  const { data } = await supabase.auth.getSession();
  const id = data.session?.user.id;
  if (!id) throw new Error("Not signed in");
  return id;
}

export const profileQuery = queryOptions({
  queryKey: ["profile"],
  queryFn: async () => {
    const { data, error } = await supabase.from("profiles").select("*").eq("id", await uid()).maybeSingle();
    if (error) throw error;
    return data;
  },
});

export const accountQuery = queryOptions({
  queryKey: ["account"],
  queryFn: async () => {
    const { data, error } = await supabase
      .from("accounts").select("*").eq("user_id", await uid()).order("created_at").limit(1).maybeSingle();
    if (error) throw error;
    return data;
  },
});

export const transactionsQuery = queryOptions({
  queryKey: ["transactions"],
  queryFn: async () => {
    const { data, error } = await supabase
      .from("transactions").select("*").eq("user_id", await uid()).order("created_at", { ascending: false }).limit(300);
    if (error) throw error;
    return data;
  },
});

export const goalsQuery = queryOptions({
  queryKey: ["goals"],
  queryFn: async () => {
    const { data, error } = await supabase
      .from("savings_goals").select("*").eq("user_id", await uid()).order("created_at", { ascending: false });
    if (error) throw error;
    return data;
  },
});

export const cardRequestsQuery = queryOptions({
  queryKey: ["card-requests"],
  queryFn: async () => {
    const { data, error } = await supabase
      .from("card_requests").select("*").eq("user_id", await uid()).order("created_at", { ascending: false });
    if (error) throw error;
    return data;
  },
});

export const supportQuery = queryOptions({
  queryKey: ["support"],
  queryFn: async () => {
    const { data, error } = await supabase
      .from("support_requests").select("*").eq("user_id", await uid()).order("created_at", { ascending: false });
    if (error) throw error;
    return data;
  },
});

export const isAdminQuery = queryOptions({
  queryKey: ["is-admin"],
  queryFn: async () => {
    const { data, error } = await supabase.rpc("has_role", { _user_id: await uid(), _role: "admin" });
    if (error) throw error;
    return data === true;
  },
});

export async function currentUserId(): Promise<string> {
  return uid();
}

export function errorText(error: unknown): string {
  if (error instanceof Error) return error.message;
  if (error && typeof error === "object" && "message" in error && typeof error.message === "string") {
    return error.message;
  }
  return "Something went wrong. Please try again.";
}

export function shortDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}
