# Letsema Mobile

Native Expo SDK 54 migration of the Letsema React web app.

## What Is Migrated

- Shared Firebase backend configuration.
- Email/password authentication.
- Expo Router navigation with customer tabs and protected role routes.
- Customer marketplace: Today, Browse, Kitchens, Specials, Favourites, Price Discovery, Cart, Orders, Addresses, Profile.
- Dynamic meal detail and kitchen profile screens.
- Cart persistence with Zustand and AsyncStorage.
- Firestore order creation and delivery tracking document creation.
- Seller dashboard, order controls, menu management, add-meal flow, and specials management.
- Driver delivery dashboard.
- Admin overview and kitchen partner status controls.
- Cloudinary mobile image uploads.
- Expo push-token registration helper.
- Letsema brand colors from the web Tailwind theme.

## Validation

```bash
npx expo install --check
npx expo lint
npx expo export --platform web
npx expo start --clear --port 8099
```

All of the above were run successfully during migration.

## Notes

This app intentionally does not copy web-only libraries such as React Router, Vite, Headless UI, Framer Motion, or DOM APIs. Screens are rebuilt as native React Native surfaces while preserving the Firebase data model and core business workflows.
