// Centralized Firebase config for the mobile app.
// Source: your existing Firebase Android configuration (google-services.json) and web project values.
//
// NOTE: google-services.json provides apiKey + project identifiers, but not authDomain/appId.
// If authDomain/appId are missing, use the values from the web project's VITE_FIREBASE_* env.

export const firebaseConfig = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
};
