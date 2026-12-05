import { DIRECTORY_SERVICES } from "../config/directoryServices.js";
import { US_STATES, stateByCode } from "../config/usStates.js";
import { findService, rankingPath } from "./intentParser.js";
import { canonicalCitySlug, citiesByState } from "./locations.js";
import { profileSuggestions } from "./providerSearch.js";
import { hasActivePremium } from "./rankingEngine.js";
import { rankingEntries, rankingIndexVersion } from "./rankingIndex.js";
import { queryCompletions } from "./queryCompletions.js";
import { directoryVersion } from "../../shared/business/directoryCache.js";

// Search-as-you-type suggestions from real data: states, major cities and cities providers are in, the services,
// and provider names. "Best plumbers in New…" → New York, New Jersey, New Mexico, New Hampshire, New Orleans…
// "… in the US" / "… in America" offers the USA-wide pages. Hints count premium providers (the ones rankings show).

const MAX = 8;

/** The place part being typed: after " in " / " near ", else nothing (then popular places are used). */
function typedPlace(q) {
  const match = /\b(?:in|near|around)\s+([^,]*)(?:,\s*([a-z]{0,2}))?$/.exec(q);
  return match ? { text: match[1].trim(), stateHint: match[2] ?? "" } : null;
}

const nounFor = (service, verified) => (service ? service.noun : verified ? "Licensed Plumbers" : "Plumbers");

