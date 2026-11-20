"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { clearStoredUser, readStoredUser } from "@/components/utils/auth";
import { DASHBOARD_HOME, loginPathFor, type DashboardArea } from "@/components/utils/session";
import { API_BASE_URL } from "@/components/utils/apiBase";

const API_BASE = API_BASE_URL;
const meEndpoint: Record<DashboardArea, string> = { user: "/auth/users/me", company: "/auth/companies/me", freelancer: "/auth/freelancers/me" };
// The account type the stored details say this browser is signed in as (the real token is the HttpOnly cookie).
const storedArea = (): DashboardArea | null => {
  const type = readStoredUser()?.accountType;
  return type === "company" || type === "freelancer" ? type : type === "seeker" ? "user" : null;
};

/**
 * Shows a dashboard only to its own account type, after the backend confirms the session is real.
 * Everyone else goes to their own dashboard, or to the login page (and back here afterwards).
 */
export default function DashboardGuard({ area, children }: { area: DashboardArea; children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [allowed, setAllowed] = useState(false);
  // The current path, kept fresh for the login redirect without making the check re-run on every navigation.
  const pathRef = useRef(pathname);
  useEffect(() => { pathRef.current = pathname; }, [pathname]);

  // Runs ONCE while the dashboard is open (not on every section click). Each section loads inside this same
  // layout, so re-checking on navigation would hit /me on every click and — if that one call hiccupped — bounce
  // the person off the dashboard. Real data requests still validate the session (apiClient handles a 401), so
  // one check on entry is enough; the storage listener catches a sign-out in another tab.
  useEffect(() => {
    let cancelled = false;
    const toLogin = () => {
      clearStoredUser();
      router.replace(loginPathFor(area, pathRef.current));
    };

    const check = async () => {
      const mine = storedArea();
      if (!mine) return toLogin();
      if (mine !== area) return router.replace(DASHBOARD_HOME[mine]);
      try {
        // The HttpOnly session cookie is sent automatically; the backend confirms the session is real.
        const response = await fetch(`${API_BASE}${meEndpoint[area]}`, { credentials: "same-origin" });
        if (cancelled) return;
        if (response.status === 401 || response.status === 403 || response.status === 404) return toLogin();
      } catch {
        // Backend unreachable: the session is still checked by every data request, so don't log out.
      }
      if (!cancelled) setAllowed(true);
    };

    check();
    // Logging out (or into another account) in another tab re-checks this one.
    const onStorage = (event: StorageEvent) => { if (event.key === null || event.key === "plumberfinder_user") { setAllowed(false); check(); } };
    window.addEventListener("storage", onStorage);
    return () => { cancelled = true; window.removeEventListener("storage", onStorage); };
  }, [area, router]);

  if (!allowed) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-100" aria-busy="true">
        <div className="flex flex-col items-center gap-3 text-sm text-gray-500">
          <span className="h-8 w-8 animate-spin rounded-full border-4 border-[#FFD60A] border-t-transparent" aria-hidden />
          Checking your account…
        </div>
      </div>
    );
  }
  return <>{children}</>;
}
