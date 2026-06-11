# TODO2 Ownership Repair Completion Report

## Status

- [x] Phase 1 - Database ownership audit
- [x] Phase 2 - User isolation audit
- [x] Phase 3 - Cart system isolation
- [x] Phase 4 - Kitchen ownership repair
- [x] Phase 5 - Driver ownership repair
- [x] Phase 6 - Order assignment existence guard
- [x] Phase 7 - Role-based dashboard ownership pass
- [x] Phase 8 - Security rules ownership pass
- [x] Phase 9 - Order Status Workflow refinement (TODO2 align)
- [x] Phase 10 - Mobile UI Safe Area & Layout Polish

Verification run:

- [x] `npm run lint`
- [ ] Live Firestore/device verification with seeded accounts

## Ownership Model Diagram

```text
users/{uid-or-seed-id}
  role: customer | kitchen_partner | delivery_driver | admin
  status

kitchens/{kitchenId}
  ownerId -> users/{kitchen_partner}
  kitchenPartnerId -> users/{kitchen_partner}

meals/{mealId}
  kitchenId -> kitchens/{kitchenId}
  kitchenPartnerId -> users/{kitchen_partner}
  vendorId -> users/{kitchen_partner}

dailySpecials/{specialId}
  mealId -> meals/{mealId}
  kitchenId -> kitchens/{kitchenId}
  kitchenPartnerId -> users/{kitchen_partner}

orders/{orderId}
  userId -> users/{customer}
  vendorId -> users/{kitchen_partner}
  kitchenId/kitchenPartnerId -> kitchen owner
  driverId -> users/{delivery_driver}

deliveryTracking/{orderId}
  orderId -> orders/{orderId}
  userId -> users/{customer}
  vendorId -> users/{kitchen_partner}
  driverId -> users/{delivery_driver}

favorites/{userId_mealId}
  userId -> users/{customer}
  mealId -> meals/{mealId}
```

## User Relationship Diagram

```text
Customer
  owns: cart bucket, orders, favorites, reviews
  reads: public kitchens/meals/specials, own orders/tracking/favorites

Kitchen partner
  owns: one kitchen via ownerId/kitchenPartnerId
  manages: meals, specials, kitchen orders
  reads/updates: orders where vendorId == user.id

Driver
  owns: driver profile
  manages: assigned deliveries
  reads/updates: orders/tracking where driverId == user.id

Admin
  reads/manages: platform-wide users, kitchens, meals, orders, assignments
```

## Repairs Completed

- Cart persistence is now scoped by `activeOwnerId` and `cartsByOwner`, so logging into another account loads that account's cart instead of a global AsyncStorage cart.
- The root layout switches the active cart owner whenever auth changes.
- Kitchen partner screens now resolve the owned kitchen through `subscribeOwnedKitchen`.
- Menu, meal creation, special creation, special updates, and special deletion now use the resolved kitchen owner ID.
- Kitchen meal and special subscriptions query by owner field instead of over-fetching global data and filtering loosely.
- Orders tab now renders role-specific order data:
  - customer: own orders
  - kitchen partner: own kitchen orders
  - driver: assigned deliveries
  - admin: global orders
- Order detail now uses `getAuthorizedOrder`, blocking unauthorized deep-link reads.
- `updateOrder` now verifies that the Firestore order document exists before update attempts.
- `assignDriver` now routes through that existence guard and accepts the acting admin user.
- Delivery tracking documents now carry `userId`, `vendorId`, and `driverId`.
- Firestore rules now enforce ownership for favorites, daily specials, and delivery tracking.
- Seed script now normalizes ownership fields before merging seed data into Firestore.

## Root Cause: Order Assignment Failure

The error:

```text
No document to update: projects/.../documents/orders/order-1780859789352
```

Root cause:

- The mobile app attempted to update an order ID that did not exist in the `orders` collection.
- `updateOrder` previously called `updateDoc` directly, so Firestore threw a low-level missing-document error.
- Admin assignment UI could pass any row ID into `assignDriver` without first proving the order existed.

Fix:

- `updateOrder(orderId, updates, actor)` now reads the order first.
- Missing order IDs now throw `Order {id} does not exist in Firestore.`
- Driver assignment only proceeds after that check and after ownership/role authorization.

## Security Rule Verification

- Customers cannot edit kitchens: enforced by `/kitchens` rules.
- Drivers cannot edit meals: enforced by `/meals` rules.
- Kitchen partners cannot manage other kitchens' meals/specials: enforced by `kitchenPartnerId == request.auth.uid`.
- Users cannot access other favorites: enforced by `userId == request.auth.uid`.
- Users cannot access other orders: enforced by `userId`, `vendorId`, or `driverId`.
- Delivery tracking is no longer readable by all signed-in users; it is restricted to customer, vendor, driver, or admin.
- Admins retain elevated permissions through the `admin()` helper.

## Remaining Live Checks

These require running against the real Firebase project with seeded auth users:

- Sign in as a customer and confirm cart isolation after switching accounts.
- Sign in as a kitchen partner and confirm only owned meals/orders/specials appear.
- Sign in as a driver and confirm only assigned deliveries appear.
- Assign a driver from admin and confirm valid orders update successfully.
- Try an invalid order ID and confirm the app shows the new missing-document message.
