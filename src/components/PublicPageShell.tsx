import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { Car } from "lucide-react";
import { ThemeToggle } from "@/components/ThemeToggle";

/**
 * Chrome for the signed-out content pages — Contact, Help, Privacy, Terms.
 *
 * These are reachable from the landing footer without an account, so they get a
 * minimal header rather than the authenticated AppShell: the logo home, the
 * theme toggle, and a readable measure. Extracted from the legal pages, which
 * had it inline, so the four pages cannot drift apart.
 */
export function PublicPageShell({
  title,
  intro,
  children,
}: {
  title: string;
  intro?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="min-h-dvh bg-background">
      <header className="border-b border-border">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
          <Link to="/" className="flex min-w-0 items-center gap-2">
            <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-primary text-primary-foreground">
              <Car className="size-5" />
            </span>
            <span className="truncate text-base font-semibold tracking-tight">AutoCare</span>
          </Link>
          <ThemeToggle />
        </div>
      </header>
      <main className="mx-auto w-full max-w-3xl px-4 pb-16 pt-8 sm:px-6">
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{title}</h1>
        {intro ? <div className="mt-2 text-sm text-muted-foreground">{intro}</div> : null}
        {children}
      </main>
    </div>
  );
}

/**
 * A card matching the one the legal pages use, so Contact and Help sit on the
 * same grid as Privacy and Terms.
 */
export function PublicPanel({ heading, children }: { heading: string; children: ReactNode }) {
  return (
    <section className="rounded-2xl border border-border bg-surface p-4 sm:p-6">
      <h2 className="text-base font-semibold">{heading}</h2>
      <div className="mt-2 text-sm leading-6 text-muted-foreground">{children}</div>
    </section>
  );
}

/**
 * Marks a value the project has not supplied yet.
 *
 * Deliberately conspicuous. The alternative — writing a plausible-looking email
 * address or phone number — would ship something a reader could try to use and
 * that nobody monitors, which is worse than an obvious gap.
 */
export function Placeholder({ children }: { children: ReactNode }) {
  return (
    <span className="rounded border border-dashed border-warning/60 bg-warning/10 px-1.5 py-0.5 font-medium text-warning">
      {children}
    </span>
  );
}
