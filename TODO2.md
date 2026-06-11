You are acting as a Senior React Native Expo Architect, Firebase Engineer, Firestore Data Architect, UI/UX Engineer, Animation Specialist, and Software Quality Auditor.

The application is largely functional, but several important systems still need to be completed and refined.

Before making any changes, perform a full codebase analysis and generate an implementation plan.

IMPORTANT:

Do not only inspect files that appear related to the issue.

The AI must perform a project-wide dependency and usage analysis before making changes.

Search the ENTIRE codebase for:

* Components
* Screens
* Hooks
* Services
* Context providers
* Firestore services
* Firebase collections
* Navigation structure
* Shared utilities
* State management
* Animations
* Reusable UI components

Do not assume functionality is isolated to a single file.

Trace imports and usage relationships before modifying anything.

---

## PHASE 1 - ORDER SYSTEM COMPLETION

The application contains:

* Users
* Kitchens
* Meals
* Cart functionality
* Authentication
* Role-based dashboards

However, the order lifecycle is not fully implemented.

The system already contains sufficient information to generate proper orders.

Audit:

* Cart structure
* Meal structure
* Kitchen structure
* User structure
* Existing Firestore collections
* Checkout flow
* Payment flow (if present)

Determine what information already exists and how it should be converted into orders.

---

## REQUIRED ORDER MODEL

When a customer checks out:

Create a Firestore order document containing:

Customer Information:

* User ID
* Customer name
* Contact details

Order Information:

* Order ID
* Timestamp
* Status
* Payment status

Items:

* Meals ordered
* Quantities
* Prices

Kitchen Information:

* Kitchen ID
* Kitchen name

Delivery Information:

* Delivery address
* Assigned driver
* Delivery status

Financial Information:

* Subtotal
* Delivery fee
* Total amount

---

## ORDER OWNERSHIP

Customer should see:

* Their own orders
* Current order status
* Order history

Kitchen partner should see:

* Orders for their kitchen only
* Pending orders
* Completed orders

Driver should see:

* Orders assigned to them

Admin should see:

* All orders

---

## ORDER STATUS WORKFLOW

Recommended statuses:

Pending
Accepted
Preparing
Ready for Pickup
Out for Delivery
Delivered
Cancelled

Ensure status updates propagate correctly throughout the app.

---

## PHASE 2 - FIRESTORE ORDER INTEGRATION

Orders must be stored in Firestore.

Verify:

* Collection names
* Document creation
* Ownership fields
* Queries
* Security rules

Ensure every role retrieves only the orders relevant to them.

Verify all Firestore reads and writes.

Prevent duplicate order creation.

Prevent orphaned orders.

---

## PHASE 3 - SCROLL ANIMATION AUDIT

Current issue:

Some animations continue all the way to the edge of the screen during scrolling.

This creates a poor visual experience.

The animation feels disconnected from the layout boundaries.

Audit:

* Reanimated animations
* Scroll listeners
* Shared values
* Interpolation ranges
* Entering animations
* Layout animations

Determine why elements continue animating beyond their intended visual boundaries.

---

## REQUIRED FIX

Animations must respect screen padding and layout constraints.

Food cards should:

* Animate within their container
* Never slide beyond the visible design margins
* Never touch screen edges unexpectedly
* Never clip into navigation areas

Recommended behavior:

* Fade
* Scale
* Small vertical movement

Avoid excessive translation values.

Avoid animations that make content appear detached from the layout.

---

## PHASE 4 - MOBILE UI POLISH

Review all scrolling interactions.

Verify:

* Card spacing
* Safe area handling
* Bottom navigation overlap
* Header overlap
* Screen padding consistency

Ensure all animations feel natural and premium.

The application should feel similar to a production food delivery application.

---

## PHASE 5 - CODEBASE ANALYSIS REQUIREMENTS

The AI currently does not fully parse the codebase before making changes.

This causes regressions and incorrect assumptions.

Before modifying any feature:

1. Build a dependency map.
2. Trace all imports.
3. Trace all exports.
4. Identify shared state.
5. Identify reused components.
6. Identify Firebase services involved.
7. Identify navigation dependencies.
8. Identify role-based dependencies.

Do not modify a file without understanding how it affects other parts of the application.

---

## CHANGE SAFETY REQUIREMENTS

Before implementing any change:

Generate a report containing:

* Files involved
* Dependencies affected
* Components affected
* Firestore collections affected
* Risk level

After implementation:

Generate a verification report confirming:

* Orders are created correctly
* Orders are saved to Firestore
* Customer orders display correctly
* Kitchen orders display correctly
* Driver orders display correctly
* Admin orders display correctly
* Scroll animations stay within layout boundaries
* No UI overflow occurs
* No navigation regressions occur
* No existing functionality is broken

---

## FINAL OBJECTIVE

The application should behave like a production-ready food delivery platform.

Orders must be fully functional and connected to Firestore.

Role-specific order views must work correctly.

Scroll animations must remain visually contained within the design.

All fixes must be implemented only after a full codebase analysis rather than assumptions based on individual files.
