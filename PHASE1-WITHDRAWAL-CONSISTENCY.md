
# Phase 1 — Withdrawal Consistency

## Baseline
Source archive: `NexusBank-Frontend-Review(1).zip` (uploaded December 12, 2026).

## Changes
1. Kept `useGroupWorkspace` as the shared source for group withdrawal requests and transactions.
2. Added pending-request fund reservations without recording pending requests as completed transactions.
3. Added a shared available-balance calculation that subtracts pending reservations.
4. Updated submission validation to use the reserved-aware available balance.
5. Updated final approval validation to exclude the current request's reservation but retain all other pending reservations.
6. Replaced the separate legacy withdrawal page state with a redirect to the canonical shared-ledger page.
7. Aligned the seeded approved request with its stable transaction ID (`GRP-WD-2`).
8. Added automated integrity checks for these rules.

## Verification status
Automated tests and production build must be run against this updated archive. Manual browser regression tests are still required for request submission, reservations, approvals, rejection/cancellation, and transaction uniqueness.

## Important scope note
This is a frontend mock implementation. Pending reservations and approvals are not server-enforced until backend integration.
