import AsyncStorage from '@react-native-async-storage/async-storage';
import { getApp, getApps, initializeApp } from 'firebase/app';
import { getReactNativePersistence, initializeAuth } from 'firebase/auth';
import { initializeFirestore } from 'firebase/firestore';

import { firebaseConfig } from './firebaseConfig';

const app = getApps().length ? getApp() : initializeApp(firebaseConfig);

const persistence = getReactNativePersistence(AsyncStorage);

// React Native: use initializeAuth + persistence (required in RN)
export const auth = initializeAuth(app, {
  persistence,
});

export const db = initializeFirestore(app, {
  experimentalAutoDetectLongPolling: true,
});

