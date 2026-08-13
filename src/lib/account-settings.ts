import { useCallback, useEffect, useState } from "react";

/**
 * Device-local account preferences, persisted to localStorage and keyed by user
 * id. Identity fields start empty here — the signed-in user's real name, email
 * and phone come from their Supabase profile, and this store only holds a local
 * override once they edit one.
 */
export interface AccountSettings {
  fullName: string;
  email: string;
  phone: string;
  language: string;
  currency: string;
  city: string;
  state: string;
  country: string;
  plan: "free" | "plus";
  notifications: {
    maintenance: boolean;
    bookings: boolean;
    documents: boolean;
    news: boolean;
  };
  privacy: {
    shareHistory: boolean;
    analytics: boolean;
    marketing: boolean;
  };
  security: {
    twoFactor: boolean;
  };
}

export const defaultSettings: AccountSettings = {
  fullName: "",
  email: "",
  phone: "",
  language: "en-NG",
  currency: "NGN",
  city: "",
  state: "",
  country: "",
  plan: "free",
  notifications: { maintenance: true, bookings: true, documents: true, news: false },
  privacy: { shareHistory: true, analytics: true, marketing: false },
  security: { twoFactor: false },
};

/**
 * Namespaced per user. A single shared key would show whoever signs in next on
 * this device the previous account's name, email and phone.
 */
const keyFor = (userId: string | null | undefined) =>
  userId ? `autocare.settings.v1:${userId}` : null;

export const languages = [
  { value: "en-NG", label: "English (Nigeria)" },
  { value: "en-GB", label: "English (UK)" },
  { value: "fr-FR", label: "Français" },
  { value: "ha-NG", label: "Hausa" },
  { value: "yo-NG", label: "Yorùbá" },
];

export const currencies = [
  { value: "NGN", label: "NGN — Nigerian Naira (₦)" },
  { value: "USD", label: "USD — US Dollar ($)" },
  { value: "GBP", label: "GBP — Pound Sterling (£)" },
  { value: "EUR", label: "EUR — Euro (€)" },
];

export function useAccountSettings(userId: string | null | undefined) {
  const [settings, setSettings] = useState<AccountSettings>(defaultSettings);
  const [loaded, setLoaded] = useState(false);

  // Re-reads whenever the signed-in user changes, so switching accounts never
  // leaves the previous user's preferences on screen.
  useEffect(() => {
    const key = keyFor(userId);
    setSettings(defaultSettings);
    setLoaded(false);
    if (!key) {
      setLoaded(true);
      return;
    }
    try {
      const raw = localStorage.getItem(key);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<AccountSettings>;
        setSettings({
          ...defaultSettings,
          ...parsed,
          notifications: { ...defaultSettings.notifications, ...parsed.notifications },
          privacy: { ...defaultSettings.privacy, ...parsed.privacy },
          security: { ...defaultSettings.security, ...parsed.security },
        });
      }
    } catch {
      /* ignore corrupt storage */
    }
    setLoaded(true);
  }, [userId]);

  const save = useCallback(
    (next: AccountSettings) => {
      setSettings(next);
      const key = keyFor(userId);
      if (!key) return;
      try {
        localStorage.setItem(key, JSON.stringify(next));
      } catch {
        /* storage unavailable */
      }
    },
    [userId],
  );

  return { settings, save, loaded };
}

export const emailValid = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim());
export const phoneValid = (v: string) => v.trim().length === 0 || /^[+\d][\d\s-]{6,}$/.test(v.trim());
