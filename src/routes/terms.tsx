import { createFileRoute } from "@tanstack/react-router";
import { LegalPage, type LegalSection } from "@/components/LegalPage";

export const Route = createFileRoute("/terms")({
  head: () => ({
    meta: [
      { title: "Terms of Service (Draft) | AutoCare" },
      {
        name: "description",
        content:
          "Draft terms governing your use of AutoCare's vehicle management, maintenance tracking and service booking. Pending legal review.",
      },
      { property: "og:title", content: "Terms of Service (Draft) | AutoCare" },
      {
        property: "og:description",
        content: "Draft terms that govern your use of AutoCare.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Terms,
});

const sections: LegalSection[] = [
  {
    heading: "Using AutoCare",
    body: "AutoCare helps you record vehicle information, maintenance, fuel and expenses, store vehicle documents, and book services from listed providers. You are responsible for the accuracy of what you enter and for keeping your account credentials secure.",
  },
  {
    heading: "Your account",
    body: "You need an account to use AutoCare. You must provide accurate details, keep your password confidential, and tell us promptly if you believe someone else has accessed your account. You must be old enough to hold a driving licence or to own a vehicle in your jurisdiction.",
  },
  {
    heading: "Health scores and reminders",
    body: "Health scores, maintenance schedules, document expiry warnings and reminders are estimates generated from the data recorded in your account. They are not a professional diagnosis, they do not replace inspection by a qualified mechanic, and they are not a substitute for keeping your own vehicle documents current. Relying on a reminder that did not arrive is not a defence against an expired licence or insurance.",
  },
  {
    heading: "Service providers",
    body: "Workshops and service providers listed in AutoCare are independent businesses. A booking is an arrangement between you and that provider; AutoCare is not a party to it, does not employ their mechanics, and does not guarantee the quality, price or timeliness of any work performed. Disputes about work done are between you and the provider.",
  },
  {
    heading: "Your content",
    body: "The records, readings and documents you upload remain yours. You give us permission to store and process them so we can operate the service for you — calculate scores, generate reminders, render your passport — and nothing more. You are responsible for having the right to upload what you upload.",
  },
  {
    heading: "Vehicle passports and sharing",
    body: "When you generate a Digital Vehicle Passport share link, anyone holding that link can view that vehicle's summary until you revoke it. Treat the link like a password: anyone you send it to can forward it. Revocation takes effect immediately. You are responsible for deciding who to share a link with.",
  },
  {
    heading: "Acceptable use",
    body: "Do not use AutoCare to misrepresent a vehicle's history to a buyer, upload documents you have no right to, attempt to access another user's data, disrupt the service, or scrape it. We may suspend an account that does.",
  },
  {
    heading: "Availability",
    body: "We aim to keep AutoCare available, but it is provided as-is. We do not promise uninterrupted service, and we may change, suspend or discontinue features. Keep your own copies of anything you cannot afford to lose — you can export your records and print a passport at any time.",
  },
  {
    heading: "Ending your use",
    body: "You can stop using AutoCare and delete your account at any time from Profile → Account. We may close an account that breaches these terms, and will normally tell you why.",
  },
  {
    heading: "Changes to these terms",
    body: "We may update these terms as AutoCare evolves. If a change materially affects you, we will let you know in the app or by email rather than only editing this page.",
  },
  {
    heading: "Questions",
    body: "Questions about these terms go to the address on our contact page, which is currently a marked placeholder. Real contact details will be published there before AutoCare is offered as a finished service.",
  },
];

function Terms() {
  return (
    <LegalPage
      title="Terms of Service"
      effectiveNote="These terms describe what AutoCare does for you, what it does not promise, and what we each expect of the other."
      sections={sections}
    />
  );
}
