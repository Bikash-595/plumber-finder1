import { DIRECTORY_SERVICES } from "../config/directoryServices.js";
import { SearchLog } from "../models/SearchLog.js";
import { citiesByState } from "./locations.js";
import { rankingEntries, rankingIndexVersion } from "./rankingIndex.js";

// Word-by-word search completions, like a shop's search box: "drain c" → "drain cleaning", "drain cleaning near me",
// "drain cleaning in houston". Phrases come from real data — the services (names and the words people use for them),
// the services providers list, cities that have providers, and what visitors searched for before (popular first).
// The phrase list is rebuilt when the provider index changes, and popular searches are re-read every 10 minutes.

const MAX = 5;
const POPULAR_REFRESH_MS = 10 * 60_000;
const normalize = (value) => String(value ?? "").toLowerCase().replace(/[^a-z0-9/ ]+/g, " ").replace(/\s+/g, " ").trim();

let built = { version: null, phrases: null };
let popular = { at: 0, list: [] };

/** The most searched phrases (last 30 days) that found something. A failure keeps the previous list. */
async function popularSearches() {
  if (Date.now() - popular.at < POPULAR_REFRESH_MS) return popular.list;
  popular.at = Date.now();
  try {
    const since = new Date(Date.now() - 30 * 24 * 3600_000);
    popular.list = await SearchLog.aggregate([
      { $match: { createdAt: { $gte: since }, q: { $type: "string" }, $or: [{ results: { $gt: 0 } }, { results: { $exists: false } }] } },
      { $group: { _id: "$q", count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 300 },
    ]);
  } catch { /* the database is busy: completions just use the other sources */ }
  return popular.list;
}

/** Every completion phrase with a weight (how likely it is what people mean). */
async function phrases() {
  const [entries, cities, searched] = await Promise.all([rankingEntries(), citiesByState(), popularSearches()]);
  const version = `${rankingIndexVersion()}:${popular.at}`;
  if (built.version === version && built.phrases) return built.phrases;
  const weights = new Map();
  const add = (text, weight) => {
    const phrase = normalize(text);
    if (phrase.length < 3 || phrase.length > 60) return;
    if ((weights.get(phrase) ?? 0) < weight) weights.set(phrase, weight);
  };
  // The services, the words people use for them, and the usual ways of asking.
  for (const service of DIRECTORY_SERVICES) {
    const name = service.name.toLowerCase();
    add(name, 60);
    add(`${name} near me`, 55);
    add(`best ${service.noun}`, 30);
    if (!name.startsWith("emergency")) add(`emergency ${name}`, 20);
    for (const keyword of service.keywords) {
      add(keyword, 35);
      if (!/\b(repair|replacement|installation|cleaning|service|services|inspection|detection)\b/.test(keyword)) add(`${keyword} repair`, 15);
    }
  }
  add("plumbers near me", 70);
  add("emergency plumber near me", 60);
  add("24/7 plumber", 40);
  add("licensed plumbers", 35);
  // What providers really offer (more providers → more likely).
  const offered = new Map();
  for (const entry of entries) for (const name of entry.services ?? []) offered.set(normalize(name), (offered.get(normalize(name)) ?? 0) + 1);
  for (const [name, count] of offered) { add(name, 25 + Math.min(30, count * 5)); add(`${name} near me`, 15 + Math.min(20, count * 3)); }
  // Cities with providers (the busiest first).
  for (const list of cities.values()) for (const city of list.values()) if (city.providers) add(`plumbers in ${city.name}`, 20 + Math.min(30, city.providers * 3));
  // What visitors searched for before.
  for (const { _id, count } of searched) add(_id, 30 + Math.min(40, count * 4));
  built = { version, phrases: [...weights].map(([text, weight]) => ({ text, words: text.split(" "), weight })) };
  return built.phrases;
}

/** Where a completion opens: the search results, closest first for "… near me", best rated first for "best …". */
export function completionUrl(phrase) {
  const nearMe = /\bnear me$/.test(phrase);
  const search = nearMe ? phrase.replace(/\s*near me$/, "") : phrase;
  const sort = nearMe ? "nearest" : /^(best|top rated|top)\b/.test(phrase) ? "rating" : "";
  return `/find?search=${encodeURIComponent(search)}${sort ? `&sort=${sort}` : ""}`;
}

/**
 * Up to MAX completions for what's typed. A phrase that starts with the typed text comes first (the rest of it is the
 * completion); otherwise every typed word must start a word of the phrase, in the same order ("cle dra" doesn't match,
 * "dra cle" matches "drain cleaning"). Among equals, the more popular and then the shorter phrase wins.
 */
export async function queryCompletions(rawQuery, limit = MAX) {
  const typed = normalize(rawQuery);
  if (typed.length < 2) return [];
  const typedWords = typed.split(" ");
  const matches = [];
  for (const phrase of await phrases()) {
    if (phrase.text === typed) continue;
    let score = 0;
    if (phrase.text.startsWith(typed)) score = 1000 + phrase.weight;
    else {
      let at = 0;
      const inOrder = typedWords.every((word) => {
        while (at < phrase.words.length && !phrase.words[at].startsWith(word)) at += 1;
        if (at >= phrase.words.length) return false;
        at += 1;
        return true;
      });
      if (inOrder) score = 500 + phrase.weight;
    }
    if (score) matches.push({ phrase, score });
  }
  matches.sort((a, b) => b.score - a.score || a.phrase.text.length - b.phrase.text.length);
  return matches.slice(0, limit).map(({ phrase }) => ({ kind: "query", label: phrase.text, url: completionUrl(phrase.text) }));
}

/** Test helper. */
export function resetQueryCompletions() {
  built = { version: null, phrases: null };
  popular = { at: 0, list: [] };
}
