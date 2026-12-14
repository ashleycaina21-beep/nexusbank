# NexusBank UI Enhancement Handoff

## Current project status
- This is the frontend demonstration project.
- Group, wallet, contribution, withdrawal, and transaction information use frontend mock data/state.
- Do not describe the application as connected to a production backend or processing real money.

## Group workspace navigation
The group workspace has eight sections:
1. Overview
2. Members
3. Wallet
4. Contributions
5. Withdrawals
6. Transactions
7. Analytics
8. Settings

Analytics and Settings are available from both the Group Workspace navigation and the Group Activity panel on the group overview.

## UI enhancement guidance
You may improve spacing, typography, colors, responsive layouts, icons, empty states, and visual consistency.

Please preserve:
- Existing routes and navigation destinations.
- Existing mock data and shared composables/stores.
- Contribution, withdrawal approval/rejection/cancellation, and transaction flows.
- Role-based visibility and owner/member permissions.
- The demonstration-only notice where appropriate.

If you change a component or page, check its related routes and shared state so that the same data remains consistent across the application.

## Run locally
```bash
npm install
npm run dev
```
Open the local URL printed by Nuxt in the terminal. If port 3000 is occupied, Nuxt may automatically use port 3001 or another available port.
