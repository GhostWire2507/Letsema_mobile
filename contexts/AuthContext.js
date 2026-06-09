import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
} from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';

import { auth, db } from '../firebase';
import { clearCachedAuthUser, loadCachedAuthUser, saveCachedAuthUser } from '../authSessionStore';
import { mapBackendUserToUser, UserRole } from '../types';
import { firebaseConfigMissingKeys } from '../utils/firebaseConfig';
import { registerForPushNotificationsAsync } from '../notifications';

const AuthContext = createContext(undefined);

function isFirebaseConfigured() {
  return firebaseConfigMissingKeys.length === 0;
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!auth || !db || !isFirebaseConfigured()) {
      setIsLoading(false);
      return;
    }

    return onAuthStateChanged(auth, async (firebaseUser) => {
      setIsLoading(true);
      try {
        if (!firebaseUser) {
          setUser(null);
          await clearCachedAuthUser();
          return;
        }

        let profile = {};
        const cachedUser = await loadCachedAuthUser(firebaseUser.uid);
        try {
          const profileRef = doc(db, 'users', firebaseUser.uid);
          const profileSnapshot = await getDoc(profileRef);
          if (profileSnapshot.exists()) {
            profile = profileSnapshot.data();
          } else {
            const newProfile = {
              name: firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'Letsema user',
              email: firebaseUser.email,
              avatar: firebaseUser.photoURL || '',
              role: UserRole.CUSTOMER,
              status: 'active',
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            };
            try {
              await setDoc(profileRef, newProfile, { merge: true });
            } catch (writeError) {
              console.warn('Could not create user profile in Firestore:', writeError);
            }
            profile = newProfile;
          }
        } catch (profileError) {
          console.warn('Could not load user profile from Firestore:', profileError);
          profile = cachedUser || {};
        }

        const mappedUser = mapBackendUserToUser({
            uid: firebaseUser.uid,
            displayName: firebaseUser.displayName,
            email: firebaseUser.email,
            photoURL: firebaseUser.photoURL,
            emailVerified: firebaseUser.emailVerified,
            ...profile,
          });
        setUser(mappedUser);
        await saveCachedAuthUser(mappedUser);
        registerForPushNotificationsAsync(mappedUser.id).catch((notificationError) => {
          console.warn('Could not register push notifications:', notificationError);
        });
      } catch (error) {
        console.error('Auth state error:', error);
        setUser(null);
      } finally {
        setIsLoading(false);
      }
    });
  }, []);

  const login = useCallback(async (email, password) => {
    setIsLoading(true);
    try {
      if (!isFirebaseConfigured() || !auth) {
        throw new Error(
          `Firebase is not configured${firebaseConfigMissingKeys.length ? ': missing ' + firebaseConfigMissingKeys.join(', ') : ''}`
        );
      }

      await signInWithEmailAndPassword(auth, email, password);
      return { success: true };
    } catch (error) {
      console.error('Login error:', error);
      return {
        success: false,
        error,
        code: error?.code,
        message: error?.message || 'Login failed',
      };
    } finally {
      setIsLoading(false);
    }
  }, []);

  const register = useCallback(async ({ name, email, password, role = UserRole.CUSTOMER }) => {
    setIsLoading(true);
    try {
      if (!isFirebaseConfigured() || !auth || !db) {
        throw new Error(
          `Firebase is not configured${firebaseConfigMissingKeys.length ? ': missing ' + firebaseConfigMissingKeys.join(', ') : ''}`
        );
      }

      const credential = await createUserWithEmailAndPassword(auth, email, password);
      await updateProfile(credential.user, { displayName: name });

      try {
        await sendEmailVerification(credential.user);
      } catch (verifyError) {
        console.warn('Could not send verification email:', verifyError);
      }

      try {
        await setDoc(
          doc(db, 'users', credential.user.uid),
          {
            name,
            email,
            role,
            status: role === 'kitchen_partner' ? 'pending' : 'active',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          },
          { merge: true }
        );
      } catch (profileError) {
        console.warn('Could not write user profile during registration:', profileError);
      }

      return { success: true };
    } catch (error) {
      console.error('Registration error:', error);
      return {
        success: false,
        error,
        code: error?.code,
        message: error?.message || 'Registration failed',
      };
    } finally {
      setIsLoading(false);
    }
  }, []);

  const loginWithGoogle = useCallback(async () => {
    // TODO: implement native Google sign-in for Expo (webview-based popup is not ideal in RN)
    return {
      success: false,
      error: new Error('Google sign-in not implemented for mobile yet'),
      code: 'not_implemented',
      message: 'Google sign-in not implemented for mobile yet',
    };
  }, []);

  const resetPassword = useCallback(async (email) => {
    if (!isFirebaseConfigured() || !auth) {
      throw new Error(
        `Firebase is not configured${firebaseConfigMissingKeys.length ? ': missing ' + firebaseConfigMissingKeys.join(', ') : ''}`
      );
    }
    await sendPasswordResetEmail(auth, email);
  }, []);

  const updateUser = useCallback(
    async (updates) => {
      if (!user) return;
      const updatedUser = { ...user, ...updates };
      setUser(updatedUser);
      await saveCachedAuthUser(updatedUser);

      if (auth && db) {
        // Firestore user doc id is the uid in our schema
        await updateDoc(doc(db, 'users', user.id || user.uid || ''), {
          ...(updates || {}),
          updatedAt: serverTimestamp(),
        });
      }

    },
    [user]
  );

  const logout = useCallback(async () => {
    if (auth) await signOut(auth);
    await clearCachedAuthUser();
    setUser(null);
  }, []);

  const value = useMemo(
    () => ({ user, isLoading, login, register, loginWithGoogle, resetPassword, logout, updateUser }),
    [user, isLoading, login, register, loginWithGoogle, resetPassword, logout, updateUser]
  );


  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
}

