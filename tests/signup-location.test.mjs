/**
 * Location on sign-up: what the form validates, and how the value reaches the
 * profiles row.
 *
 * `profileSeed` is executed against the real module. The form's own validation
 * lives inline in the route component and the trigger lives in SQL, so those two
 * are asserted structurally — stated plainly here rather than implied, and
 * chosen to catch the properties that would be silently lost in a later edit.
 */
import { readFileSync, readdirSync } from "node:fs";
import { bundle } from "./build.mjs";

export default async function run({ check, section }) {
  const form = readFileSync("src/routes/auth.sign-up.tsx", "utf8");
  const sqlFile = readdirSync("supabase/migrations").find((f) => f.includes("profile_location"));
  const sql = readFileSync(`supabase/migrations/${sqlFile}`, "utf8");

  section("The form collects and validates both fields");
  check("state is in the form state", /state: "",/.test(form));
  check("city is in the form state", /city: "",/.test(form));
  check(
    "state is required, matching the first-name pattern",
    /if \(!form\.state\) next\.state = "Please select your state\.";/.test(form),
  );
  check(
    "city is required",
    /if \(!form\.city\) next\.city = "Please select your city\.";/.test(form),
  );
  check(
    "both are validated before the network call, like every other field",
    form.indexOf("next.state") < form.indexOf("supabase.auth.signUp"),
  );
  check(
    "errors render through the existing FieldError helper",
    /<FieldError id="state-error">\{errors\.state\}<\/FieldError>/.test(form) &&
      /<FieldError id="city-error">\{errors\.city\}<\/FieldError>/.test(form),
  );
  check(
    "the selects come from the shared component, not a local copy",
    /import \{ CitySelect, StateSelect \} from "@\/components\/LocationSelects";/.test(form),
  );

  section("Changing state cannot leave a stale city behind");
  check(
    "the state handler clears city",
    /onChange=\{\(state\) => setForm\(\(f\) => \(\{ \.\.\.f, state, city: "" \}\)\)\}/.test(form),
  );
  check("the city select is driven by the chosen state", /state=\{form\.state\}/.test(form));

  section("The value reaches auth metadata, which is what the trigger reads");
  check("state is sent in the signUp metadata", /state: form\.state,/.test(form));
  check("city is sent in the signUp metadata", /city: form\.city,/.test(form));
  check(
    "the existing metadata keys are untouched",
    /first_name: form\.firstName\.trim\(\)/.test(form) &&
      /last_name: form\.lastName\.trim\(\)/.test(form) &&
      /phone: form\.phone\.trim\(\)/.test(form),
  );
  check("Google OAuth signup is untouched", /<GoogleButton/.test(form));

  section("The trigger persists it, and still works without it");
  check(
    "the columns are added with the profiles convention",
    /ADD COLUMN IF NOT EXISTS state text NOT NULL DEFAULT ''/.test(sql) &&
      /ADD COLUMN IF NOT EXISTS city text NOT NULL DEFAULT ''/.test(sql),
  );
  check(
    "handle_new_user now inserts state and city",
    /INSERT INTO public\.profiles \(id, first_name, last_name, email, phone, state, city\)/.test(
      sql,
    ),
  );
  check(
    "both fall back to empty, so OAuth signups still insert cleanly",
    /COALESCE\(NEW\.raw_user_meta_data ->> 'state', ''\)/.test(sql) &&
      /COALESCE\(NEW\.raw_user_meta_data ->> 'city', ''\)/.test(sql),
  );
  check(
    "the function keeps SECURITY DEFINER and its pinned search_path",
    /SECURITY DEFINER\s*\nSET search_path = public/.test(sql),
  );
  check("it keeps ON CONFLICT (id) DO NOTHING", /ON CONFLICT \(id\) DO NOTHING/.test(sql));
  check(
    "execute stays revoked from the API roles",
    /REVOKE ALL ON FUNCTION public\.handle_new_user\(\) FROM PUBLIC, anon, authenticated;/.test(
      sql,
    ),
  );
  check(
    "the region index is present",
    /CREATE INDEX IF NOT EXISTS profiles_state_city_idx/.test(sql),
  );
  check(
    "no data is modified and no policy changes",
    !/DELETE FROM|TRUNCATE|DROP TABLE|CREATE POLICY|ROW LEVEL SECURITY/i.test(sql),
  );
  check(
    "only profiles is altered",
    (sql.match(/ALTER TABLE public\.(\w+)/g) ?? []).every((m) => m.endsWith("profiles")),
  );

  section("profileSeed carries location for accounts the trigger missed");
  const { profileSeed } = await bundle("src/lib/auth.tsx", {
    "integrations/supabase/client": "supabase-client.mjs",
  });
  const seeded = profileSeed({
    id: "u1",
    email: "driver@example.com",
    user_metadata: {
      first_name: "Ada",
      last_name: "Obi",
      phone: "+234800",
      state: "Lagos",
      city: "Ikeja",
    },
  });
  check("state is seeded", seeded.state === "Lagos", JSON.stringify(seeded));
  check("city is seeded", seeded.city === "Ikeja");
  check(
    "the existing fields still seed",
    seeded.first_name === "Ada" && seeded.phone === "+234800",
  );

  const oauth = profileSeed({
    id: "u2",
    email: "google@example.com",
    user_metadata: { full_name: "Chidi Eze" },
  });
  check(
    "an OAuth user with no location seeds empty strings, not undefined",
    oauth.state === "" && oauth.city === "",
    JSON.stringify(oauth),
  );
  check(
    "and their name still derives from full_name",
    oauth.first_name === "Chidi" && oauth.last_name === "Eze",
  );

  section("Account -> Location is the backfill surface, now database-backed");
  const account = readFileSync("src/routes/_authenticated/account.$section.tsx", "utf8");
  // The panel seeds through resolveLocationPrefill, which returns the profile
  // whenever it holds anything and only falls back to the old device values as a
  // prefill. The profile-wins rule itself is covered behaviourally in
  // location-prefill.test.mjs; this pins the wiring.
  check(
    "state/city are seeded from the profile, with storage only as a prefill",
    /const locationOf = useCallback\(\s*\(\) => resolveLocationPrefill\(profile, settings\)/.test(
      account,
    ),
  );
  check(
    "what counts as saved is the profile, never the prefill",
    /const savedLocation = \{ state: profile\?\.state \?\? "", city: profile\?\.city \?\? "" \};/.test(
      account,
    ),
  );
  check(
    "saving writes them through updateProfile",
    /await updateProfile\(\{ state: location\.state, city: location\.city \}\)/.test(account),
  );
  check(
    "the panel uses the same shared selects as sign-up",
    /<StateSelect/.test(account) && /<CitySelect/.test(account),
  );
  check("country is still the per-device setting it was", /value=\{draft\.country\}/.test(account));
  check(
    "success is only reported after the write resolves",
    /await updateProfile\([\s\S]{0,120}\}\);[\s\S]{0,120}toast\.success\("Location saved"\)/.test(
      account,
    ),
  );
}
