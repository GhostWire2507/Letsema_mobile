import Constants from 'expo-constants';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { arrayUnion, doc, setDoc, serverTimestamp } from 'firebase/firestore';

import { db } from './firebase';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export async function registerForPushNotificationsAsync(userId) {
  if (!userId || Platform.OS === 'web') return null;

  const existing = await Notifications.getPermissionsAsync();
  let finalStatus = existing.status;

  if (existing.status !== 'granted') {
    const requested = await Notifications.requestPermissionsAsync();
    finalStatus = requested.status;
  }

  if (finalStatus !== 'granted') return null;

  const projectId = Constants.expoConfig?.extra?.eas?.projectId || Constants.easConfig?.projectId;
  const token = await Notifications.getExpoPushTokenAsync(projectId ? { projectId } : undefined);
  const expoPushToken = token.data;

  if (db) {
    await setDoc(
      doc(db, 'users', userId),
      {
        expoPushToken,
        pushToken: expoPushToken,
        expoPushTokens: arrayUnion(expoPushToken),
        notificationsUpdatedAt: serverTimestamp(),
      },
      { merge: true }
    );
  }

  return expoPushToken;
}
