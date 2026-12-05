"use client";

import dynamic from "next/dynamic";
import { FaChevronDown } from "react-icons/fa6";

// The panel (every state, plus the data behind "Top states") loads the first time the menu opens, so it isn't
// part of every page's JavaScript.
const StatesPanel = dynamic(() => import("./states-dropdown/StatesPanel"));
export const preloadStatesPanel = () => { void import("./states-dropdown/StatesPanel"); };

type NavMenuProps = {
  open: boolean;
  active?: boolean;
  onOpenChange: (open: boolean) => void;
};

// Mega menu of all US states with a quick filter. Positioned like ServicesDropdown.
export function StatesDropdown({ open, active = false, onOpenChange }: NavMenuProps) {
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
          States
          <FaChevronDown className={`h-2.5 w-2.5 transition-transform duration-200 ${open ? "rotate-180" : ""}`} aria-hidden />
        </span>
        {(active || open) && <span className="absolute inset-x-4 bottom-0 h-[3px] rounded-t-full bg-[#FFD60A]" />}
      </button>

      {open && <StatesPanel close={close} />}
    </div>
  );
}
