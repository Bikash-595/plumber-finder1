import { isActivePath, navLinks } from "../headerConfig";
import MenuRow from "./MenuRow";

/** The main page links in the phone menu. */
export default function MobileNavLinks({ pathname, onNavigate }: { pathname: string; onNavigate: () => void }) {
  return (
    <>
      <p className="px-3 text-[11px] font-bold uppercase tracking-[0.16em] text-slate-400">Menu</p>
      <ul className="mt-1.5 space-y-0.5">
        {navLinks.map((link) => (
          <li key={link.href}><MenuRow href={link.href} onClick={onNavigate} icon={link.icon} label={link.label} active={isActivePath(pathname, link.href)} /></li>
        ))}
      </ul>
    </>
  );
}
