import Link from "next/link";
import type { ReactNode } from "react";
import type { IconType } from "react-icons";

// Phones have no hover, so pressing a row (active:) shows the same yellow a mouse hover does on larger screens.
const base = "group relative flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-[15px] transition";
const idle = "font-semibold text-slate-700 hover:bg-[#FFD60A] hover:text-black active:bg-[#FFD60A] active:text-black";
const current = "bg-white font-bold text-black shadow-sm ring-1 ring-slate-200 active:bg-[#FFD60A]";
const danger = "font-semibold text-red-600 hover:bg-red-50 active:bg-red-100";

/**
 * One row of the phone menu: an icon tile (or an avatar), a label and an optional second line or count.
 * Every item in the menu — pages, account, Book a Plumber, Log out — uses it so they all look the same.
 */
export default function MenuRow({ href, onClick, icon: Icon, leading, label, hint, count, active = false, tone }: {
  href?: string; onClick?: () => void; icon?: IconType; leading?: ReactNode; label: string; hint?: string; count?: number;
  active?: boolean; tone?: "danger";
}) {
  const className = `${base} ${tone === "danger" ? danger : active ? current : idle}`;
  const content = (
    <>
      {active && <span aria-hidden className="absolute left-0 top-1/2 h-6 w-1 -translate-y-1/2 rounded-r-full bg-[#FFD60A]" />}
      {leading ?? (Icon && (
        <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg transition ${
          tone === "danger" ? "bg-red-50 text-red-600" : active ? "bg-[#FFD60A] text-black" : "bg-slate-100 text-slate-500 group-hover:bg-white/70 group-hover:text-black group-active:bg-white/70 group-active:text-black"
        }`}><Icon className="h-4 w-4" aria-hidden /></span>
      ))}
      <span className="min-w-0 flex-1">
        <span className="block truncate">{label}</span>
        {hint && <span className="block truncate text-xs font-normal text-slate-500 group-hover:text-black/70 group-active:text-black/70">{hint}</span>}
      </span>
      {count ? <span className="min-w-5 rounded-full bg-red-500 px-1.5 text-center text-[11px] font-bold leading-5 text-white">{count > 99 ? "99+" : count}</span> : null}
    </>
  );
  if (href) return <Link href={href} onClick={onClick} aria-current={active ? "page" : undefined} className={className}>{content}</Link>;
  return <button type="button" onClick={onClick} className={className}>{content}</button>;
}
