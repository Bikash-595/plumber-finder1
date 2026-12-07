// Matching for the Find Plumber service filters. Every word of the filter must appear, in the same order and
// side by side, inside one of the provider's service names:
//   "Water Repair"  matches "Water Repair", "Emergency Water Repairs"  — but not "Water Heater Repair"
//   "Slab Leak"     matches "Slab Leak Detection"                       — but not "Leak Repair"
// Emergency filters also match any provider that offers 24/7 emergency service.

/** Lowercase words with plural endings removed, so "Repairs" and "Repair" are the same word. */
const words = (value: string) =>
  value
    .toLowerCase()
    .replace(/24\s*\/\s*7/g, " 247 ")
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .split(" ")
    .filter(Boolean)
    .map((word) => (word.length > 3 && word.endsWith("s") && !word.endsWith("ss") ? word.slice(0, -1) : word));

/** "Service" at the end of a label adds nothing: "Emergency Service" means emergency, "Sewer Line Service" sewer line. */
const filterWords = (label: string) => {
  const all = words(label);
  return all.length > 1 && all[all.length - 1] === "service" ? all.slice(0, -1) : all;
};

/** True when `phrase` appears as consecutive words in `name`. */
function containsPhrase(name: string[], phrase: string[]) {
  for (let start = 0; start + phrase.length <= name.length; start++) {
    if (phrase.every((word, offset) => name[start + offset] === word)) return true;
  }
  return false;
}

const isEmergencyFilter = (phrase: string[]) => phrase.includes("emergency") || phrase.includes("247");

export type ServiceMatchTarget = {
  services: string[];
  specializations?: string[];
  isEmergency?: boolean;
  availability?: string;
};

/** True when the provider offers the service named by the filter label. */
export function offersService(target: ServiceMatchTarget, label: string) {
  const phrase = filterWords(label);
  if (!phrase.length) return true;

  if (isEmergencyFilter(phrase)) {
    const offersEmergency =
      Boolean(target.isEmergency) ||
      /24\s*\/\s*7|emergency/i.test(target.availability ?? "") ||
      [...target.services, ...(target.specializations ?? [])].some((name) => isEmergencyFilter(words(name)));
    if (offersEmergency) return true;
  }

  return [...target.services, ...(target.specializations ?? [])].some((name) => containsPhrase(words(name), phrase));
}

/** True when the provider offers every selected service. */
export function offersAllServices(target: ServiceMatchTarget, labels: string[]) {
  return labels.every((label) => offersService(target, label));
}
