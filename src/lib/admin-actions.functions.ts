import { createServerFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import {
  adjustBalanceSchema,
  createUserSchema,
  deleteUserSchema,
  updateTransactionSchema,
} from "./admin-actions";
import { invitationRedirect } from "./site-origin";

export const adminCreateUser = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => createUserSchema.parse(data))
  .handler(async ({ context, data }) => {
    const { createCustomerUser } = await import("./admin-actions.server");
    // The link in the invitation only ever points at one of the app's own addresses,
    // whatever the request claims about where it came from.
    return createCustomerUser(context.userId, data, invitationRedirect(getRequest().headers.get("origin")));
  });

export const adminDeleteUser = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => deleteUserSchema.parse(data))
  .handler(async ({ context, data }) => {
    const { deleteCustomerUser } = await import("./admin-actions.server");
    return deleteCustomerUser(context.userId, data.userId);
  });

export const adminAdjustBalance = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => adjustBalanceSchema.parse(data))
  .handler(async ({ context, data }) => {
    const { adjustAccountBalance } = await import("./admin-actions.server");
    return adjustAccountBalance(context.userId, data);
  });

export const adminUpdateTransaction = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => updateTransactionSchema.parse(data))
  .handler(async ({ context, data }) => {
    const { updateTransactionDetails } = await import("./admin-actions.server");
    return updateTransactionDetails(context.userId, data);
  });
