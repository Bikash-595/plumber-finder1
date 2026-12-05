"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { FaChevronDown, FaSignOutAlt } from "react-icons/fa";
import { useDismiss } from "@/components/header/useDismiss";
import { clearStoredUser, getInitials } from "@/components/utils/auth";
import type { MenuLink } from "./navbarTypes";

/** The signed-in account: avatar button and a menu with its pages and log out. Click outside or Escape closes it. */
export default function AccountDropdown({ name, email, role, links }: { name: string; email: string; role: string; links: MenuLink[] }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);
  useDismiss(open, () => setOpen(false), wrap);
  const initials = getInitials(name) || name.slice(0, 2).toUpperCase();
  const logout = () => { clearStoredUser(); setOpen(false); router.push("/"); };

  return (
    <div ref={wrap} className="relative">
      <button type="button" onClick={() => setOpen((value) => !value)} aria-expanded={open} aria-haspopup="menu" aria-label="Open account menu"
        className={`flex h-11 items-center gap-2.5 rounded-xl border bg-white pl-1.5 pr-2.5 transition ${open ? "border-[#FFD60A] ring-2 ring-[#FFD60A]/40" : "border-gray-200 hover:border-[#FFD60A] hover:bg-[#FFD60A]"}`}>
        <span className="relative grid h-8 w-8 place-items-center rounded-lg bg-gradient-to-br from-[#FFE45C] to-[#FFD60A] text-xs font-extrabold text-black">
          {initials}
          <span aria-hidden className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full bg-emerald-500 ring-2 ring-white" />
        </span>
        <span className="hidden min-w-0 text-left sm:block">
          <span className="block max-w-36 truncate text-sm font-bold leading-tight text-gray-900">{name}</span>
          <span className="block text-[11px] font-medium leading-tight text-gray-500">{role}</span>
        </span>
        <FaChevronDown aria-hidden className={`hidden h-3 w-3 text-gray-500 transition sm:block ${open ? "rotate-180" : ""}`} />
      </button>

      {open && (
        <div role="menu" className="pf-dialog-in absolute right-0 z-50 mt-2 w-72 overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-[0_24px_60px_-20px_rgba(15,23,42,0.35)]">
          <div className="flex items-center gap-3 border-b border-gray-100 bg-gradient-to-br from-[#FFD60A]/15 to-white px-4 py-4">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-[#FFE45C] to-[#FFD60A] text-sm font-extrabold text-black">{initials}</span>
            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-gray-900">{name}</p>
              <p className="truncate text-xs text-gray-500">{email}</p>
            </div>
          </div>
          <div className="p-1.5">
            {links.map((link) => {
              const Icon = link.icon;
              return (
                <Link key={link.href} href={link.href} role="menuitem" onClick={() => setOpen(false)}
                  className="group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-gray-700 transition hover:bg-[#FFD60A] hover:text-black">
                  <span className="grid h-8 w-8 place-items-center rounded-lg bg-gray-100 text-gray-500 transition group-hover:bg-white/70 group-hover:text-black"><Icon className="h-3.5 w-3.5" aria-hidden /></span>
                  {link.label}
                </Link>
              );
            })}
          </div>
          <div className="border-t border-gray-100 p-1.5">
            <button type="button" role="menuitem" onClick={logout} className="group flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-semibold text-red-600 transition hover:bg-red-50">
              <span className="grid h-8 w-8 place-items-center rounded-lg bg-red-50 transition group-hover:bg-red-100"><FaSignOutAlt className="h-3.5 w-3.5" aria-hidden /></span>
              Log out
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
