"use client";

import dynamic from "next/dynamic";
import { FaChevronDown } from "react-icons/fa6";

// The panel (every service and its icon) loads the first time the menu opens, so it isn't part of every page's
// JavaScript.
const ServicesPanel = dynamic(() => import("./services-dropdown/ServicesPanel"));
export const preloadServicesPanel = () => { void import("./services-dropdown/ServicesPanel"); };

type NavMenuProps = {
  open: boolean;
  active?: boolean;
  onOpenChange: (open: boolean) => void;
};

// Mega menu listing every plumbing service type. The panel is positioned against the
// nearest `relative` ancestor (the desktop nav row) so it never overflows the viewport.
export function ServicesDropdown({ open, active = false, onOpenChange }: NavMenuProps) {
  const close = () => onOpenChange(false);

  return (
    <div
      onPointerEnter={(event) => { if (event.pointerType === "mouse") onOpenChange(true); }}
      onPointerLeave={(event) => { if (event.pointerType === "mouse") onOpenChange(false); }}
    >
      <button
        type="button"
        aria-expanded={open}
        aria-haspopup="true"
        onClick={() => onOpenChange(!open)}
        className={`group relative flex h-12 items-center px-1 text-sm transition-colors ${
          active || open ? "font-bold text-black" : "font-semibold text-slate-600 hover:text-black"
        }`}
      >
        <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 transition group-hover:bg-[#FFD60A] ${open ? "bg-[#FFD60A]/25" : ""}`}>
          Services
          <FaChevronDown className={`h-2.5 w-2.5 transition-transform duration-200 ${open ? "rotate-180" : ""}`} aria-hidden />
        </span>
        {(active || open) && <span className="absolute inset-x-4 bottom-0 h-[3px] rounded-t-full bg-[#FFD60A]" />}
      </button>

      {open && <ServicesPanel close={close} />}
    </div>
  );
}
