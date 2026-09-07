import { createFileRoute, Link } from "@tanstack/react-router";
import { Placeholder, PublicPageShell, PublicPanel } from "@/components/PublicPageShell";

export const Route = createFileRoute("/help")({
  head: () => ({
    meta: [
      { title: "Help & Support | AutoCare" },
      {
        name: "description",
        content:
          "Getting started with AutoCare: adding a vehicle, health scores, service records, bookings and the Digital Vehicle Passport.",
      },
      { property: "og:title", content: "Help & Support | AutoCare" },
      {
        property: "og:description",
        content: "Getting started with AutoCare, and where to go when something isn't working.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Help,
});

/**
 * The signed-out help page.
 *
 * A fuller help centre with FAQs, a contact form and problem reporting already
 * exists at /support, but it sits behind the authenticated layout, so a visitor
 * arriving from the footer would be bounced to sign-in. This answers the
 * questions someone asks *before* they have an account, and hands off to the
 * in-app one for everything that needs their data.
 */
const topics = [
  {
    heading: "Getting started",
    body: "Create an account, add your vehicle's make, model, year and current mileage, and AutoCare builds its maintenance schedule from there. You can manage several vehicles on one account and switch between them from the dashboard.",
  },
  {
    heading: "What the health score means",
    body: "A single number out of 100 summarising how well a vehicle is being maintained, built from overdue and upcoming maintenance, the depth of its service history, mileage patterns and document validity. It is an estimate from the data you record — not a professional diagnosis, and not a substitute for inspection by a qualified mechanic.",
  },
  {
    heading: "Verified vs self-reported records",
    body: "A record is Verified only when the workshop that did the work confirms it through AutoCare. Anything you enter yourself stays Self-reported, and you cannot mark your own record Verified. That distinction is what makes the service history worth something to a future buyer.",
  },
  {
    heading: "The Digital Vehicle Passport",
    body: "A shareable, read-only summary of one vehicle: its details, health score and service history with each record's verification status. It never exposes your contact details, your other vehicles or your account. Nobody can see it until you generate a link, and you can revoke that link at any time.",
  },
  {
    heading: "Booking a service",
    body: "Browse workshops by category and location, then request a booking. Workshops are independent businesses — the appointment is between you and them, and you can track its status from your bookings list.",
  },
  {
    heading: "Your location",
    body: "Sign-up asks for your state and city so the marketplace can show workshops near you. You can change them any time from Profile → Account → Location.",
  },
];

function Help() {
  return (
    <PublicPageShell
      title="Help & support"
      intro="The questions people ask most often, and where to go when something isn't working."
    >
      <div className="mt-6 space-y-4">
        {topics.map((t) => (
          <PublicPanel key={t.heading} heading={t.heading}>
            <p>{t.body}</p>
          </PublicPanel>
        ))}

        <PublicPanel heading="Still stuck?">
          <p>
            If you have an account, the{" "}
            <Link to="/support/$section" params={{ section: "contact" }} className="text-primary">
              in-app support form
            </Link>{" "}
            reaches us with your account context attached, and{" "}
            <Link to="/support/$section" params={{ section: "report" }} className="text-primary">
              Report a problem
            </Link>{" "}
            is the place for bugs.
          </p>
          <p className="mt-3">
            Otherwise, see{" "}
            <Link to="/contact" className="text-primary">
              Contact us
            </Link>
            . Note that our public support address is still a <Placeholder>placeholder</Placeholder>{" "}
            — it isn't a monitored inbox yet.
          </p>
        </PublicPanel>
      </div>
    </PublicPageShell>
  );
}
