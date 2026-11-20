import { FaCheckCircle, FaChevronDown, FaRedo, FaUserSecret } from "react-icons/fa";
import type { ProfileVisitor } from "../companyApi";
import VisitorDetail from "./VisitorDetail";
import { actionChips, DeviceIcon } from "./visitorBadges";

const when = (iso: string | null) => (iso ? new Date(iso).toLocaleString() : "—");

/**
 * One visitor: a clickable summary row (identity, contact, device, source, visits, engagement) that expands to the
 * full detail. Repeat visitors are shaded and badged; engaged visitors (who called/emailed/…) get a green dot.
 */
export default function VisitorRow({ visitor, open, onToggle }: { visitor: ProfileVisitor; open: boolean; onToggle: () => void }) {
  const engagedCount = actionChips(visitor).length;
  return (
    <>
      <tr className={`cursor-pointer border-b border-gray-100 align-middle transition ${visitor.repeat ? "bg-[#FFF7CC]/60 hover:bg-[#FFF7CC]" : "hover:bg-gray-50"}`} onClick={onToggle}>
        <td className="px-3 py-2.5">
          <p className="flex items-center gap-1.5 font-semibold text-gray-900">
            {visitor.registered ? <FaCheckCircle className="h-3 w-3 shrink-0 text-emerald-600" aria-label="Registered" /> : <FaUserSecret className="h-3 w-3 shrink-0 text-gray-400" aria-label="Anonymous" />}
            <span className="truncate">{visitor.name}</span>
            {visitor.engaged && <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" title="Engaged — contacted or explored" aria-label="Engaged" />}
          </p>
          <p className="truncate text-xs text-gray-500">{visitor.registered ? visitor.email || "Registered user" : visitor.ip || "Anonymous visitor"}</p>
        </td>
        <td className="hidden px-3 py-2.5 text-sm text-gray-700 sm:table-cell">{visitor.location || <span className="text-gray-400">—</span>}</td>
        <td className="hidden px-3 py-2.5 text-sm text-gray-700 md:table-cell">
          <span className="inline-flex items-center gap-1.5"><DeviceIcon device={visitor.device} className="h-3.5 w-3.5 text-gray-400" />{visitor.device || "—"}</span>
        </td>
        <td className="hidden px-3 py-2.5 text-sm text-gray-700 lg:table-cell">{visitor.source || "Direct"}</td>
        <td className="px-3 py-2.5">
          <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-bold ${visitor.repeat ? "bg-[#FFD60A] text-[#0b1f3b]" : "bg-gray-100 text-gray-700"}`}>
            {visitor.repeat && <FaRedo className="h-2.5 w-2.5" aria-hidden />}{visitor.visitCount}
          </span>
          {engagedCount > 0 && <span className="ml-1 hidden rounded-full bg-emerald-50 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700 xl:inline">{engagedCount} action{engagedCount === 1 ? "" : "s"}</span>}
        </td>
        <td className="hidden whitespace-nowrap px-3 py-2.5 text-xs text-gray-600 sm:table-cell">{when(visitor.lastVisitAt)}</td>
        <td className="px-2 py-2.5 text-right"><FaChevronDown className={`h-3 w-3 text-gray-400 transition ${open ? "rotate-180" : ""}`} aria-hidden /></td>
      </tr>
      {open && <tr className="border-b border-gray-100"><td colSpan={7} className="p-0"><VisitorDetail visitor={visitor} /></td></tr>}
    </>
  );
}
