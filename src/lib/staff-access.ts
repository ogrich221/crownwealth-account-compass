/** Keep the customer application hidden while staff access is checked or confirmed. */
export function shouldWaitForStaffRedirect(
  signedIn: boolean,
  isAdmin: boolean | undefined,
  isAdminPending: boolean,
): boolean {
  return signedIn && (isAdminPending || isAdmin === true);
}
