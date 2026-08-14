import { useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { CheckCircle2, ChevronRight, LifeBuoy, Mail, Paperclip } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { Panel } from "@/components/autocare/ui";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { emailValid } from "@/lib/account-settings";

const sections = {
  faqs: { title: "FAQs", blurb: "Answers to the most common AutoCare questions." },
  contact: { title: "Contact support", blurb: "Send our team a message." },
  report: { title: "Report a problem", blurb: "Tell us what went wrong." },
  "help-center": { title: "Help centre", blurb: "Guides for every part of AutoCare." },
} as const;

type SectionKey = keyof typeof sections;

export const Route = createFileRoute("/_authenticated/support/$section")({
  head: ({ params }) => {
    const meta = sections[params.section as SectionKey];
    const title = `${meta ? meta.title : "Help & support"} | AutoCare`;
    const description = meta
      ? `${meta.blurb} AutoCare help and support for vehicle owners.`
      : "AutoCare help and support for vehicle owners.";
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:type", content: "website" },
        { name: "twitter:card", content: "summary" },
      ],
    };
  },
  component: SupportSection,
});

const faqs = [
  {
    q: "What makes a service record “Verified”?",
    a: "A record is Verified only when the workshop that did the work confirms it through AutoCare. Everything you record yourself — including marking your own booking completed — stays Self-reported. Workshop confirmation isn't available yet, so new records are Self-reported for now. You can't set Verified yourself, and that limit is enforced by the database, not just the app, which is what keeps the passport meaningful to a buyer.",
  },
  {
    q: "How is the vehicle health score calculated?",
    a: "It combines overdue and upcoming maintenance, the depth of your service history, mileage patterns and document validity. Open the score on your dashboard to see the full breakdown and recommendations. It's an estimate, not a professional diagnosis.",
  },
  {
    q: "Can I manage more than one vehicle?",
    a: "Yes. Add vehicles from My Car and switch between them with the selector at the top of the dashboard. Health, maintenance, records, fuel, expenses and documents all follow the selected vehicle.",
  },
  {
    q: "Who can see my Digital Vehicle Passport?",
    a: "Nobody until you generate a share link. The shared page is read-only and shows vehicle details, health and service history with verification status — never your contact details, documents or expenses. You can revoke a link at any time.",
  },
  {
    q: "How do I export my passport as a PDF?",
    a: "Open the passport from My Car or Records, then choose Print / PDF and pick “Save as PDF” in your browser's print dialog. Allow pop-ups if nothing opens.",
  },
  {
    q: "Is my data stored on this device?",
    a: "For now, yes — your vehicles and records are saved locally in this browser. Cloud accounts will sync them across devices.",
  },
];

const guides = [
  {
    title: "Getting started",
    body: "Add your first vehicle, set your mileage and turn on reminders.",
  },
  { title: "Maintenance & reminders", body: "How due, soon and upcoming services are calculated." },
  {
    title: "Booking a workshop",
    body: "Provider, service, vehicle, date, time, review and confirm.",
  },
  { title: "Fuel & expenses", body: "Log fills, track efficiency and see cost per kilometre." },
  { title: "Documents", body: "Store insurance and roadworthiness with expiry alerts." },
  {
    title: "Digital Vehicle Passport",
    body: "Export, share and revoke access to your vehicle history.",
  },
];

const categories = ["Bookings", "Vehicle data", "Billing", "App bug", "Something else"];

