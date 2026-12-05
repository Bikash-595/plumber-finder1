import type { ReactNode } from "react";
import { FaBriefcase, FaBuilding, FaCalendarCheck, FaGauge, FaRightFromBracket, FaRightToBracket, FaUserPlus } from "react-icons/fa6";
import type { AppUser } from "@/components/utils/auth";
import type { AccountLink, dashboardLink } from "@/components/utils/accountLinks";
import MenuRow from "./MenuRow";

/**
 * The phone menu's account rows, shown like the page links: Book a Plumber, the business entrance, the dashboard,
 * the profile and Log out (or Log in / Sign up), and Get Pro Leads.
 */
export default function MobileAccountActions({ user, avatar, dashboard, links, businessCta, pathname, onNavigate, onLogout }: {
  user: AppUser | null; avatar: ReactNode; dashboard: ReturnType<typeof dashboardLink>; links: AccountLink[];
  businessCta: { href: string; label: string }; pathname: string; onNavigate: () => void; onLogout: () => void;
}) {
  const profileHref = links.find((link) => link.key === "profile" || link.key === "business")?.href ?? "/account";
  const at = (href: string) => pathname === href || pathname.startsWith(`${href}/`);
  return (
    <>
      <p className="mt-5 px-3 text-[11px] font-bold uppercase tracking-[0.16em] text-slate-400">Account</p>
      <ul className="mt-1.5 space-y-0.5">
        <li><MenuRow href="/book-plumber" onClick={onNavigate} icon={FaCalendarCheck} label="Book a Plumber" active={at("/book-plumber")} /></li>
        {/* The dashboard row already opens "My Business" for a signed-in company, so it isn't listed twice. */}
        {!(user && dashboard && dashboard.href === businessCta.href) && (
          <li><MenuRow href={businessCta.href} onClick={onNavigate} icon={FaBuilding} label={businessCta.label} /></li>
        )}
        {user && dashboard && <li><MenuRow href={dashboard.href} onClick={onNavigate} icon={FaGauge} label={dashboard.label} /></li>}
        {user ? (
          <>
            <li><MenuRow href={profileHref} onClick={onNavigate} leading={<span className="shrink-0">{avatar}</span>} label={user.name} hint="View profile" active={at(profileHref)} /></li>
            <li><MenuRow onClick={onLogout} icon={FaRightFromBracket} label="Log out" tone="danger" /></li>
          </>
        ) : (
          <>
            <li><MenuRow href="/login" onClick={onNavigate} icon={FaRightToBracket} label="Log in" active={at("/login")} /></li>
            <li><MenuRow href="/signup" onClick={onNavigate} icon={FaUserPlus} label="Sign up" active={at("/signup")} /></li>
          </>
        )}
        <li><MenuRow href="/add-business" onClick={onNavigate} icon={FaBriefcase} label="Get Pro Leads" hint="Are you a plumber?" /></li>
      </ul>
    </>
  );
}
