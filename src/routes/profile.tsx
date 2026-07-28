import { createFileRoute, Link } from "@tanstack/react-router";
import { ChevronRight, LogOut } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { Panel, StatTile } from "@/components/autocare/ui";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/ThemeToggle";

import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";
import { user } from "@/lib/autocare-data";
import { useAutoCare } from "@/lib/autocare-store";

export const Route = createFileRoute("/profile")({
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
  "Personal information",
  "Language & currency",
  "Location",
  "Privacy",
  "Security",
  "Subscription",
];

const supportLinks = ["FAQs", "Contact support", "Report a problem", "Terms of Service", "Privacy Policy"];

function Profile() {
  const { vehicles } = useAutoCare();
  return (
    <AppShell title="Profile" subtitle={user.email}>
      <div className="space-y-4">
        <Panel>
          <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-4">
            <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-primary text-lg font-semibold text-primary-foreground">
              {user.name
                .split(" ")
                .map((n) => n[0])
                .join("")}
            </span>
            <div className="min-w-0">
              <p className="truncate text-base font-semibold">{user.name}</p>
              <p className="truncate text-xs text-muted-foreground">
                {user.location} · Member since {user.memberSince}
              </p>
            </div>
          </div>
          <div className="mt-4 grid grid-cols-3 gap-3">
            <StatTile label="Vehicles" value={`${vehicles.length}`} />
            <StatTile label="Plan" value="Free" />
            <StatTile label="Currency" value={user.currency} />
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
              <li key={label as string} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-3 first:pt-0 last:pb-0">
                <span className="truncate text-sm">{label}</span>
                <Switch defaultChecked={on as boolean} onCheckedChange={() => toast.success("Preference saved")} />
              </li>
            ))}
          </ul>
        </Panel>

        <Panel title="Account">
          <ul className="divide-y divide-border">
            {settingsLinks.map((label) => (
              <li key={label}>
                <button
                  onClick={() => toast(`${label} settings`)}
                  className="grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-3.5 text-left text-sm"
                >
                  <span className="truncate">{label}</span>
                  <ChevronRight className="size-4 text-muted-foreground" />
                </button>
              </li>
            ))}
          </ul>
        </Panel>

        <Panel title="Help & support">
          <ul className="divide-y divide-border">
            {supportLinks.map((label) => (
              <li key={label}>
                <button
                  onClick={() => toast(label)}
                  className="grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-3.5 text-left text-sm"
                >
                  <span className="truncate">{label}</span>
                  <ChevronRight className="size-4 text-muted-foreground" />
                </button>
              </li>
            ))}
          </ul>
        </Panel>

        <Button variant="secondary" className="w-full" onClick={() => toast("Sign out available once accounts are enabled")}>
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
