TODO2 completion report

Implemented changes:

- Seed data now matches the requested trimmed demo scope:
  - 2 kitchens
  - 5 meals
  - 2 customers plus 1 admin in the customer/admin slice
  - 2 drivers
  - exactly 2 daily specials, both at 20% off
- Seed referential integrity was repaired:
  - kitchens now include `kitchenPartnerId`
  - orders now include kitchen ownership fields and kitchen names
  - specials now include `kitchenPartnerId`
  - delivery tracking documents now exist for seeded orders
  - the dangling review user was pointed at an existing customer
- Order lifecycle statuses now cover the requested pipeline:
  - pending
  - accepted
  - preparing
  - ready_for_pickup
  - assigned_to_driver
  - out_for_delivery
  - delivered
  - confirmed_by_customer
  - completed
- Checkout now writes production order ownership and delivery fields:
  - customer name/email/phone
  - delivery address
  - vendor/kitchen/kitchenPartner IDs
  - kitchen/vendor names
- Firestore order creation writes both `orders` and `deliveryTracking`.
- Delivery tracking step labels now match the TODO2 pipeline.
- The Firestore seed script now preserves app-compatible snake-case lifecycle statuses.
- Admin can choose an active driver instead of assigning the first driver automatically.
- Driver dashboard supports assigned delivery acceptance, out-for-delivery progress, and delivered status.
- Customer order detail is now real-time via `subscribeAuthorizedOrder`.
- Customer can confirm receipt after driver delivery; confirmation completes the order.
- Firestore rules now permit the valid paired `deliveryTracking` create after checkout.
- Firestore rules now allow:
  - customers to read their own orders and confirm delivered orders
  - kitchen partners to read/update their kitchen orders
  - assigned drivers to read/update their assigned deliveries
  - admins to manage all orders

Audit findings fixed:

- `deliveryTracking` create was blocked for normal customers because the old rule only allowed writes against existing tracking documents owned by vendor/driver/admin.
- Order detail fetched once, so live status updates were not reflected for customers.
- Customers had no receipt confirmation path.
- Driver assignment did not advance the status pipeline.
- Admin driver assignment did not let the admin choose a driver.
- Seed data was trimmed but still missing some ownership fields used by rules and verification scripts.

Validation:

- Local seed validation passed with:
  - users: 7
  - kitchens: 2
  - meals: 5
  - customers: 2
  - drivers: 2
  - specials: 2
  - orders: 2
  - deliveryTracking: 2
  - failures: 0
- `npm run lint` passed.