function SupportForm({ kind }: { kind: "contact" | "report" }) {
  const [subject, setSubject] = useState("");
  const [category, setCategory] = useState("");
  const [email, setEmail] = useState("");
  const [description, setDescription] = useState("");
  const [attachment, setAttachment] = useState<string>("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [sent, setSent] = useState(false);

  if (sent) {
    return (
      <Panel>
        <div className="px-2 py-6 text-center">
          <CheckCircle2 className="mx-auto mb-3 size-8 text-success" />
          <p className="text-sm font-semibold">
            {kind === "report" ? "Problem reported" : "Message sent"}
          </p>
          <p className="mx-auto mt-1 max-w-sm text-xs text-muted-foreground">
            Reference #{Math.random().toString(36).slice(2, 8).toUpperCase()} — our team replies
            within one business day at {email || "your email"}.
          </p>
          <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:justify-center">
            <Button
              variant="secondary"
              className="min-h-11 w-full sm:w-auto"
              onClick={() => {
                setSent(false);
                setSubject("");
                setCategory("");
                setDescription("");
                setAttachment("");
              }}
            >
              Send another
            </Button>
            <Button asChild className="min-h-11 w-full sm:w-auto">
              <Link to="/profile">Back to profile</Link>
            </Button>
          </div>
        </div>
      </Panel>
    );
  }

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const next: Record<string, string> = {};
    if (subject.trim().length < 3) next.subject = "Add a short subject.";
    if (!category) next.category = "Choose a category.";
    if (!emailValid(email)) next.email = "Enter a valid email so we can reply.";
    if (description.trim().length < 15)
      next.description = "Please add at least 15 characters of detail.";
    setErrors(next);
    if (Object.keys(next).length) {
      toast.error("Fix the highlighted fields");
      return;
    }
    setSent(true);
    toast.success(kind === "report" ? "Problem reported" : "Message sent");
  };

  return (
    <Panel title={kind === "report" ? "Report details" : "Your message"}>
      <form className="space-y-4" onSubmit={submit} noValidate>
        <div className="min-w-0 space-y-1.5">
          <Label htmlFor="subject">Subject</Label>
          <Input
            id="subject"
            className="w-full"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            aria-invalid={!!errors.subject}
            aria-describedby={errors.subject ? "subject-error" : undefined}
          />
          {errors.subject ? (
            <p id="subject-error" role="alert" className="text-xs text-destructive">
              {errors.subject}
            </p>
          ) : null}
        </div>

        <div className="min-w-0 space-y-1.5">
          <Label htmlFor="category">Category</Label>
          <Select value={category} onValueChange={setCategory}>
            <SelectTrigger id="category" className="w-full" aria-invalid={!!errors.category}>
              <SelectValue placeholder="Choose a category" />
            </SelectTrigger>
            <SelectContent>
              {categories.map((c) => (
                <SelectItem key={c} value={c}>
                  {c}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {errors.category ? (
            <p id="category-error" role="alert" className="text-xs text-destructive">
              {errors.category}
            </p>
          ) : null}
        </div>

        <div className="min-w-0 space-y-1.5">
          <Label htmlFor="support-email">Reply-to email</Label>
          <Input
            id="support-email"
            type="email"
            inputMode="email"
            autoComplete="email"
            className="w-full"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            aria-invalid={!!errors.email}
            aria-describedby={errors.email ? "support-email-error" : undefined}
          />
          {errors.email ? (
            <p id="support-email-error" role="alert" className="text-xs text-destructive">
              {errors.email}
            </p>
          ) : null}
        </div>

        <div className="min-w-0 space-y-1.5">
          <Label htmlFor="description">Description</Label>
          <Textarea
            id="description"
            rows={6}
            className="min-h-32 w-full resize-y"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            aria-invalid={!!errors.description}
            aria-describedby={errors.description ? "description-error" : "description-hint"}
            placeholder={
              kind === "report"
                ? "What happened, what you expected, and the steps to reproduce it."
                : "Tell us how we can help."
            }
          />
          {errors.description ? (
            <p id="description-error" role="alert" className="text-xs text-destructive">
              {errors.description}
            </p>
          ) : (
            <p id="description-hint" className="text-xs text-muted-foreground">
              {description.trim().length}/15 characters minimum.
            </p>
          )}
        </div>

        <div className="min-w-0 space-y-1.5">
          <Label htmlFor="attachment">Attachment (optional)</Label>
          <Input
            id="attachment"
            type="file"
            accept="image/*,.pdf"
            className="w-full file:mr-3 file:text-xs"
            aria-describedby="attachment-hint"
            onChange={(e) => setAttachment(e.target.files?.[0]?.name ?? "")}
          />
          <p id="attachment-hint" className="break-words text-xs text-muted-foreground">
            {attachment ? `Attached: ${attachment}` : "Screenshots help us resolve issues faster."}
          </p>
        </div>

        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button asChild variant="secondary" className="min-h-11 w-full sm:w-auto">
            <Link to="/profile">Cancel</Link>
          </Button>
          <Button type="submit" className="min-h-11 w-full sm:w-auto">
            <Mail /> {kind === "report" ? "Submit report" : "Send message"}
          </Button>
        </div>
      </form>
    </Panel>
  );
}

function SupportSection() {
  const { section } = Route.useParams();
  const navigate = useNavigate();
  const meta = sections[section as SectionKey];

  if (!meta) {
    return (
      <AppShell
        title="Help & support"
        subtitle="Page not found"
        backTo="/profile"
        backLabel="Profile"
      >
        <Panel title="Not found">
          <p className="text-sm text-muted-foreground">
            That help page doesn't exist.{" "}
            <Link
              to="/support/$section"
              params={{ section: "faqs" }}
              className="text-primary underline"
            >
              Browse the FAQs
            </Link>
            .
          </p>
        </Panel>
      </AppShell>
    );
  }

  return (
    <AppShell title={meta.title} subtitle={meta.blurb} backTo="/profile" backLabel="Profile">
      <div className="space-y-4">
        {section === "faqs" && (
          <Panel title="Frequently asked questions">
            <Accordion type="single" collapsible className="w-full">
              {faqs.map((f, i) => (
                <AccordionItem key={f.q} value={`faq-${i}`}>
                  <AccordionTrigger className="min-h-11 gap-3 text-left text-sm">
                    <span className="min-w-0 break-words">{f.q}</span>
                  </AccordionTrigger>
                  <AccordionContent className="break-words text-xs leading-relaxed text-muted-foreground">
                    {f.a}
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </Panel>
        )}

        {section === "help-center" && (
          <Panel title="Guides">
            <ul className="grid gap-3 sm:grid-cols-2">
              {guides.map((g) => (
                <li
                  key={g.title}
                  className="min-w-0 rounded-2xl border border-border bg-surface p-4"
                >
                  <p className="break-words text-sm font-medium">{g.title}</p>
                  <p className="mt-1 break-words text-xs text-muted-foreground">{g.body}</p>
                </li>
              ))}
            </ul>
          </Panel>
        )}

        {(section === "contact" || section === "report") && (
          <SupportForm kind={section === "report" ? "report" : "contact"} />
        )}

        <Panel title="More help">
          <ul className="divide-y divide-border">
            {(Object.keys(sections) as SectionKey[])
              .filter((k) => k !== section)
              .map((k) => (
                <li key={k}>
                  <button
                    type="button"
                    onClick={() => navigate({ to: "/support/$section", params: { section: k } })}
                    className="grid min-h-11 w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-3 text-left text-sm"
                  >
                    <span className="truncate">{sections[k].title}</span>
                    <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
                  </button>
                </li>
              ))}
          </ul>
        </Panel>

        <p className="grid grid-cols-[auto_minmax(0,1fr)] items-start gap-2 pb-2 text-xs text-muted-foreground">
          <LifeBuoy className="mt-0.5 size-4 shrink-0" />
          <span>
            Typical reply time is one business day. Attach a screenshot with{" "}
            <Paperclip className="inline size-3" aria-hidden="true" /> to speed things up.
          </span>
        </p>
      </div>
    </AppShell>
  );
}
