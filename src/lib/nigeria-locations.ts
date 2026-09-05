/**
 * Nigerian states and their major cities, for the location selects.
 *
 * Static and local on purpose: a registration form should not depend on a
 * network call to render a dropdown.
 *
 * Scope is a judgment call. Nigeria has 774 Local Government Areas and many
 * thousands of settlements; an exhaustive list would be unusable in a select and
 * pointless for "roughly where does this driver operate". Each state therefore
 * carries its capital plus the better-known urban centres and LGA headquarters —
 * enough to place a user regionally, not to pinpoint them. Extending a list is
 * just adding a string.
 *
 * States use their official names (no "State" suffix), and the FCT is listed as
 * "Federal Capital Territory" so it sorts and reads like the rest.
 */

export interface NigerianState {
  /** Official state name, as stored in profiles.state. */
  name: string;
  /** Major cities and towns, alphabetical. Stored in profiles.city. */
  cities: string[];
}

export const NIGERIAN_STATES: readonly NigerianState[] = [
  { name: "Abia", cities: ["Aba", "Arochukwu", "Bende", "Isiala Ngwa", "Ohafia", "Umuahia"] },
  { name: "Adamawa", cities: ["Ganye", "Gombi", "Jimeta", "Mubi", "Numan", "Yola"] },
  { name: "Akwa Ibom", cities: ["Eket", "Ikot Abasi", "Ikot Ekpene", "Oron", "Uyo"] },
  { name: "Anambra", cities: ["Awka", "Ekwulobia", "Nnewi", "Obosi", "Onitsha", "Ozubulu"] },
  { name: "Bauchi", cities: ["Azare", "Bauchi", "Jama'are", "Katagum", "Misau", "Ningi"] },
  { name: "Bayelsa", cities: ["Brass", "Ogbia", "Sagbama", "Yenagoa"] },
  { name: "Benue", cities: ["Gboko", "Katsina-Ala", "Makurdi", "Otukpo", "Vandeikya"] },
  { name: "Borno", cities: ["Bama", "Biu", "Dikwa", "Maiduguri", "Monguno"] },
  { name: "Cross River", cities: ["Calabar", "Ikom", "Obudu", "Ogoja", "Ugep"] },
  { name: "Delta", cities: ["Agbor", "Asaba", "Sapele", "Ughelli", "Warri"] },
  { name: "Ebonyi", cities: ["Abakaliki", "Afikpo", "Ezzamgbo", "Onueke"] },
  { name: "Edo", cities: ["Auchi", "Benin City", "Ekpoma", "Igarra", "Uromi"] },
  {
    name: "Ekiti",
    cities: ["Ado-Ekiti", "Efon-Alaaye", "Ikere-Ekiti", "Ikole-Ekiti", "Oye-Ekiti"],
  },
  { name: "Enugu", cities: ["Agbani", "Awgu", "Enugu", "Nsukka", "Oji River", "Udi"] },
  {
    name: "Federal Capital Territory",
    cities: ["Abaji", "Abuja", "Bwari", "Gwagwalada", "Karu", "Kubwa", "Kuje", "Lugbe"],
  },
  { name: "Gombe", cities: ["Bajoga", "Billiri", "Dukku", "Gombe", "Kaltungo"] },
  { name: "Imo", cities: ["Mbaise", "Oguta", "Okigwe", "Orlu", "Owerri"] },
  { name: "Jigawa", cities: ["Birnin Kudu", "Dutse", "Gumel", "Hadejia", "Kazaure"] },
  { name: "Kaduna", cities: ["Kaduna", "Kafanchan", "Zaria", "Zonkwa", "Sabon Gari"] },
  { name: "Kano", cities: ["Bichi", "Gaya", "Kano", "Rano", "Wudil"] },
  { name: "Katsina", cities: ["Daura", "Funtua", "Katsina", "Malumfashi", "Dutsin-Ma"] },
  { name: "Kebbi", cities: ["Argungu", "Birnin Kebbi", "Jega", "Yauri", "Zuru"] },
  { name: "Kogi", cities: ["Ankpa", "Idah", "Kabba", "Lokoja", "Okene"] },
  { name: "Kwara", cities: ["Ilorin", "Jebba", "Lafiagi", "Offa", "Omu-Aran"] },
  {
    name: "Lagos",
    cities: [
      "Agege",
      "Alimosho",
      "Badagry",
      "Epe",
      "Ikeja",
      "Ikorodu",
      "Ikoyi",
      "Lekki",
      "Surulere",
      "Victoria Island",
      "Yaba",
    ],
  },
  { name: "Nasarawa", cities: ["Akwanga", "Karu", "Keffi", "Lafia", "Nasarawa"] },
  { name: "Niger", cities: ["Bida", "Kontagora", "Minna", "Suleja", "New Bussa"] },
  { name: "Ogun", cities: ["Abeokuta", "Ijebu-Ode", "Ota", "Sagamu", "Ilaro"] },
  { name: "Ondo", cities: ["Akure", "Ikare", "Okitipupa", "Ondo", "Owo"] },
  { name: "Osun", cities: ["Ede", "Ikirun", "Ile-Ife", "Ilesa", "Osogbo"] },
  { name: "Oyo", cities: ["Ibadan", "Iseyin", "Ogbomosho", "Oyo", "Saki"] },
  { name: "Plateau", cities: ["Barkin Ladi", "Bukuru", "Jos", "Pankshin", "Shendam"] },
  { name: "Rivers", cities: ["Bonny", "Bori", "Eleme", "Okrika", "Port Harcourt"] },
  { name: "Sokoto", cities: ["Bodinga", "Gwadabawa", "Illela", "Sokoto", "Tambuwal"] },
  { name: "Taraba", cities: ["Bali", "Gembu", "Jalingo", "Takum", "Wukari"] },
  { name: "Yobe", cities: ["Damaturu", "Gashua", "Geidam", "Nguru", "Potiskum"] },
  { name: "Zamfara", cities: ["Bungudu", "Gusau", "Kaura Namoda", "Talata Mafara", "Zurmi"] },
] as const;

