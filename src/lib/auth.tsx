import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { Session, User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";

export interface Profile {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  avatar_url: string | null;
  onboarded: boolean;
  created_at: string;
}

interface AuthContextValue {
  loading: boolean;
  session: Session | null;
  user: User | null;
  profile: Profile | null;
  refreshProfile: () => Promise<void>;
  updateProfile: (patch: Partial<Omit<Profile, "id" | "created_at">>) => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

/** Friendly copy for the auth errors users actually hit. */
export function authErrorMessage(message?: string | null): string {
  const m = (message ?? "").toLowerCase();
  if (import.meta.env.DEV && message) console.error("[auth] Supabase error:", message);
  if (m.includes("invalid login credentials"))
    return "We couldn't sign you in with those details. Please check your email and password.";
  if (m.includes("email not confirmed"))
    return "Please verify your email address before signing in.";
  if (m.includes("already registered") || m.includes("already been registered") || m.includes("user already exists"))
    return "An account with this email already exists. Please sign in instead.";
  if (m.includes("known to be weak") || m.includes("pwned") || m.includes("easy to guess"))
    return "That password has appeared in a known data breach. Please choose a different, unique password.";
  if (m.includes("password should be at least") || (m.includes("password") && m.includes("6")))
    return "Please choose a password with at least 8 characters.";
  if (m.includes("weak password") || m.includes("password is too weak"))
    return "That password is too weak. Mix upper and lower case letters, numbers and symbols.";
  if (m.includes("invalid email") || m.includes("email address") && m.includes("invalid"))
    return "Please enter a valid email address.";
  if (m.includes("signups not allowed") || m.includes("signup is disabled"))
    return "New sign-ups are currently disabled. Please contact AutoCare support.";
  if (m.includes("rate limit") || m.includes("too many") || m.includes("for security purposes"))
    return "Too many attempts. Please wait a moment and try again.";
  if (m.includes("network") || m.includes("fetch") || m.includes("failed to fetch"))
    return "We couldn't reach AutoCare. Please check your connection and try again.";
  return "Something went wrong. Please try again.";
}


export const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function passwordStrength(pw: string): { score: number; label: string } {
  let score = 0;
  if (pw.length >= 8) score++;
  if (pw.length >= 12) score++;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score++;
  if (/\d/.test(pw)) score++;
  if (/[^A-Za-z0-9]/.test(pw)) score++;
  const label = score <= 2 ? "Weak" : score === 3 ? "Fair" : score === 4 ? "Good" : "Strong";
  return { score, label };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);

  const loadProfile = useCallback(async (userId: string) => {
    const { data } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", userId)
      .maybeSingle();
    setProfile((data as Profile | null) ?? null);
  }, []);

  useEffect(() => {
    let active = true;

    const { data: sub } = supabase.auth.onAuthStateChange((_event, next) => {
      if (!active) return;
      setSession(next);
      if (!next?.user) setProfile(null);
    });

    void supabase.auth.getSession().then(({ data }) => {
      if (!active) return;
      setSession(data.session);
      setLoading(false);
    });

    return () => {
      active = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  const userId = session?.user?.id ?? null;

  useEffect(() => {
    if (!userId) return;
    void loadProfile(userId);
  }, [userId, loadProfile]);

  const value = useMemo<AuthContextValue>(
    () => ({
      loading,
      session,
      user: session?.user ?? null,
      profile,
      refreshProfile: async () => {
        if (userId) await loadProfile(userId);
      },
      updateProfile: async (patch) => {
        if (!userId) throw new Error("Not signed in");
        const { error } = await supabase
          .from("profiles")
          .upsert({ id: userId, ...patch })
          .eq("id", userId);
        if (error) throw error;
        await loadProfile(userId);
      },
      signOut: async () => {
        await supabase.auth.signOut();
        setProfile(null);
      },
    }),
    [loading, session, profile, userId, loadProfile],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}

export function displayName(profile: Profile | null, user: User | null): string {
  const name = [profile?.first_name, profile?.last_name].filter(Boolean).join(" ").trim();
  if (name) return name;
  const meta = user?.user_metadata as { full_name?: string; name?: string } | undefined;
  return meta?.full_name || meta?.name || user?.email?.split("@")[0] || "AutoCare driver";
}

export function initialsOf(name: string): string {
  return (
    name
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((n) => n[0]?.toUpperCase() ?? "")
      .join("") || "AC"
  );
}
