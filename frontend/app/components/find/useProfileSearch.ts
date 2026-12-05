"use client";

import { useEffect, useState } from "react";
import { nearParam, searchProfiles, type ProfileSearch } from "@/components/search/smartSearch";
import type { Point } from "./distance";

/**
 * The site search's answer for `query` (best matches first, a corrected query, related profiles).
 * With the visitor's location (`near`), equally good matches close by rank higher.
 * `search` is null when there's no query or the backend couldn't answer (then the page matches words itself).
 */
export function useProfileSearch(query: string, near?: Point | null): { search: ProfileSearch | null; loading: boolean } {
  const text = query.trim();
  const at = nearParam(near);
  const key = `${at}|${text}`;
  const [state, setState] = useState<{ key: string; search: ProfileSearch | null }>({ key: "", search: null });
  useEffect(() => {
    if (!text) return;
    const controller = new AbortController();
    const [lat, lng] = at ? at.split(",").map(Number) : [];
    searchProfiles(text, { signal: controller.signal, near: at ? { lat, lng } : null }).then((search) => { if (!controller.signal.aborted) setState({ key, search }); });
    return () => controller.abort();
  }, [text, at, key]);
  if (!text) return { search: null, loading: false };
  return { search: state.key === key ? state.search : null, loading: state.key !== key };
}
