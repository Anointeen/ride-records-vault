/**
 * Appointment availability for the booking flow.
 *
 * The bookable times themselves are real provider data — `service_providers.slots`
 * in Supabase, surfaced as `Provider.slots`. Which of those slots is open on a
 * given day is derived from a deterministic hash of the provider id and the date,
 * the same rule the booking dialog has always used, so availability stays stable
 * between renders instead of flickering. Past dates and times are never bookable.
 *
 * This module exists so the date grid, the slot list and the pre-submit
 * revalidation all read from one definition instead of three copies.
 */
import { isPastSlot, toISODate, todayISO, type Provider } from "@/lib/autocare-data";

/** Deterministic pseudo-availability so slots stay stable between renders. */
function hash(str: string) {
  let h = 0;
  for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) % 9973;
  return h;
}

/** How many days ahead the quick date strip offers. */
export const QUICK_DAYS = 14;

/** How far ahead the calendar will let someone book. */
export const BOOKING_WINDOW_DAYS = 90;

/**
 * Consecutive calendar dates starting today — every day in the window, not only
 * the open ones, so the strip and the calendar can show a date as disabled
 * rather than hiding it. Today is included because a slot later today is a
 * legitimate booking; it falls away on its own once its last slot has passed.
 */
export function bookingDays(count = QUICK_DAYS, from = todayISO()): string[] {
  const start = new Date(`${from}T00:00:00`);
  return Array.from({ length: count }, (_, i) => {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    return toISODate(d);
  });
}

/** The last date that can be booked. */
export function lastBookableDay(from = todayISO()): string {
  const d = new Date(`${from}T00:00:00`);
  d.setDate(d.getDate() + BOOKING_WINDOW_DAYS);
  return toISODate(d);
}

/** Whether the workshop takes bookings that day at all, ignoring the clock. */
function isDayOpen(provider: Provider | undefined, date: string): boolean {
  if (!provider || !date) return false;
  if (isPastSlot(date)) return false;
  if (date > lastBookableDay()) return false;
  return hash(provider.id + date) % 5 !== 0;
}

export function isSlotAvailable(
  provider: Provider | undefined,
  date: string,
  time: string,
): boolean {
  if (!provider || !date || !time) return false;
  if (!isDayOpen(provider, date)) return false;
  if (isPastSlot(date, time)) return false;
  return hash(provider.id + date + time) % 4 !== 0;
}

/** Every slot the provider lists for that day, with its bookable state. */
export interface Slot {
  time: string;
  label: string;
  available: boolean;
}

export type SlotPeriod = "Morning" | "Afternoon" | "Evening";

export interface SlotGroup {
  period: SlotPeriod;
  slots: Slot[];
}

const periodOf = (time: string): SlotPeriod => {
  const hour = Number(time.split(":")[0]);
  if (!Number.isFinite(hour) || hour < 12) return "Morning";
  if (hour < 17) return "Afternoon";
  return "Evening";
};

/** "08:30" → "8:30 AM". Display only — bookings still store the 24-hour value. */
export function formatTimeLabel(time: string): string {
  const [rawHour, rawMinute] = time.split(":");
  const hour = Number(rawHour);
  const minute = Number(rawMinute);
  if (!Number.isFinite(hour) || !Number.isFinite(minute)) return time;
  const suffix = hour < 12 ? "AM" : "PM";
  const twelve = hour % 12 === 0 ? 12 : hour % 12;
  return `${twelve}:${String(minute).padStart(2, "0")} ${suffix}`;
}

const PERIOD_ORDER: SlotPeriod[] = ["Morning", "Afternoon", "Evening"];

/**
 * The provider's slots for one date, grouped by time of day. Groups with no
 * slots at all are dropped; a group that only holds unavailable slots is kept,
 * so the UI can show them struck through rather than silently shrinking.
 */
export function groupSlots(provider: Provider | undefined, date: string): SlotGroup[] {
  if (!provider || !date) return [];
  const slots = [...provider.slots].sort((a, b) => a.localeCompare(b));
  return PERIOD_ORDER.map((period) => ({
    period,
    slots: slots
      .filter((time) => periodOf(time) === period)
      .map((time) => ({
        time,
        label: formatTimeLabel(time),
        available: isSlotAvailable(provider, date, time),
      })),
  })).filter((group) => group.slots.length > 0);
}

/** Whether any slot at all can still be booked on that date. */
export function hasOpenSlots(provider: Provider | undefined, date: string): boolean {
  if (!provider || !date) return false;
  return provider.slots.some((time) => isSlotAvailable(provider, date, time));
}

/**
 * Whether a date can be picked. A day is only offered when it genuinely still
 * has a bookable slot, so a selectable date never leads to an empty time list —
 * which also drops today automatically once its last slot has passed.
 */
export function isDayAvailable(provider: Provider | undefined, date: string): boolean {
  return isDayOpen(provider, date) && hasOpenSlots(provider, date);
}

/** The soonest date that still has an open slot, for "choose another date". */
export function nextOpenDay(provider: Provider | undefined, from = todayISO()): string | undefined {
  if (!provider) return undefined;
  return bookingDays(BOOKING_WINDOW_DAYS, from).find((d) => hasOpenSlots(provider, d));
}
