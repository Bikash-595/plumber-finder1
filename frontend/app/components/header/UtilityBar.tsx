import Link from "next/link";
import { FaBolt, FaHeadset, FaShieldHalved, FaStar } from "react-icons/fa6";
import type { dashboardLink } from "@/components/utils/accountLinks";

/** The thin light bar above the header (scrolls away so the sticky header stays compact). Tablet and up. */
export default function UtilityBar({ signedIn, dashboard }: { signedIn: boolean; dashboard: ReturnType<typeof dashboardLink> }) {
  return (
    <div className="site-nav hidden border-b border-slate-200/70 bg-white bg-gradient-to-r from-[#FFD60A]/10 via-white to-[#FFD60A]/10 text-xs text-slate-600 md:block">
      <div className="mx-auto flex h-9 max-w-7xl items-center justify-between gap-6 px-4 sm:px-6 lg:px-8">
        <ul className="flex items-center gap-5">
          <li>
            <Link href="/services/emergency-plumbing" className="group inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 font-semibold text-slate-800 transition hover:bg-[#FFD60A] hover:text-black">
              <FaBolt className="h-3 w-3 text-red-500 group-hover:text-black" aria-hidden /> 24/7 emergency plumbers
            </Link>
          </li>
          <li className="hidden items-center gap-1.5 lg:inline-flex">
            <FaShieldHalved className="h-3 w-3 text-emerald-600" aria-hidden /> Licensed &amp; verified pros
          </li>
          <li className="hidden items-center gap-1.5 xl:inline-flex">
            <FaStar className="h-3 w-3 text-amber-500" aria-hidden /> Rated by real customers
          </li>
        </ul>
        <ul className="flex items-center gap-5">
          <li>
            <Link href="/faq" className="inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 transition hover:bg-[#FFD60A] hover:text-black">
              <FaHeadset className="h-3 w-3" aria-hidden /> Help Center
            </Link>
          </li>
          <li aria-hidden className="h-3.5 w-px bg-slate-300" />
          <li>
            {signedIn ? (
              <Link href={dashboard?.href ?? "/account"} className="rounded-full px-2 py-0.5 font-bold text-black transition hover:bg-[#FFD60A]">{dashboard?.label ?? "My account"}</Link>
            ) : (
              <Link href="/signup" className="rounded-full px-2 py-0.5 font-bold text-black underline decoration-[#FFD60A] decoration-2 underline-offset-4 transition hover:bg-[#FFD60A] hover:no-underline">Sign up free</Link>
            )}
          </li>
        </ul>
      </div>
    </div>
  );
}
