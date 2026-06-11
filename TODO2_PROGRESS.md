Updated TODO2 implementation report

Audit findings:

- Meal form root cause: `app/(tabs)/add-meal.jsx` stored category as a free-text single field, so classifications like Traditional, Vegetarian, Dairy, Spicy, and Chili could not coexist cleanly.
- Description keyboard root cause: the add-meal form used a plain `ScrollView` without safe-area insets, keyboard-aware behavior, or enough description height.
- Unknown API key root cause: Firebase config values were read directly from `EXPO_PUBLIC_FIREBASE_*`, but missing values were not detected before Firebase initialization. This allowed Firebase to surface a vague API-key error.
- Checkout permission root cause: rules only trusted `request.auth.uid`, while seeded/profile users use canonical business IDs such as `customer-20` and `seller-3`. Valid profile-mapped customers could be rejected.
- Kitchen dashboard disappearing root cause: kitchen partner reads/writes also depended on inconsistent UID vs profile ID ownership. When listeners hit permission/ownership mismatch, data could briefly load and then be replaced by empty subscription state.
- Order details root cause: seeded orders did not contain `items`, and the UI showed `Loading order items...` even after a loaded order had an empty item list.

Implemented fixes:

- Added structured multi-select controls for meal categories, dietary indicators, and attributes.
- Meal creation now saves `categories`, `tags`, `dietaryTags`, `attributes`, and boolean indicators such as `containsDairy`, `containsNuts`, and `containsChili`.
- Add-meal uses `KeyboardAvoidingView`, safe-area padding, keyboard-aware scroll behavior, and a taller long-description field.
- Firebase config is now validated before initialization, with explicit missing-key errors.
- Firestore service errors now surface Firebase initialization details for meal creation and checkout.
- Firestore rules now recognize both Firebase UID and canonical profile IDs for kitchens, meals, specials, orders, and delivery tracking.
- Password visibility toggles were added to login, registration password, and registration confirmation fields.
- Registration now validates confirm password before creating an account.
- Driver delivery controls now support accept, picked up, out for delivery, and delivered status updates.
- Order details now distinguish loading, missing items, and unavailable orders; seeded orders include item rows.
- Seeded delivery tracking now includes an explicit Picked Up step.

Validation:

- `npm run lint` passed.
- Local seed/reference validation passed with `failures: 0`, including seeded order item checks.
