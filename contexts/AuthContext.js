import {
    createUserWithEmailAndPassword,
    onAuthStateChanged,
    sendEmailVerification,
    sendPasswordResetEmail,
    signInWithEmailAndPassword,
    signOut,
    updateProfile,
} from 'firebase/auth';
import { collection, doc, getDoc, getDocs, limit, query, serverTimestamp, setDoc, updateDoc, where } from 'firebase/firestore';
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

import { clearCachedAuthUser, loadCachedAuthUser, saveCachedAuthUser } from '../authSessionStore';
import seedData from '../data/firebase-seed.json';
import { auth, db } from '../firebase';
import { mapBackendUserToUser, UserRole } from '../types';
import { firebaseConfigMissingKeys } from '../utils/firebaseConfig';

const USE_LOCAL_DATA = false;

const AuthContext = createContext(undefined);

const authErrorMessages = {
  'auth/email-already-in-use': 'That email is already registered. Try signing in instead.',
  'auth/invalid-email': 'That email address is not valid.',
  'auth/invalid-credential': 'Incorrect email or password. If you are a seeded user, please register first to set your password.',
  'auth/user-not-found': 'No account exists with that email.',
  'auth/wrong-password': 'Incorrect email or password.',
  'auth/weak-password': 'Password is too weak. Use at least 6 characters.',
  'auth/network-request-failed': 'Could not reach Firebase Auth. Check your connection, then confirm this Firebase project has Email/Password sign-in enabled and that the API key is valid for this app.',
};

function getAuthErrorMessage(error, fallback) {
  return authErrorMessages[error?.code] || error?.message || fallback;
}

function isFirebaseConfigured() {
  return firebaseConfigMissingKeys.length === 0;
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [activeCartOwnerId, setActiveCartOwnerId] = useState(null);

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
          setActiveCartOwnerId(null);
          await clearCachedAuthUser();
          return;
        }

        let profile = {};
        const cachedUser = await loadCachedAuthUser(firebaseUser.uid);
        try {
          const profileRef = doc(db, 'users', firebaseUser.uid);
          let profileSnapshot = await getDoc(profileRef);
          
          if (profileSnapshot.exists()) {
            profile = { id: profileSnapshot.id, ...profileSnapshot.data() };
          } else if (firebaseUser.email) {
            // Fallback: Check if a document exists with this email (common in seeded data)
            const emailProfileQuery = query(
              collection(db, 'users'), 
              where('email', '==', firebaseUser.email.toLowerCase()), 
              limit(1)
            );
            const emailProfileSnapshot = await getDocs(emailProfileQuery);
            
            if (!emailProfileSnapshot.empty) {
              const emailProfile = emailProfileSnapshot.docs[0];
              profile = { id: emailProfile.id, ...emailProfile.data() };
              // Optional: Link the existing profile to the new UID for future efficiency
              await setDoc(profileRef, { ...profile, updatedAt: serverTimestamp() }, { merge: true });
            } else {
              // New user registration flow
              const newProfile = {
                name: firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'Letsema user',
                email: firebaseUser.email.toLowerCase(),
                avatar: firebaseUser.photoURL || '',
                phone: '', // Support for TODO2.md contact details requirement
                role: UserRole.CUSTOMER,
                status: 'active',
                createdAt: serverTimestamp(),
                updatedAt: serverTimestamp(),
              };
              await setDoc(profileRef, newProfile, { merge: true });
              profile = { id: firebaseUser.uid, ...newProfile };
            }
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
        // Implementation of Phase 3 cart isolation requirement
        setActiveCartOwnerId(mappedUser.id || firebaseUser.uid);
        await saveCachedAuthUser(mappedUser);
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
      if (USE_LOCAL_DATA) {
        const normEmail = email.trim().toLowerCase();
        // Find user in any of the seed collections
        const allUsers = [...(seedData.users || []), ...(seedData.kitchens || []), ...(seedData.drivers || [])];
        const found = allUsers.find(u => u.email?.toLowerCase() === normEmail);

        if (found) {
          const mapped = mapBackendUserToUser(found);
          setUser(mapped);
          setActiveCartOwnerId(mapped.id || mapped.uid);
          await saveCachedAuthUser(mapped);
          return { success: true };
        }
        return {
          success: false,
          message: 'User not found in local demo data.',
        };
      }

      if (!isFirebaseConfigured() || !auth) {
        throw new Error(
          `Firebase is not configured${firebaseConfigMissingKeys.length ? ': missing ' + firebaseConfigMissingKeys.join(', ') : ''}`
        );
      }

      if (!email?.trim() || !password) {
        return {
          success: false,
          message: 'Please enter both email and password.',
        };
      }

      const normEmail = email.trim().toLowerCase();
      await signInWithEmailAndPassword(auth, normEmail, password);
      return { success: true };
    } catch (error) {
      console.warn('Login failed:', error?.code || error?.message || error);

      return {
        success: false,
        error,
        code: error?.code,
        message: getAuthErrorMessage(error, 'Login failed'),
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

      const normalizedEmail = email.trim().toLowerCase();
      const credential = await createUserWithEmailAndPassword(auth, normalizedEmail, password);
      
      await updateProfile(credential.user, { displayName: name });

      // Check if a profile already exists for this email (e.g. from seed data)
      let existingProfile = null;
      try {
        const q = query(collection(db, 'users'), where('email', '==', normalizedEmail), limit(1));
        const snap = await getDocs(q);
        if (!snap.empty) {
          existingProfile = snap.docs[0].data();
        }
      } catch (e) {
        console.warn('Could not check for existing profile during registration:', e);
      }

      try {
        await sendEmailVerification(credential.user);
      } catch (verifyError) {
        console.warn('Could not send verification email:', verifyError);
      }

      // If we found an existing profile (seed data), preserve its role and status
      try {
        const finalRole = existingProfile?.role || role;
        const finalStatus = existingProfile?.status || (role === 'kitchen_partner' ? 'pending' : 'active');

        await setDoc(
          doc(db, 'users', credential.user.uid),
          {
            ...existingProfile,
            name: name || existingProfile?.name,
            email: normalizedEmail,
            role: finalRole,
            status: finalStatus,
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
        message: getAuthErrorMessage(error, 'Registration failed'),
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
    () => ({ user, activeCartOwnerId, isLoading, login, register, loginWithGoogle, resetPassword, logout, updateUser }),
    [user, activeCartOwnerId, isLoading, login, register, loginWithGoogle, resetPassword, logout, updateUser]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}