import { createFileRoute, Link } from "@tanstack/react-router";
import { ChevronRight, LogOut } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { Panel, StatTile } from "@/components/autocare/ui";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/ThemeToggle";

import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";
import { useAutoCare } from "@/lib/autocare-store";
import { useAccountSettings } from "@/lib/account-settings";
import { displayName, initialsOf, useAuth } from "@/lib/auth";
import { useNavigate } from "@tanstack/react-router";

export const Route = createFileRoute("/_authenticated/profile")({
  head: () => ({
    meta: [
      { title: "Profile & Settings | AutoCare" },
      {
        name: "description",
        content:
          "Manage your AutoCare account, notification preferences, currency, privacy, subscription and support options.",
      },
      { property: "og:title", content: "Profile & Settings | AutoCare" },
      {
        property: "og:description",
        content: "Account details, reminders, privacy and support for your AutoCare account.",
      },
    ],
  }),
  component: Profile,
});

const settingsLinks = [
  { section: "personal", label: "Personal information" },
  { section: "security", label: "Password & security" },
  { section: "notifications", label: "Notifications" },
  { section: "appearance", label: "Appearance" },
  { section: "language", label: "Language" },
  { section: "currency", label: "Currency" },
  { section: "location", label: "Location" },
  { section: "privacy", label: "Privacy" },
  { section: "subscription", label: "Subscription" },
] as const;

const supportLinks = [
  { section: "faqs", label: "FAQs" },
  { section: "contact", label: "Contact support" },
  { section: "report", label: "Report a problem" },
  { section: "help-center", label: "Help centre" },
] as const;

function Profile() {
  const { vehicles } = useAutoCare();
  const { profile, user: authUser, signOut } = useAuth();
  const { settings } = useAccountSettings(authUser?.id);
  const navigate = useNavigate();
  const name = displayName(profile, authUser);
  const email = profile?.email ?? authUser?.email ?? "";

  // Only state the app actually knows about this account — no invented location
  // or join date.
  const memberSince = profile?.created_at
    ? new Date(profile.created_at).toLocaleDateString("en-GB", { month: "long", year: "numeric" })
    : "";
  const summary = [
    [settings.city, settings.state].filter(Boolean).join(", "),
    memberSince ? `Member since ${memberSince}` : "",
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <AppShell title="Profile" subtitle={email}>
      <div className="space-y-4">
        <Panel>
          <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-4">
            <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-primary text-lg font-semibold text-primary-foreground">
              {initialsOf(name)}
            </span>
            <div className="min-w-0">
              <p className="truncate text-base font-semibold">{name}</p>
              <p className="truncate text-xs text-muted-foreground">{summary || email}</p>
            </div>
          </div>
          <div className="mt-4 grid grid-cols-3 gap-3">
            <StatTile label="Vehicles" value={`${vehicles.length}`} />
            <StatTile label="Plan" value={settings.plan === "plus" ? "AutoCare Plus" : "Free"} />
            <StatTile label="Currency" value={settings.currency} />
          </div>
        </Panel>

        <Panel title="Appearance">
          <p className="mb-3 text-xs text-muted-foreground">
            Choose Light, Dark, or follow your device setting. Your choice is saved on this device.
          </p>
          <ThemeToggle showLabels className="w-full justify-between sm:w-auto sm:justify-start" />
        </Panel>

        <Panel title="Notification preferences">
          <ul className="divide-y divide-border">
            {[
              ["Maintenance reminders", true],
              ["Booking updates", true],
              ["Document expiry alerts", true],
              ["Product news", false],
            ].map(([label, on]) => (
              <li
                key={label as string}
                className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-3 first:pt-0 last:pb-0"
              >
                <span className="truncate text-sm">{label}</span>
                <Switch
                  defaultChecked={on as boolean}
                  onCheckedChange={() => toast.success("Preference saved")}
                />
              </li>
            ))}
          </ul>
        </Panel>

        <Panel title="Account">
          <ul className="divide-y divide-border">
            {settingsLinks.map(({ section, label }) => (
              <li key={section}>
                <Link
                  to="/account/$section"
                  params={{ section }}
                  className="grid min-h-11 w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-3.5 text-left text-sm"
                >
                  <span className="truncate">{label}</span>
                  <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
                </Link>
              </li>
            ))}
          </ul>
        </Panel>

        <Panel title="Help & support">
          <ul className="divide-y divide-border">
            {supportLinks.map(({ section, label }) => (
              <li key={section}>
                <Link
                  to="/support/$section"
                  params={{ section }}
                  className="grid min-h-11 w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-3.5 text-left text-sm"
                >
                  <span className="truncate">{label}</span>
                  <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
                </Link>
              </li>
            ))}
          </ul>
        </Panel>

        <Button
          variant="secondary"
          className="w-full"
          onClick={async () => {
            await signOut();
            void navigate({ to: "/auth/sign-in", replace: true });
          }}
        >
          <LogOut /> Sign out
        </Button>

        <p className="pb-2 text-center text-xs text-muted-foreground">
          Need reminders by email?{" "}
          <Link to="/notifications" className="text-primary">
            Review your notifications
          </Link>
        </p>
      </div>
    </AppShell>
  );
}
