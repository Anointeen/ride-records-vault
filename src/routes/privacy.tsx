import { createFileRoute } from "@tanstack/react-router";
import { LegalPage } from "@/routes/terms";

export const Route = createFileRoute("/privacy")({
  head: () => ({
    meta: [
      { title: "Privacy Policy | AutoCare" },
      {
        name: "description",
        content: "How AutoCare collects, stores and protects your account and vehicle data.",
      },
      { property: "og:title", content: "Privacy Policy | AutoCare" },
      {
        property: "og:description",
        content: "How AutoCare collects, stores and protects your data.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Privacy,
});

const sections = [
  {
    heading: "What we collect",
    body: "Your name, email address and optional phone number when you create an account, plus the vehicle, maintenance, service, fuel, expense and document details you record in the app.",
  },
  {
    heading: "How your data is isolated",
    body: "Your garage data is stored against your account and protected by row-level security, so only you can read or change it when signed in.",
  },
  {
    heading: "Sharing",
    body: "We do not sell your data. Vehicle information is only shared with a service provider when you make a booking, or with anyone you send a Digital Vehicle Passport link to. You can revoke passport links at any time.",
  },
  {
    heading: "Your choices",
    body: "You can update your personal information, notification preferences and privacy settings from Profile → Account. You can also request deletion of your account and its data.",
  },
  {
    heading: "Security",
    body: "Passwords are stored hashed by our authentication provider and never visible to us. Sign-in sessions are encrypted in transit.",
  },
];

function Privacy() {
  return <LegalPage title="Privacy Policy" sections={sections} />;
}
