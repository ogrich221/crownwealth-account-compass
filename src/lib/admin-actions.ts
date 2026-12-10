import { z } from "zod";

export const createUserSchema = z.object({
  full_name: z.string().trim().min(2, "Enter the customer's full name").max(120),
  email: z.string().trim().email("Enter a valid email address"),
  password: z.string().min(8, "Password must be at least 8 characters").max(128),
  phone: z.string().trim().max(40).optional().default(""),
  country: z.string().trim().max(80).optional().default(""),
  address: z.string().trim().max(200).optional().default(""),
  status: z.enum(["active", "pending"]).default("active"),
  account_type: z.string().trim().min(1).max(80).default("Everyday Account"),
});

export const deleteUserSchema = z.object({
  userId: z.string().uuid("Invalid user ID"),
});

export const adjustBalanceSchema = z.object({
  accountId: z.string().uuid("Invalid account ID"),
  direction: z.enum(["credit", "debit"]),
  amountCents: z.number().int().positive("Amount must be greater than zero"),
  narration: z.string().trim().min(1, "Enter a transaction narration").max(200),
  createdAt: z.string().trim().optional(),
});

export const updateTransactionSchema = z.object({
  id: z.string().uuid("Invalid transaction ID"),
  description: z.string().trim().min(1, "Enter a transaction narration").max(200),
  createdAt: z.string().trim().min(1, "Enter a valid date and time"),
});

export type CreateUserInput = z.infer<typeof createUserSchema>;
export type AdjustBalanceInput = z.infer<typeof adjustBalanceSchema>;
export type UpdateTransactionInput = z.infer<typeof updateTransactionSchema>;

/** Converts an ISO timestamp into a `datetime-local` input value (YYYY-MM-DDTHH:mm) in local time. */
export function toDateTimeLocalValue(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/** Validates and normalizes a date/time input string into an ISO-8601 timestamp. */
export function normalizeIsoDateTime(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    throw new Error("Enter a valid date and time");
  }
  return date.toISOString();
}
