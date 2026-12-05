"use client";

import type { MouseEvent } from "react";
import { FaChevronDown } from "react-icons/fa";
import SidebarLink from "./SidebarLink";
import type { SidebarItem, SidebarSection } from "./sidebarTypes";

/** A titled, collapsible group of links. */
export default function SidebarGroup({ section, open, onToggle, isActive, badge, onNavigate }: {
  section: SidebarSection; open: boolean; onToggle: () => void; isActive: (href: string) => boolean;
  badge?: (item: SidebarItem) => number; onNavigate: (event: MouseEvent<HTMLAnchorElement>, href: string) => void;
}) {
  const id = `sidebar-${section.label.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;
  const waiting = !open ? section.items.reduce((sum, item) => sum + (badge?.(item) ?? 0), 0) : 0;
  return (
    <section aria-labelledby={`${id}-label`}>
      <button id={`${id}-label`} type="button" onClick={onToggle} aria-expanded={open} aria-controls={id}
        className="flex h-8 w-full items-center justify-between rounded-lg px-2.5 text-left text-[10.5px] font-bold uppercase tracking-[0.14em] text-gray-400 transition hover:text-gray-700 outline-none focus-visible:ring-2 focus-visible:ring-[#FFD60A]">
        <span className="flex items-center gap-2">{section.label}{waiting > 0 && <span className="h-1.5 w-1.5 rounded-full bg-red-500" aria-label="Has updates" />}</span>
        <FaChevronDown aria-hidden className={`h-2.5 w-2.5 transition-transform duration-200 ${open ? "" : "-rotate-90"}`} />
      </button>
      <div id={id} className={`grid transition-[grid-template-rows] duration-300 ease-out ${open ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}>
        <div className="min-h-0 overflow-hidden">
          <div className="space-y-1 px-1 pb-1 pt-1">
            {section.items.map((item) => <SidebarLink key={item.href} item={item} active={isActive(item.href)} badge={badge?.(item) ?? 0} onNavigate={onNavigate} />)}
          </div>
        </div>
      </div>
    </section>
  );
}
