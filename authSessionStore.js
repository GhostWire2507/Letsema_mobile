import AsyncStorage from '@react-native-async-storage/async-storage';

const AUTH_SESSION_KEY = 'letsema.mobile.authSession.v1';
const PROFILE_TTL_MS = 7 * 24 * 60 * 60 * 1000;

export async function loadCachedAuthUser(uid) {
  try {
    const raw = await AsyncStorage.getItem(AUTH_SESSION_KEY);
    if (!raw) return null;

    const cached = JSON.parse(raw);
    if (!cached?.user || !cached.cachedAt) return null;
    if (Date.now() - cached.cachedAt > PROFILE_TTL_MS) {
      await AsyncStorage.removeItem(AUTH_SESSION_KEY);
      return null;
    }
    if (uid && cached.user.id !== uid && cached.user.uid !== uid) return null;

    return cached.user;
  } catch (error) {
    console.warn('Could not load cached auth profile:', error);
    return null;
  }
}

export async function saveCachedAuthUser(user) {
  if (!user?.id && !user?.uid) return;

  try {
    await AsyncStorage.setItem(
      AUTH_SESSION_KEY,
      JSON.stringify({
        cachedAt: Date.now(),
        user,
      })
    );
  } catch (error) {
    console.warn('Could not cache auth profile:', error);
  }
}

export async function clearCachedAuthUser() {
  try {
    await AsyncStorage.removeItem(AUTH_SESSION_KEY);
  } catch (error) {
    console.warn('Could not clear cached auth profile:', error);
  }
}
