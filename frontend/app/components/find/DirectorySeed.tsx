"use client";

import { createContext, useContext, type ReactNode } from "react";
import type { Plumber } from "./types";

// The directory as the server had it when it rendered the page, so cards are in the first HTML instead of
// skeletons while the browser downloads them. null when the server couldn't get it in time (the browser loads it).
const SeedContext = createContext<Plumber[] | null>(null);

export default function DirectorySeed({ plumbers, children }: { plumbers: Plumber[] | null; children: ReactNode }) {
  return <SeedContext.Provider value={plumbers}>{children}</SeedContext.Provider>;
}

export const useDirectorySeed = () => useContext(SeedContext);
