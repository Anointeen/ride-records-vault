import { supabase } from "@/integrations/supabase/client";

/**
 * Thin seam over the passport RPCs.
 *
 * The generated `Database` types now describe these functions, so the calls are
 * fully typed and the temporary cast this module was created for is gone. It
 * stays as a single named entry point: the resolver and the store both go
 * through it, and it is the one place tests substitute.
 *
 * Note the method call — supabase-js's `rpc()` reads `this.rest`, so the
 * function must never be pulled off the client and invoked detached.
 */
export const createPassportShare = (vehicleId: string, expiresAt?: string | null) =>
  supabase.rpc("create_passport_share", {
    p_vehicle_id: vehicleId,
    ...(expiresAt ? { p_expires_at: expiresAt } : {}),
  });

export const revokePassportShare = (vehicleId: string) =>
  supabase.rpc("revoke_passport_share", { p_vehicle_id: vehicleId });

export const getSharedPassport = (token: string) =>
  supabase.rpc("get_shared_passport", { p_token: token });
