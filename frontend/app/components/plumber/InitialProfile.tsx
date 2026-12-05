"use client";

import { createContext } from "react";
import type { Plumber } from "@/components/find/types";

/**
 * A profile the server already loaded for this page (e.g. /company/<slug>, which needs it for the page title).
 * usePlumber() starts from it, so the page is rendered with content on the server and the browser doesn't fetch
 * the same profile again.
 */
export const InitialProfileContext = createContext<{ id: string; plumber: Plumber } | null>(null);

export default function InitialProfile({ id, plumber, children }: { id: string; plumber: Plumber | null; children: React.ReactNode }) {
  return plumber ? <InitialProfileContext.Provider value={{ id, plumber }}>{children}</InitialProfileContext.Provider> : children;
}
