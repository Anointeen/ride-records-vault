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
  state: string;
  city: string;
  avatar_url: string | null;
  onboarded: boolean;
  created_at: string;
}

interface AuthContextValue {
  loading: boolean;
  /** True while the signed-in user's profile row is being fetched. */
  profileLoading: boolean;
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
  if (
    m.includes("already registered") ||
    m.includes("already been registered") ||
    m.includes("user already exists")
  )
    return "An account with this email already exists. Please sign in instead.";
  if (m.includes("known to be weak") || m.includes("pwned") || m.includes("easy to guess"))
    return "That password has appeared in a known data breach. Please choose a different, unique password.";
  if (m.includes("password should be at least") || (m.includes("password") && m.includes("6")))
    return "Please choose a password with at least 8 characters.";
  if (m.includes("weak password") || m.includes("password is too weak"))
    return "That password is too weak. Mix upper and lower case letters, numbers and symbols.";
  if (m.includes("invalid email") || (m.includes("email address") && m.includes("invalid")))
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
  const [profileLoading, setProfileLoading] = useState(false);

  const loadProfile = useCallback(async (userId: string) => {
    setProfileLoading(true);
    try {
      const { data, error } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", userId)
        .maybeSingle();
      if (error) throw error;
      if (data) {
        setProfile(data as Profile);
        return;
      }

      // No row. Every new signup gets one from the on_auth_user_created
      // trigger, so this is an account the trigger never covered. Create it
      // here through the "Users can create their own profile" policy, seeded
      // from the same auth metadata the trigger would have used.
      const { data: authData, error: authError } = await supabase.auth.getUser();
      if (authError) throw authError;
      const authUser = authData.user;
      if (!authUser || authUser.id !== userId) {
        setProfile(null);
        return;
      }

      // ON CONFLICT DO NOTHING: a no-op if another tab won the race, and it can
      // never overwrite an existing row.
      const { error: createError } = await supabase
        .from("profiles")
        .upsert(profileSeed(authUser), { onConflict: "id", ignoreDuplicates: true });
      if (createError) throw createError;

      const { data: created, error: reloadError } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", userId)
        .maybeSingle();
      if (reloadError) throw reloadError;
      setProfile((created as Profile | null) ?? null);
    } catch (err) {
      // Never swallowed: a missing profile is the difference between the app
      // knowing who you are and falling back to your email address.
      console.error("[AutoCare] profile load failed", err);
      setProfile(null);
    } finally {
      setProfileLoading(false);
    }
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
      profileLoading,
      session,
      user: session?.user ?? null,
      profile,
      refreshProfile: async () => {
        if (userId) await loadProfile(userId);
      },
      /**
       * Updates this user's row and reads it back, so callers can only report
       * success once Postgres has confirmed the write. RLS
       * (`USING auth.uid() = id`) is what actually scopes it; the explicit
       * filter keeps the statement narrow, and `.single()` surfaces a real
       * error when no row matched rather than silently succeeding.
       *
       * `email` is intentionally not written here — `auth.users.email` is the
       * address the user signs in with, and changing it requires Supabase's
       * verification flow.
       */
      updateProfile: async (patch) => {
        if (!userId) throw new Error("Not signed in");
        const { data, error } = await supabase
          .from("profiles")
          .update(patch)
          .eq("id", userId)
          .select()
          .maybeSingle();
        if (error) throw error;
        if (data) {
          setProfile(data as Profile);
          return;
        }

        // The update matched nothing, so this account still has no profile row.
        // Create it from the auth metadata with the edits already applied, so a
        // first save works rather than failing on a row that was never made.
        const { data: authData, error: authError } = await supabase.auth.getUser();
        if (authError) throw authError;
        const authUser = authData.user;
        if (!authUser || authUser.id !== userId) throw new Error("Not signed in");

        const { data: created, error: createError } = await supabase
          .from("profiles")
          .upsert({ ...profileSeed(authUser), ...patch }, { onConflict: "id" })
          .select()
          .single();
        if (createError) throw createError;
        setProfile(created as Profile);
      },
      signOut: async () => {
        await supabase.auth.signOut();
        setProfile(null);
      },
    }),
    [loading, profileLoading, session, profile, userId, loadProfile],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}

/** The name saved on the profile row, or "" when the user hasn't set one. */
export function profileName(profile: Profile | null): string {
  return [profile?.first_name, profile?.last_name].filter(Boolean).join(" ").trim();
}

type UserMetadata = {
  first_name?: string;
  last_name?: string;
  phone?: string;
  state?: string;
  city?: string;
  full_name?: string;
  name?: string;
};

/** The name a social provider supplied at sign-up, or "". */
function metadataName(user: User | null): string {
  const meta = user?.user_metadata as UserMetadata | undefined;
  return (meta?.full_name || meta?.name || "").trim();
}

/** The first name sign-up stores on the auth user, or "". */
function metadataFirstName(user: User | null): string {
  return ((user?.user_metadata as UserMetadata | undefined)?.first_name ?? "").trim();
}

const emailName = (user: User | null): string => user?.email?.split("@")[0]?.trim() ?? "";

/**
 * The columns a brand-new profile row starts from, read off the auth user.
 *
 * Mirrors what the `on_auth_user_created` trigger writes at signup — the same
 * metadata keys, and the same fallback of splitting a social provider's
 * full name — so a row created here is indistinguishable from a triggered one.
 */
export function profileSeed(user: User) {
  const meta = (user.user_metadata ?? {}) as UserMetadata;
  const full = (meta.full_name || meta.name || "").trim();
  const [firstOfFull = "", ...restOfFull] = full ? full.split(" ") : [];
  return {
    id: user.id,
    first_name: (meta.first_name ?? firstOfFull).trim(),
    last_name: (meta.last_name ?? restOfFull.join(" ")).trim(),
    email: user.email ?? "",
    phone: (meta.phone ?? "").trim(),
    state: (meta.state ?? "").trim(),
    city: (meta.city ?? "").trim(),
  };
}

export function displayName(profile: Profile | null, user: User | null): string {
  return profileName(profile) || metadataName(user) || emailName(user) || "AutoCare driver";
}

/**
 * First name for greetings, resolved from the signed-in user only, so a greeting
 * never shows a name belonging to anyone else and still reads naturally when the
 * account has no name on it yet.
 *
 * Order: the profile row first, because that is the editable canonical source —
 * Account → Personal information writes there, and the greeting should follow an
 * edit. Sign-up also stores first_name on the auth user, which covers accounts
 * whose profile row was never filled in; without that step such a user was
 * greeted by their email local-part. Finally a full name's first word, then the
 * email local-part.
 */
export function greetingName(profile: Profile | null, user: User | null): string {
  return (
    profile?.first_name?.trim() ||
    metadataFirstName(user) ||
    metadataName(user).split(" ")[0] ||
    emailName(user) ||
    "there"
  );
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
