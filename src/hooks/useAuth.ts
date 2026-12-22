import { useState, useEffect } from 'react';
import {
  User,
  UserCredential,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult,
  GoogleAuthProvider,
  signOut,
  onAuthStateChanged,
} from 'firebase/auth';
import type { FirebaseError } from 'firebase/app';
import { auth } from '@/lib/firebase';

export function useAuth() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    if (!auth) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (!cancelled) setLoading(false);
      return;
    }

    // Complete any pending redirect sign-in if popup was blocked
    getRedirectResult(auth).catch((err) => {
      console.error('Redirect sign-in error:', err);
    });

    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (!cancelled) {
        setUser(user);
        setLoading(false);
      }
    });

    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, []);

  const signUp = async (email: string, password: string) => {
    if (!auth) throw new Error('Firebase not initialized');
    const result = await createUserWithEmailAndPassword(auth, email, password);
    return result.user;
  };

  const signIn = async (email: string, password: string) => {
    if (!auth) throw new Error('Firebase not initialized');
    const result = await signInWithEmailAndPassword(auth, email, password);
    return result.user;
  };

  const signInWithGoogle = async () => {
    if (!auth) throw new Error('Firebase not initialized');
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });

    const timeoutPromise = new Promise<never>((_, reject) => {
      setTimeout(() => reject(new Error('Google sign-in timed out. Please try again.')), 30000);
    });

    try {
      const result = await Promise.race([
        signInWithPopup(auth, provider),
        timeoutPromise,
      ]);
      return (result as UserCredential).user;
    } catch (err) {
      const code = (err as FirebaseError)?.code;
      if (code === 'auth/popup-blocked') {
        await signInWithRedirect(auth, provider);
        throw err;
      }
      throw err;
    }
  };

  const logOut = async () => {
    if (!auth) throw new Error('Firebase not initialized');
    await signOut(auth);
  };

  return {
    user,
    loading,
    signUp,
    signIn,
    signInWithGoogle,
    logOut,
  };
}
