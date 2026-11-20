import { FaClock, FaGlobe, FaLaptop, FaMapMarkerAlt, FaRegFileAlt } from "react-icons/fa";
import type { ProfileVisitor } from "../companyApi";
import { actionChips } from "./visitorBadges";

const when = (iso: string | null) => (iso ? new Date(iso).toLocaleString() : "—");

/** The expanded detail under a visitor row: every visit time, device, source, pages and what they did. */
export default function VisitorDetail({ visitor }: { visitor: ProfileVisitor }) {
  const chips = actionChips(visitor);
  const facts: { icon: typeof FaLaptop; label: string; value: string }[] = [
    { icon: FaLaptop, label: "Device", value: [visitor.device, visitor.browser, visitor.os].filter(Boolean).join(" · ") || "—" },
    { icon: FaGlobe, label: "Came from", value: visitor.source || "Direct" },
    { icon: FaMapMarkerAlt, label: "Location", value: visitor.location || "—" },
    { icon: FaRegFileAlt, label: "Landing page", value: visitor.landingPage || "—" },
    { icon: FaRegFileAlt, label: "Last page", value: visitor.lastPage || "—" },
  ];
  return (
    <div className="grid gap-5 bg-gray-50/70 px-4 py-4 sm:grid-cols-2 lg:grid-cols-[1.2fr_1fr]">
      <div>
        <p className="mb-2 text-xs font-bold uppercase tracking-wide text-gray-500">Visit & device</p>
        <dl className="grid grid-cols-1 gap-1.5 text-sm sm:grid-cols-2">
          {facts.map((f) => (
            <div key={f.label} className="flex items-start gap-2">
              <f.icon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-gray-400" aria-hidden />
              <div className="min-w-0"><dt className="text-xs text-gray-500">{f.label}</dt><dd className="truncate font-medium text-gray-800">{f.value}</dd></div>
            </div>
          ))}
        </dl>
        {chips.length > 0 && (
          <div className="mt-3">
            <p className="mb-1.5 text-xs font-bold uppercase tracking-wide text-gray-500">Did on your profile</p>
            <div className="flex flex-wrap gap-1.5">{chips.map((c) => <span key={c.label} className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold ${c.tone}`}><c.icon className="h-2.5 w-2.5" aria-hidden />{c.label}</span>)}</div>
          </div>
        )}
      </div>
      <div>
        <p className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-gray-500"><FaClock className="h-3 w-3" aria-hidden /> Every visit ({visitor.visitCount})</p>
        <ul className="max-h-40 space-y-1 overflow-y-auto pr-1 text-sm text-gray-700">
          {visitor.visits.map((t, i) => <li key={`${t}-${i}`} className="flex items-center gap-2"><span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#FFD60A]" aria-hidden />{when(t)}</li>)}
          {visitor.visitCount > visitor.visits.length && <li className="text-xs text-gray-400">+ {visitor.visitCount - visitor.visits.length} earlier visits</li>}
        </ul>
      </div>
    </div>
  );
}
