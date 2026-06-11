import AsyncStorage from '@react-native-async-storage/async-storage';
import { getApp, getApps, initializeApp } from 'firebase/app';
import { getReactNativePersistence, initializeAuth } from 'firebase/auth';
import { initializeFirestore } from 'firebase/firestore';

import { firebaseConfig } from './firebaseConfig';
import { isFirebaseConfigValid, firebaseConfigErrorMessage } from './utils/firebaseConfig';

const app = isFirebaseConfigValid ? (getApps().length ? getApp() : initializeApp(firebaseConfig)) : null;

const persistence = getReactNativePersistence(AsyncStorage);

// React Native: use initializeAuth + persistence (required in RN)
export const auth = app
  ? initializeAuth(app, {
      persistence,
    })
  : null;

export const db = app
  ? initializeFirestore(app, {
      experimentalAutoDetectLongPolling: true,
    })
  : null;

export const firebaseInitializationError = app ? null : firebaseConfigErrorMessage('initialize');
