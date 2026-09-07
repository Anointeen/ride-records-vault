import { createFileRoute, Link } from "@tanstack/react-router";
import { Mail, MessageSquare, ShieldAlert } from "lucide-react";
import { Placeholder, PublicPageShell, PublicPanel } from "@/components/PublicPageShell";

export const Route = createFileRoute("/contact")({
  head: () => ({
    meta: [
      { title: "Contact AutoCare" },
      {
        name: "description",
        content:
          "How to reach the AutoCare team about your account, a booking, a workshop listing or a privacy question.",
      },
      { property: "og:title", content: "Contact AutoCare" },
      {
        property: "og:description",
        content: "How to reach the AutoCare team.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Contact,
});

function Contact() {
  return (
    <PublicPageShell
      title="Contact us"
      intro="Tell us what you need and we'll point it at the right person."
    >
      {/* The channels below are not live yet. Saying so once, up front, is more
          honest than repeating a caveat beside each address. */}
      <div className="mt-6 rounded-2xl border border-dashed border-warning/60 bg-warning/10 p-4 text-sm sm:p-5">
        <p className="font-medium text-foreground">Our contact channels aren't published yet.</p>
        <p className="mt-1 text-muted-foreground">
          The addresses on this page are placeholders, marked as such. They are not monitored
          inboxes — please don't send anything you need a reply to until real details replace them.
          If you already have an account, the in-app support form does reach us.
        </p>
      </div>

      <div className="mt-4 space-y-4">
        <PublicPanel heading="General enquiries">
          <p className="flex flex-wrap items-center gap-2">
            <Mail className="size-4 shrink-0 text-primary" />
            <Placeholder>[placeholder: general email address]</Placeholder>
          </p>
          <p className="mt-3">
            Questions about what AutoCare does, partnerships, or listing your workshop in the
            service marketplace.
          </p>
        </PublicPanel>

        <PublicPanel heading="Account and technical support">
          <p className="flex flex-wrap items-center gap-2">
            <MessageSquare className="size-4 shrink-0 text-primary" />
            <Placeholder>[placeholder: support email address]</Placeholder>
          </p>
          <p className="mt-3">
            Trouble signing in, a booking that didn't go through, or a record that looks wrong. If
            you're signed in, the{" "}
            <Link to="/support/$section" params={{ section: "contact" }} className="text-primary">
              in-app support form
            </Link>{" "}
            is the fastest route — it reaches us with your account context attached.
          </p>
        </PublicPanel>

        <PublicPanel heading="Privacy and data requests">
          <p className="flex flex-wrap items-center gap-2">
            <ShieldAlert className="size-4 shrink-0 text-primary" />
            <Placeholder>[placeholder: privacy contact address]</Placeholder>
          </p>
          <p className="mt-3">
            Requests to access, correct, export or delete your data, and anything else covered by
            our{" "}
            <Link to="/privacy" className="text-primary">
              Privacy Policy
            </Link>
            .
          </p>
        </PublicPanel>

        <PublicPanel heading="Where we are">
          <p>
            AutoCare is built for drivers in Nigeria. A registered business address and phone number
            will be published here once they're confirmed:{" "}
            <Placeholder>[placeholder: business address]</Placeholder>{" "}
            <Placeholder>[placeholder: phone number]</Placeholder>
          </p>
        </PublicPanel>
      </div>

      <p className="mt-6 text-sm text-muted-foreground">
        Looking for how something works?{" "}
        <Link to="/help" className="text-primary">
          Help &amp; support
        </Link>{" "}
        covers the common questions.
      </p>
    </PublicPageShell>
  );
}
