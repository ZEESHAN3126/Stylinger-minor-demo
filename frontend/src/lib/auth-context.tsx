import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { Session, User } from "@supabase/supabase-js";
import { supabase } from "./supabase";

// ─── Profile type ────────────────────────────────────────────────────────────

export interface Profile {
  id: string;
  email: string;
  first_name: string | null;
  last_name: string | null;
  /** Fixed at registration; the database rejects any change by the user (FR-012). */
  role: "customer" | "merchant" | "admin";
  full_name: string | null;
  phone: string | null;
  city: string | null;
  avatar: string | null;
  onboarding_completed: boolean;
  /** Set for operator-created administrators until the first password change (FR-177). */
  must_change_password: boolean;
  preferences: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

// ─── Context shape ────────────────────────────────────────────────────────────

interface AuthContextValue {
  /** Current Supabase session (null = unauthenticated) */
  session: Session | null;
  /** Current authenticated user (null = unauthenticated) */
  user: User | null;
  /** Profile row from the public.profiles table */
  profile: Profile | null;
  /** True while the initial session check is in progress */
  loading: boolean;
  /**
   * True while fetchProfile is in-flight.
   * Guards must wait for BOTH loading and profileLoading to be false
   * before making redirect decisions — avoids the race condition where
   * session is truthy but profile hasn't been fetched yet.
   */
  profileLoading: boolean;
  /** Re-fetch the profile row (e.g. after an onboarding update) */
  refreshProfile: () => Promise<void>;
  /** Sign out the current user */
  signOut: () => Promise<void>;
}

// ─── Context ──────────────────────────────────────────────────────────────────

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

// ─── Provider ─────────────────────────────────────────────────────────────────

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  // Separate flag for profile-fetch in-flight. Starts true because we
  // don't know the profile yet. Set to false once fetchProfile resolves
  // or once we confirm there is no session (nothing to fetch).
  const [profileLoading, setProfileLoading] = useState(true);

  // Fetch the profile row for the currently authenticated user.
  // Sets profileLoading=true at start and false when done so that
  // guards never make routing decisions on a stale null profile.
  async function fetchProfile(userId: string): Promise<void> {
    setProfileLoading(true);
    try {
      const { data, error } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", userId)
        .maybeSingle();

      if (error || !data) {
        setProfile(null);
        return;
      }

      setProfile(data as Profile);
    } catch (e) {
      console.warn("Failed to fetch user profile:", e);
      setProfile(null);
    } finally {
      setProfileLoading(false);
    }
  }

  // Expose a public refreshProfile so components (like onboarding steps)
  // can pull fresh data after writing to the DB.
  async function refreshProfile(): Promise<void> {
    if (user) {
      await fetchProfile(user.id);
    }
  }

  // Sign out and clear local state.
  async function signOut(): Promise<void> {
    try {
      await supabase.auth.signOut();
    } catch (e) {
      console.warn("Error signing out:", e);
    } finally {
      setSession(null);
      setUser(null);
      setProfile(null);
    }
  }

  // FR-151: end the session after 30 minutes without user activity (requests are user-driven here).
  useEffect(() => {
    if (!session || typeof window === "undefined") return;
    const IDLE_MS = 30 * 60 * 1000;
    let timer = window.setTimeout(expire, IDLE_MS);
    function expire() {
      void signOut().then(() => {
        window.location.assign("/login?reason=idle");
      });
    }
    function activity() {
      window.clearTimeout(timer);
      timer = window.setTimeout(expire, IDLE_MS);
    }
    const events = ["pointerdown", "keydown", "scroll", "visibilitychange"] as const;
    events.forEach((e) => window.addEventListener(e, activity, { passive: true }));
    return () => {
      window.clearTimeout(timer);
      events.forEach((e) => window.removeEventListener(e, activity));
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session]);

  useEffect(() => {
    let mounted = true;

    // 1. Bootstrap: get current session.
    async function initAuth() {
      try {
        const { data, error } = await supabase.auth.getSession();
        if (!mounted) return;

        if (error) {
          console.warn("Error fetching session:", error.message);
          setSession(null);
          setUser(null);
          setProfile(null);
          setLoading(false);
          return;
        }

        const s = data.session;
        setSession(s);
        setUser(s?.user ?? null);

        if (s?.user) {
          await fetchProfile(s.user.id); // fetchProfile manages profileLoading
        } else {
          setProfile(null);
          setProfileLoading(false); // no session → no profile to load
        }
      } catch (e) {
        console.warn("Failed to initialize auth session:", e);
        if (mounted) {
          setSession(null);
          setUser(null);
          setProfile(null);
        }
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    }

    initAuth();

    // 2. Subscribe to future auth state changes (login, logout, token refresh).
    const { data: listener } = supabase.auth.onAuthStateChange(async (_event, s) => {
      if (!mounted) return;
      setSession(s);
      setUser(s?.user ?? null);
      if (s?.user) {
        await fetchProfile(s.user.id); // fetchProfile manages profileLoading
      } else {
        setProfile(null);
        setProfileLoading(false); // signed out → no profile to load
      }
    });

    return () => {
      mounted = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  return (
    <AuthContext.Provider
      value={{ session, user, profile, loading, profileLoading, refreshProfile, signOut }}
    >
      {children}
    </AuthContext.Provider>
  );
}

// ─── Hook ─────────────────────────────────────────────────────────────────────

/**
 * Access auth state from any component.
 * Must be used inside <AuthProvider>.
 */
export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return ctx;
}
