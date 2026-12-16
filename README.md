# NexusBank — ITE 18 Frontend Prototype

NexusBank is a student group-wallet frontend prototype for Caraga State University student groups. It demonstrates personal demo wallets, shared group wallets, contribution tracking, withdrawal approvals, group records, and administration screens. It does **not** process real money and is not a production banking application.

## Agreed technology stack

- **Nuxt 4.7.1** — application framework and routing
- **Vue 3.5** — component-based user interface
- **TypeScript** — typed application code
- **Tailwind CSS 4** — styling foundation (with scoped component styles where used)
- **Pinia 4** — shared personal-wallet state
- **@pinia/nuxt** — Nuxt integration for Pinia
- **@lucide/vue** — interface icons
- **Nuxt/Nitro API routes** — in-memory demonstration authentication endpoints

## Runtime requirement

Use Node.js 22.22.3 or newer in the Node 22 line (or a supported newer LTS release). The supplied Nuxt 4.7.1 dependency declares this engine requirement. Check with `node -v` before installing.

## Run locally

```bash
npm install
npm run dev
```

Open the local URL printed by Nuxt (usually `http://localhost:3000`). If port 3000 is already occupied, Nuxt may use 3001 or another available port.

## Shared frontend mock data

- Personal wallet balance and personal transactions are stored in the Pinia wallet store and used by the dashboard, deposit, personal withdrawal, and personal transaction pages.
- Group membership and group balances are stored in shared Nuxt state through `useGroups`.
- Group contributions use shared Nuxt state through `useContributions` and are scoped by group ID.
- Group member directory, withdrawal requests, and group transaction history use shared Nuxt state through `useGroupWorkspace`.
- Group transactions are separate from personal wallet transactions. A withdrawal that reaches the group approval threshold updates the selected group's mock balance and records a group transaction.
- Group member search and add-member actions use a seeded demo directory. These are sample frontend records, not real registered CSU accounts.

## Important limitations

- Authentication and user records are demonstrations. The demo API uses in-memory storage and is not a production identity system.
- The application has no production database, payment gateway, real bank connection, or real-money transfer capability.
- State is client-side/in-memory demonstration state and may reset when the application/server is restarted or when the app session is cleared.
- Group close/leave, approvals, contribution statuses, and other actions demonstrate frontend workflows only. They do not enforce security on a server. The account-deletion demo endpoint removes an account from temporary in-memory authentication records only; it is not a permanent production deletion service.
- Automated tests, complete backend integration, persistent database storage, formal security review, and deployment remain future work.
- The public landing page is `/`; the signed-in workspace dashboard is `/dashboard`. The legacy `/landing` route redirects to `/`.

## Demo accounts

- Member: `ashley@nexusbank.demo` / `Nexus123!`
- Administrator: `admin@nexusbank.demo` / `Admin123!`

Use these only for local classroom demonstrations. The administrator route is guarded by the demo role check.

## Instructor feedback implemented in this update

- Add-person workflow remains available to group owners in Group Members.
- Group invitation QR is displayed in the Members workspace; the join scanner uses the browser camera when supported and offers manual-code fallback. QR image rendering uses a public QR image service, so it requires internet access.
- Group analytics summarizes the group's recorded balance, contributions, withdrawals, and member count.
- Group termination archives the active group by marking it closed; the group's historical transactions are retained in the demo state.
- Administrator Access Requests page supports review, approval, rejection, and administrator notes. Admin routes require the administrator demo role.
- Personal transaction details can be opened as a dedicated printable receipt page at `/receipts/:id`.
- Responsive styles are included throughout the supplied pages; verify at mobile/tablet widths before presentation.

## Group withdrawal policy

The submitted project paper specifies at least three group members and approval from two eligible members other than the requester. The request workflow uses that fixed two-approval rule.

## Demo safety note

All names, balances, membership records, contribution statuses, and transaction entries are sample data. Do not enter real financial credentials or use this application to store or transfer real funds.


## Phase 1 — Withdrawal consistency update

- The group transaction ledger remains the source of truth for completed contributions and withdrawals.
- Pending withdrawal requests reserve funds through `getGroupReservedWithdrawalAmount`; they do not create completed transactions.
- `getGroupAvailableBalance` subtracts pending reservations from the actual ledger balance. The approval flow excludes the request being approved while retaining all other pending reservations.
- The legacy `/groups/:id/withdrawals` route redirects to `/groups/withdrawal-requests?groupId=:id`, so both entry points use the same shared request ledger.
- The seeded approved withdrawal uses the stable transaction ID `GRP-WD-2` to match its seeded request.
- These are frontend mock workflows. Server-side authorization, durable persistence, and real financial settlement require backend integration.
