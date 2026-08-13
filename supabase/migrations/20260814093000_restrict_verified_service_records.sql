-- Close the customer-controlled path to verification_status = 'verified'.
--
-- The previous INSERT policy allowed a verified record whenever booking_id was
-- set. That escape hatch was satisfiable by the customer alone: the bookings
-- policy is FOR ALL with no constraint on status, so an owner can set their own
-- booking to 'completed' and then insert a record referencing it. The
-- enforce_verified_service_record() trigger re-checks only that the booking is
-- completed and belongs to the same user -- both facts the customer controls --
-- so it could not catch this.
--
-- Customers may now insert self-reported records only. The UPDATE and DELETE
-- policies already refuse to touch a verified row, so INSERT was the last
-- customer-writable path to 'verified'.
--
-- Nothing here relaxes any existing restriction, no existing rows are modified,
-- and the trigger is deliberately left in place as a second line of defence.
-- Writing 'verified' will become possible again only through an authorised
-- provider-side path, which does not exist yet.

DROP POLICY IF EXISTS "Users add self-reported records" ON public.service_records;

CREATE POLICY "Users add self-reported records"
ON public.service_records
FOR INSERT TO authenticated
WITH CHECK (
  auth.uid() = user_id
  AND verification_status = 'self_reported'
);
