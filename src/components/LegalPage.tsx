import { Link } from "@tanstack/react-router";
import { AlertTriangle } from "lucide-react";
import { PublicPageShell, PublicPanel } from "@/components/PublicPageShell";

export interface LegalSection {
  heading: string;
  body: string;
}

/**
 * Shared layout for the Privacy Policy and Terms of Service.
 *
 * Previously defined inside the terms route and imported by the privacy route;
 * it lives here now because two routes and the public page chrome all share it.
 *
 * The draft banner is not optional decoration. This text was drafted to describe
 * what the product actually does, but it has not been reviewed by a lawyer, and
 * a reader has no way to tell that from well-formatted prose alone. It is stated
 * at the top of the page, in the metadata description, and again at the bottom.
 */
export function LegalPage({
  title,
  effectiveNote,
  sections,
}: {
  title: string;
  /** What the document covers, in a sentence, above the sections. */
  effectiveNote: string;
  sections: LegalSection[];
}) {
  return (
    <PublicPageShell title={title}>
      <div
        role="note"
        className="mt-4 flex gap-3 rounded-2xl border border-warning/60 bg-warning/10 p-4 sm:p-5"
      >
        <AlertTriangle className="mt-0.5 size-5 shrink-0 text-warning" aria-hidden="true" />
        <div className="min-w-0 text-sm">
          <p className="font-semibold text-foreground">
            Draft — not legal advice, and not yet reviewed
          </p>
          <p className="mt-1 leading-6 text-muted-foreground">
            This document is a working draft written to describe how AutoCare currently handles your
            information. It has <strong className="text-foreground">not</strong> been reviewed or
            approved by a qualified lawyer and is not a final, binding agreement. Do not rely on it
            as a legal commitment. It will be replaced with reviewed text before AutoCare is offered
            as a finished service.
          </p>
        </div>
      </div>

      <p className="mt-4 text-sm leading-6 text-muted-foreground">{effectiveNote}</p>
      <p className="mt-2 text-xs text-muted-foreground">Draft last revised 5 September 2026</p>

      <div className="mt-6 space-y-4">
        {sections.map((s) => (
          <PublicPanel key={s.heading} heading={s.heading}>
            <p className="whitespace-pre-line">{s.body}</p>
          </PublicPanel>
        ))}
      </div>

      <div className="mt-6 rounded-2xl border border-dashed border-warning/60 bg-warning/10 p-4 text-sm sm:p-5">
        <p className="text-muted-foreground">
          <strong className="text-foreground">Reminder:</strong> the above is draft content pending
          legal review. Questions in the meantime go to{" "}
          <Link to="/contact" className="text-primary">
            our contact page
          </Link>
          , where the published addresses are still placeholders.
        </p>
      </div>
    </PublicPageShell>
  );
}
