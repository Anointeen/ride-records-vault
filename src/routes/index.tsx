import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import {
  BatteryCharging,
  BadgeCheck,
  Car,
  CircleDot,
  ClipboardList,
  Cog,
  Disc3,
  Droplets,
  FileText,
  Fuel,
  Gauge,
  MapPin,
  Menu,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
  Truck,
  Wallet,
  Wrench,
  X,
  Zap,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/ThemeToggle";
import heroImage from "@/assets/landing-hero.jpg";
import { SITE_URL } from "@/lib/site";

/**
 * Landing copy, kept beside the route it describes. Nigeria is named explicitly:
 * the product collects a Nigerian state and city at sign-up and lists local
 * workshops, so a driver searching for a Nigerian service should recognise it.
 */
const LANDING_TITLE = "AutoCare Nigeria — Vehicle Maintenance & Service Platform";
const LANDING_DESCRIPTION =
  "AutoCare keeps your car’s maintenance, health score, service history and expenses in one place, and connects you with trusted mechanics across Nigeria — from Lagos to Abuja to Port Harcourt.";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: LANDING_TITLE },
      { name: "description", content: LANDING_DESCRIPTION },
      { property: "og:title", content: LANDING_TITLE },
      { property: "og:description", content: LANDING_DESCRIPTION },
      { property: "og:type", content: "website" },
      { property: "og:url", content: `${SITE_URL}/` },
      { name: "twitter:title", content: LANDING_TITLE },
      { name: "twitter:description", content: LANDING_DESCRIPTION },
    ],
    links: [{ rel: "canonical", href: `${SITE_URL}/` }],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "SoftwareApplication",
          name: "AutoCare",
          applicationCategory: "BusinessApplication",
          operatingSystem: "Web",
          description:
            "Vehicle management platform for maintenance reminders, health scoring, service history and booking trusted providers across Nigeria.",
          url: `${SITE_URL}/`,
          inLanguage: "en-NG",
          areaServed: { "@type": "Country", name: "Nigeria" },
        }),
      },
    ],
  }),
  component: Landing,
});

const navLinks = [
  { href: "#features", label: "Features" },
  { href: "#how-it-works", label: "How It Works" },
  { href: "#services", label: "Services" },
  { href: "#about", label: "About" },
];

const steps = [
  {
    icon: Car,
    title: "Add Your Vehicle",
    body: "Create your digital vehicle profile and enter your current mileage.",
  },
  {
    icon: Wrench,
    title: "Stay on Top of Maintenance",
    body: "Track service history, monitor vehicle health, and receive maintenance reminders.",
  },
  {
    icon: MapPin,
    title: "Find & Book Services",
    body: "Discover trusted mechanics and automotive service providers and book services when needed.",
  },
];

const features = [
  {
    icon: Car,
    title: "Vehicle Management",
    body: "Keep all your vehicle information organized in one place.",
  },
  {
    icon: ClipboardList,
    title: "Maintenance Reminders",
    body: "Know what maintenance is due and when to take action.",
  },
  {
    icon: Gauge,
    title: "Vehicle Health",
    body: "Monitor an estimated health score based on your maintenance history and vehicle data.",
  },
  {
    icon: FileText,
    title: "Service History",
    body: "Build a complete digital record of every service and repair.",
  },
  {
    icon: Wallet,
    title: "Fuel & Expense Tracking",
    body: "Understand how much your vehicle costs to operate.",
  },
  {
    icon: ShieldCheck,
    title: "Find Trusted Services",
    body: "Discover and book automotive services from trusted providers.",
  },
];

const healthRows = [
  { icon: Cog, label: "Engine", status: "Good", tone: "success" },
  { icon: Zap, label: "Transmission", status: "Good", tone: "success" },
  { icon: Disc3, label: "Brakes", status: "Attention Needed", tone: "warning" },
  { icon: CircleDot, label: "Tyres", status: "Service Due", tone: "destructive" },
  { icon: BatteryCharging, label: "Battery", status: "Good", tone: "success" },
] as const;

const toneClass = {
  success: "bg-success/15 text-success border-success/30",
  warning: "bg-warning/15 text-warning border-warning/30",
  destructive: "bg-destructive/15 text-destructive border-destructive/30",
};

const serviceCategories = [
  { icon: Wrench, label: "Mechanics" },
  { icon: Zap, label: "Auto Electricians" },
  { icon: Sparkles, label: "AC Repair" },
  { icon: CircleDot, label: "Tyre Services" },
  { icon: Droplets, label: "Car Detailing" },
  { icon: Droplets, label: "Car Wash" },
  { icon: Truck, label: "Towing" },
];

