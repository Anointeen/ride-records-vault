/**
 * The Nigerian state/city dataset and its helpers.
 *
 * Executed against the real module — these are behavioural, not structural.
 */
import { bundle } from "./build.mjs";

export default async function run({ check, section }) {
  const { NIGERIAN_STATES, STATE_NAMES, citiesForState, isValidState, isValidCity } = await bundle(
    "src/lib/nigeria-locations.ts",
  );

  section("Every state is covered, once");
  check("36 states plus the FCT", NIGERIAN_STATES.length === 37, String(NIGERIAN_STATES.length));
  check("no duplicate state names", new Set(STATE_NAMES).size === STATE_NAMES.length);
  check(
    "the FCT is present under its official name",
    STATE_NAMES.includes("Federal Capital Territory"),
  );
  check(
    "a few states spot-check correctly",
    ["Lagos", "Kano", "Rivers", "Borno", "Ekiti"].every((s) => STATE_NAMES.includes(s)),
  );
  check(
    "no state name carries a redundant 'State' suffix",
    STATE_NAMES.every((s) => !/\sState$/.test(s)),
    STATE_NAMES.filter((s) => /\sState$/.test(s)).join(),
  );

  section("Every state has usable cities");
  check(
    "no state is empty",
    NIGERIAN_STATES.every((s) => s.cities.length > 0),
    NIGERIAN_STATES.filter((s) => !s.cities.length)
      .map((s) => s.name)
      .join(),
  );
  check(
    "no duplicate cities within a state",
    NIGERIAN_STATES.every((s) => new Set(s.cities).size === s.cities.length),
    NIGERIAN_STATES.filter((s) => new Set(s.cities).size !== s.cities.length)
      .map((s) => s.name)
      .join(),
  );
  check(
    "no blank or untrimmed city names",
    NIGERIAN_STATES.every((s) => s.cities.every((c) => c.length > 0 && c === c.trim())),
  );
  check(
    "capitals are present where you would expect them",
    citiesForState("Lagos").includes("Ikeja") &&
      citiesForState("Federal Capital Territory").includes("Abuja") &&
      citiesForState("Rivers").includes("Port Harcourt") &&
      citiesForState("Kano").includes("Kano"),
  );

  section("citiesForState never throws and never leaks another state's cities");
  check("a known state returns its own list", citiesForState("Oyo").includes("Ibadan"));
  check("and only its own", !citiesForState("Oyo").includes("Ikeja"));
  check("an unknown state returns empty", citiesForState("Atlantis").length === 0);
  check("an empty string returns empty", citiesForState("").length === 0);
  check("undefined returns empty", citiesForState(undefined).length === 0);
  check("null returns empty", citiesForState(null).length === 0);
  check("matching is exact, not fuzzy", citiesForState("lagos").length === 0);

  section("Validation helpers");
  check("a real state validates", isValidState("Kaduna"));
  check("an invented state does not", !isValidState("Wakanda"));
  check("a city in its own state validates", isValidCity("Kaduna", "Zaria"));
  check("a city from a different state does not", !isValidCity("Kaduna", "Ikeja"));
  check("a city with no state does not", !isValidCity("", "Ikeja"));
  check("an empty city does not", !isValidCity("Kaduna", ""));
}
