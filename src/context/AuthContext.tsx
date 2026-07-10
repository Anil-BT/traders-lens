"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  GoogleAuthProvider,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut as firebaseSignOut,
  updateProfile,
  type User,
} from "firebase/auth";
import { getFirebaseAuth, isFirebaseConfigured } from "@/lib/firebase";

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  configured: boolean;
  /** Offline IndexedDB without account (only if allowed or Firebase off). */
  guestMode: boolean;
  enterGuestMode: () => void;
  exitGuestMode: () => void;
  signInEmail: (email: string, password: string) => Promise<void>;
  signUpEmail: (email: string, password: string, name?: string) => Promise<void>;
  signInGoogle: () => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const GUEST_KEY = "traders-lens-guest";

function allowLocalGuest(): boolean {
  if (!isFirebaseConfigured()) return true;
  return process.env.NEXT_PUBLIC_ALLOW_LOCAL_GUEST === "true";
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const configured = isFirebaseConfigured();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [guestMode, setGuestMode] = useState(false);

  useEffect(() => {
    if (!configured) {
      setGuestMode(true);
      setLoading(false);
      return;
    }

    const storedGuest =
      allowLocalGuest() && localStorage.getItem(GUEST_KEY) === "1";
    if (storedGuest) setGuestMode(true);

    const auth = getFirebaseAuth();
    const unsub = onAuthStateChanged(auth, (u) => {
      setUser(u);
      if (u) {
        setGuestMode(false);
        localStorage.removeItem(GUEST_KEY);
      }
      setLoading(false);
    });
    return () => unsub();
  }, [configured]);

  const enterGuestMode = useCallback(() => {
    if (!allowLocalGuest()) return;
    localStorage.setItem(GUEST_KEY, "1");
    setGuestMode(true);
  }, []);

  const exitGuestMode = useCallback(() => {
    localStorage.removeItem(GUEST_KEY);
    setGuestMode(false);
  }, []);

  const signInEmail = useCallback(async (email: string, password: string) => {
    const auth = getFirebaseAuth();
    await signInWithEmailAndPassword(auth, email, password);
  }, []);

  const signUpEmail = useCallback(
    async (email: string, password: string, name?: string) => {
      const auth = getFirebaseAuth();
      const cred = await createUserWithEmailAndPassword(auth, email, password);
      if (name?.trim()) {
        await updateProfile(cred.user, { displayName: name.trim() });
      }
    },
    []
  );

  const signInGoogle = useCallback(async () => {
    const auth = getFirebaseAuth();
    const provider = new GoogleAuthProvider();
    await signInWithPopup(auth, provider);
  }, []);

  const signOut = useCallback(async () => {
    localStorage.removeItem(GUEST_KEY);
    setGuestMode(false);
    if (configured) {
      await firebaseSignOut(getFirebaseAuth());
    }
  }, [configured]);

  const value = useMemo(
    () => ({
      user,
      loading,
      configured,
      guestMode,
      enterGuestMode,
      exitGuestMode,
      signInEmail,
      signUpEmail,
      signInGoogle,
      signOut,
    }),
    [
      user,
      loading,
      configured,
      guestMode,
      enterGuestMode,
      exitGuestMode,
      signInEmail,
      signUpEmail,
      signInGoogle,
      signOut,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}

export function useStorageMode(): "firestore" | "local" {
  const { user, guestMode, configured } = useAuth();
  if (configured && user) return "firestore";
  return "local";
}
