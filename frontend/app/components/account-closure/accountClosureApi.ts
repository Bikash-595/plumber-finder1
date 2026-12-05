"use client";

import { API_BASE_URL } from "@/components/utils/apiBase";
import { clearStoredUser } from "@/components/utils/auth";

export type ClosureReason = { id: string; label: string };
export type ClosureOptions = { hasPassword: boolean; deactivationDays: number; reasons: ClosureReason[]; confirmation: string };
export type DeleteRequest = { reason: string; details: string; confirm: string; password: string };

/** A failed request with the message per field ("reason", "password", ...) from the server. */
export class ClosureError extends Error {
  constructor(message: string, public errors: Record<string, string> = {}) { super(message); }
}

async function send<T>(path: string, method = "GET", body?: unknown): Promise<{ data?: T; message?: string }> {
  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}/auth/account${path}`, { method, credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: body === undefined ? undefined : JSON.stringify(body) });
  } catch {
    throw new ClosureError("Cannot reach the server right now. Please try again in a moment.");
  }
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) throw new ClosureError(payload.message || `Request failed (${response.status}).`, payload.errors ?? {});
  return payload;
}

export const accountClosureApi = {
  options: async () => (await send<ClosureOptions>("/closure")).data!,
  deactivate: () => send<{ deleteAfter: string }>("/deactivate", "POST", {}),
  deletePermanently: (body: DeleteRequest) => send("/delete", "POST", body),
};

/** After closing: forget the session in this browser and open the "account closed" page (a full load clears caches). */
export function leaveAfterClosing(kind: "deactivated" | "deleted", until?: string) {
  clearStoredUser();
  const query = new URLSearchParams({ kind, ...(until ? { until } : {}) });
  // A full page load on purpose: it wipes every in-memory cache of the closed account's data.
  // eslint-disable-next-line @next/next/no-location-assign-relative-destination
  window.location.assign(`/account-closed?${query}`);
}
