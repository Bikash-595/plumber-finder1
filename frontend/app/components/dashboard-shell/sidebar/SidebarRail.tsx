"use client";

import Link from "next/link";
import type { MouseEvent } from "react";
import { FaSignOutAlt } from "react-icons/fa";
import type { SidebarConfig } from "./sidebarTypes";

/** The collapsed sidebar on laptops: icons only, with the name shown on hover. */
export default function SidebarRail({ config, isActive, onNavigate, onLogout }: {
  config: SidebarConfig; isActive: (href: string) => boolean;
  onNavigate: (event: MouseEvent<HTMLAnchorElement>, href: string) => void; onLogout: () => void;
}) {
  const Brand = config.brand.icon;
  return (
    <aside className="flex h-full w-full flex-col items-center border-r border-gray-200 bg-gradient-to-b from-white to-gray-50 py-4">
      <Link href={config.brand.href} onClick={(event) => onNavigate(event, config.brand.href)} aria-label={config.brand.title}
        className="mb-4 grid h-11 w-11 place-items-center rounded-2xl bg-gradient-to-br from-[#FFE45C] to-[#FFD60A] text-black shadow-[0_6px_16px_-6px_rgba(255,214,10,0.9)]">
        <Brand className="h-5 w-5" aria-hidden />
      </Link>
      <nav aria-label={config.ariaLabel} className="flex min-h-0 w-full flex-1 flex-col items-center gap-1.5 overflow-y-auto px-2 [scrollbar-width:none]">
        {config.sections.map((section, index) => (
          <div key={section.label} className="flex w-full flex-col items-center gap-1.5">
            {index > 0 && <span aria-hidden className="my-1 h-px w-6 bg-gray-200" />}
            {section.items.map((item) => {
              const Icon = item.icon;
              const active = isActive(item.href);
              const count = config.badge?.(item) ?? 0;
              return (
                <Link key={item.href} href={item.href} onClick={(event) => onNavigate(event, item.href)} aria-label={item.label} aria-current={active ? "page" : undefined} title={item.label}
                  className={`group relative grid h-10 w-10 place-items-center rounded-xl transition outline-none focus-visible:ring-2 focus-visible:ring-[#FFD60A] ${
                    active ? "bg-white text-black shadow-md ring-2 ring-[#FFD60A]" : "text-gray-500 hover:bg-[#FFD60A] hover:text-black"
                  }`}>
                  <Icon className="h-4 w-4" aria-hidden />
                  {count > 0 && <span className="absolute right-1 top-1 h-2 w-2 rounded-full bg-red-500 ring-2 ring-white" />}
                </Link>
              );
            })}
          </div>
        ))}
      </nav>
      <button type="button" onClick={onLogout} aria-label="Log out" title="Log out"
        className="mt-3 grid h-10 w-10 place-items-center rounded-xl text-gray-400 transition hover:bg-red-50 hover:text-red-600">
        <FaSignOutAlt className="h-4 w-4" aria-hidden />
      </button>
    </aside>
  );
}
