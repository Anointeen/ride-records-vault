import { useCallback, useEffect, useMemo, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { Check, ChevronRight, Loader2, ShieldCheck } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { Panel, StatTile } from "@/components/autocare/ui";
import { ThemeToggle } from "@/components/ThemeToggle";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Skeleton } from "@/components/ui/skeleton";
import {
  currencies,
  languages,
  phoneValid,
  useAccountSettings,
  type AccountSettings,
} from "@/lib/account-settings";
import { CitySelect, StateSelect } from "@/components/LocationSelects";
import { resolveLocationPrefill } from "@/lib/nigeria-locations";
import { useAutoCare } from "@/lib/autocare-store";
import { authErrorMessage, passwordStrength, useAuth } from "@/lib/auth";
import { supabase } from "@/integrations/supabase/client";

const sections = {
  personal: { title: "Personal information", blurb: "Your name and contact details." },
  security: { title: "Password & security", blurb: "Sign-in protection for your account." },
  notifications: { title: "Notifications", blurb: "Choose which reminders you receive." },
  appearance: { title: "Appearance", blurb: "Light, Dark or follow your device." },
  language: { title: "Language", blurb: "Language used across AutoCare." },
  currency: { title: "Currency", blurb: "Currency for fuel, expenses and quotes." },
  location: { title: "Location", blurb: "Used to find nearby workshops." },
  privacy: { title: "Privacy", blurb: "Control what is shared and analysed." },
  subscription: { title: "Subscription", blurb: "Your AutoCare plan." },
} as const;

type SectionKey = keyof typeof sections;

/** Personal-information draft, mirroring the writable `profiles` columns. */
interface Identity {
  first: string;
  last: string;
  phone: string;
}

export const Route = createFileRoute("/_authenticated/account/$section")({
  head: ({ params }) => {
    const meta = sections[params.section as SectionKey];
    const title = `${meta ? meta.title : "Account"} | AutoCare`;
    const description = meta
      ? `${meta.blurb} Manage this setting in your AutoCare account.`
      : "Manage your AutoCare account settings.";
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:type", content: "website" },
        { name: "twitter:card", content: "summary" },
        { name: "robots", content: "noindex" },
      ],
    };
  },
  component: AccountSection,
});

/** Sticky, always-reachable Save / Cancel bar (mobile-safe). */
function ActionBar({
  dirty,
  busy = false,
  onSave,
  onCancel,
}: {
  dirty: boolean;
  /** Blocks a second submit while a save is in flight. */
  busy?: boolean;
  onSave: () => void;
  onCancel: () => void;
}) {
  return (
    <div className="sticky bottom-20 z-10 -mx-4 mt-4 border-t border-border bg-background/95 px-4 py-3 backdrop-blur sm:-mx-6 sm:px-6 md:bottom-0">
      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Button
          variant="secondary"
          className="min-h-11 w-full sm:w-auto"
          onClick={onCancel}
          disabled={!dirty || busy}
        >
          Cancel
        </Button>
        <Button
          className="min-h-11 w-full sm:w-auto"
          onClick={onSave}
          disabled={!dirty || busy}
          aria-busy={busy}
        >
          {busy ? <Loader2 className="animate-spin" /> : <Check />}
          {busy ? "Saving…" : "Save changes"}
        </Button>
      </div>
    </div>
  );
}

