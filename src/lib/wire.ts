import { z } from "zod";

const compact = (v: string) => v.replaceAll(/\s/g, "").toUpperCase();

/** What a customer must give to send an international wire. The recipient bank address is always required. */
export const wireSchema = z.object({
  recipient_name: z.string().trim().min(3, "Enter the recipient's full name.").max(100),
  bank_name: z.string().trim().min(2, "Enter the recipient bank's name.").max(100),
  bank_address: z.string().trim().min(10, "Enter the recipient bank's full address.").max(200),
  swift: z.string().transform(compact).pipe(z.string().regex(/^[A-Z]{4}[A-Z]{2}[A-Z0-9]{2}([A-Z0-9]{3})?$/, "Enter a valid SWIFT/BIC code (8 or 11 characters).")),
  account: z.string().transform(compact).pipe(z.string().regex(/^[A-Z0-9]{5,34}$/, "Enter a valid account number or IBAN.")),
  country: z.string().trim().min(2, "Enter the recipient bank's country.").max(60),
});

export type WireDetails = z.infer<typeof wireSchema>;

const storedSchema = z.object({
  recipient_name: z.string(), bank_name: z.string(), bank_address: z.string(),
  swift: z.string(), account: z.string(), country: z.string(),
});

/** Reads the wire details saved with a transaction; null for any other transaction. */
export function wireDetailsOf(value: unknown): WireDetails | null {
  const parsed = storedSchema.safeParse(value);
  return parsed.success ? parsed.data : null;
}
