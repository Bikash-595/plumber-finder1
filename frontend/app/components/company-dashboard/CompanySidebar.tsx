"use client";

import { FaChartLine, FaTools } from "react-icons/fa";
import DashboardSidebarNav from "@/components/dashboard-shell/sidebar/DashboardSidebarNav";
import type { SidebarConfig } from "@/components/dashboard-shell/sidebar/sidebarTypes";
import { companyNavSections, type CompanySidebarState } from "./companyDashboardData";

const config: SidebarConfig = {
  brand: { title: "Plumber Finder", subtitle: "Business portal", href: "/company-dashboard", icon: FaTools },
  sections: companyNavSections,
  // Overview pages whose sections have their own links are only active on their own URL.
  exactRoutes: ["/company-dashboard", "/company-dashboard/business-profile"],
  status: { icon: FaChartLine, title: "Manage your business", text: "Get leads, bookings and reviews in one place." },
  ariaLabel: "Company navigation",
};

/** The company dashboard's sidebar (see DashboardSidebarNav for the look). */
export default function CompanySidebar({ sidebarState = "open", onLinkClick }: { sidebarState?: CompanySidebarState; onLinkClick?: () => void }) {
  return <DashboardSidebarNav config={config} mode={sidebarState} onLinkClick={onLinkClick} />;
}
