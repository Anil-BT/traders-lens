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

const GUEST_KEY = "traders-lens-guest";
const DISPLAY_NAME_KEY = "traders-lens-display-name";

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  configured: boolean;
  guestMode: boolean;
  /** Resolved display name (Firebase profile or local guest name). */
  displayName: string;
  enterGuestMode: () => void;
  exitGuestMode: () => void;
  signInEmail: (email: string, password: string) => Promise<void>;
  signUpEmail: (email: string, password: string, name?: string) => Promise<void>;
  signInGoogle: () => Promise<void>;
  signOut: () => Promise<void>;
  /** Update trader name (Firebase profile and/or local storage). */
  updateDisplayName: (name: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function allowLocalGuest(): boolean {
  if (!isFirebaseConfigured()) return true;
  return process.env.NEXT_PUBLIC_ALLOW_LOCAL_GUEST === "true";
}

function readLocalDisplayName(): string {
  if (typeof window === "undefined") return "";
  return localStorage.getItem(DISPLAY_NAME_KEY)?.trim() || "";
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const configured = isFirebaseConfigured();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [guestMode, setGuestMode] = useState(false);
  const [localName, setLocalName] = useState("");

  useEffect(() => {
    setLocalName(readLocalDisplayName());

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

  const displayName = useMemo(() => {
    if (user?.displayName?.trim()) return user.displayName.trim();
    if (localName.trim()) return localName.trim();
    if (user?.email) return user.email.split("@")[0] || "Trader";
    return "Trader";
  }, [user, localName]);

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
        localStorage.setItem(DISPLAY_NAME_KEY, name.trim());
        setLocalName(name.trim());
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

  const updateDisplayName = useCallback(
    async (name: string) => {
      const trimmed = name.trim();
      if (!trimmed) throw new Error("Name cannot be empty");

      localStorage.setItem(DISPLAY_NAME_KEY, trimmed);
      setLocalName(trimmed);

      if (configured && user) {
        await updateProfile(user, { displayName: trimmed });
        // Force UI to pick up new displayName
        setUser({ ...user, displayName: trimmed } as User);
      }
    },
    [configured, user]
  );

  const value = useMemo(
    () => ({
      user,
      loading,
      configured,
      guestMode,
      displayName,
      enterGuestMode,
      exitGuestMode,
      signInEmail,
      signUpEmail,
      signInGoogle,
      signOut,
      updateDisplayName,
    }),
    [
      user,
      loading,
      configured,
      guestMode,
      displayName,
      enterGuestMode,
      exitGuestMode,
      signInEmail,
      signUpEmail,
      signInGoogle,
      signOut,
      updateDisplayName,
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