const marketplaceBenefits = [
  { icon: BadgeCheck, label: "Verified providers" },
  { icon: Star, label: "Ratings and reviews" },
  { icon: MapPin, label: "Location-based discovery" },
  { icon: ClipboardList, label: "Service booking" },
  { icon: Search, label: "Booking status tracking" },
];

const recordTypes = [
  "Maintenance records",
  "Service history",
  "Fuel expenses",
  "Repair costs",
  "Vehicle documents",
  "Mileage history",
];

const benefits = [
  "Never forget important maintenance",
  "Understand your vehicle's condition",
  "Keep all records in one place",
  "Track the true cost of owning your car",
  "Find automotive services more easily",
  "Build a complete digital vehicle history",
];

/**
 * Every footer link resolves to something real. Product items are in-page
 * anchors, matching the ids the top nav already uses; Company and Legal items
 * are routes.
 *
 * There is no Social group. The codebase has no X, Instagram or LinkedIn handle
 * anywhere — not in config, not in env — so the three links were previously
 * bare "#" anchors. Three dead links read worse than no section, so the group
 * is gone until real handles exist.
 */
const footerGroups: { title: string; items: { label: string; href: string }[] }[] = [
  {
    title: "Product",
    items: [
      { label: "Features", href: "#features" },
      // Vehicle management and maintenance are both feature cards inside
      // #features; #how-it-works is the maintenance walkthrough.
      { label: "Vehicle Management", href: "#features" },
      { label: "Maintenance", href: "#how-it-works" },
      { label: "Service Marketplace", href: "#services" },
    ],
  },
  {
    title: "Company",
    items: [
      { label: "About", href: "#about" },
      { label: "Contact", href: "/contact" },
      { label: "Help & Support", href: "/help" },
    ],
  },
  {
    title: "Legal",
    items: [
      { label: "Privacy Policy", href: "/privacy" },
      { label: "Terms of Service", href: "/terms" },
    ],
  },
];

