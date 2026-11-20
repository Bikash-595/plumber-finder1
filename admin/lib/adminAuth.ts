"use client";

import { API_BASE_URL } from "./siteUrls";

// Admin session, kept separately from the public site's customer/business sessions.
// The session token lives in an HttpOnly cookie set by the backend, never in JavaScript. This holds only
// the admin's public details for the UI.
export type AdminUser = { name: string; email: string; avatarUrl?: string };

export const ADMIN_STORAGE_KEY = "plumberfinder_admin";
export const ADMIN_SESSION_EVENT = "plumberfinder:admin-session";

export { API_BASE_URL };

export function getInitials(name: string) {
  return name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase()).join("");
}

export function readStoredAdmin(): AdminUser | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(ADMIN_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as AdminUser) : null;
  } catch {
    return null;
  }
}

function storeAdmin(admin: AdminUser) {
  window.localStorage.setItem(ADMIN_STORAGE_KEY, JSON.stringify(admin));
  window.dispatchEvent(new Event(ADMIN_SESSION_EVENT));
}

export function clearStoredAdmin() {
  window.localStorage.removeItem(ADMIN_STORAGE_KEY);
  window.dispatchEvent(new Event(ADMIN_SESSION_EVENT));
  // Clear the HttpOnly session cookie on the server too (the API authenticates by it now).
  try {
    fetch(`${API_BASE_URL}/auth/logout`, { method: "POST", credentials: "same-origin", keepalive: true }).catch(() => undefined);
  } catch {
    // Offline or blocked: local state is cleared; the cookie expires on its own.
  }
}

/** Signs in with an admin account (created with `npm run create-admin` in backend/). */
export async function loginAdmin(email: string, password: string) {
  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}/auth/admins/login`, {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: email.trim(), password }),
    });
  } catch {
    throw new Error("Cannot reach the backend. Start it with: cd backend && npm run dev");
  }
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(payload.message || `Login failed (${response.status}).`);
  storeAdmin({ name: payload.account.name, email: payload.account.email });
}
