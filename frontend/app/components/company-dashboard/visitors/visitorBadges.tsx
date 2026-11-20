import type { IconType } from "react-icons";
import { FaDesktop, FaEnvelope, FaExternalLinkAlt, FaMobileAlt, FaPhoneAlt, FaRegImages, FaShareAlt, FaTabletAlt } from "react-icons/fa";
import type { ProfileVisitor } from "../companyApi";

/** The icon for a visitor's device, as a component (so it isn't a component built during a parent's render). */
export function DeviceIcon({ device, className }: { device: string; className?: string }) {
  if (device === "Mobile") return <FaMobileAlt className={className} aria-hidden />;
  if (device === "Tablet") return <FaTabletAlt className={className} aria-hidden />;
  return <FaDesktop className={className} aria-hidden />;
}

/** The things a visitor did on the profile, as labelled chips (only the non-zero ones). */
export function actionChips(v: ProfileVisitor): { icon: IconType; label: string; tone: string }[] {
  const a = v.actions;
  return [
    a.call && { icon: FaPhoneAlt, label: `Called${a.call > 1 ? ` ×${a.call}` : ""}`, tone: "bg-emerald-50 text-emerald-700" },
    a.email && { icon: FaEnvelope, label: `Emailed${a.email > 1 ? ` ×${a.email}` : ""}`, tone: "bg-sky-50 text-sky-700" },
    a.website && { icon: FaExternalLinkAlt, label: `Website${a.website > 1 ? ` ×${a.website}` : ""}`, tone: "bg-indigo-50 text-indigo-700" },
    a.share && { icon: FaShareAlt, label: `Shared${a.share > 1 ? ` ×${a.share}` : ""}`, tone: "bg-amber-50 text-amber-700" },
    a.projectViews && { icon: FaRegImages, label: `Projects${a.projectViews > 1 ? ` ×${a.projectViews}` : ""}`, tone: "bg-violet-50 text-violet-700" },
  ].filter(Boolean) as { icon: IconType; label: string; tone: string }[];
}
