/**
 * Phase 2 isolation: what a share token can and cannot reach.
 *
 * Exercises the real resolveSharedPassport against a stub implementing the
 * contract get_shared_passport is specified to honour. The fixture contains a
 * second account with its own vehicle, service records and documents, so any
 * cross-account leak shows up as extra data rather than having to be inferred.
 */
import { bundle } from "./build.mjs";

const VALID = "valid-token-aaaaaaaaaaaaaaaaaaaaaaaaaaaa";
const REVOKED = "revoked-token-bbbbbbbbbbbbbbbbbbbbbbbbbb";
const EXPIRED = "expired-token-cccccccccccccccccccccccccc";
const FUTURE = "future-token-dddddddddddddddddddddddddd";

export default async function run({ check, section }) {
  const { resolveSharedPassport } = await bundle("src/lib/passport-share.server.ts", {
    "@/lib/passport-rpc": "passport-rpc.mjs",
  });
  const reset = () => {
    globalThis.__rpc.calls.length = 0;
    globalThis.__rpc.fail = null;
  };

  section("A valid token returns exactly one vehicle's curated passport");
  reset();
  const ok = await resolveSharedPassport(VALID);
  check("the passport resolves", !!ok);
  check("it is the shared vehicle", ok?.vehicle.id === "veh-1", ok?.vehicle.id);
  check("with its details mapped", ok?.vehicle.make === "Toyota" && ok?.vehicle.mileage === 82000);
  check("its maintenance is included", ok?.maintenance.length === 1);
  check("both of its service records are included", ok?.records.length === 2);
  check(
    "verification status is preserved, not flattened",
    (() => {
      const kinds = ok.records.map((r) => r.verification).sort();
      return kinds.join() === "self,verified";
    })(),
    JSON.stringify(ok?.records.map((r) => r.verification)),
  );
  check("its document metadata is included", ok?.documents.length === 1);

  section("Nothing from the other account leaks through");
  const blob = JSON.stringify(ok);
  check(
    "the owner's other vehicle is absent",
    !blob.includes("veh-2") && !blob.includes("VIN-OWNER-2"),
  );
  check(
    "the second account's vehicle is absent",
    !blob.includes("veh-other") && !blob.includes("VIN-OTHER"),
  );
  check("the second account's service record is absent", !blob.includes("Clutch"));
  check("the second account's document is absent", !blob.includes("Other insurance"));
  check("no user_id is carried in the payload", !blob.includes("user_id"));
  check("no owner id appears anywhere", !blob.includes("11111111-1111-4111-8111-000000000001"));
  check(
    "no email or profile field appears",
    !/email|profile|phone|first_name|last_name/i.test(blob),
  );
  check("no document file url appears", !/file_url|fileUrl/i.test(blob));
  check(
    "only the four expected top-level keys are returned",
    Object.keys(ok).sort().join() === "documents,maintenance,records,vehicle",
    Object.keys(ok).join(),
  );

  section("A token that should not work returns nothing");
  reset();
  check(
    "an unknown token returns null",
    (await resolveSharedPassport("no-such-token-zzzzzzzzzz")) === null,
  );
  check("a revoked token returns null", (await resolveSharedPassport(REVOKED)) === null);
  check("an expired token returns null", (await resolveSharedPassport(EXPIRED)) === null);
  check(
    "a token whose expiry is still ahead works",
    (await resolveSharedPassport(FUTURE)) !== null,
  );

  section("Malformed tokens are rejected before any database call");
  reset();
  check("an empty token returns null", (await resolveSharedPassport("")) === null);
  check("a whitespace token returns null", (await resolveSharedPassport("   ")) === null);
  check("a too-short token returns null", (await resolveSharedPassport("abc")) === null);
  check("an over-long token returns null", (await resolveSharedPassport("x".repeat(201))) === null);
  check(
    "none of those reached the database",
    globalThis.__rpc.calls.length === 0,
    JSON.stringify(globalThis.__rpc.calls),
  );

  section("The resolver calls exactly one function, and passes the token through");
  reset();
  await resolveSharedPassport(`  ${VALID}  `);
  check(
    "one call only",
    globalThis.__rpc.calls.length === 1,
    String(globalThis.__rpc.calls.length),
  );
  check("it is get_shared_passport", globalThis.__rpc.calls[0].fn === "get_shared_passport");
  check("the token is trimmed", globalThis.__rpc.calls[0].args.p_token === VALID);

  section("A database error is not leaked to the visitor");
  reset();
  globalThis.__rpc.fail = { message: 'relation "vehicle_shares" does not exist', code: "42P01" };
  const failed = await resolveSharedPassport(VALID);
  check("the resolver returns null rather than throwing", failed === null);

  section("The share link is read-only");
  const source = await import("node:fs").then((fs) =>
    fs.readFileSync("src/lib/passport-share.server.ts", "utf8"),
  );
  check("the resolver performs no writes", !/\.(insert|update|upsert|delete)\(/.test(source));
  check("it no longer uses the service-role client", !/supabaseAdmin|client\.server/.test(source));
}