function Field({
  id,
  label,
  hint,
  error,
  children,
}: {
  id: string;
  label: string;
  hint?: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="min-w-0 space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      {children}
      {error ? (
        <p id={`${id}-error`} role="alert" className="text-xs text-destructive">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="text-xs text-muted-foreground">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

function ToggleRow({
  id,
  label,
  description,
  checked,
  onChange,
  disabled = false,
}: {
  id: string;
  label: string;
  description: string;
  checked: boolean;
  onChange: (v: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <li className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3 py-3.5 first:pt-0 last:pb-0">
      <div className="min-w-0">
        <Label htmlFor={id} className="text-sm">
          {label}
        </Label>
        <p className="mt-0.5 text-xs text-muted-foreground">{description}</p>
      </div>
      <Switch
        id={id}
        checked={checked}
        onCheckedChange={onChange}
        disabled={disabled}
        aria-describedby={`${id}-desc`}
      />
      <span id={`${id}-desc`} className="sr-only">
        {description}
      </span>
    </li>
  );
}

function AccountSection() {
  const { section } = Route.useParams();
  const navigate = useNavigate();
  const meta = sections[section as SectionKey];
  const { profile, profileLoading, user: authUser, updateProfile } = useAuth();
  const { settings, save, loaded } = useAccountSettings(authUser?.id);
  const { vehicles } = useAutoCare();

  const [draft, setDraft] = useState<AccountSettings>(settings);

  useEffect(() => {
    setDraft(settings);
  }, [settings]);

  const dirty = useMemo(
    () => JSON.stringify(draft) !== JSON.stringify(settings),
    [draft, settings],
  );

  /* ---- personal information: backed by the Supabase profile, not storage ---- */

  const identityOf = useCallback(
    (): Identity => ({
      first: profile?.first_name ?? "",
      last: profile?.last_name ?? "",
      phone: profile?.phone ?? "",
    }),
    [profile],
  );

  const [identity, setIdentity] = useState<Identity>(identityOf);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  // Re-seed from the profile whenever it loads or changes underneath us.
  useEffect(() => {
    setIdentity(identityOf());
    setSaveError(null);
  }, [identityOf]);

  const identityErrors = {
    first: identity.first.trim().length < 2 ? "Enter your first name." : "",
    phone: phoneValid(identity.phone) ? "" : "Enter a valid phone number.",
  };
  const saved = identityOf();
  const identityDirty =
    identity.first !== saved.first ||
    identity.last !== saved.last ||
    identity.phone !== saved.phone;

  /** Saves to Supabase and only reports success once the write is confirmed. */
  const saveIdentity = async () => {
    if (saving) return;
    if (Object.values(identityErrors).some(Boolean)) {
      toast.error("Fix the highlighted fields before saving");
      return;
    }
    setSaving(true);
    setSaveError(null);
    try {
      await updateProfile({
        first_name: identity.first.trim(),
        last_name: identity.last.trim(),
        phone: identity.phone.trim(),
      });
      toast.success("Personal information saved");
    } catch (err) {
      // Always logged with the original Supabase error so a failure can be
      // diagnosed instead of being hidden behind friendly copy.
      console.error("[AutoCare] profile save failed", err);
      const message = err instanceof Error ? err.message : String(err);
      const friendly = "We couldn't save your details. Check your connection and try again.";
      setSaveError(import.meta.env.DEV ? `${friendly} (${message})` : friendly);
      toast.error(friendly);
    } finally {
      setSaving(false);
    }
  };

  /* ---- location: state/city live on the profile, country stays per-device ---- */

  // State and city moved to the database when sign-up started collecting them,
  // so this panel is now the backfill surface for accounts created before that.
  // Country is still a device preference and keeps its old storage.
  // What the form opens with. For accounts that predate the structured fields
  // this may be a prefill rescued from the old free-text values in this
  // browser's settings — offered, never written on its own.
  const locationOf = useCallback(
    () => resolveLocationPrefill(profile, settings),
    [profile, settings],
  );
  const [location, setLocation] = useState(locationOf);
  const [savingLocation, setSavingLocation] = useState(false);

  useEffect(() => {
    setLocation(locationOf());
  }, [locationOf]);

  // Dirtiness is measured against what is actually stored on the profile, not
  // against the prefill — otherwise a rescued value would open the form looking
  // clean and the Save button would be disabled on the very data it is offering.
  const savedLocation = { state: profile?.state ?? "", city: profile?.city ?? "" };
  const locationDirty =
    location.state !== savedLocation.state || location.city !== savedLocation.city;

  /** Saves the profile half, then the device half, and only reports once. */
  const saveLocation = async () => {
    if (savingLocation) return;
    setSavingLocation(true);
    try {
      if (locationDirty) await updateProfile({ state: location.state, city: location.city });
      if (dirty) commit();
      toast.success("Location saved");
    } catch (err) {
      console.error("[AutoCare] location save failed", err);
      toast.error("We couldn't save your location. Check your connection and try again.");
    } finally {
      setSavingLocation(false);
    }
  };

  /* ---- password: changed against Supabase auth, never only on this device ---- */

  const [pw, setPw] = useState({ current: "", next: "", confirm: "" });
  const [pwErrors, setPwErrors] = useState<{
    current?: string;
    next?: string;
    confirm?: string;
  }>({});
  const [changing, setChanging] = useState(false);

  /**
   * A password change affects the account everywhere, so nothing is reported to
   * the user until Supabase has accepted it.
   *
   * The current password is re-checked first: `updateUser` only needs a valid
   * session, so without this an unattended signed-in device could change the
   * account password, and the field the form already collects would be
   * decorative.
   */
  const changePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (changing) return;

    const errors: typeof pwErrors = {};
    if (!pw.current) errors.current = "Enter your current password.";
    if (pw.next.length < 8) errors.next = "Use at least 8 characters.";
    else if (passwordStrength(pw.next).score <= 2)
      errors.next = "That password is too weak. Mix upper and lower case, numbers or symbols.";
    else if (pw.next === pw.current)
      errors.next = "Choose a password different from your current one.";
    if (pw.confirm !== pw.next) errors.confirm = "The passwords do not match.";
    setPwErrors(errors);
    if (Object.keys(errors).length) return;

    const email = authUser?.email;
    if (!email) {
      toast.error("We couldn't confirm your account. Please sign in again.");
      return;
    }

    setChanging(true);
    try {
      const check = await supabase.auth.signInWithPassword({ email, password: pw.current });
      if (check.error) {
        // A wrong current password is a field problem, not an account problem;
        // anything else (rate limiting, network) keeps the shared friendly copy.
        if ((check.error.message ?? "").toLowerCase().includes("invalid login credentials")) {
          setPwErrors({ current: "That current password is not correct." });
        } else {
          toast.error(authErrorMessage(check.error.message));
        }
        return;
      }

      const { error } = await supabase.auth.updateUser({ password: pw.next });
      if (error) {
        toast.error(authErrorMessage(error.message));
        return;
      }

      setPw({ current: "", next: "", confirm: "" });
      toast.success("Password updated");
    } catch (err) {
      console.error("[AutoCare] password change failed", err);
      toast.error("We couldn't update your password. Check your connection and try again.");
    } finally {
      setChanging(false);
    }
  };

  if (!meta) {
    return (
      <AppShell title="Account" subtitle="Setting not found" backTo="/profile" backLabel="Profile">
        <Panel title="Not found">
          <p className="text-sm text-muted-foreground">
            That account setting doesn't exist.{" "}
            <Link to="/profile" className="text-primary underline">
              Return to your profile
            </Link>
            .
          </p>
        </Panel>
      </AppShell>
    );
  }

  /** Device-local preference sections. Personal information uses saveIdentity. */
  const commit = () => {
    save(draft);
    toast.success(`${meta.title} saved`);
  };

  const set = <K extends keyof AccountSettings>(key: K, value: AccountSettings[K]) =>
    setDraft((d) => ({ ...d, [key]: value }));

  return (
    <AppShell title={meta.title} subtitle={meta.blurb} backTo="/profile" backLabel="Profile">
      {!loaded || profileLoading ? (
        <div className="space-y-3">
          <Skeleton className="h-24 w-full rounded-2xl" />
          <Skeleton className="h-40 w-full rounded-2xl" />
        </div>
      ) : (
        <div className="space-y-4">
          {section === "personal" && (
            <>
              <Panel title="Your details">
                <form
                  className="grid gap-4 sm:grid-cols-2"
                  onSubmit={(e) => {
                    e.preventDefault();
                    void saveIdentity();
                  }}
                >
                  <Field id="firstName" label="First name" error={identityErrors.first}>
                    <Input
                      id="firstName"
                      className="w-full"
                      value={identity.first}
                      autoComplete="given-name"
                      disabled={saving}
                      aria-invalid={!!identityErrors.first}
                      aria-describedby={identityErrors.first ? "firstName-error" : undefined}
                      onChange={(e) => setIdentity((i) => ({ ...i, first: e.target.value }))}
                    />
                  </Field>
                  <Field id="lastName" label="Last name">
                    <Input
                      id="lastName"
                      className="w-full"
                      value={identity.last}
                      autoComplete="family-name"
                      disabled={saving}
                      onChange={(e) => setIdentity((i) => ({ ...i, last: e.target.value }))}
                    />
                  </Field>
                  <Field
                    id="phone"
                    label="Phone number"
                    hint="Used for booking updates."
                    error={identityErrors.phone}
                  >
                    <Input
                      id="phone"
                      type="tel"
                      inputMode="tel"
                      className="w-full"
                      value={identity.phone}
                      autoComplete="tel"
                      disabled={saving}
                      aria-invalid={!!identityErrors.phone}
                      aria-describedby={identityErrors.phone ? "phone-error" : "phone-hint"}
                      onChange={(e) => setIdentity((i) => ({ ...i, phone: e.target.value }))}
                    />
                  </Field>
                  <Field
                    id="email"
                    label="Email address"
                    hint="The address you sign in with. Changing it needs email verification, which isn't available yet."
                  >
                    <Input
                      id="email"
                      type="email"
                      className="w-full"
                      value={authUser?.email ?? profile?.email ?? ""}
                      autoComplete="email"
                      readOnly
                      disabled
                      aria-describedby="email-hint"
                    />
                  </Field>
                  <button type="submit" className="sr-only" disabled={saving}>
                    Save changes
                  </button>
                </form>
                {saveError ? (
                  <p role="alert" className="mt-3 text-xs text-destructive">
                    {saveError}
                  </p>
                ) : null}
              </Panel>
              <ActionBar
                dirty={identityDirty}
                busy={saving}
                onSave={() => void saveIdentity()}
                onCancel={() => {
                  setIdentity(identityOf());
                  setSaveError(null);
                }}
              />
            </>
          )}

          {section === "security" && (
            <>
              <Panel title="Change password">
                <form className="grid gap-4 sm:grid-cols-2" onSubmit={changePassword}>
                  <Field id="current-password" label="Current password" error={pwErrors.current}>
                    <Input
                      id="current-password"
                      type="password"
                      autoComplete="current-password"
                      value={pw.current}
                      onChange={(e) => setPw({ ...pw, current: e.target.value })}
                      aria-invalid={!!pwErrors.current}
                      aria-describedby={pwErrors.current ? "current-password-error" : undefined}
                      className="w-full"
                      required
                    />
                  </Field>
                  <Field
                    id="new-password"
                    label="New password"
                    hint="At least 8 characters."
                    error={pwErrors.next}
                  >
                    <Input
                      id="new-password"
                      type="password"
                      autoComplete="new-password"
                      minLength={8}
                      value={pw.next}
                      onChange={(e) => setPw({ ...pw, next: e.target.value })}
                      aria-invalid={!!pwErrors.next}
                      aria-describedby={pwErrors.next ? "new-password-error" : "new-password-hint"}
                      className="w-full"
                      required
                    />
                  </Field>
                  <Field
                    id="confirm-password"
                    label="Confirm new password"
                    error={pwErrors.confirm}
                  >
                    <Input
                      id="confirm-password"
                      type="password"
                      autoComplete="new-password"
                      value={pw.confirm}
                      onChange={(e) => setPw({ ...pw, confirm: e.target.value })}
                      aria-invalid={!!pwErrors.confirm}
                      aria-describedby={pwErrors.confirm ? "confirm-password-error" : undefined}
                      className="w-full"
                      required
                    />
                  </Field>
                  <div className="sm:col-span-2">
                    <Button
                      type="submit"
                      disabled={changing}
                      aria-busy={changing}
                      className="min-h-11 w-full sm:w-auto"
                    >
                      {changing ? <Loader2 className="animate-spin" /> : null}
                      {changing ? "Updating…" : "Update password"}
                    </Button>
                  </div>
                </form>
              </Panel>
              <Panel title="Two-factor authentication">
                {/* Nothing in the sign-in path enforces this yet, so the control
                    is shown off and disabled rather than implying the account is
                    protected. The stored preference is left untouched. */}
                <ul className="divide-y divide-border">
                  <ToggleRow
                    id="two-factor"
                    label="Require a code at sign-in"
                    description="Not available yet. You'll be able to turn this on here once two-factor sign-in is supported."
                    checked={false}
                    onChange={() => {}}
                    disabled
                  />
                </ul>
              </Panel>
              <ActionBar dirty={dirty} onSave={commit} onCancel={() => setDraft(settings)} />
            </>
          )}

          {section === "notifications" && (
            <>
              <Panel title="Reminders">
                <ul className="divide-y divide-border">
                  <ToggleRow
                    id="notify-maintenance"
                    label="Maintenance reminders"
                    description="Alerts when a service is due or overdue."
                    checked={draft.notifications.maintenance}
                    onChange={(v) =>
                      set("notifications", { ...draft.notifications, maintenance: v })
                    }
                  />
                  <ToggleRow
                    id="notify-bookings"
                    label="Booking updates"
                    description="Status changes for workshop bookings."
                    checked={draft.notifications.bookings}
                    onChange={(v) => set("notifications", { ...draft.notifications, bookings: v })}
                  />
                  <ToggleRow
                    id="notify-documents"
                    label="Document expiry alerts"
                    description="Insurance, roadworthiness and licence expiry."
                    checked={draft.notifications.documents}
                    onChange={(v) => set("notifications", { ...draft.notifications, documents: v })}
                  />
                  <ToggleRow
                    id="notify-news"
                    label="Product news"
                    description="Occasional updates about new AutoCare features."
                    checked={draft.notifications.news}
                    onChange={(v) => set("notifications", { ...draft.notifications, news: v })}
                  />
                </ul>
              </Panel>
              <ActionBar dirty={dirty} onSave={commit} onCancel={() => setDraft(settings)} />
            </>
          )}

          {section === "appearance" && (
            <Panel title="Theme">
              <p className="mb-3 text-xs text-muted-foreground">
                Choose Light, Dark, or follow your device setting. Saved on this device.
              </p>
              <ThemeToggle
                showLabels
                className="w-full justify-between sm:w-auto sm:justify-start"
              />
            </Panel>
          )}

          {(section === "language" || section === "currency") && (
            <>
              <Panel title={section === "language" ? "App language" : "Display currency"}>
                <RadioGroup
                  className="gap-0 divide-y divide-border"
                  value={section === "language" ? draft.language : draft.currency}
                  onValueChange={(v) => set(section === "language" ? "language" : "currency", v)}
                  aria-label={section === "language" ? "App language" : "Display currency"}
                >
                  {(section === "language" ? languages : currencies).map((o) => (
                    <div
                      key={o.value}
                      className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3 py-3.5"
                    >
                      <RadioGroupItem id={`opt-${o.value}`} value={o.value} />
                      <Label
                        htmlFor={`opt-${o.value}`}
                        className="min-w-0 break-words text-sm font-normal"
                      >
                        {o.label}
                      </Label>
                    </div>
                  ))}
                </RadioGroup>
              </Panel>
              <ActionBar dirty={dirty} onSave={commit} onCancel={() => setDraft(settings)} />
            </>
          )}

          {section === "location" && (
            <>
              <Panel title="Where you drive">
                <form
                  className="grid gap-4 sm:grid-cols-2"
                  onSubmit={(e) => {
                    e.preventDefault();
                    void saveLocation();
                  }}
                >
                  {/* State and city are stored on the profile, so they are the
                      same pair sign-up collects and are available to every
                      device. Country remains a per-device preference. */}
                  <Field id="state" label="State">
                    <StateSelect
                      id="state"
                      value={location.state}
                      onChange={(state) => setLocation({ state, city: "" })}
                    />
                  </Field>
                  <Field id="city" label="City">
                    <CitySelect
                      id="city"
                      state={location.state}
                      value={location.city}
                      onChange={(city) => setLocation((l) => ({ ...l, city }))}
                    />
                  </Field>
                  <Field id="country" label="Country" hint="Used to rank nearby workshops first.">
                    <Input
                      id="country"
                      className="w-full"
                      value={draft.country}
                      aria-describedby="country-hint"
                      onChange={(e) => set("country", e.target.value)}
                    />
                  </Field>
                  <button type="submit" className="sr-only">
                    Save changes
                  </button>
                </form>
              </Panel>
              <ActionBar
                dirty={dirty || locationDirty}
                busy={savingLocation}
                onSave={() => void saveLocation()}
                onCancel={() => {
                  setDraft(settings);
                  setLocation(locationOf());
                }}
              />
            </>
          )}

          {section === "privacy" && (
            <>
              <Panel title="Data & sharing">
                <ul className="divide-y divide-border">
                  <ToggleRow
                    id="privacy-share"
                    label="Allow passport share links"
                    description="Lets you generate read-only links to a vehicle's history."
                    checked={draft.privacy.shareHistory}
                    onChange={(v) => set("privacy", { ...draft.privacy, shareHistory: v })}
                  />
                  <ToggleRow
                    id="privacy-analytics"
                    label="Usage analytics"
                    description="Anonymous product analytics to improve AutoCare."
                    checked={draft.privacy.analytics}
                    onChange={(v) => set("privacy", { ...draft.privacy, analytics: v })}
                  />
                  <ToggleRow
                    id="privacy-marketing"
                    label="Personalised offers"
                    description="Workshop promotions based on your service history."
                    checked={draft.privacy.marketing}
                    onChange={(v) => set("privacy", { ...draft.privacy, marketing: v })}
                  />
                </ul>
                <p className="mt-3 text-xs text-muted-foreground">
                  Share links never include your contact details, documents or expenses.
                </p>
              </Panel>
              <ActionBar dirty={dirty} onSave={commit} onCancel={() => setDraft(settings)} />
            </>
          )}

          {section === "subscription" && (
            <>
              <Panel title="Current plan">
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                  <StatTile label="Plan" value={draft.plan === "plus" ? "AutoCare Plus" : "Free"} />
                  <StatTile label="Vehicles" value={`${vehicles.length}`} />
                  <StatTile label="Renews" value={draft.plan === "plus" ? "Monthly" : "—"} />
                </div>
                <div className="mt-4 space-y-3">
                  {[
                    {
                      key: "free",
                      name: "Free",
                      price: "₦0",
                      perks: "1–3 vehicles, reminders, passport export",
                    },
                    {
                      key: "plus",
                      name: "AutoCare Plus",
                      price: "₦3,500/mo",
                      perks: "Unlimited vehicles, priority booking, PDF branding",
                    },
                  ].map((p) => (
                    <button
                      key={p.key}
                      type="button"
                      aria-pressed={draft.plan === p.key}
                      onClick={() => set("plan", p.key as AccountSettings["plan"])}
                      className={`grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-2xl border p-4 text-left transition-colors ${
                        draft.plan === p.key
                          ? "border-primary bg-primary/10"
                          : "border-border bg-surface"
                      }`}
                    >
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-semibold">{p.name}</span>
                        <span className="block text-xs text-muted-foreground">{p.perks}</span>
                      </span>
                      <span className="shrink-0 text-sm font-semibold">{p.price}</span>
                    </button>
                  ))}
                </div>
              </Panel>
              <ActionBar dirty={dirty} onSave={commit} onCancel={() => setDraft(settings)} />
            </>
          )}

          <Panel title="More account settings">
            <ul className="divide-y divide-border">
              {(Object.keys(sections) as SectionKey[])
                .filter((k) => k !== section)
                .map((k) => (
                  <li key={k}>
                    <button
                      type="button"
                      onClick={() => navigate({ to: "/account/$section", params: { section: k } })}
                      className="grid min-h-11 w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-3 text-left text-sm"
                    >
                      <span className="truncate">{sections[k].title}</span>
                      <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
                    </button>
                  </li>
                ))}
            </ul>
          </Panel>

          <p className="grid grid-cols-[auto_minmax(0,1fr)] items-start gap-2 pb-2 text-xs text-muted-foreground">
            <ShieldCheck className="mt-0.5 size-4 shrink-0" />
            <span>
              Your name and phone number are saved to your AutoCare account. Language, currency,
              location and the other preferences here are kept on this device.
            </span>
          </p>
        </div>
      )}
    </AppShell>
  );
}
