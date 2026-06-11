import * as Haptics from 'expo-haptics';
import { Alert } from 'react-native';

export async function hapticSuccess() {
  try {
    if (typeof Haptics?.impactAsync === 'function') {
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      return;
    }
  } catch {
    // ignore
  }
}

export async function hapticError() {
  try {
    if (typeof Haptics?.notificationAsync === 'function') {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      return;
    }
  } catch {
    // ignore
  }
}

export function alertSuccess(title, message) {
  Alert.alert(title, message);
}

export function alertError(title, message) {
  Alert.alert(title, message || 'Something went wrong. Please try again.');
}

export function getErrorMessage(error) {
  if (!error) return 'Something went wrong. Please try again.';
  if (typeof error === 'string') return error;
  if (typeof error?.message === 'string' && error.message.trim()) return error.message;
  if (typeof error?.error?.message === 'string' && error.error.message.trim()) return error.error.message;
  return 'Something went wrong. Please try again.';
}

