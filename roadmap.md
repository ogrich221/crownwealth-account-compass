# Roadmap
- [x] Check public and customer pages at 320, 390, 768 and 1280px; fix short-screen dialogs; check administrator layouts with simulated read-only data
- [x] Shared show/hide eyes on password fields and forgotten-password links from registration; phone and desktop public flows checked with simulated recovery responses
- [x] Homepage with all 15 sections
- [x] Sign-in, four-step account opening, password reset
- [x] Customer dashboard
- [x] Administrator panel
- [x] Single administrator: verified Crownwealthcreditunion@hotmail.com assigned; no other administrator roles exist
- [ ] Real identity checks, payments, bill pay, card issuing, trading, gold/silver/stock prices: wait on licensed partners / data providers
- [ ] App store links: wait on published apps
- [x] Official contact email throughout the site: contactsupport@crownwealthbank.online
- [ ] Verified statistics, legal documents, social profile links, other contact details: wait on the owner
- [ ] Voice calls with the assistant, two-step sign-in, installable app (PWA): not built yet

## Homepage update (Dec 9)
- [x] Remove remaining investment links from the homepage footer and add protected administrator access in desktop/mobile navigation
- [x] Check homepage investment removal and administrator links on phones and desktops
- [x] Remove the markets section from the homepage (kept in the customer dashboard)
- [x] 15-language selector, top left of the homepage
- [x] Light/dark switch after the top menu links
- [x] Remove the Lovable watermark from the published site
- [x] Check every page fits phones and desktops
- [ ] Translate the sign-in, account-opening, dashboard and legal pages (homepage, menu and footer are done) — waits on the owner asking for it

## Security fixes (Dec 9)
- [x] Require independent approval for an administrator's own account application
- [x] Prevent visitors from injecting instructions into assistant replies
- [x] Stop customers from identifying which users are administrators
- [x] Require independent review of an administrator's own card request
- [x] Require independent review of an administrator's own transaction-limit change
- [x] Test all five fixes and mark the findings resolved
- [x] Restrict homepage statistics to administrators and resolve the previously ignored public-access issue
- [x] Test every administrator page and action with a temporary administrator
- [x] Verify ordinary signed-in users and visitors cannot use administrator actions
- [x] Limit every table to its intended access (customers cannot change their own status, email or PIN flag; no direct balance edits)
- [x] Savings goals only for approved customers; administrators cannot unfreeze their own account; administrator role only for verified emails
- [x] Assign the single administrator to verified Crownwealthcreditunion@hotmail.com

## Administrator dashboard (Dec 10)
- [x] Make Admin access open the administrator dashboard directly, never customer profile setup; verified with the selected administrator account on desktop and phone sizes
- [x] Keep exactly one administrator and prevent any administrator from approving another administrator; a second-administrator attempt was rejected
- [x] Add a dedicated administrator sign-up path and verification instructions; phone and desktop flows tested with simulated sign-up responses, without granting roles or sending real emails
- [x] Administrator has no customer side: sent to the administrator dashboard, left out of user lists
- [x] Administrator dashboard with shortcuts and a user finder
- [x] Back and Forward keys on every page except the homepage
- [x] Bank logo on loading screens

## SEO (Dec 10)
- [x] Add a sitemap listing the public pages and reference it from the crawler rules

## Security fixes (Dec 10)
- [x] Block balance adjustments on an administrator's own account (covered by tests)
- [x] Assistant answers signed-in users only; visitors see a sign-in prompt (checked as a visitor and as a temporary test user)

## Security fixes (Dec 11)
- [x] Restrict withdrawn applicants' support history while retaining suspended access; block transfer approvals paying the reviewer; both verified with rolled-back database tests
- [x] Customers whose approval is withdrawn can no longer read their accounts, transactions, savings goals, card requests or (when suspended) support history (checked with a rolled-back simulation)
- [x] Visitors only receive saved translations; new wording is translated only for signed-in users (covered by tests)

## Suspended customers (Dec 11)
- [x] Suspended customers can view banking details and support replies, but cannot start transactions or receive money (checked with a rolled-back simulation)
- [x] International wire transfer for customers; recipient bank address always required

## Security fixes (Dec 16)
- [x] Administrator-created customers are invited by email and choose their own password, so the administrator cannot control an account they approve, credit or activate (covered by a test; no live invitation sent)
