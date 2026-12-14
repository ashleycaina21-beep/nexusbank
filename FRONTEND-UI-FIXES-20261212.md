# NexusBank UI Fixes — 12 December 2026

## Changes in this update

1. Member footer is fixed to the bottom of the viewport, with extra page-content clearance so forms and tables are not hidden behind it. On mobile it spans the full viewport.
2. NexusBank logo marks use the same mint background and deep-green letter treatment across shared brand mark classes.
3. Admin header avatar/profile link now stays inside the admin area and opens `/admin/settings`; member pages continue to open `/profile`.
4. Sidebar logout clears the current session and replaces the current route with `/login`.
5. Group navigation now routes Withdrawals to `/groups/withdrawal-requests?groupId=<id>`.
6. On Contributions, Withdrawal Requests, Transactions and Analytics pages, the breadcrumb appears before the group navigation bar.
7. Group Wallet has a breadcrumb and extra spacing between the breadcrumb, horizontal navigation and group selector card.
8. Group financial page H1 headings use a consistent 28px size and line-height.
9. Added automated integrity checks for the changes above.

## Verification

- `node --test tests/*.test.mjs`: 20 tests passed, 0 failed.
- Production build has not been run in this packaging environment. Run `npm ci` and `npm run build` on the user's Node v22.23.5 machine.

## Important scope note

This remains the current frontend demo/mock-state project. These UI corrections do not implement live calls to the backend API endpoints shown in the user's ITE 18 API reference.
