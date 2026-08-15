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
 * Only ids still present in the feed are stored, so the entry cannot grow
 * without bound as old notifications disappear.
 *
 * @param viewing true while the notifications page is open.
 */
export function useUnreadNotifications(
  userId: string | null | undefined,
  ids: string[],
  viewing: boolean,
): number {
  const [seen, setSeen] = useState<string[]>([]);
  // Until storage has been read, report nothing unread rather than flashing a
  // dot that is about to disappear.
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    setSeen(readSeen(userId));
    setLoaded(true);
  }, [userId]);

  // A stable dependency for "which notifications exist right now".
  const idKey = ids.join(",");

  useEffect(() => {
    if (!viewing || !userId || !loaded) return;
    const current = idKey ? idKey.split(",") : [];
    setSeen((prev) => {
      const unchanged = prev.length === current.length && current.every((id) => prev.includes(id));
      if (unchanged) return prev;
      writeSeen(userId, current);
      return current;
    });
  }, [viewing, userId, loaded, idKey]);

  const seenSet = useMemo(() => new Set(seen), [seen]);
  if (!loaded) return 0;
  return ids.reduce((count, id) => (seenSet.has(id) ? count : count + 1), 0);
}
