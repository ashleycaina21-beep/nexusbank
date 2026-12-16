# NexusBank – Implementation and Verification Notes

## What changed in this update

1. Preserved the existing Nuxt 4 / Vue 3 / TypeScript / Pinia UI and routes.
2. Updated group withdrawal approval to the submitted paper's fixed rule: two eligible approvers other than the requester; group must have at least three members.
3. Added group QR invitation display. The existing scanner uses `BarcodeDetector` where available and manual code entry otherwise. QR image generation is provided by a public QR service and therefore needs internet access.
4. Added a dedicated group termination page. The owner must provide a reason and type the exact group name. Closed groups are hidden from active groups; demo transaction records are retained.
5. Added a printable personal receipt route at `/receipts/:id`.
6. Added a demo administrator account and middleware protection for administrator pages.
7. Added demo session cookie handling and browser persistence for non-credential Nuxt demo state.
8. Added a member action to record their own contribution and update group balance, collection progress and group transaction history.
9. Added responsive global layout safeguards and integrity tests.
10. Added owner-only Add Person access on the routed group member page; new members are included in contribution tracking.
11. Updated QR invitations to open the current app's join form with the invitation code prefilled.
12. Made dashboard group totals use completed ledger transactions and corrected the calendar-year chart range.
13. Prevented member additions and repeat termination for closed groups while retaining their transaction history.
14. Connected approved account-reactivation requests to the matching suspended admin demo-user record.
15. Fixed the personal withdrawal preview and insufficient-balance message to use the live wallet balance.
16. Added explicit admin composable/component imports where automatic resolution failed.

## Demo credentials

- Member: `ashley@nexusbank.demo` / `Nexus123!`
- Administrator: `admin@nexusbank.demo` / `Admin123!`

These credentials are for classroom demonstration only.

## Run locally

1. Install Node.js 22.22.3 or newer (Nuxt 4.7.1 engine requirement).
2. Extract this ZIP.
3. Open the extracted project folder in VS Code.
4. Run `npm ci`.
5. Run `npm run dev`.
6. Open the localhost URL printed in the terminal.
7. Run `npm test` for the included source-level integrity checks.
8. Run `npm run build` to verify the production build after installing the supported Node version.

## Latest verification

- `npm test`: 11 tests passed.
- `npm run build`: production build passed. Nuxt reported a deprecated CSS source-map option and build-timing notices; neither prevented the build.
- Browser smoke checks covered Add Person, QR join deep links, dashboard totals/chart labels, admin page rendering, access-request approval, transaction-to-receipt navigation, receipt print styling, and withdrawal balance validation.
- At 390px mobile width, the transaction table scrolls within its wrapper, while withdrawal and receipt pages have no page-level horizontal overflow. Print mode hides receipt navigation and the print button.
- The admin approval smoke test confirmed the matching demo account changed from Suspended to Active and the request to Approved. The seeded admin request/account/audit state was restored afterward.
- The temporary Zoe member used in the Add Person smoke test was removed from the saved group and contribution-member data.

## Important scope and remaining verification

This remains an educational frontend demo, not a production banking service. Authentication is a mock Nitro API backed by in-memory server records. Group, contribution, and transaction workflows primarily use shared Nuxt/Pinia client state with browser persistence; they are not yet all backed by server-side REST endpoints or a database. An approved reactivation updates the matching admin demo-user state and audit log, but does not update the mock authentication API's account records. Personal receipts are printable demo records. The QR image service is external and requires internet access.

The included tests are source-level integrity checks; they do not replace full end-to-end testing. Accessibility auditing and testing on physical mobile devices remain to be completed.


## December 12 UI consistency update

The December 12 UI pass standardizes group page ordering, changes the member footer to match the admin document-flow footer, replaces sidebar glyphs with Lucide Vue icons, and adds a visible shared-sidebar logout action. Search-field icon styling, select-chevron spacing, shared card/button refinements, and AppButton font consistency are also included. The updated integrity suite passes 20/20 tests. Production build verification remains pending on Node.js >=22.22.3.
