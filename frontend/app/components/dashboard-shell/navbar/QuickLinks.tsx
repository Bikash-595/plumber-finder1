"use client";

import Link from "next/link";
import type { NavbarLink } from "./navbarTypes";

const isActive = (pathname: string, href: string, home: string) => (href === home ? pathname === href : pathname === href || pathname.startsWith(`${href}/`));

/**
 * Shortcuts to the most used pages: a segmented control on laptops, a scrollable row of chips on phones.
 * The current page is a raised white tab with a yellow underline; hovering any tab shows the brand yellow.
 */
export default function QuickLinks({ links, pathname, home, mobile = false }: { links: NavbarLink[]; pathname: string; home: string; mobile?: boolean }) {
  if (mobile) {
    return (
      <div className="order-last -mx-4 w-[calc(100%+2rem)] border-t border-gray-100 px-3 py-2 sm:-mx-6 sm:w-[calc(100%+3rem)] lg:-mx-8 lg:w-[calc(100%+4rem)] xl:hidden">
        <div className="-mx-1 flex gap-2 overflow-x-auto px-1 [scrollbar-width:none]">
          {links.map((link) => {
            const active = isActive(pathname, link.href, home);
            return (
              <Link key={link.href} href={link.href} aria-current={active ? "page" : undefined}
                className={`inline-flex shrink-0 items-center rounded-full border px-3.5 py-1.5 text-sm font-semibold transition ${active ? "border-[#FFD60A] bg-white text-black shadow-sm ring-1 ring-[#FFD60A]" : "border-gray-200 bg-white text-gray-600 hover:border-[#FFD60A] hover:bg-[#FFD60A] hover:text-black"}`}>
                {link.label}
              </Link>
            );
          })}
        </div>
      </div>
    );
  }
  return (
    <nav aria-label="Quick links" className="hidden items-center gap-0.5 rounded-xl border border-gray-200 bg-gray-50 p-1 xl:flex">
      {links.map((link) => {
        const active = isActive(pathname, link.href, home);
        return (
          <Link key={link.href} href={link.href} aria-current={active ? "page" : undefined}
            className={`relative rounded-lg px-3 py-1.5 text-sm font-semibold transition ${active ? "bg-white text-black shadow-sm" : "text-gray-500 hover:bg-[#FFD60A] hover:text-black"}`}>
            {link.label}
            {active && <span aria-hidden className="absolute inset-x-3 -bottom-[3px] h-[3px] rounded-full bg-[#FFD60A]" />}
          </Link>
        );
      })}
    </nav>
  );
}
