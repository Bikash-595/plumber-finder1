"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { API_BASE_URL } from "@/components/utils/apiBase";
import { useUserLocation } from "@/components/find/useUserLocation";
import type { Point } from "@/components/find/distance";

// Natural-language search: suggestions while typing (GET /api/search/suggestions) and, on Enter, the page a
// search means (GET /api/search: "Top 10 plumbers in Texas" → /top-10-plumbers/texas). Used by the header search
// and the search box on directory pages.

const API = API_BASE_URL;
const DEBOUNCE_MS = 130;

export type Suggestion = {
  kind: "query" | "ranking" | "service" | "provider" | "location"; label: string; url: string; hint?: string; logo?: string;
  rating?: number; reviewCount?: number; verified?: boolean; distanceMiles?: number;
};

/** "lat,lng" rounded to about 1 km (what the backend caches on), or "" when the visitor hasn't shared a location. */
export const nearParam = (point: Point | null | undefined) => (point && Number.isFinite(point.lat) && Number.isFinite(point.lng) ? `${point.lat.toFixed(2)},${point.lng.toFixed(2)}` : "");

// Answers already fetched in this tab: typing back over a word (or retyping it) shows them at once, without a request.
const CACHE_MAX = 150;
const CACHE_MS = 60_000;
const suggestionCache = new Map<string, { at: number; items: Suggestion[] }>();
function cached(key: string): Suggestion[] | undefined {
  const hit = suggestionCache.get(key);
  if (!hit) return undefined;
  if (Date.now() - hit.at > CACHE_MS) { suggestionCache.delete(key); return undefined; }
  return hit.items;
}
function remember(key: string, items: Suggestion[]) {
  suggestionCache.delete(key);
  suggestionCache.set(key, { at: Date.now(), items });
  if (suggestionCache.size > CACHE_MAX) suggestionCache.delete(suggestionCache.keys().next().value as string);
}

/** A profile found by the site search (GET /api/search/providers). */
export type ProfileHit = {
  id: string; providerType: "company" | "freelancer"; name: string; url: string; logo: string | null; city: string | null; stateCode: string | null;
  rating: number; reviewCount: number; verified: boolean; isEmergency: boolean; services: string[]; description: string; score: number; matched: string[];
};
export type ProfileSearch = {
  query: string; terms: string[]; correctedQuery: string | null; total: number; results: ProfileHit[]; related: ProfileHit[];
  facets: { services: { slug: string; name: string; count: number }[]; states: { code: string; count: number }[]; verified: number; emergency: number };
};

/** Profiles matching a search, best first, with a corrected query and related profiles. null if the backend can't be reached. */
export async function searchProfiles(query: string, options: { signal?: AbortSignal; near?: Point | null } = {}): Promise<ProfileSearch | null> {
  try {
    const near = nearParam(options.near);
    const response = await fetch(`${API}/search/providers?q=${encodeURIComponent(query.trim())}${near ? `&near=${near}` : ""}`, { signal: options.signal });
    if (!response.ok) return null;
    const { data } = await response.json();
    return data && Array.isArray(data.results) ? data : null;
  } catch { return null; }
}

/** Where a typed search should go. Falls back to the plain directory search if the backend can't be reached. */
export async function resolveSearch(query: string): Promise<string> {
  const q = query.trim();
  if (!q) return "/find";
  try {
    const response = await fetch(`${API}/search?log=1&q=${encodeURIComponent(q)}`);
    if (response.ok) {
      const { data } = await response.json();
      if (typeof data?.url === "string" && data.url.startsWith("/")) return data.url;
    }
  } catch { /* offline: use the directory search */ }
  return `/find?search=${encodeURIComponent(q)}`;
}

/**
 * Suggestions for `query` (debounced, the last answer wins; answers seen before in this tab show instantly) plus
 * keyboard handling for the input: ↑/↓ move, Enter opens the highlighted suggestion (`onPick`), Escape closes
 * (`onClose`). When the visitor has shared their location, nearby profiles rank higher and show how far they are.
 * `onKeyDown` returns true when it handled the key.
 */
export function useSmartSuggestions(query: string, { enabled = true, onPick, onClose }: { enabled?: boolean; onPick: (item: Suggestion) => void; onClose?: () => void }) {
  const { location } = useUserLocation();
  const near = nearParam(location);
  const [items, setItems] = useState<Suggestion[]>([]);
  const [loading, setLoading] = useState(false);
  const [active, setActive] = useState(-1);
  const [forKey, setForKey] = useState("");
  const latest = useRef(0);
  const text = query.trim();
  const wanted = enabled && text.length >= 2;
  const key = `${near}|${text.toLowerCase().replace(/\s+/g, " ")}`;
  const hit = wanted ? cached(key) : undefined;

  // A new query starts with nothing highlighted.
  const [activeFor, setActiveFor] = useState(key);
  if (activeFor !== key) { setActiveFor(key); setActive(-1); }

  useEffect(() => {
    if (!wanted || cached(key)) return;
    const ticket = ++latest.current;
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      setLoading(true);
      fetch(`${API}/search/suggestions?q=${encodeURIComponent(text)}${near ? `&near=${near}` : ""}`, { signal: controller.signal })
        .then((response) => (response.ok ? response.json() : { data: [] }))
        .then(({ data }) => {
          const list: Suggestion[] = Array.isArray(data) ? data : [];
          remember(key, list);
          if (ticket === latest.current) { setItems(list); setForKey(key); }
        })
        .catch(() => undefined)
        .finally(() => { if (ticket === latest.current) setLoading(false); });
    }, DEBOUNCE_MS);
    return () => { window.clearTimeout(timer); controller.abort(); };
  }, [key, text, near, wanted]);

  // While the next answer loads, the previous one stays on screen (no flicker between keystrokes).
  const shown = !wanted ? [] : hit ?? items;
  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>): boolean => {
    if (event.key === "Escape") { onClose?.(); return true; }
    if (!shown.length) return false;
    if (event.key === "ArrowDown") { setActive((index) => (index + 1) % shown.length); return true; }
    if (event.key === "ArrowUp") { setActive((index) => (index <= 0 ? shown.length - 1 : index - 1)); return true; }
    if (event.key === "Enter" && active >= 0 && shown[active]) { onPick(shown[active]); return true; }
    return false;
  };
  return { items: shown, loading: wanted && !hit && loading, active, setActive, onKeyDown, settled: wanted && (!!hit || (!loading && forKey === key)) };
}

// Recent searches, kept in this browser only (shown in the search panel before typing).
const RECENT_KEY = "plumberfinder_recent_searches";
const RECENT_MAX = 6;

export function recentSearches(): string[] {
  try {
    const list = JSON.parse(window.localStorage.getItem(RECENT_KEY) ?? "[]");
    return Array.isArray(list) ? list.filter((item): item is string => typeof item === "string").slice(0, RECENT_MAX) : [];
  } catch { return []; }
}

function saveRecent(list: string[]) {
  try { window.localStorage.setItem(RECENT_KEY, JSON.stringify(list.slice(0, RECENT_MAX))); } catch { /* storage blocked */ }
}

export function rememberSearch(query: string) {
  const q = query.trim().replace(/\s+/g, " ").slice(0, 80);
  if (q.length >= 2) saveRecent([q, ...recentSearches().filter((item) => item.toLowerCase() !== q.toLowerCase())]);
}

export function forgetSearch(query?: string) {
  saveRecent(query ? recentSearches().filter((item) => item !== query) : []);
}
