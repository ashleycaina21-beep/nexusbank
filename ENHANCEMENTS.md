# NexusBank enhancement notes

This enhancement pass updates the supplied frontend prototype. It does not claim production banking, backend persistence, or complete final-project implementation.

## Included in this pass

1. Added a student-focused public landing page at `/landing`, based on the supplied visual reference: deep-green wallet preview, editorial headline, feature cards, and clear login/sign-up links.
2. Updated the sidebar account footer to keep the user's initials, display name, role, and compact inline logout action together.
3. Added a Messenger-style group member management modal to `/groups/:id/members`. Owners can search the seeded demo directory by name/email, select multiple available users, and add them to the selected group's shared membership list.
4. Added group-scoped member, wallet, contribution navigation, withdrawal navigation, transaction, analytics, and settings views under `/groups/:id/:section`.
5. Group transactions are stored separately from personal wallet transactions. The group transaction view displays records for the selected group only.
6. Reworked group withdrawal requests to show working Approve, Reject, and requester-only Cancel Request actions. It uses the two-eligible-member approval rule from the submitted paper, prevents self-approval/self-rejection and duplicate decisions, and records a group withdrawal transaction and reduces the group mock balance when the threshold is reached.
7. Added group settings actions for leaving a group and closing a group in the demo. The owner cannot leave until ownership transfer is supported; closing a group requires confirmation.
8. Added a demo account deletion action under Profile. It requires confirmation, prevents deletion while the user owns active groups, removes the user's memberships, and removes the account from the temporary in-memory demo auth store.
9. Updated global typography to a consistent Inter/Segoe UI/Arial stack and kept the existing Nuxt 4, Vue 3, TypeScript, Tailwind CSS 4, and Pinia stack.

## Shared mock data boundaries

- Personal wallet: Pinia store (`app/stores/wallet.ts`).
- Group records and membership: `app/composables/useGroups.ts`.
- Contribution setup and member payment status: `app/composables/useContributions.ts`.
- Demo member directory, group withdrawal requests, and group transactions: `app/composables/useGroupWorkspace.ts`.

All are frontend demonstration state. They are not backed by a production database or protected server-side authorization. The demo member directory contains seeded example people and should not be described as a real CSU account directory.

## Remaining work / limitations

- Contribution marking/settlement should be extended so that every contribution status transition also posts a group transaction and updates the group balance exactly once.
- Ownership transfer and permanent group termination rules need a confirmed product policy before implementation. The current close-group action is a frontend demo action that removes the group from the active group list.
- Account deletion requires backend identity/data deletion support; the current profile flow is a frontend demonstration only.
- Admin pages still use their existing admin mock composables and are not fully reconciled with every user/group workflow.
- Authentication is in-memory demo behavior; no production session, database, or authorization system exists.
- Responsive and accessibility behavior still needs manual testing at desktop, tablet, and mobile widths.
- Run the project in the user's supported Node.js environment and complete a browser smoke test before treating the archive as build-verified.

## December 8, 2026 – Navigation and workspace update

- `/` is now the public landing page with its own responsive navigation and no authenticated sidebar.
- `/dashboard` is the authenticated dashboard; the sidebar and landing-page dashboard action point to this route.
- Group Contributions and Withdrawal Requests open the shared pages with `?groupId=<id>` so the selected group is carried into the page.
- Group Analytics and Group Settings remain full pages inside `/groups/:id/analytics` and `/groups/:id/settings`.
- Dashboard Recent Activity combines personal-wallet and group-wallet transaction records for display. It labels the wallet source and does not merge wallet balances or write group records into the personal wallet.
- The legacy `/landing` path redirects to `/`.


## December 8, 2026 – final implementation pass

- Corrected group withdrawal approval from the earlier 60% threshold to the two eligible approvals stated in the submitted paper; the three-member minimum remains.
- Added a printable personal transaction receipt route (`/receipts/:id`) and a link from transaction details.
- Added a dedicated owner-only group termination page with exact-name confirmation and a required reason; closed groups leave the active group list while transaction history remains in demo state.
- Added a demo administrator account and an admin route middleware check.
- Added an eight-hour demo session cookie and browser persistence for non-credential Nuxt demo state. The demo password list is excluded from localStorage.
- Added member contribution recording for the currently signed-in member; successful recording updates the group balance, contribution totals, and group transaction history once.
- Added QR invitation display to the group members workspace. QR image generation uses a third-party public service and requires internet access; camera scanning remains browser-dependent with manual entry fallback.
- Added a small Node.js integrity test suite. These are source-level checks, not browser end-to-end tests.
- Build verification could not be completed in the provided runtime because Node.js 22.16.0 is below the Nuxt 4.7.1 engine requirement (>=22.22.3), and dependency installation did not finish. Use the required Node version before running the production build.
