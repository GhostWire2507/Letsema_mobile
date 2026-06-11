Firestore fix progress

Completed:

- Added production-safe ownership fields to created orders:
  - `kitchenId`
  - `kitchenPartnerId`
  - `driverId`
  - delivery/customer metadata
- Added delivery tracking documents during checkout with the same ownership fields.
- Added `subscribeAuthorizedOrder` for real-time authorized order detail reads.
- Updated order access checks so admins, customers, kitchen partners, and assigned drivers match the same ownership model.
- Added customer receipt confirmation through `confirmOrderReceipt`.
- Updated driver assignment to set `assigned_to_driver`.
- Updated tracking steps for the full lifecycle from pending through completed.
- Updated the seed script so future Firestore seed runs keep lifecycle statuses in the app's snake-case constants.
- Updated Firestore rules so valid checkout tracking writes are not blocked.
- Updated Firestore rules so customer confirmation of delivered orders is permitted.
- Updated Firestore rules to recognize both auth UID ownership and `kitchenId`-based kitchen partner ownership.

Verified:

- Seed JSON parses.
- Seed counts match TODO2.
- No checked dangling references remain in users, kitchens, meals, specials, orders, deliveryTracking, or reviews.
- Expo lint passes.
