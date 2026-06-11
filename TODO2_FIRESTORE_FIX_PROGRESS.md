Firestore fix progress

Root causes found:

- Checkout permission failures came from rules comparing `orders.userId` only to `request.auth.uid`; seeded/profile users can legitimately write canonical IDs like `customer-20`.
- Kitchen partner meal/special writes had the same UID-only ownership mismatch for `kitchenPartnerId`.
- Kitchen dashboard disappearing was consistent with listener callbacks falling back to empty state after ownership/rules mismatches.
- The API key error was not a Firestore permission issue; Firebase config could initialize with missing Expo public env values and then fail with a vague SDK error.

Fixes implemented:

- Added Firebase config validation in `utils/firebaseConfig.js`.
- Made `firebase.js` avoid initialization when required config is missing and export a clear initialization error.
- Updated Firestore service meal/order creation errors to include the Firebase initialization root cause.
- Updated rules to recognize both `request.auth.uid` and `users/{uid}.id` profile IDs.
- Applied profile ID ownership to kitchens, meals, daily specials, orders, and delivery tracking.
- Preserved role isolation: customers can create/read their own orders, kitchen partners can manage owned kitchen data, drivers can update assigned orders, admins retain global access.
- Added driver lifecycle status support through `driver_accepted`, `picked_up`, `out_for_delivery`, and `delivered`.

Verification:

- `npm run lint` passed.
- Local seed/reference validation passed with no failures.
