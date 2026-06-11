TODO

- [x] Inspect data/firebase-seed.json structure and counts
- [x] Identify 20% specials already present (special-1, special-6)
- [x] Identify top-referenced customers (customer-20, customer-14)
- [x] Identify top-referenced drivers (driver-8, driver-11)
- [x] Edit data/firebase-seed.json to trim to:
  - 2 kitchens
  - 5 meals
  - 2 customers (+1 admin)
  - 2 drivers
  - exactly 2 specials at 20% off
- [x] Validate referential integrity (no dangling ids) and final counts via node script

You are acting as a Senior Firebase Architect, React Native Expo Architect, Firestore Security Engineer, Backend Systems Engineer, QA Tester, and Product Workflow Designer.

Your task is NOT to add new features blindly.

Your task is to perform a complete end-to-end audit of the ordering workflow and ensure that every stage of the transaction process works correctly from start to finish.

Before making any changes, inspect the entire codebase, Firebase backend, Firestore collections, security rules, authentication system, user roles, dashboard logic, navigation structure, and order management logic.

Do not assume functionality exists.

Do not assume Firestore writes are working.

Verify every step.

---

## PRIMARY OBJECTIVE

The application must support a complete transaction lifecycle from customer order creation to final delivery confirmation.

The workflow should be:

1. User opens app.
2. User browses meals.
3. User logs in or creates account.
4. User places order.
5. Order is written successfully to Firestore.
6. Kitchen partner sees the order.
7. Admin sees the order.
8. Admin assigns a driver.
9. Assigned driver sees the order.
10. Driver accepts the order.
11. Driver updates order progress.
12. Customer sees live order status.
13. Driver marks order delivered.
14. Customer confirms receipt.
15. Transaction is completed.
16. Order moves into completed history.

The entire flow must be tested and verified.

---

## PHASE 1 - AUTHENTICATION AUDIT

Verify:

* Login flow
* Registration flow
* User persistence
* Session handling
* User profile loading

Confirm that user roles are loaded correctly.

Roles should include:

* Customer
* Kitchen Partner
* Driver
* Admin

Verify that each role receives the correct permissions and dashboard access.

---

## PHASE 2 - ORDER CREATION AUDIT

Inspect the entire checkout process.

Verify:

* Cart data
* User data
* Kitchen data
* Pricing calculations
* Delivery information

Ensure that placing an order actually creates a Firestore document.

Verify:

* Collection names
* Document IDs
* Ownership fields
* Timestamps
* Status fields

Identify any failed writes.

Identify any missing data.

---

## PHASE 3 - FIRESTORE WRITE VERIFICATION

Historically the application has experienced:

* Permission denied errors
* Failed writes
* User access issues

Perform a full Firestore audit.

Inspect:

* Security rules
* Authentication checks
* Collection permissions
* Document ownership checks

Verify every write operation involved in:

* Orders
* Users
* Kitchens
* Drivers
* Reviews
* Favorites
* Dashboards

Identify exactly which rules are blocking valid operations.

Identify any overly restrictive permissions.

Identify any overly permissive permissions.

Generate recommendations for production-safe rules.

---

## PHASE 4 - ORDER VISIBILITY AUDIT

Verify that every role sees the correct version of the order.

Customer:

Should see:

* Their order
* Order status
* Driver assignment
* Delivery progress

Kitchen Partner:

Should see:

* Orders for their kitchen
* Order details
* Order status

Admin:

Should see:

* All orders
* Driver assignment controls
* Order management controls

Driver:

Should see:

* Assigned orders only
* Delivery information
* Status update controls

Ensure role isolation works correctly.

No user should see data belonging to another user unless authorized.

---

## PHASE 5 - DRIVER ASSIGNMENT WORKFLOW

Inspect the assignment process.

Current objective:

Admin decides which driver receives the order.

Verify:

* Driver selection
* Driver assignment writes
* Driver notifications
* Driver order visibility

Ensure the assigned driver immediately receives access to the order.

Verify Firestore updates correctly.

---

## PHASE 6 - ORDER STATUS WORKFLOW

Implement and verify a complete status pipeline.

Recommended statuses:

Pending
Accepted
Preparing
Ready for Pickup
Assigned to Driver
Out for Delivery
Delivered
Confirmed by Customer
Completed

Verify each transition.

Verify each status update writes correctly to Firestore.

Verify every role sees updates in real time.

---

## PHASE 7 - CUSTOMER CONFIRMATION

After delivery:

Customer must be able to confirm receipt.

Verify:

* Confirmation button
* Firestore update
* Order completion logic

Once confirmed:

* Order moves to completed history
* Transaction marked complete
* Active order removed from active queue

---

## PHASE 8 - REAL-TIME SYNCHRONIZATION

Verify all order data updates in real time.

Changes made by:

Customer
Driver
Kitchen Partner
Admin

should immediately appear for authorized users.

Audit:

* Firestore listeners
* Snapshot subscriptions
* State updates
* Cache handling

Ensure no manual refresh is required.

---

## PHASE 9 - FAILURE TESTING

Test all failure scenarios.

Examples:

* Customer not logged in
* Missing delivery address
* Driver assignment failure
* Firestore permission denial
* Missing order document
* Network interruption
* Invalid role permissions

Ensure users receive clear feedback.

Avoid generic errors.

Provide meaningful explanations.

---

## PHASE 10 - END-TO-END SYSTEM VALIDATION

Perform a complete simulation:

Customer creates order.
Kitchen receives order.
Admin assigns driver.
Driver accepts order.
Driver updates delivery progress.
Customer receives order.
Customer confirms delivery.
Order enters completed history.

Verify every Firestore write.

Verify every Firestore read.

Verify every security rule.

Verify every dashboard.

Verify every role interaction.

---

## FINAL DELIVERABLE

Before making changes:

Generate a system audit report containing:

* Workflow gaps
* Missing Firestore writes
* Failed reads
* Permission issues
* Security rule issues
* Ownership issues
* Dashboard issues

After implementation:

Generate a completion report proving that the full order lifecycle works successfully from order placement to completed delivery.

The final system should behave like a production-ready food delivery platform with reliable Firestore integration, proper user permissions, correct role-based access, and a fully functioning transaction lifecycle.