export async function searchSuggestions(rawQuery, near = null) {
  const q = String(rawQuery ?? "").toLowerCase().replace(/\s+/g, " ").trimStart();
  if (q.trim().length < 2) return [];
  const service = findService(q)?.service ?? null;
  const verified = /\b(licensed|verified|certified)\b/.test(q);
  const limitMatch = /\btop[\s-]*(\d{1,3})\b/.exec(q);
  const limit = limitMatch ? (Number(limitMatch[1]) <= 10 ? 10 : 50) : null;
  const type = verified ? "verified" : "top-rated";
  const noun = nounFor(service, verified);

  const [cities, entries] = await Promise.all([citiesByState(), rankingEntries()]);
  const providersIn = new Map();
  const premiumIn = new Map();
  const bump = (map, key) => map.set(key, (map.get(key) ?? 0) + 1);
  for (const entry of entries) {
    if (!entry.stateCode || entry.blocked) continue;
    bump(providersIn, entry.stateCode);
    if (!hasActivePremium(entry)) continue;
    bump(premiumIn, "USA");
    bump(premiumIn, entry.stateCode);
    if (entry.citySlug) bump(premiumIn, `${entry.stateCode}/${canonicalCitySlug(entry.stateCode, entry.citySlug)}`);
  }
  const usa = { state: null, city: null, providers: premiumIn.get("USA") ?? 0 };

  // Places: what is typed after "in", or (nothing typed yet) the states and cities with the most providers.
  const typed = typedPlace(q);
  const places = [];
  const prefix = typed?.text ?? "";
  if (prefix) {
    if (prefix.length >= 2 && ["usa", "united states", "america", "the usa", "the us"].some((name) => name.startsWith(prefix))) places.push(usa);
    for (const state of US_STATES) if (state.name.toLowerCase().startsWith(prefix) || (prefix.length === 2 && state.code.toLowerCase() === prefix)) places.push({ state, city: null, providers: providersIn.get(state.code) ?? 0 });
    for (const [code, list] of cities) {
      if (typed.stateHint && !code.toLowerCase().startsWith(typed.stateHint)) continue;
      for (const city of list.values()) if (city.name.toLowerCase().startsWith(prefix)) places.push({ state: stateByCode.get(code), city, providers: city.providers });
    }
    // States first, then cities with providers, then major cities.
    places.sort((a, b) => Number(Boolean(a.state)) - Number(Boolean(b.state)) || Number(Boolean(a.city)) - Number(Boolean(b.city)) || b.providers - a.providers || Number(Boolean(b.city?.major)) - Number(Boolean(a.city?.major)));
  } else {
    // Nothing typed after "in" yet: the USA, then the states with the most providers.
    places.push(usa);
    for (const [code, count] of [...providersIn].sort((a, b) => b[1] - a[1]).slice(0, 3)) places.push({ state: stateByCode.get(code), city: null, providers: count });
  }

  const suggestions = [];
  const add = (item) => { if (suggestions.length < MAX && !suggestions.some((s) => s.url === item.url && s.label === item.label)) suggestions.push(item); };
  const placeLabel = (place) => (!place.state ? "the USA" : place.city ? `${place.city.name}, ${place.state.code}` : place.state.name);
  const premiumAt = (place) => premiumIn.get(!place.state ? "USA" : place.city ? `${place.state.code}/${place.city.slug}` : place.state.code) ?? 0;
  const top = places.slice(0, 4);
  for (const [index, place] of top.entries()) {
    const at = placeLabel(place);
    const count = premiumAt(place) ? `${premiumAt(place)} premium` : undefined;
    if (limit) add({ kind: "ranking", label: `Top ${limit} ${noun.toLowerCase()} in ${at}`, url: rankingPath({ limit, service, type, ...place }), hint: count });
    else {
      add({ kind: "ranking", label: `Best ${noun.toLowerCase()} in ${at}`, url: rankingPath({ limit: 10, service, type, ...place }), hint: count });
      // "Best …" already opens the Top 10, so only the Top 50 is offered beside it (for the first place).
      if (index === 0) add({ kind: "ranking", label: `Top 50 ${noun.toLowerCase()} in ${at}`, url: rankingPath({ limit: 50, service, type, ...place }), hint: "Top 50" });
    }
  }
  // Services that match the words typed (when no service is chosen yet).
  if (!service) {
    const word = q.replace(/\b(best|top|\d+|in|near|the|plumbers?|plumbing|companies)\b/g, " ").trim().split(" ")[0] ?? "";
    for (const item of DIRECTORY_SERVICES) {
      if (word.length >= 2 && (item.name.toLowerCase().startsWith(word) || item.keywords.some((keyword) => keyword.startsWith(word)))) {
        const place = top[0];
        add(place ? { kind: "service", label: `${item.noun} in ${placeLabel(place)}`, url: rankingPath({ limit: limit ?? 10, service: item, type, ...place }) } : { kind: "service", label: item.name, url: `/services/${item.slug}` });
      }
    }
  }
  // Profiles that match what's typed (prefix and typo tolerant), shown first like a shop's product suggestions.
  // With the searcher's location, nearby profiles come first among good matches and show how far away they are.
  const [found, completions] = await Promise.all([typed ? [] : profileSuggestions(q, 4, near), queryCompletions(q)]);
  const profiles = found.map((item) => ({
    kind: "provider", label: item.name, url: item.url, hint: [item.city, item.stateCode].filter(Boolean).join(", ") || undefined,
    logo: item.logo ?? undefined, rating: item.reviewCount ? item.rating : undefined, reviewCount: item.reviewCount || undefined, verified: item.verified || undefined,
    ...(typeof item.distanceMiles === "number" ? { distanceMiles: item.distanceMiles } : {}),
  }));
  // A name being typed ("kings cou") doesn't need the popular-places rankings; "best …" / "top …" / "… in" searches do.
  const rankingWords = /\b(best|top|plumbers?|plumbing|companies|in|near|rated|licensed|verified)\b/.test(q) || limit || service;
  // Words that are neither a ranking search nor a name ("zzqx") get no popular-place rankings either.
  const others = suggestions.filter((item) => !profiles.some((profile) => profile.url === item.url) && (rankingWords || item.kind !== "ranking"));
  // Word-by-word completions first (what you are probably typing), then profiles, then ranking and service pages.
  return [...completions, ...profiles, ...others.slice(0, profiles.length ? 6 : MAX)];
}

// The same query from the same area gets the same suggestions: answers are kept for CACHE_MS (and dropped as soon as
// the provider index changes), so typing — and other visitors typing the same thing — is answered from memory.
const CACHE_MS = 60_000;
const CACHE_MAX = 5000;
const cache = new Map();

export async function cachedSuggestions(rawQuery, near = null) {
  const key = `${directoryVersion()}:${rankingIndexVersion()}|${String(rawQuery ?? "").toLowerCase().replace(/\s+/g, " ").trim()}|${near ? `${near.lat},${near.lng}` : ""}`;
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < CACHE_MS) return hit.value;
  const value = await searchSuggestions(rawQuery, near);
  cache.delete(key);
  cache.set(key, { at: Date.now(), value });
  if (cache.size > CACHE_MAX) cache.delete(cache.keys().next().value);
  return value;
}

/** Test helper. */
export function clearSuggestionCache() {
  cache.clear();
}