function Landing() {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <div className="min-h-dvh bg-background text-foreground">
      <header className="sticky top-0 z-40 border-b border-border bg-background/85 backdrop-blur">
        <div className="mx-auto grid max-w-6xl grid-cols-[minmax(0,1fr)_auto] items-center gap-4 px-4 py-3 sm:px-6">
          <Link to="/" className="flex min-w-0 items-center gap-2">
            <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-primary text-primary-foreground">
              <Car className="size-5" />
            </span>
            <span className="truncate text-base font-semibold tracking-tight">AutoCare</span>
          </Link>

          <div className="flex shrink-0 items-center gap-2">
            <nav className="hidden items-center gap-1 lg:flex" aria-label="Main">
              {navLinks.map((l) => (
                <a
                  key={l.href}
                  href={l.href}
                  className="rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                >
                  {l.label}
                </a>
              ))}
            </nav>
            <ThemeToggle className="hidden md:inline-flex" />
            <Button asChild variant="ghost" size="sm" className="hidden sm:inline-flex">
              <Link to="/auth/sign-in">Log In</Link>
            </Button>
            <Button asChild size="sm" className="hidden sm:inline-flex">
              <Link to="/auth/sign-up">Get Started</Link>
            </Button>
            <button
              type="button"
              aria-label={menuOpen ? "Close menu" : "Open menu"}
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen((o) => !o)}
              className="grid size-10 place-items-center rounded-xl border border-border bg-surface lg:hidden"
            >
              {menuOpen ? <X className="size-5" /> : <Menu className="size-5" />}
            </button>
          </div>
        </div>

        {menuOpen ? (
          <div className="border-t border-border bg-background px-4 pb-4 pt-2 sm:px-6 lg:hidden">
            <nav className="flex flex-col" aria-label="Mobile">
              {navLinks.map((l) => (
                <a
                  key={l.href}
                  href={l.href}
                  onClick={() => setMenuOpen(false)}
                  className="rounded-lg px-2 py-3 text-sm font-medium text-muted-foreground hover:text-foreground"
                >
                  {l.label}
                </a>
              ))}
            </nav>
            <div className="mt-2 flex flex-col gap-2">
              <ThemeToggle showLabels className="w-full justify-between md:hidden" />
              <Button asChild variant="secondary">
                <Link to="/auth/sign-in">Log In</Link>
              </Button>
              <Button asChild>
                <Link to="/auth/sign-up">Get Started</Link>
              </Button>
            </div>
          </div>
        ) : null}
      </header>

      <main>
        {/* Hero */}
        <section className="gradient-hero border-b border-border">
          <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-14 sm:px-6 md:py-20 lg:grid-cols-2">
            <div className="min-w-0">
              <span className="inline-flex items-center gap-2 rounded-full border border-border bg-surface px-3 py-1 text-xs font-medium text-muted-foreground">
                <Sparkles className="size-3.5 text-primary" /> Automotive technology, simplified
              </span>
              <h1 className="mt-4 text-3xl font-semibold leading-tight tracking-tight sm:text-4xl lg:text-5xl">
                Your Car's Health. Maintenance. Service. All in One Place.
              </h1>
              <p className="mt-4 max-w-xl text-sm text-muted-foreground sm:text-base">
                AutoCare helps you stay on top of your vehicle's maintenance, track its complete
                service history, monitor expenses, and connect with trusted automotive service
                providers.
              </p>
              <div className="mt-7 flex flex-col gap-3 sm:flex-row">
                <Button asChild size="lg">
                  <Link to="/auth/sign-up">Get Started</Link>
                </Button>
                <Button asChild size="lg" variant="secondary">
                  <a href="#features">Explore AutoCare</a>
                </Button>
              </div>
            </div>
            <div className="min-w-0">
              <img
                src={heroImage}
                alt="Modern sedan in a studio representing the AutoCare vehicle management platform"
                width={1280}
                height={960}
                className="w-full rounded-3xl border border-border shadow-elevated"
              />
            </div>
          </div>
        </section>

        {/* How it works */}
        <section id="how-it-works" className="mx-auto max-w-6xl px-4 py-14 sm:px-6 md:py-20">
          <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">How AutoCare Works</h2>
          <p className="mt-2 max-w-xl text-sm text-muted-foreground">
            Three steps from a new vehicle profile to a complete digital service record.
          </p>
          <ol className="mt-8 grid gap-4 md:grid-cols-3">
            {steps.map((s, i) => (
              <li
                key={s.title}
                className="rounded-2xl border border-border bg-card p-5 shadow-elevated"
              >
                <div className="flex items-center gap-3">
                  <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary/12 text-primary">
                    <s.icon className="size-5" />
                  </span>
                  <span className="text-xs font-semibold text-muted-foreground">Step {i + 1}</span>
                </div>
                <h3 className="mt-4 text-base font-semibold">{s.title}</h3>
                <p className="mt-1.5 text-sm text-muted-foreground">{s.body}</p>
              </li>
            ))}
          </ol>
        </section>

        {/* Features */}
        <section id="features" className="border-y border-border bg-surface/60">
          <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 md:py-20">
            <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">
              Everything your vehicle needs
            </h2>
            <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {features.map((f) => (
                <article
                  key={f.title}
                  className="rounded-2xl border border-border bg-card p-5 transition-colors hover:border-primary/40"
                >
                  <span className="grid size-10 place-items-center rounded-xl bg-primary/12 text-primary">
                    <f.icon className="size-5" />
                  </span>
                  <h3 className="mt-4 text-base font-semibold">{f.title}</h3>
                  <p className="mt-1.5 text-sm text-muted-foreground">{f.body}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* Health score */}
        <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6 md:py-20">
          <div className="grid items-center gap-8 lg:grid-cols-2">
            <div className="min-w-0">
              <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">
                The AutoCare Health Score
              </h2>
              <p className="mt-3 text-sm text-muted-foreground">
                One number that summarises how well your vehicle is being maintained, built from
                your service history, mileage and upcoming maintenance intervals.
              </p>
              <p className="mt-4 rounded-2xl border border-border bg-surface p-4 text-xs text-muted-foreground">
                AutoCare Health Scores are estimates based on recorded vehicle data and maintenance
                history. They are not a substitute for professional mechanical inspection or
                diagnosis.
              </p>
              <Button asChild className="mt-6">
                <Link to="/my-car">Track Your Vehicle</Link>
              </Button>
            </div>
            <div className="rounded-3xl border border-border bg-card p-5 shadow-elevated sm:p-6">
              <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4">
                <div className="min-w-0">
                  <p className="text-xs text-muted-foreground">Vehicle health score</p>
                  <p className="text-4xl font-semibold tracking-tight">
                    82<span className="text-lg text-muted-foreground">/100</span>
                  </p>
                </div>
                <span
                  className={`shrink-0 rounded-full border px-3 py-1 text-xs font-medium ${toneClass.warning}`}
                >
                  Attention Needed
                </span>
              </div>
              <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-muted">
                <div className="h-full rounded-full bg-warning" style={{ width: "82%" }} />
              </div>
              <ul className="mt-5 divide-y divide-border">
                {healthRows.map((r) => (
                  <li
                    key={r.label}
                    className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-3"
                  >
                    <span className="flex min-w-0 items-center gap-2.5 text-sm">
                      <r.icon className="size-4 shrink-0 text-muted-foreground" />
                      <span className="truncate">{r.label}</span>
                    </span>
                    <span
                      className={`shrink-0 rounded-full border px-2.5 py-1 text-xs font-medium ${toneClass[r.tone]}`}
                    >
                      {r.status}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        {/* Services marketplace */}
        <section id="services" className="border-y border-border bg-surface/60">
          <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 md:py-20">
            <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">
              A marketplace of trusted services
            </h2>
            <p className="mt-2 max-w-xl text-sm text-muted-foreground">
              Find the right specialist for whatever your car needs, then book and track the job
              from your phone.
            </p>
            <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {serviceCategories.map((c) => (
                <div
                  key={c.label}
                  className="flex items-center gap-3 rounded-2xl border border-border bg-card p-4"
                >
                  <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-primary/12 text-primary">
                    <c.icon className="size-4" />
                  </span>
                  <span className="truncate text-sm font-medium">{c.label}</span>
                </div>
              ))}
            </div>
            <ul className="mt-6 flex flex-wrap gap-2">
              {marketplaceBenefits.map((b) => (
                <li
                  key={b.label}
                  className="inline-flex items-center gap-2 rounded-full border border-border bg-surface px-3 py-1.5 text-xs text-muted-foreground"
                >
                  <b.icon className="size-3.5 text-primary" />
                  {b.label}
                </li>
              ))}
            </ul>
            <Button asChild className="mt-7">
              <Link to="/services">Find a Service</Link>
            </Button>
          </div>
        </section>

        {/* Digital records */}
        <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6 md:py-20">
          <div className="grid gap-8 lg:grid-cols-2">
            <div className="min-w-0">
              <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">
                Digital Vehicle Records
              </h2>
              <p className="mt-3 text-sm text-muted-foreground">
                Every service, receipt and reading stays with your vehicle profile — searchable,
                exportable and always up to date.
              </p>
              <p className="mt-4 text-sm text-muted-foreground">
                It all builds toward the{" "}
                <strong className="text-foreground">Digital Vehicle Passport</strong>: a
                trustworthy, transferable history of how a car has been cared for.
              </p>
            </div>
            <ul className="grid gap-3 sm:grid-cols-2">
              {recordTypes.map((r) => (
                <li
                  key={r}
                  className="flex items-center gap-2.5 rounded-2xl border border-border bg-card p-4 text-sm"
                >
                  <Fuel className="size-4 shrink-0 text-primary" />
                  <span className="truncate">{r}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Benefits */}
        <section id="about" className="border-y border-border bg-surface/60">
          <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 md:py-20">
            <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">
              Take Better Care of Your Car
            </h2>
            <ul className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {benefits.map((b) => (
                <li
                  key={b}
                  className="flex items-start gap-3 rounded-2xl border border-border bg-card p-4"
                >
                  <BadgeCheck className="mt-0.5 size-4 shrink-0 text-primary" />
                  <span className="text-sm">{b}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Final CTA */}
        <section className="mx-auto max-w-6xl px-4 py-16 text-center sm:px-6 md:py-24">
          <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">
            Your Car Deserves Better Care.
          </h2>
          <p className="mx-auto mt-3 max-w-md text-sm text-muted-foreground">
            Start managing your vehicle smarter with AutoCare.
          </p>
          <Button asChild size="lg" className="mt-7">
            <Link to="/auth/sign-up">Create Your Free Account</Link>
          </Button>
        </section>
      </main>

      <footer className="border-t border-border bg-surface/60">
        <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
          <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            <div className="min-w-0 lg:col-span-1">
              <div className="flex items-center gap-2">
                <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-primary text-primary-foreground">
                  <Car className="size-5" />
                </span>
                <span className="text-base font-semibold tracking-tight">AutoCare</span>
              </div>
              <p className="mt-3 text-xs text-muted-foreground">
                Vehicle health, maintenance and service records in one place.
              </p>
            </div>
            {footerGroups.map((g) => (
              <div key={g.title} className="min-w-0">
                <h3 className="text-sm font-semibold">{g.title}</h3>
                <ul className="mt-3 space-y-2">
                  {g.items.map((item) =>
                    item.href.startsWith("#") ? (
                      <li key={item.label}>
                        <a
                          href={item.href}
                          className="text-xs text-muted-foreground transition-colors hover:text-foreground"
                        >
                          {item.label}
                        </a>
                      </li>
                    ) : (
                      <li key={item.label}>
                        <Link
                          to={item.href}
                          className="text-xs text-muted-foreground transition-colors hover:text-foreground"
                        >
                          {item.label}
                        </Link>
                      </li>
                    ),
                  )}
                </ul>
              </div>
            ))}
          </div>
          <p className="mt-10 text-center text-xs text-muted-foreground">
            © 2026 AutoCare. All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  );
}
