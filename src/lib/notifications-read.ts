import { useEffect, useMemo, useState } from "react";

/**
 * Device-local read state for the notification feed, in the same spirit as
 * account-settings: keyed by user id so two accounts on one browser never see
 * each other's state, and stored as the set of notification ids already seen.
 *
 * Ids rather than a timestamp: notification dates are day-precision, so two
 * notices created on the same day could not be told apart by date alone.
 */
const keyFor = (userId: string | null | undefined) =>
  userId ? `autocare.notifications.read.v1:${userId}` : null;

function readSeen(userId: string | null | undefined): string[] {
  const key = keyFor(userId);
  if (!key || typeof localStorage === "undefined") return [];
  try {
    const raw = localStorage.getItem(key);
    const parsed: unknown = raw ? JSON.parse(raw) : null;
    return Array.isArray(parsed) ? parsed.filter((v): v is string => typeof v === "string") : [];
  } catch {
    return []; // corrupt or unavailable storage just means "nothing seen yet"
  }
}

function writeSeen(userId: string | null | undefined, ids: string[]) {
  const key = keyFor(userId);
  if (!key || typeof localStorage === "undefined") return;
  try {
    localStorage.setItem(key, JSON.stringify(ids));
  } catch {
    /* storage unavailable — the dot simply returns on the next load */
  }
}

/**
 * Counts notifications this user has not seen, and marks everything currently
 * in the feed as seen while `viewing` is true.
 *
 * @param ids the notifications on screen — scoped to the selected vehicle, and
 *   what the returned count is measured over.
 * @param viewing true while the notifications page is open.
 * @param knownIds every notification the account has, across all vehicles. Read
 *   state is kept for these and pruned for anything else, so switching vehicles
 *   never discards what was already read. Defaults to `ids` for callers that
 *   have no wider list.
 */
export function useUnreadNotifications(
  userId: string | null | undefined,
  ids: string[],
  viewing: boolean,
  knownIds: string[] = ids,
): number {
  const [seen, setSeen] = useState<string[]>([]);
  // Until storage has been read, report nothing unread rather than flashing a
  // dot that is about to disappear.
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    setSeen(readSeen(userId));
    setLoaded(true);
  }, [userId]);

  // Stable dependencies for "what is on screen" and "what exists at all".
  const idKey = ids.join(",");
  const knownKey = knownIds.join(",");

  useEffect(() => {
    if (!viewing || !userId || !loaded) return;
    const current = idKey ? idKey.split(",") : [];
    const known = new Set(knownKey ? knownKey.split(",") : []);
    setSeen((prev) => {
      // Add what is on screen to what was already read — never replace. `ids` is
      // scoped to the selected vehicle, so replacing it would forget the other
      // vehicles' read state and make their notifications unread again the
      // moment the user switched back.
      const next = prev.concat(current.filter((id) => !prev.includes(id)));
      // Pruned against every notification that still exists, not just the
      // visible ones, so the entry cannot grow without bound while deleted
      // notifications still drop out.
      const kept = next.filter((id) => known.has(id));
      const unchanged = kept.length === prev.length && kept.every((id, i) => id === prev[i]);
      if (unchanged) return prev;
      writeSeen(userId, kept);
      return kept;
    });
  }, [viewing, userId, loaded, idKey, knownKey]);

  const seenSet = useMemo(() => new Set(seen), [seen]);
  if (!loaded) return 0;
  return ids.reduce((count, id) => (seenSet.has(id) ? count : count + 1), 0);
}
