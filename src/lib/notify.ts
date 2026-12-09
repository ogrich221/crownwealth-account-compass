import { toast } from "sonner";
import { errorText } from "./bank";

export function showError(e: unknown): void {
  toast.error(errorText(e));
}
