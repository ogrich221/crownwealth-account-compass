/** The app's own addresses. Links placed in emails may only ever point at one of these. */
const PRIMARY_ORIGIN = "https://crownwealth.click";
const TRUSTED_ORIGINS: ReadonlySet<string> = new Set([
  PRIMARY_ORIGIN,
  "https://www.crownwealth.click",
  "https://crownwealth-account-compass.lovable.app",
  "https://id-preview--fa6475ef-1ab7-4fa9-addc-289a522a36cf.lovable.app",
]);

/** The caller's origin when it is one of the app's own addresses, otherwise the main address. */
export function trustedOrigin(candidate: string | null | undefined): string {
  return candidate && TRUSTED_ORIGINS.has(candidate) ? candidate : PRIMARY_ORIGIN;
}

/** Where an emailed invitation sends the customer to choose their password. */
export function invitationRedirect(candidate: string | null | undefined): string {
  return `${trustedOrigin(candidate)}/reset-password`;
}
