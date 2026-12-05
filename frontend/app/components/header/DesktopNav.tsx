"use client";

import Link from "next/link";
import { useCallback, useRef, useState } from "react";
import { FaArrowRight, FaBriefcase, FaCalendarCheck } from "react-icons/fa6";
import { preloadServicesPanel, ServicesDropdown } from "@/components/dropdowns/ServicesDropdown";
import { preloadStatesPanel, StatesDropdown } from "@/components/dropdowns/StatesDropdown";
import { isActivePath, navLinks } from "./headerConfig";
import { useDismiss } from "./useDismiss";

// Reaching the nav starts loading the mega menus, so they open instantly.
const warmMenus = () => { preloadServicesPanel(); preloadStatesPanel(); };

/** The desktop nav row: page links, the Services and States mega menus, Book a Plumber and Get Pro Leads. */
export default function DesktopNav({ pathname }: { pathname: string }) {
  const [menu, setMenu] = useState<"services" | "states" | null>(null);
  // `relative` anchors the mega menus to the full nav width.
  const ref = useRef<HTMLDivElement>(null);
  const close = useCallback(() => setMenu(null), []);
  useDismiss(menu !== null, close, ref);
  return (
    <div ref={ref} className="relative hidden h-12 items-center border-t border-slate-100 lg:flex">
      <nav aria-label="Main" onPointerEnter={warmMenus} onFocus={warmMenus} className="-ml-3 flex h-full items-center gap-1 xl:gap-2">
        {navLinks.map((link) => {
          const active = isActivePath(pathname, link.href);
          return (
            <Link key={link.href} href={link.href} aria-current={active ? "page" : undefined} className={`group relative flex h-full items-center px-1 text-sm transition-colors ${active ? "font-bold text-black" : "font-semibold text-slate-600 hover:text-black"}`}>
              <span className="rounded-full px-3 py-1.5 transition group-hover:bg-[#FFD60A]">{link.label}</span>
              {active && <span className="absolute inset-x-4 bottom-0 h-[3px] rounded-t-full bg-[#FFD60A]" />}
            </Link>
          );
        })}
        <ServicesDropdown open={menu === "services"} active={isActivePath(pathname, "/services")} onOpenChange={(open) => setMenu(open ? "services" : null)} />
        <StatesDropdown open={menu === "states"} active={isActivePath(pathname, "/states")} onOpenChange={(open) => setMenu(open ? "states" : null)} />
      </nav>
      <Link href="/book-plumber" className="ml-auto mr-5 inline-flex h-9 items-center gap-2 rounded-full border border-gray-300 bg-white px-4 text-sm font-bold text-black shadow-sm shadow-[#FFD60A]/40 transition hover:-translate-y-px hover:shadow-md hover:border-[#FFD60A] hover:bg-[#FFD60A]">
        <FaCalendarCheck className="h-3.5 w-3.5" aria-hidden />
        Book a Plumber
      </Link>
      <Link href="/add-business" className="inline-flex items-center gap-2 text-sm font-semibold text-emerald-700 transition hover:text-emerald-800">
        <span className="grid h-7 w-7 place-items-center rounded-full bg-emerald-50">
          <FaBriefcase className="h-3 w-3" aria-hidden />
        </span>
        Get Pro Leads
        <FaArrowRight className="h-3 w-3" aria-hidden />
      </Link>
    </div>
  );
}
