import { useCallback, useEffect, useState } from "react";
import { user } from "@/lib/autocare-data";

/**
 * Local-only account settings. Persisted to localStorage so the Account and
 * Help & Support screens behave like real forms until Cloud accounts are on.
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
  fullName: user.name,
  email: user.email,
  phone: "+234 803 000 0000",
  language: "en-NG",
  currency: user.currency,
  city: "Lagos",
  state: "Lagos",
  country: "Nigeria",
  plan: "free",
  notifications: { maintenance: true, bookings: true, documents: true, news: false },
  privacy: { shareHistory: true, analytics: true, marketing: false },
  security: { twoFactor: false },
};

const KEY = "autocare.settings.v1";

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

export function useAccountSettings() {
  const [settings, setSettings] = useState<AccountSettings>(defaultSettings);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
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
  }, []);

  const save = useCallback((next: AccountSettings) => {
    setSettings(next);
    try {
      localStorage.setItem(KEY, JSON.stringify(next));
    } catch {
      /* storage unavailable */
    }
  }, []);

  return { settings, save, loaded };
}

export const emailValid = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim());
export const phoneValid = (v: string) => v.trim().length === 0 || /^[+\d][\d\s-]{6,}$/.test(v.trim());