/** Just the state names, for the first select. */
export const STATE_NAMES: readonly string[] = NIGERIAN_STATES.map((s) => s.name);

/** Cities for a state, or an empty list when nothing valid is selected. */
export function citiesForState(state: string | undefined | null): readonly string[] {
  if (!state) return [];
  return NIGERIAN_STATES.find((s) => s.name === state)?.cities ?? [];
}

/** True when the state exists in the list. */
export const isValidState = (state: string) => STATE_NAMES.includes(state);

/**
 * True when the city belongs to that state. Used by the forms so a stale city
 * cannot survive a change of state.
 */
export const isValidCity = (state: string, city: string) => citiesForState(state).includes(city);

/**
 * Case-insensitive state lookup, returning the dataset's canonical spelling.
 *
 * Deliberately separate from `isValidState`, which stays a strict equality
 * check. This exists only for the prefill path, where the input is old free
 * text of unknown casing; everywhere the app validates a chosen dropdown value
 * it should keep matching exactly.
 */
export function findStateCaseInsensitive(state: string | undefined | null): string | undefined {
  const needle = (state ?? "").trim().toLowerCase();
  if (!needle) return undefined;
  return NIGERIAN_STATES.find((s) => s.name.toLowerCase() === needle)?.name;
}

/**
 * Case-insensitive city lookup within a state, returning the canonical
 * spelling. `state` must already be canonical — pass the result of
 * `findStateCaseInsensitive`.
 */
export function findCityCaseInsensitive(
  state: string,
  city: string | undefined | null,
): string | undefined {
  const needle = (city ?? "").trim().toLowerCase();
  if (!needle) return undefined;
  return citiesForState(state).find((c) => c.toLowerCase() === needle);
}

/** A state/city pair as held by the profile or by the old device settings. */
interface LocationPair {
  state?: string | null;
  city?: string | null;
}

/**
 * Decides what the Account → Location form should open with.
 *
 * A one-time bridge for accounts that predate the structured fields: before
 * this feature, City and State were free text kept only in this browser's
 * localStorage. Where the profile has nothing yet, those old values are offered
 * as a prefill so the data is not simply lost — but they are never written
 * anywhere on their own. The user still has to press Save, exactly as with any
 * other edit.
 *
 * The old fields had no validation, so anything could be in them: free text of
 * any casing. Matching here is therefore case-insensitive and returns the
 * dataset's canonical spelling — "lagos" prefills as "Lagos", because the
 * dropdown's options are canonically cased and a mismatched string would render
 * as nothing selected even though the value was recognisable. A valid state with
 * an unrecognised city yields the state alone rather than dropping both, and
 * anything else falls back to blank, which is what the form showed before this
 * bridge existed.
 *
 * Once the profile carries a location, this stops consulting storage at all —
 * the profile is the source of truth from that point on.
 */
export function resolveLocationPrefill(
  profile: LocationPair | null | undefined,
  stored: LocationPair | null | undefined,
): { state: string; city: string } {
  const profileState = profile?.state ?? "";
  const profileCity = profile?.city ?? "";
  if (profileState || profileCity) return { state: profileState, city: profileCity };

  const state = findStateCaseInsensitive(stored?.state);
  if (!state) return { state: "", city: "" };

  return { state, city: findCityCaseInsensitive(state, stored?.city) ?? "" };
}
