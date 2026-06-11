You are acting as a Senior React Native Expo Architect, Firebase Engineer, Firestore Security Engineer, UX Engineer, Form Design Specialist, and Quality Assurance Auditor.

The application is largely functional, but there are several critical workflow, Firestore, role-based access, and user interface issues that must be investigated and repaired.

Before making any changes:

* Analyze the entire codebase.
* Trace imports and dependencies.
* Inspect Firestore collections.
* Inspect Firestore security rules.
* Inspect role-based queries.
* Inspect dashboard loading logic.
* Inspect form validation logic.
* Inspect keyboard handling.
* Inspect order loading logic.

Do not assume a problem exists in a single file.

Generate an audit report before implementing fixes.

---

## PHASE 1 - MEAL CREATION FORM IMPROVEMENTS

Current issue:

The meal creation form is difficult to use.

Food classifications and attributes are not structured correctly.

Examples:

Traditional
Curry
Vegetarian
Dairy
Spicy
Chili

should not behave as a single-choice field.

---

## REQUIRED FIX

Convert meal attributes into structured selection controls.

Support:

* Multiple selections
* Tags
* Categories
* Dietary indicators

Examples:

A meal may be:

Traditional
AND
Contains Dairy
AND
Contains Chili

at the same time.

kitchen partners must be able to select multiple applicable options.

Audit:

* Current form structure
* Validation rules
* Firestore storage format

Ensure selections save correctly.

---

## PHASE 2 - DESCRIPTION FIELD KEYBOARD ISSUE

Current issue:

When entering a meal description:

The keyboard opens.

The description field becomes hidden behind the keyboard.

The user cannot see what they are typing.

---

## REQUIRED FIX

Audit:

* Scroll containers
* Safe areas
* Keyboard handling
* Form layout

Ensure:

* The description field scrolls into view automatically.
* The form remains visible while typing.
* Users can comfortably enter long descriptions.
* No form element becomes inaccessible behind the keyboard.

Verify behavior on:

Android
iOS

---

## PHASE 3 - MEAL SAVE FAILURE

Current error:

Could not save meal.

Unknown API key.

---

## REQUIRED INVESTIGATION

Determine exactly why this occurs.

Audit:

* Firebase configuration
* Environment variables
* API key loading
* Firestore initialization
* Authentication state
* Kitchen partner permissions

Verify:

* Firebase config is loaded correctly.
* Mobile app uses correct Firebase project.
* API keys are available in production and development.
* Firestore writes are reaching the correct project.

Generate root cause.

Do not implement temporary workarounds.

Identify the actual source of the error.

---

## PHASE 4 - CHECKOUT FAILURE

Current error:

Checkout failed.

Missing or insufficient permissions.

---

## REQUIRED INVESTIGATION

Audit:

* Firestore security rules
* Authentication state
* Order creation permissions
* Cart ownership
* User ownership
* Kitchen ownership

Determine:

Exactly which rule is blocking checkout.

Verify:

* Authenticated customers can create orders.
* Orders are written successfully.
* Order ownership fields are populated correctly.

Generate root cause analysis.

---

## PHASE 5 - KITCHEN DASHBOARD DATA DISAPPEARING

Current issue:

When a kitchen partner logs in:

Meals appear briefly.

Orders appear briefly.

Then both disappear.

Admin does not experience this issue.

---

## REQUIRED INVESTIGATION

Audit:

* Role filtering
* Firestore queries
* Snapshot listeners
* State updates
* Dashboard filtering logic
* Ownership checks

Determine why data initially loads and then vanishes.

Possible causes include:

* Query mismatch
* Ownership mismatch
* State overwrite
* Failed permissions
* Listener conflicts

Generate root cause.

---

## PHASE 6 - DRIVER DELIVERY MANAGEMENT

Current issue:

Drivers cannot properly manage delivery progress.

---

## REQUIRED FIX

Verify drivers can update delivery status.

Recommended statuses:

Assigned
Accepted
Picked Up
Out For Delivery
Delivered

Ensure:

