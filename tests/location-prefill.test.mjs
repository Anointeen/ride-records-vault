/**
 * The one-time bridge that offers a user's old free-text city/state as a
 * prefill in Account -> Location.
 *
 * Executed against the real resolveLocationPrefill. The rule it encodes: offer
 * only what the dataset recognises, never write anything on its own, and stop
 * consulting storage once the profile has a location of its own.
 */
import { readFileSync } from "node:fs";
import { bundle } from "./build.mjs";

export default async function run({ check, section }) {
  const { resolveLocationPrefill, isValidState, isValidCity } = await bundle(
    "src/lib/nigeria-locations.ts",
  );
  const at = (state, city) => ({ state, city });
  const none = { state: "", city: "" };

  section("A valid stored pair prefills both fields");
  {
    const out = resolveLocationPrefill(none, at("Lagos", "Ikeja"));
    check("state is offered", out.state === "Lagos", JSON.stringify(out));
    check("city is offered", out.city === "Ikeja", JSON.stringify(out));
  }

  section("A valid state with an unrecognised city prefills the state only");
  {
    const misspelt = resolveLocationPrefill(none, at("Lagos", "Ikejaa"));
    check("the state survives", misspelt.state === "Lagos", JSON.stringify(misspelt));
    check(
      "the bad city is dropped, not the whole pair",
      misspelt.city === "",
      JSON.stringify(misspelt),
    );

    const wrongState = resolveLocationPrefill(none, at("Lagos", "Kano"));
    check(
      "a real city belonging to another state is also dropped",
      wrongState.state === "Lagos" && wrongState.city === "",
      JSON.stringify(wrongState),
    );

    const blankCity = resolveLocationPrefill(none, at("Oyo", ""));
    check(
      "a stored state with no city still offers the state",
      blankCity.state === "Oyo" && blankCity.city === "",
      JSON.stringify(blankCity),
    );
  }

  section("Casing in the old free text is tolerated, and canonicalised");
  {
    const lower = resolveLocationPrefill(none, at("lagos", "ikeja"));
    check(
      "a lowercase pair prefills",
      lower.state === "Lagos" && lower.city === "Ikeja",
      JSON.stringify(lower),
    );
    check(
      "and comes back canonically cased, so the dropdown shows it as selected",
      lower.state === "Lagos" && lower.city === "Ikeja",
    );

    const mixed = resolveLocationPrefill(none, at("LaGoS", "iKeJa"));
    check(
      "odd mixed casing still resolves",
      mixed.state === "Lagos" && mixed.city === "Ikeja",
      JSON.stringify(mixed),
    );

    const upper = resolveLocationPrefill(none, at("RIVERS", "PORT HARCOURT"));
    check(
      "all-caps resolves to canonical",
      upper.state === "Rivers" && upper.city === "Port Harcourt",
      JSON.stringify(upper),
    );

    const multiword = resolveLocationPrefill(none, at("cross river", "calabar"));
    check(
      "a multi-word state canonicalises",
      multiword.state === "Cross River" && multiword.city === "Calabar",
      JSON.stringify(multiword),
    );

    const fct = resolveLocationPrefill(none, at("federal capital territory", "abuja"));
    check(
      "the FCT canonicalises",
      fct.state === "Federal Capital Territory" && fct.city === "Abuja",
      JSON.stringify(fct),
    );

    const spaced = resolveLocationPrefill(none, at("  lAGOS  ", "  iKEJA  "));
    check(
      "casing and whitespace together still resolve",
      spaced.state === "Lagos" && spaced.city === "Ikeja",
      JSON.stringify(spaced),
    );

    const badCityAnyCase = resolveLocationPrefill(none, at("lagos", "ikejaa"));
    check(
      "a mis-cased state with a misspelled city still prefills state only",
      badCityAnyCase.state === "Lagos" && badCityAnyCase.city === "",
      JSON.stringify(badCityAnyCase),
    );

    const crossState = resolveLocationPrefill(none, at("lagos", "kano"));
    check(
      "a mis-cased city from another state is still rejected",
      crossState.state === "Lagos" && crossState.city === "",
      JSON.stringify(crossState),
    );
  }

  section("An unrecognised state prefills nothing");
  for (const [label, stored] of [
    ["a non-Nigerian entry", at("California", "San Diego")],
    ["a misspelling", at("Lagoss", "Ikeja")],
    ["free text", at("somewhere near the island", "Ikeja")],
    ["an empty state with a real city", at("", "Ikeja")],
    ["whitespace only", at("   ", "Ikeja")],
  ]) {
    const out = resolveLocationPrefill(none, stored);
    check(`${label} yields blank`, out.state === "" && out.city === "", JSON.stringify(out));
  }

  section("The strict helpers used elsewhere were NOT loosened");
  {
    check(
      "isValidState still rejects wrong casing",
      !isValidState("lagos") && !isValidState("LaGoS"),
    );
    check("isValidState still accepts the canonical name", isValidState("Lagos"));
    check("isValidCity still rejects wrong casing", !isValidCity("Lagos", "ikeja"));
    check("isValidCity still accepts the canonical pair", isValidCity("Lagos", "Ikeja"));
    check("isValidState still rejects untrimmed input", !isValidState(" Lagos "));
    check("isValidCity still rejects a city from another state", !isValidCity("Lagos", "Kano"));
    // The prefill path is the only caller that tolerates casing.
    const source = readFileSync("src/lib/nigeria-locations.ts", "utf8");
    check(
      "isValidState is still a plain exact-match one-liner",
      /export const isValidState = \(state: string\) => STATE_NAMES\.includes\(state\);/.test(
        source,
      ),
    );
    check(
      "isValidCity is still a plain exact-match one-liner",
      /export const isValidCity = \(state: string, city: string\) =>\s*citiesForState\(state\)\.includes\(city\);/.test(
        source,
      ),
    );
    check(
      "the case-insensitive lookups are separate, additive helpers",
      /export function findStateCaseInsensitive/.test(source) &&
        /export function findCityCaseInsensitive/.test(source),
    );
    check(
      "only the prefill uses them",
      (source.match(/findStateCaseInsensitive\(/g) ?? []).length === 2 &&
        (source.match(/findCityCaseInsensitive\(/g) ?? []).length === 2,
    );
  }

  section("A profile that already has a location ignores storage entirely");
  {
    const both = resolveLocationPrefill(at("Kano", "Wudil"), at("Lagos", "Ikeja"));
    check("the profile wins", both.state === "Kano" && both.city === "Wudil", JSON.stringify(both));

    // Rule: "non-empty state OR city" ends the bridge, so a half-filled profile
    // is still the source of truth and storage is not consulted.
    const stateOnly = resolveLocationPrefill(at("Kano", ""), at("Lagos", "Ikeja"));
    check(
      "a profile with only a state still wins",
      stateOnly.state === "Kano" && stateOnly.city === "",
      JSON.stringify(stateOnly),
    );

    const cityOnly = resolveLocationPrefill(at("", "Wudil"), at("Lagos", "Ikeja"));
    check(
      "a profile with only a city still wins",
      cityOnly.state === "" && cityOnly.city === "Wudil",
      JSON.stringify(cityOnly),
    );

    const fresh = resolveLocationPrefill(at("Rivers", "Port Harcourt"), null);
    check(
      "a fresh signup with no storage at all is unaffected",
      fresh.state === "Rivers" && fresh.city === "Port Harcourt",
      JSON.stringify(fresh),
    );
  }

  section("Missing or malformed inputs never throw");
  for (const [label, profile, stored] of [
    ["both null", null, null],
    ["undefined profile", undefined, at("Lagos", "Ikeja")],
    ["undefined storage", none, undefined],
    ["null fields", { state: null, city: null }, { state: null, city: null }],
  ]) {
    let out;
    let threw = false;
    try {
      out = resolveLocationPrefill(profile, stored);
    } catch {
      threw = true;
    }
    check(`${label} resolves without throwing`, !threw && typeof out?.state === "string");
  }
  check(
    "surrounding whitespace in the old free text is tolerated",
    resolveLocationPrefill(none, at("  Lagos  ", "  Ikeja  ")).city === "Ikeja",
  );

  section("It is a prefill, not a write");
  {
    const account = readFileSync("src/routes/_authenticated/account.$section.tsx", "utf8");
    check(
      "the prefill only seeds form state",
      /const locationOf = useCallback\(\s*\(\) => resolveLocationPrefill\(profile, settings\)/.test(
        account,
      ),
    );
    check(
      "nothing writes to the profile outside the Save handler",
      (account.match(/updateProfile\(\{ state:/g) ?? []).length === 1,
    );
    check(
      "that write still lives in saveLocation",
      /const saveLocation = async \(\) => \{[\s\S]{0,400}await updateProfile\(\{ state: location\.state, city: location\.city \}\)/.test(
        account,
      ),
    );
    check(
      "dirtiness is measured against the profile, so a prefill can be saved",
      /const savedLocation = \{ state: profile\?\.state \?\? "", city: profile\?\.city \?\? "" \};/.test(
        account,
      ),
    );
    check(
      "country keeps its own device-local storage",
      /value=\{draft\.country\}/.test(account) &&
        /set\("country", e\.target\.value\)/.test(account),
    );
  }
}
