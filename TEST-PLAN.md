# Letsema Mobile Final Test Plan

This checklist validates the migrated Expo app against the existing Letsema Firebase backend without creating duplicate collections or Firebase projects.

## Required Test Accounts

- Customer account with an active profile.
- Kitchen partner account with `status: active`.
- Delivery driver account with `status: active`.
- Admin account with `role: admin`.
- At least one active meal owned by the kitchen partner.
- At least one registered Expo push token on each test user document.

## Phase 1: Push Notifications

1. Deploy Functions from `Letsema/functions`.
2. Sign into the mobile app as customer, kitchen partner, and driver on physical devices or Expo dev builds.
3. Confirm each user document contains `expoPushToken`, `pushToken`, and `expoPushTokens`.
4. Create an order from the customer app.
5. Confirm the kitchen partner receives `new_order`.
6. Confirm the customer receives `order_created`.
7. Assign a driver from the admin delivery queue.
8. Confirm the driver receives `delivery_assigned`.
9. Move the order through `accepted`, `preparing`, `ready_for_pickup`, `picked_up`, `in_transit`, and `delivered`.
10. Confirm customer status notifications and driver active-delivery notifications are created in `notifications`.

## Phase 2: Flow Testing

1. Public home opens before login.
2. Public browse, kitchens, specials, price discovery, meal detail, and kitchen profile open before login.
3. Cart checkout redirects unauthenticated users to login.
4. Customer can add/remove quantities and create an order.
5. Customer order history and order detail tracking update after status changes.
6. Kitchen partner can add a meal with image upload, edit the meal, delete it, and manage specials.
7. Kitchen partner can accept, prepare, and mark orders ready for pickup.
8. Driver can see assigned orders and update delivery status.
9. Admin can browse users, customers, kitchen partners, drivers, orders, deliveries, revenue, billing, and health.
10. Admin can approve/suspend users and assign drivers.

## Phase 3: Edge Cases

1. Firestore read failure: cached auth profile keeps the app stable.
2. Missing image URL: fallback images render.
3. Empty collections: all lists show empty states.
4. Invalid checkout attempt: app blocks empty cart and missing user.
5. Missing push token: Functions write `notifications` documents with `deliveryState: no_push_token`.
6. Wrong-role route access: user is redirected away from protected seller, driver, and admin routes.
7. Offline launch: persisted cart and cached profile load without crashing.

## Validation Pipeline

Run after each major change:

```bash
npx expo install --check
npx expo lint
npx expo export --platform web
npx expo start --clear --port 8099
```

Functions validation:

```bash
cd ../Letsema/functions
npm run lint
firebase deploy --only functions
```
