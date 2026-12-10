import { z } from "zod";

export const adminSignupInput = z.object({
  email: z.email("Enter a valid email address").transform((email) => email.trim()),
  password: z.string().min(8, "Use at least 8 characters").max(72),
  confirmPassword: z.string(),
}).strict().refine((data) => data.password === data.confirmPassword, {
  message: "Passwords must match",
  path: ["confirmPassword"],
});