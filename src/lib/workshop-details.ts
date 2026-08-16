import { toISODate, type Provider } from "@/lib/autocare-data";

/** Deterministic hash so derived demo content stays stable between renders. */
function hash(str: string) {
  let h = 0;
  for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) % 9973;
  return h;
}

export interface WorkshopReview {
  id: string;
  author: string;
  rating: number;
  date: string;
  body: string;
}

const authors = ["Chinedu O.", "Aisha B.", "Tunde A.", "Ngozi E.", "Samuel K.", "Fatima Y."];
const bodies = [
  "Diagnosis was quick and they explained every line on the invoice before starting work. My car has been smooth since the service.",
  "Booked through AutoCare and the slot was honoured on time. Friendly team, clean workspace and fair pricing for the work done.",
  "Good workmanship overall. They kept me updated while waiting and the record showed up in my vehicle history right after payment.",
  "Sorted a fault two other workshops missed. Slightly busy on weekends, so book an early slot if you can.",
];

/** Reviews derived from the provider so every workshop shows its own content. */
export function workshopReviews(p: Provider): WorkshopReview[] {
  const seed = hash(p.id + p.name);
  const count = 3 + (seed % 2);
  return Array.from({ length: count }, (_, i) => {
    const s = hash(`${p.id}-${i}`);
    return {
      id: `${p.id}-r${i}`,
      author: authors[(seed + i * 3) % authors.length],
      rating: Math.min(5, Math.max(3, Math.round(p.rating) - (s % 2 ? 0 : 1))),
      date: new Date(2026, 6 - (i % 6), 3 + (s % 22)).toISOString().slice(0, 10),
      body: bodies[(s + i) % bodies.length],
    };
  });
}

/** Approximate star distribution consistent with the headline rating. */
export function ratingBreakdown(p: Provider): { stars: number; count: number }[] {
  const weights = [0.72, 0.18, 0.06, 0.03, 0.01].map((w, i) =>
    i === 0 ? w - (5 - p.rating) * 0.12 : w + (5 - p.rating) * 0.03,
  );
  const total = weights.reduce((a, b) => a + Math.max(b, 0.005), 0);
  return weights.map((w, i) => ({
    stars: 5 - i,
    count: Math.max(1, Math.round((Math.max(w, 0.005) / total) * p.reviews)),
  }));
}

export interface OpenStatus {
  open: boolean;
  label: string;
  detail: string;
}

/** Parses the human "Mon–Sat · 8:00 – 18:00" hours string into an open/closed state. */
export function openStatus(p: Provider, now = new Date()): OpenStatus {
  if (/24\s*hours/i.test(p.hours)) {
    return { open: true, label: "Open now", detail: "Open 24 hours, every day" };
  }
  const [daysPart, timePart] = p.hours.split("·").map((s) => s.trim());
  const times = (timePart ?? "").match(/(\d{1,2}):(\d{2})/g) ?? [];
  const toMinutes = (t: string) => {
    const [h, m] = t.split(":").map(Number);
    return h * 60 + m;
  };
  const dayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const order = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  const today = dayNames[now.getDay()];

  let openDays = order;
  if (/daily/i.test(daysPart ?? "")) openDays = order;
  else {
    const range = (daysPart ?? "").split(/[–-]/).map((s) => s.trim().slice(0, 3));
    if (range.length === 2 && order.includes(range[0]) && order.includes(range[1])) {
      openDays = order.slice(order.indexOf(range[0]), order.indexOf(range[1]) + 1);
    }
  }

  const dayOpen = openDays.includes(today);
  const minutes = now.getHours() * 60 + now.getMinutes();
  const withinHours =
    times.length === 2 ? minutes >= toMinutes(times[0]) && minutes < toMinutes(times[1]) : true;

  if (!dayOpen) return { open: false, label: "Currently closed", detail: `Opens ${p.hours}` };
  if (!withinHours)
    return { open: false, label: "Currently closed", detail: `Today: ${timePart ?? p.hours}` };
  return { open: true, label: "Open now", detail: `Today: ${timePart ?? p.hours}` };
}

/** Booking days shown on the details page, mirroring the booking flow's availability. */
export function availableDays(p: Provider, from = new Date(), count = 7) {
  return Array.from({ length: count }, (_, i) => {
    const d = new Date(from);
    d.setDate(from.getDate() + i + 1);
    // Local date parts, matching BookingFlow's nextDays — otherwise the days
    // listed here drift a day from the ones the booking dialog offers.
    const iso = toISODate(d);
    return { date: iso, available: hash(p.id + iso) % 5 !== 0 };
  });
}

export function mapsDirectionsUrl(p: Provider) {
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(`${p.name}, ${p.address}`)}`;
}