* Status updates are written to Firestore.
* Customer sees updates.
* Kitchen partner sees updates.
* Admin sees updates.

Verify permissions for each role.

---

## PHASE 7 - ORDER DETAILS SCREEN

Current issue:

Opening an order shows:

"Loading order items"

but actual items never appear.

---

## REQUIRED INVESTIGATION

Audit:

* Order document structure
* Item storage format
* Firestore reads
* Data mapping
* Loading state handling

Determine:

Whether order items are missing.

Whether items are stored incorrectly.

Whether the UI is reading the wrong path.

Whether Firestore returns empty data.

---

## REQUIRED FIX

Order details page must display:

* Meal names
* Quantities
* Prices
* Totals
* Kitchen information
* Customer information where appropriate

Loading state should disappear when data is available.

Provide proper error messages if data is missing.

---

## PHASE 8 - FIREBASE HEALTH CHECK

Perform a complete Firebase audit.

Verify:

* Authentication
* Firestore
* Security rules
* Collections
* Queries
* Document ownership
* Environment variables
* API configuration

Identify:

* Missing permissions
* Invalid API configuration
* Broken writes
* Broken reads
* Incorrect collection references

---

## PHASE 9 - SCROLLING AND LAYOUT BOUNDARY ISSUES

Current issue:

Certain screens can be scrolled too far upward.

Content moves underneath or over the notification/status strip area.

The application appears to ignore proper screen boundaries.

This creates a poor user experience and makes the interface feel unfinished.

---

## REQUIRED INVESTIGATION

Audit:

* Safe area handling
* ScrollView configuration
* FlatList configuration
* Screen containers
* Header layouts
* Status bar handling
* Notification strip handling
* Content padding
* Content inset settings

Determine why content is able to scroll into protected areas of the screen.

Identify whether the issue is:

* Missing SafeAreaView
* Incorrect content container sizing
* Negative margins
* Incorrect padding
* Scroll configuration issues
* Layout calculation issues

---

## REQUIRED FIX

Ensure:

* Content never scrolls over the notification strip.
* Content never disappears behind the status bar.
* Content respects device safe areas.
* Headers remain visually separated from scrolling content.
* Scroll boundaries stop at the correct positions.
* All screens maintain consistent spacing.

Verify behavior on:

* Android
* iOS
* Small screens
* Large screens

The application should feel polished and professionally constrained within its layout boundaries.

---

## PHASE 10 - PASSWORD VISIBILITY TOGGLE

Current issue:

Password fields currently do not provide a way for users to view what they have typed.

This makes it difficult for users to verify their password when logging in or creating an account.

---

## REQUIRED FIX

Add a simple password visibility toggle to all password input fields.

The toggle should appear as a small eye icon positioned inside or at the end of the password field.

Behavior:

* Password is hidden by default.
* Pressing the eye icon reveals the password.
* Pressing the eye icon again hides the password.
* The password value must remain unchanged.
* The user should not lose focus from the input field.
* The cursor position should remain intact.

Apply this to:

* Login password field
* Registration password field
* Confirm password field
* Password reset fields
* Any other password-related inputs

---

## DESIGN REQUIREMENTS

Ensure:

* The eye icon is clearly visible in both light mode and dark mode.
* The icon aligns properly with the password input.
* The icon does not overlap typed text.
* The icon remains accessible while the keyboard is open.
* The interaction feels instant and responsive.

The objective is simply to allow users to quickly view and hide their password while typing, following the standard behavior used in modern mobile applications.



## FINAL DELIVERABLE

Before implementing fixes:

Generate an audit report containing:

* Root cause
* Affected files
* Firestore collections involved
* Security rule issues
* Risk level

After implementation:

Provide verification that:

* Meal creation works.
* Multi-select meal attributes work.
* Description field remains visible above keyboard.
* Meal saving works.
* Checkout succeeds.
* Kitchen dashboard retains data.
* Drivers can update delivery status.
* Order details load correctly.
* Firestore writes succeed.
* Firestore reads succeed.
* Permissions are correctly configured.
* No existing functionality is broken.
* Password toggle functionality
* screen scroll has been properly fixed
