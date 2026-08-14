import { createFileRoute, Link } from "@tanstack/react-router";
import { Car } from "lucide-react";
import { ThemeToggle } from "@/components/ThemeToggle";

export const Route = createFileRoute("/terms")({
  head: () => ({
    meta: [
      { title: "Terms of Service | AutoCare" },
      {
        name: "description",
        content:
          "The terms that govern your use of AutoCare vehicle management and maintenance services.",
      },
      { property: "og:title", content: "Terms of Service | AutoCare" },
      { property: "og:description", content: "The terms that govern your use of AutoCare." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Terms,
});

const sections = [
  {
    heading: "Using AutoCare",
    body: "AutoCare helps you record vehicle information, maintenance, fuel and expenses, and book services from listed providers. You are responsible for the accuracy of the information you enter and for keeping your account credentials secure.",
  },
  {
    heading: "Your account",
    body: "You need an account to use AutoCare. You must provide accurate details, keep your password confidential, and tell us promptly if you believe someone else has accessed your account.",
  },
  {
    heading: "Health scores and reminders",
    body: "Health scores, maintenance schedules and reminders are estimates generated from the data recorded in your account. They are not a professional diagnosis and do not replace inspection by a qualified mechanic.",
  },
  {
    heading: "Service providers",
    body: "Workshops and service providers listed in AutoCare are independent businesses. Bookings are arranged between you and the provider; AutoCare is not a party to that agreement and does not guarantee any work performed.",
  },
  {
    heading: "Vehicle passports and sharing",
    body: "When you generate a Digital Vehicle Passport share link, anyone with that link can view the summary until you revoke it. Only share links with people you trust.",
  },
  {
    heading: "Changes to these terms",
    body: "We may update these terms as AutoCare evolves. If a change materially affects you, we will let you know in the app or by email.",
  },
];

function Terms() {
  return <LegalPage title="Terms of Service" sections={sections} />;
}

export function LegalPage({
  title,
  sections: content,
}: {
  title: string;
  sections: { heading: string; body: string }[];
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
        <p className="mt-2 text-xs text-muted-foreground">Last updated 28 July 2026</p>
        <div className="mt-6 space-y-4">
          {content.map((s) => (
            <section
              key={s.heading}
              className="rounded-2xl border border-border bg-surface p-4 sm:p-6"
            >
              <h2 className="text-base font-semibold">{s.heading}</h2>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">{s.body}</p>
            </section>
          ))}
        </div>
        <p className="mt-6 text-sm text-muted-foreground">
          Questions?{" "}
          <Link to="/support/$section" params={{ section: "contact" }} className="text-primary">
            Contact support
          </Link>
          .
        </p>
      </main>
    </div>
  );
}
