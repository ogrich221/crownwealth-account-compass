<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `get_connector_setup_url` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Linting

The `lint` script runs Oxlint with the rules in `oxlint.config.ts`.
Run it after changing code and fix each finding in the code: do not disable a
rule, add an ignore or add a cast. Fix type errors first.

Common findings:

- Unhandled promise: `await` it, return it or give it a `.catch()`. Use `void`
  only when a failure needs no handling.
- `as` cast: check the value instead.
- `sort()` or `reverse()`: use `toSorted()` or `toReversed()`.
- Impure render: read the clock, random values and refs in an effect or a
  handler.
- Component defined inside a component: move it to module level.
- File over 600 lines: move a component, hook or helper into its own file.

## Architecture

- Money never changes from the browser: balances move only inside the database functions `request_transaction` and `admin_review_transaction`; no table grant allows updating `balance_cents`. Why: one audited path for every balance change.
- Every migration that creates a table must first `revoke all` on it from `anon, authenticated`, then grant only the exact privileges and columns needed. Why: this database gives new tables broad default access, which silently overrides column-level limits (status, email, balance).
- Transaction PINs live only as bcrypt hashes in `user_pins` (no client access) and are checked inside database functions. Why: PINs must never be readable.
- There is one administrator: `user_roles` allows a single admin row and has no client write access; it is assigned from the backend only. Why: owner wants a solo administrator.
- Admin rights come only from `user_roles` via `has_role()`; the `/admin` route gate is cosmetic and every table/function re-checks. Admin changes are logged by the `log_admin_change` trigger, so new admin-editable tables must attach it. Why: audit trail cannot be bypassed.
- Public website content (pricing, FAQs, articles, features, bill categories, card designs, stats, homepage text) is stored in tables and read on the server through `src/lib/site.server.ts`; website management is not exposed in the admin dashboard. Why: owner asked to remove website management from the admin dashboard.
- Market prices come only from real sources in `src/lib/markets.functions.ts`; a failed or missing source renders as "not connected", never a made-up number. Why: owner's rule against simulated prices.
- AI assistant calls go through `src/lib/assistant.functions.ts` (Lovable AI Gateway) and never receive customer data or act on accounts; the function requires sign-in, and visitors see a sign-in prompt. Why: each call is billable, so anonymous callers must not trigger it.
- Translated website text goes through `t()` / `msg()` from `src/hooks/use-prefs.tsx` and `src/lib/i18n.ts`, keyed by the English sentence (double-quoted literal); after changing wording run `bun scripts/i18n-extract.ts`. Translations are stored in the server-only `translations` table, covering stored content too; the public `getDictionary` only reads them (`readDictionary`), and missing ones are made once by `refreshTranslations` (`fillTranslations`, Lovable AI Gateway), which requires sign-in. Why: anonymous callers must never trigger a billable call; a missing translation falls back to English.
- Language and light/dark choice live in cookies read by the root loader (`src/lib/i18n.functions.ts`) and are passed to `PrefsProvider` as loader data. Why: the first server render must already match the choice, with no flash or hydration mismatch.
- Dark mode is the `.dark` token block in `src/styles.css`; components use semantic tokens only, never fixed light colours. Why: every page must work in both modes.
- The administrator is staff only: `/dashboard` and `/open-account` send them to `/admin`, and `adminCustomersQuery` leaves administrators out of every user list. Why: owner wants the administrator to have a dashboard, not a customer profile.
- Loading states use `RoutePending` (inside a page frame) or `ScreenPending` (router default, blank screen), both showing the bank logo. Why: owner wants the logo on every loading screen.
- Back/Forward keys are `HistoryNav`, placed on every page except the homepage; forward availability is tracked in `src/lib/history-nav.ts` from the root route. Why: owner wants simple back-and-forth navigation.
- `/admin-signup` creates only a sign-in and explains email verification; never expose the selected owner's email or grant roles from that page. Why: registration is not administrator authorization.
- Shared `Input` renders the show/hide eye for `type="password"`; recovery links use `/auth?mode=forgot`. Why: every password field and sign-up flow gets consistent controls.
- Every route sets `staticData.sitemap` (`true`, `false`, or `"exclude-subtree"` on a private parent); `/sitemap.xml` is derived from the router by `src/lib/sitemap.ts` plus published articles. Why: the sitemap follows the pages without a hand-kept URL list.
- Server-side admin balance adjustments (`adjustAccountBalance`) refuse any account owned by the caller or by an administrator. Why: nobody may credit their own money.
- A customer reads their own accounts, transactions, savings goals and card requests only while `can_view_banking()` holds (active or suspended) and their own support requests always; new customer-owned tables must add the same check to their read policy. Why: a rejected customer sees no records, a suspended one is view-only.
- A suspended customer's balance can never increase: the `guard_suspended_account_credit` trigger on `accounts` refuses it on every path, and `request_transaction` refuses non-active customers. Why: owner wants suspended customers blocked from sending and receiving money.
- Profile pictures: private `avatars` bucket under `<user id>/`, path in `profiles.avatar_path`, shown via signed links (`src/lib/avatar.ts`). Why: photos are personal data.
- Customer balance renders through `balanceText()`, hidden on every visit; never store the reveal. Why: owner rule.
- Wires are `wire_out` rows made only by `request_wire_transfer`, always pending; bank address enforced in `wireSchema`, the function and a constraint; money leaves only on admin approval. Why: owner rule.
