import { useState } from "react";
import { toast } from "sonner";
import { Copy, Link2, RefreshCw, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Panel } from "@/components/autocare/ui";
import { useAutoCare } from "@/lib/autocare-store";
import { formatDate } from "@/lib/autocare-data";

/** Optional lifetimes offered when minting a link. */
const LIFETIMES = [
  { label: "No expiry", days: null },
  { label: "7 days", days: 7 },
  { label: "30 days", days: 30 },
  { label: "90 days", days: 90 },
] as const;

const expiryFor = (days: number | null) =>
  days === null ? null : new Date(Date.now() + days * 86_400_000).toISOString();

/**
 * Owner-facing share controls for one vehicle's passport.
 *
 * Shared by the passport page and the passport dialog so the two surfaces
 * cannot drift — they previously carried copies of this block. Every mutation
 * is write-through via the store's RPC-backed helpers, so nothing here reports
 * success before the database has accepted it.
 */
export function PassportSharePanel({ vehicleId }: { vehicleId: string }) {
  const { state, createShareLink, revokeShareLink } = useAutoCare();
  const [busy, setBusy] = useState<"create" | "revoke" | null>(null);
  const [days, setDays] = useState<number | null>(null);

  const share = state.shares[vehicleId];
  const shareUrl =
    share && typeof window !== "undefined"
      ? `${window.location.origin}/passport/${share.token}`
      : undefined;

  const generate = async () => {
    if (busy) return;
    setBusy("create");
    try {
      await createShareLink(vehicleId, expiryFor(days));
      toast.success(
        share ? "New link generated — the old one no longer works" : "Share link ready",
      );
    } catch {
      // The store logs the underlying error; the owner gets copy they can act on.
      toast.error("We couldn't create the link. Check your connection and try again.");
    } finally {
      setBusy(null);
    }
  };

  const revoke = async () => {
    if (busy) return;
    setBusy("revoke");
    try {
      await revokeShareLink(vehicleId);
      toast("Share link revoked — it no longer opens");
    } catch {
      toast.error("We couldn't revoke the link. Check your connection and try again.");
    } finally {
      setBusy(null);
    }
  };

  return (
    <Panel title="Share this passport">
      {shareUrl && share ? (
        <div className="space-y-3">
          <p className="break-all rounded-xl border border-border bg-surface p-3 text-xs">
            {shareUrl}
          </p>
          <p className="text-[11px] text-muted-foreground">
            Active since {formatDate(share.createdAt.slice(0, 10))} ·{" "}
            {share.expiresAt
              ? `expires ${formatDate(share.expiresAt.slice(0, 10))}`
              : "no expiry — revoke it when the sale is done"}
          </p>
          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              variant="secondary"
              className="min-h-11"
              onClick={() => {
                navigator.clipboard?.writeText(shareUrl);
                toast.success("Link copied");
              }}
            >
              <Copy /> Copy link
            </Button>
            <Button
              size="sm"
              variant="secondary"
              className="min-h-11"
              disabled={busy !== null}
              aria-busy={busy === "create"}
              onClick={() => void generate()}
            >
              <RefreshCw /> {busy === "create" ? "Replacing…" : "Replace link"}
            </Button>
            <Button
              size="sm"
              variant="ghost"
              className="min-h-11"
              disabled={busy !== null}
              aria-busy={busy === "revoke"}
              onClick={() => void revoke()}
            >
              <Trash2 /> {busy === "revoke" ? "Revoking…" : "Revoke"}
            </Button>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-muted-foreground">Link lifetime</span>
            {LIFETIMES.map((option) => (
              <button
                key={option.label}
                type="button"
                aria-pressed={days === option.days}
                onClick={() => setDays(option.days)}
                className={
                  days === option.days
                    ? "min-h-9 rounded-full border border-primary bg-primary/15 px-3 text-xs font-medium text-primary"
                    : "min-h-9 rounded-full border border-border bg-surface px-3 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
                }
              >
                {option.label}
              </button>
            ))}
          </div>
          <Button
            size="sm"
            variant="secondary"
            className="min-h-11"
            disabled={busy !== null}
            aria-busy={busy === "create"}
            onClick={() => void generate()}
          >
            <Link2 /> {busy === "create" ? "Generating…" : "Generate shareable link"}
          </Button>
        </div>
      )}
      <p className="mt-3 text-[11px] leading-relaxed text-muted-foreground">
        Anyone with the link can view this vehicle's passport without signing in — read-only, and
        only this vehicle. They see the service history with its verification status, the health
        score, and document names with expiry dates. They never see your contact details, your other
        vehicles, your expenses, or the document files themselves. Revoke the link at any time.
      </p>
    </Panel>
  );
}
