"use client";

import { FaCheckCircle, FaUserTie } from "react-icons/fa";
import DashboardSidebarNav from "@/components/dashboard-shell/sidebar/DashboardSidebarNav";
import type { SidebarConfig } from "@/components/dashboard-shell/sidebar/sidebarTypes";
import { freelancerNavSections, type FreelancerSidebarState } from "./freelancerDashboardData";

const config: SidebarConfig = {
  brand: { title: "Plumber Finder", subtitle: "Freelancer dashboard", href: "/freelancer", icon: FaUserTie },
  sections: freelancerNavSections,
  // Overview pages whose sections have their own links are only active on their own URL.
  exactRoutes: ["/freelancer", "/freelancer/business-profile"],
  status: { icon: FaCheckCircle, title: "Ready to work", text: "Keep your profile live, chase leads and manage jobs." },
  ariaLabel: "Freelancer navigation",
};

/** The freelancer dashboard's sidebar (see DashboardSidebarNav for the look). */
export default function FreelancerSidebar({ sidebarState = "open", onLinkClick }: { sidebarState?: FreelancerSidebarState; onLinkClick?: () => void }) {
  return <DashboardSidebarNav config={config} mode={sidebarState} onLinkClick={onLinkClick} />;
}
