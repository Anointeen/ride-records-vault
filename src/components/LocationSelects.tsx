import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { STATE_NAMES, citiesForState } from "@/lib/nigeria-locations";

/**
 * The state half of the cascading location pair.
 *
 * Callers own the reset: changing state must clear any city already chosen, or
 * a stale pairing (Lagos + Kano) can survive. `onChange` therefore hands back
 * the new state and the caller decides what to do with city — kept explicit
 * rather than hidden, because both surfaces store the pair differently.
 */
export function StateSelect({
  id,
  value,
  onChange,
  invalid,
}: {
  id: string;
  value: string;
  onChange: (state: string) => void;
  invalid?: boolean;
}) {
  return (
    <Select value={value || undefined} onValueChange={onChange}>
      <SelectTrigger id={id} className="w-full" aria-invalid={invalid || undefined}>
        <SelectValue placeholder="Select a state" />
      </SelectTrigger>
      <SelectContent>
        {STATE_NAMES.map((name) => (
          <SelectItem key={name} value={name}>
            {name}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

/**
 * The city half. Disabled until a state is chosen, and its options come only
 * from that state, so an invalid pair cannot be produced through the UI.
 */
export function CitySelect({
  id,
  state,
  value,
  onChange,
  invalid,
}: {
  id: string;
  state: string;
  value: string;
  onChange: (city: string) => void;
  invalid?: boolean;
}) {
  const cities = citiesForState(state);
  return (
    <Select value={value || undefined} onValueChange={onChange} disabled={cities.length === 0}>
      <SelectTrigger id={id} className="w-full" aria-invalid={invalid || undefined}>
        <SelectValue placeholder={state ? "Select a city" : "Choose a state first"} />
      </SelectTrigger>
      <SelectContent>
        {cities.map((name) => (
          <SelectItem key={name} value={name}>
            {name}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
