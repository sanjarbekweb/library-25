# libra25 mobile app — architecture proposal (not started)

Status: proposal only, written 2026-12-03 at the owner's request. Nothing here is being built yet.

## Recommendation: React Native with Expo, not Flutter

| Question | React Native + Expo | Flutter |
|---|---|---|
| Reuse of existing code | TypeScript, Zod schemas, API types, Clerk and TanStack Query all carry over | Everything rewritten in Dart |
| Auth | `@clerk/clerk-expo` — same Clerk instance, same roles | Community SDK only |
| Barcode scanning | `expo-camera` barcode scanner (built in) | `mobile_scanner` plugin |
| Push notifications | Expo Notifications (APNs + FCM) | Firebase Messaging |
| Team skills | Same as the website (React, TS) | New language |
| Store builds | EAS Build / Submit, over-the-air JS updates | Standard store pipeline |

Flutter would win on pixel-level animation performance, but libra25 is a forms-and-lists app whose value is sharing rules and types with the web. Expo is the shorter path.

## Shape

```
library-25/
  backend/            Express API (unchanged, the only writer)
  frontend/           Next.js website
  mobile/             Expo app (new)
  packages/contracts/ Zod schemas + API types shared by all three (planned D2)
```

- The mobile app talks **only** to the Express API (`/api/v1`) with the Clerk session token. No direct database access, unlike some legacy web pages.
- **expo-router** file-based navigation, mirroring the web split:
  - `(reader)` tabs: Discover, My Books, Holds, Account.
  - `(staff)` tabs: Today, Desk (camera scanner), Books, Reports.
  - Role decides which group is mounted after sign-in — staff never see reader tabs, same rule as the web.
- **Data:** TanStack Query with persisted cache (`@tanstack/query-async-storage-persister`) so the catalogue and a reader's loans open offline; mutations (holds, renewals, checkouts) require a connection and use the API's idempotency keys.
- **Device features:** camera barcode scanning for checkout, check-in and inventory; push notifications for "your hold is ready", "due in 2 days", "overdue"; home-screen widget for due dates (later).
- **Design:** shared tokens (brand-yellow, brand-blue, canvas) exported from the web Tailwind theme into a small `theme.ts`; 44pt minimum touch targets; haptics on scan success/failure.

## Milestones (when you decide to start)

1. Extract `packages/contracts` from the backend schemas (needed by web too).
2. Expo skeleton with Clerk sign-in and role-based tab groups.
3. Reader: catalogue, book page, holds/waitlist, renew, Want to Read.
4. Staff: scanner-based checkout and check-in, holds to pull.
5. Push notifications (needs a backend notification outbox — the outbox table already exists).
6. Store release through EAS.

## Risks

- Push notifications need a scheduler on the backend (Vercel Cron) to send due-date reminders.
- App Store review requires a privacy policy and account deletion flow — Clerk supports deletion; the library must decide what happens to loan history (see research-library-systems.md, anonymisation).
