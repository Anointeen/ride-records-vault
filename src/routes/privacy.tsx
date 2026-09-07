import { createFileRoute } from "@tanstack/react-router";
import { LegalPage, type LegalSection } from "@/components/LegalPage";

export const Route = createFileRoute("/privacy")({
  head: () => ({
    meta: [
      { title: "Privacy Policy (Draft) | AutoCare" },
      {
        name: "description",
        content:
          "Draft privacy policy: what AutoCare collects — including your location and vehicle documents — how it is used, and your rights over it. Pending legal review.",
      },
      { property: "og:title", content: "Privacy Policy (Draft) | AutoCare" },
      {
        property: "og:description",
        content: "Draft policy on how AutoCare collects, stores and protects your data.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Privacy,
});

const sections: LegalSection[] = [
  {
    heading: "Information you give us",
    body: "When you create an account we collect your name, email address, phone number, and the Nigerian state and city you select. Your state and city are used to show workshops near you and to understand which parts of the country AutoCare serves; they are not precise location data and we do not collect GPS or device location in the background.",
  },
  {
    heading: "Vehicle and maintenance information",
    body: "We store the vehicles you add and everything you record against them: make, model, year, registration details, mileage readings, maintenance and service history, fuel purchases, expenses, bookings and ownership history. This is the substance of the product — it is what health scores, reminders and the Digital Vehicle Passport are built from.",
  },
  {
    heading: "Vehicle documents you upload",
    body: "You can upload documents such as insurance certificates, vehicle licences, roadworthiness certificates and proof of ownership, along with their expiry dates so we can remind you before they lapse. These files are stored against your account and are not shared with service providers, other users, or anyone holding a passport share link. A share link exposes only a document's title and expiry date so a viewer can see that cover exists — never the file itself.",
  },
  {
    heading: "How your data is isolated",
    body: "Your data is stored against your account and protected by database row-level security, which is enforced by the database rather than only by the app. In practice that means another signed-in user cannot read or change your records even if the interface were bypassed.",
  },
  {
    heading: "How we use your information",
    body: "To run your account and keep you signed in; to calculate health scores, maintenance schedules and reminders; to show you workshops in your state and city; to pass a booking to the provider you chose; to send you the notifications you have enabled; and to keep the service secure and working. We do not use your data to build advertising profiles.",
  },
  {
    heading: "When information is shared",
    body: "We do not sell your data.\n\nIt leaves your account in only three ways: when you book a service, the details that booking needs go to the provider you selected; when you generate a Digital Vehicle Passport link, anyone holding that link can see that vehicle's curated summary until you revoke it; and where we are required to disclose something by law.\n\nWe also rely on infrastructure providers — for authentication, database hosting, file storage and email delivery — that process data on our behalf under their own terms.",
  },
  {
    heading: "What a shared passport link exposes",
    body: "A passport link shows one vehicle: its details, health score, mileage and ownership history, service records with their verification status, and the titles and expiry dates of its documents. It does not expose your name, email address, phone number, your other vehicles, your expenses, your account settings, or the document files themselves. It grants no ability to change anything. Links can be revoked at any time from the vehicle's passport page, and take effect immediately.",
  },
  {
    heading: "How long we keep it",
    body: "Your records are kept for as long as your account is open, because a vehicle's value in AutoCare comes from its history being continuous. When you delete your account we delete the data associated with it, except where we are required to retain something by law.",
  },
  {
    heading: "Your rights",
    body: "You can access and correct most of your information directly from Profile → Account. You can also ask us to give you a copy of your data, correct something you cannot edit yourself, delete your account and its records, or object to a particular use. Nigeria's Data Protection Act gives you rights over your personal data, and if you are covered by other data protection law you may have further rights. Tell us what you want and we will act on it; we will not charge you for a reasonable request.",
  },
  {
    heading: "Security",
    body: "Passwords are hashed by our authentication provider and are never visible to us or stored in our own tables. Traffic between your device and AutoCare is encrypted in transit. Access to your records requires your session, and the database enforces that independently of the app.",
  },
  {
    heading: "Children",
    body: "AutoCare is intended for licensed drivers and vehicle owners. It is not directed at children, and we do not knowingly collect information from anyone under 18.",
  },
  {
    heading: "Changes to this policy",
    body: "This is a draft and will change, both as it goes through legal review and as the product develops. When a change materially affects how we handle your information we will tell you in the app or by email rather than only editing this page.",
  },
  {
    heading: "Contacting us about privacy",
    body: "Privacy questions, data requests and complaints go to the privacy contact on our contact page. That address is currently a marked placeholder — the channel is not live yet, and this section will be updated with a real, monitored address before AutoCare is offered as a finished service.",
  },
];

function Privacy() {
  return (
    <LegalPage
      title="Privacy Policy"
      effectiveNote="This policy describes what AutoCare collects about you and your vehicles, why, who it is shared with, and what you can ask us to do about it."
      sections={sections}
    />
  );
}
