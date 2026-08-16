import { Link, useRouterState } from "@tanstack/react-router";
import { ArrowLeft, Bell, Car, Gauge, ListChecks, User, Wrench } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { ThemeToggle } from "@/components/ThemeToggle";
import { useAutoCare } from "@/lib/autocare-store";
import { useAuth } from "@/lib/auth";
import { useUnreadNotifications } from "@/lib/notifications-read";

const nav = [
  { to: "/dashboard", label: "Home", icon: Gauge },
  { to: "/my-car", label: "My Car", icon: Car },
  { to: "/services", label: "Services", icon: Wrench },
  { to: "/records", label: "Records", icon: ListChecks },
  { to: "/profile", label: "Profile", icon: User },
] as const;

export function AppShell({
  title,
  subtitle,
  children,
  backTo,
  backLabel = "Back",
}: {
  title: string;
  subtitle?: string;
  children: ReactNode;
  /** When set, a back link is rendered above the page title. */
  backTo?: string;
  backLabel?: string;
}) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const { notifications, state } = useAutoCare();
  const { user } = useAuth();

  // The shell wraps every page, including the notifications feed itself, so
  // opening that page is what clears the dot — no cross-component state needed.
  // The count is over the selected vehicle's notifications; the whole garage is
  // passed as well so read state survives switching between vehicles.
  const unread = useUnreadNotifications(
    user?.id,
    notifications.map((n) => n.id),
    pathname.startsWith("/notifications"),
    state.notifications.map((n) => n.id),
  );

  return (
    <div className="min-h-dvh bg-background">
      {/* Desktop / tablet sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-border bg-sidebar px-4 py-6 md:flex">
        <Link
          to="/dashboard"
          className={cn(
            "mb-8 flex items-center gap-2 rounded-xl px-2 py-1",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
          )}
        >
          <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-primary text-primary-foreground">
            <Car className="size-5" />
          </span>
          <span className="min-w-0">
            <span className="block truncate text-base font-semibold tracking-tight">AutoCare</span>
            <span className="block truncate text-[11px] text-muted-foreground">
              Vehicle health & service
            </span>
          </span>
        </Link>
        <nav className="flex flex-1 flex-col gap-1">
          {nav.map((item) => {
            const active = pathname.startsWith(item.to);
            return (
              <Link
                key={item.to}
                to={item.to}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors",
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
                  active
                    ? "bg-sidebar-accent text-primary"
                    : "text-muted-foreground hover:bg-sidebar-accent/60 hover:text-foreground",
                )}
              >
                <item.icon className="size-4 shrink-0" />
                {item.label}
              </Link>
            );
          })}
        </nav>
        <div className="rounded-2xl border border-border bg-surface p-4 text-xs text-muted-foreground">
          Health scores are estimates based on your recorded maintenance data — not a professional
          diagnosis.
        </div>
      </aside>

      <div className="md:pl-64">
        <header className="sticky top-0 z-20 border-b border-border bg-background/85 backdrop-blur">
          <div className="mx-auto grid max-w-5xl grid-cols-[minmax(0,1fr)_auto] items-center gap-4 px-4 py-3.5 sm:px-6">
            <div className="min-w-0">
              {backTo ? (
                <Link
                  to={backTo}
                  className={cn(
                    "mb-0.5 -ml-1 inline-flex min-h-6 items-center gap-1 rounded-md px-1 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground",
                    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
                  )}
                >
                  <ArrowLeft className="size-3.5 shrink-0" />
                  <span className="truncate">{backLabel}</span>
                </Link>
              ) : null}
              <h1 className="truncate text-lg font-semibold tracking-tight sm:text-xl">{title}</h1>
              {subtitle ? (
                <p className="truncate text-xs text-muted-foreground sm:text-sm">{subtitle}</p>
              ) : null}
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <ThemeToggle />
              <Link
                to="/notifications"
                aria-label={unread ? `Notifications, ${unread} unread` : "Notifications"}
                className={cn(
                  "relative grid size-11 shrink-0 place-items-center rounded-xl border border-border bg-surface text-foreground transition-colors hover:bg-accent",
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
                )}
              >
                <Bell className="size-5" />
                {unread ? (
                  <span
                    aria-hidden
                    className="absolute right-2.5 top-2.5 size-2 rounded-full bg-destructive"
                  />
                ) : null}
              </Link>
            </div>
          </div>
        </header>

        <main className="mx-auto max-w-5xl px-4 pb-28 pt-4 sm:px-6 md:pb-12">{children}</main>
      </div>

      {/* Mobile bottom nav */}
      <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-sidebar/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden">
        <div className="grid grid-cols-5">
          {nav.map((item) => {
            const active = pathname.startsWith(item.to);
            return (
              <Link
                key={item.to}
                to={item.to}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "relative flex min-h-[60px] flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors",
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
                  active ? "text-primary" : "text-muted-foreground hover:text-foreground",
                )}
              >
                {/* Colour alone should not carry the active state. */}
                {active ? (
                  <span
                    aria-hidden
                    className="absolute inset-x-5 top-0 h-0.5 rounded-full bg-primary"
                  />
                ) : null}
                <item.icon className="size-5" />
                {item.label}
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
