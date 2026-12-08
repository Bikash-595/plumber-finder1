"use client";

import Link from "next/link";
import type { MouseEvent } from "react";
import { FaChevronRight } from "react-icons/fa";
import type { SidebarItem } from "./sidebarTypes";

/**
 * One page link. Resting: grey text on white. Hover: the brand yellow. Current page: a white card with a yellow
 * edge, bold black text and a yellow icon tile, so it stands out without a dark fill.
 */
export default function SidebarLink({
  item,
  active,
  badge,
  onNavigate,
}: {
  item: SidebarItem;
  active: boolean;
  badge: number;
  onNavigate: (event: MouseEvent<HTMLAnchorElement>, href: string) => void;
}) {
  const Icon = item.icon;
  return (
    <Link
      href={item.href}
      onClick={(event) => onNavigate(event, item.href)}
      aria-current={active ? "page" : undefined}
      className={`group relative flex min-h-11 items-center gap-3 rounded-xl px-2.5 py-1.5 text-sm transition-all duration-200 outline-none focus-visible:ring-2 focus-visible:ring-[#FFD60A] ${
        active
          ? "bg-white font-bold text-black shadow-[0_4px_14px_-6px_rgba(15,23,42,0.25)] ring-1 ring-gray-200"
          : "font-medium text-gray-600 hover:bg-[#FFD60A] hover:text-black"
      }`}
    >
      {active && (
        <span
          aria-hidden
          className="absolute left-0 top-1/2 h-6 w-1 -translate-y-1/2 rounded-r-full bg-[#FFD60A]"
        />
      )}
      <span
        className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg transition ${active ? "bg-[#FFD60A] text-black shadow-sm" : "bg-gray-100 text-gray-500 group-hover:bg-white/70 group-hover:text-black"}`}
      >
        <Icon className="h-4 w-4" aria-hidden />
      </span>
      <span className="min-w-0 flex-1 truncate">{item.label}</span>
      {badge > 0 ? (
        <span className="min-w-6 rounded-full bg-red-500 px-1.5 text-center text-[11px] font-bold leading-5 tabular-nums text-white">
          {badge > 99 ? "99+" : badge}
        </span>
      ) : (
        <FaChevronRight
          aria-hidden
          className={`h-3 w-3 shrink-0 transition ${active ? "text-gray-400" : "-translate-x-1 text-transparent group-hover:translate-x-0 group-hover:text-black/60"}`}
        />
      )}
    </Link>
  );
}
