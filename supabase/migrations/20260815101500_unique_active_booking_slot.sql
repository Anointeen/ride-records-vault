-- Database-level protection against double-booking a provider slot.
--
-- The booking dialog checks availability before submitting, but that check is
-- advisory: two clients can both read a slot as free and submit at the same
-- moment. This index makes PostgreSQL the final authority, whichever client
-- sends the request.
--
-- Only bookings that actually occupy the bay participate:
--
--   pending      - requested, the workshop is holding the slot
--   confirmed    - accepted
--   in_progress  - the vehicle is there now
--
-- Excluded, deliberately:
--
--   cancelled    - the slot is released and must be bookable again
--   completed    - historical; it must not reserve the slot forever
--
-- These are the exact values allowed by the bookings.status CHECK constraint in
-- 20260803065622; no new status values are introduced.
--
-- provider_id is nullable and NULLs are distinct in a unique index, so bookings
-- with no provider attached never collide with each other. That is correct: such
-- a booking is not holding any particular workshop's slot.
--
-- Rescheduling a booking to a slot it already occupies does not self-conflict —
-- the index entry belongs to that same row.
--
-- No data is written, modified or deleted here. If two active bookings already
-- share a slot, CREATE UNIQUE INDEX fails and the migration aborts rather than
-- silently discarding a booking. See the conflict query in the task report.

CREATE UNIQUE INDEX IF NOT EXISTS bookings_active_slot_idx
  ON public.bookings (provider_id, booking_date, booking_time)
  WHERE status IN ('pending', 'confirmed', 'in_progress');
