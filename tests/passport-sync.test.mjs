/**
 * Share links in the persistence layer.
 *
 * Two properties matter here: a revoked or expired link must never come back
 * from the database as usable, and share rows must no longer travel in the
 * debounced diff-sync — a revoke that sits in a timer is a link that is still
 * live, so minting and revoking are write-through RPCs instead.
 */
import { readFileSync } from "node:fs";
import { bundle } from "./build.mjs";

const USER = "11111111-1111-4111-8111-000000000001";
const past = "2020-01-01T00:00:00Z";
const future = "2099-01-01T00:00:00Z";

export default async function run({ check, section }) {
  const { loadGarage, syncGarage, emptyState } = await bundle("src/lib/autocare-sync.ts", {
    "integrations/supabase/client": "supabase-client.mjs",
  });

  const share = (over) => ({
    id: `s-${over.token}`,
    user_id: USER,
    vehicle_id: over.vehicle_id,
    token: over.token,
    created_at: "2026-09-01T10:00:00Z",
    revoked_at: null,
    expires_at: null,
    ...over,
  });

  const load = async (shares) => {
    globalThis.__db = { calls: [], tables: { vehicle_shares: shares } };
    return loadGarage(USER);
  };

  section("Only live links are loaded");
  {
    const state = await load([
      share({ vehicle_id: "veh-1", token: "live" }),
      share({ vehicle_id: "veh-2", token: "revoked", revoked_at: past }),
      share({ vehicle_id: "veh-3", token: "expired", expires_at: past }),
      share({ vehicle_id: "veh-4", token: "not-yet-expired", expires_at: future }),
    ]);
    check("an active link is loaded", state.shares["veh-1"]?.token === "live");
    check(
      "a revoked link is not",
      state.shares["veh-2"] === undefined,
      JSON.stringify(state.shares["veh-2"]),
    );
    check(
      "an expired link is not",
      state.shares["veh-3"] === undefined,
      JSON.stringify(state.shares["veh-3"]),
    );
    check("a link with a future expiry is", state.shares["veh-4"]?.token === "not-yet-expired");
    check(
      "the lifetime is carried through for the owner's UI",
      state.shares["veh-4"]?.expiresAt === future && state.shares["veh-1"]?.expiresAt === null,
      JSON.stringify(state.shares["veh-4"]),
    );
    check("so is when it was created", state.shares["veh-1"]?.createdAt === "2026-09-01T10:00:00Z");
  }

  section("Rows written before the lifecycle migration still read as active");
  {
    const state = await load([
      {
        id: "s-old",
        user_id: USER,
        vehicle_id: "veh-1",
        token: "legacy",
        created_at: "2026-08-01T00:00:00Z",
      },
    ]);
    check(
      "a row with neither column is treated as live",
      state.shares["veh-1"]?.token === "legacy",
    );
    check("and reports no expiry", state.shares["veh-1"]?.expiresAt === null);
  }

  section("The diff-sync no longer touches share rows");
  {
    globalThis.__db = { calls: [], tables: {} };
    const before = {
      ...emptyState,
      shares: { "veh-1": { token: "t1", createdAt: past, expiresAt: null } },
    };
    const after = { ...emptyState, shares: {} };
    await syncGarage(USER, before, after);
    const touched = globalThis.__db.calls.filter(
      (c) => c.table === "vehicle_shares" && c.op !== "select",
    );
    check(
      "revoking a link locally writes nothing to vehicle_shares",
      touched.length === 0,
      JSON.stringify(touched),
    );

    globalThis.__db = { calls: [], tables: {} };
    await syncGarage(USER, { ...emptyState, shares: {} }, before);
    const written = globalThis.__db.calls.filter(
      (c) => c.table === "vehicle_shares" && c.op !== "select",
    );
    check(
      "adding a link locally writes nothing either",
      written.length === 0,
      JSON.stringify(written),
    );
  }

  section("Unrelated tables still sync exactly as before");
  {
    globalThis.__db = { calls: [], tables: {} };
    const withVehicle = {
      ...emptyState,
      vehicles: [
        {
          id: "veh-1",
          nickname: "A",
          make: "Toyota",
          model: "Corolla",
          year: 2019,
          trim: "",
          transmission: "",
          fuelType: "",
          mileage: 1000,
          plate: "P",
          vin: "V",
          photo: "",
          ownedSince: "2026-01-01",
        },
      ],
    };
    await syncGarage(USER, emptyState, withVehicle);
    check(
      "a vehicle is still upserted",
      globalThis.__db.calls.some((c) => c.op === "upsert" && c.table === "vehicles"),
    );
  }

  section("Tokens are never minted in the browser");
  {
    const store = readFileSync("src/lib/autocare-store.tsx", "utf8");
    check(
      "createShareLink calls the database function",
      /createShareLink: async[\s\S]{0,600}createPassportShare\(vehicleId/.test(store),
    );
    check(
      "revokeShareLink calls the database function",
      /revokeShareLink: async[\s\S]{0,400}revokePassportShare\(vehicleId/.test(store),
    );
    check("no token is generated client-side any more", !/uid\(\)\.replace\(\/-\/g/.test(store));
    check(
      "local state changes only after the call resolves",
      /createPassportShare\(vehicleId, expiresAt\)[\s\S]{0,900}if \(error\)[\s\S]{0,700}patch\(/.test(
        store,
      ),
    );
    check(
      "a failed mint does not enter local state",
      /if \(error\) \{\s*console\.error\("\[AutoCare\] share link creation failed", error\);\s*throw error;/.test(
        store,
      ),
    );
    check(
      "a failed revoke does not clear local state",
      /if \(error\) \{\s*console\.error\("\[AutoCare\] share link revocation failed", error\);\s*throw error;/.test(
        store,
      ),
    );
  }
}
