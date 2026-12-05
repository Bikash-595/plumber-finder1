"use client";

import Link from "next/link";
import type { MouseEvent } from "react";
import type { SidebarConfig } from "./sidebarTypes";

/** Logo mark, product name and which dashboard this is. */
export default function SidebarBrand({ brand, onNavigate }: { brand: SidebarConfig["brand"]; onNavigate: (event: MouseEvent<HTMLAnchorElement>, href: string) => void }) {
  const Icon = brand.icon;
  return (
    <Link href={brand.href} onClick={(event) => onNavigate(event, brand.href)} className="group flex min-w-0 items-center gap-3 rounded-2xl px-2 py-1.5 outline-none focus-visible:ring-2 focus-visible:ring-[#FFD60A]">
      <span className="relative grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-[#FFE45C] to-[#FFD60A] text-black shadow-[0_6px_16px_-6px_rgba(255,214,10,0.9)] transition group-hover:scale-105">
        <Icon className="h-5 w-5" aria-hidden />
      </span>
      <span className="min-w-0">
        <span className="block truncate text-[15px] font-extrabold tracking-tight text-gray-900">{brand.title}</span>
        <span className="mt-0.5 block truncate text-[11px] font-semibold uppercase tracking-[0.14em] text-gray-400">{brand.subtitle}</span>
      </span>
    </Link>
  );
}
