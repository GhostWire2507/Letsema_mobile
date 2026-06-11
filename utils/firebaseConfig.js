import { firebaseConfig } from '../firebaseConfig';

const requiredConfig = {
  EXPO_PUBLIC_FIREBASE_API_KEY: firebaseConfig.apiKey,
  EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN: firebaseConfig.authDomain,
  EXPO_PUBLIC_FIREBASE_PROJECT_ID: firebaseConfig.projectId,
  EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET: firebaseConfig.storageBucket,
  EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID: firebaseConfig.messagingSenderId,
  EXPO_PUBLIC_FIREBASE_APP_ID: firebaseConfig.appId,
};

export const firebaseConfigMissingKeys = Object.entries(requiredConfig)
  .filter(([, value]) => !value || String(value).trim().length === 0)
  .map(([key]) => key);

export const isFirebaseConfigValid = firebaseConfigMissingKeys.length === 0;

export function firebaseConfigErrorMessage(action = 'use Firebase') {
  return `Firebase cannot ${action}: missing ${firebaseConfigMissingKeys.join(', ')}. Check the Expo environment variables for this project.`;
}

