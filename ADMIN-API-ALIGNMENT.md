# NexusBank Admin UI — API Alignment

This document maps the admin frontend to the backend API reference supplied for ITE 18 (pages 12–17). The current project still uses a frontend mock state; this is an integration guide, not confirmation that the backend endpoints are deployed.

## API-supported admin data

| Admin screen | Documented API | Access / behavior in reference |
|---|---|---|
| Admin Dashboard | `GET /api/admin/overview` | System Admin; administrative summaries of users, group wallets, and financial activities. |
| User Management | `GET /api/users`, `GET /api/users/:id`, `PATCH /api/users/:id`, `DELETE /api/users/:id` | System Admin can list users and deactivate an account; self/System Admin can read and update account information. |
| Group Monitoring | `GET /api/groupwallets`, `GET /api/groupwallets/:id`, `PATCH /api/groupwallets/:id`, `DELETE /api/groupwallets/:id` | Member/System Admin can list and read; Owner/Admin can update and close a group wallet. |
| Transaction Monitoring | `GET /api/transactions`, `GET /api/transactions/:id` | Member/System Admin can list transactions; authorized user can read details. |
| Audit Logs | `GET /api/auditlogs`, `GET /api/auditlogs/:id`, `GET /api/auditlogs/verify` | Authorized user/System Admin; verification endpoint is System Admin only. |

## Frontend-only demo areas (not listed in the supplied API reference)

- Issue Management: no issue/ticket endpoint appears in pages 12–17.
- Access Requests: no admin access-request endpoint appears. Account reactivation is documented as `POST /api/auth/reactivate-self` and requires identity verification; it is not documented as an administrator approval action.
- System Settings: no system-settings endpoint appears.

These screens must remain clearly identified as demo/mock workflows until the backend contract includes endpoints for them.

## Data consistency in this frontend revision

- Group Monitoring now reads the same reactive group records and transaction-derived balances used by My Groups and group workspaces. Member counts, owners, and Active/Closed status share one source of truth in the demo.
- Transaction Monitoring now projects the same personal wallet ledger and group transaction ledger used by the member-facing pages.
- User Management now displays the same registered demo accounts used by login (without exposing password fields). Transaction Monitoring projects the shared personal and group ledgers. Admin dashboard totals derive from these shared stores.
- No claim is made that the UI is connected to the real backend API. API integration must map the real response fields once the backend response schemas are available.

## Sidebar behavior

The admin layout now reads the same collapsed-sidebar state as the sidebar component. Its content area and fixed header use the matching 220px expanded / 76px collapsed widths on desktop, and reset to full width on mobile.
