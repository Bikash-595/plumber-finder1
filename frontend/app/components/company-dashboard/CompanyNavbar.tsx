"use client";

import { FaCog, FaTools, FaUserCog } from "react-icons/fa";
import DashboardNavbar from "@/components/dashboard-shell/navbar/DashboardNavbar";
import SearchField from "@/components/dashboard-shell/navbar/SearchField";
import NotificationBell from "@/components/bookings/NotificationBell";
import type { NavbarConfig } from "@/components/dashboard-shell/navbar/navbarTypes";

const config: NavbarConfig = {
  area: "Business portal",
  home: { href: "/company-dashboard", title: "Company Dashboard" },
  search: <SearchField placeholder="Search leads, jobs, customers, invoices" />,
  bell: <NotificationBell base="/companies" href="/company-dashboard/notifications" />,
  menu: [
    { label: "Company profile", href: "/company-dashboard/profile", icon: FaTools },
    { label: "Team access", href: "/company-dashboard/team", icon: FaUserCog },
    { label: "Settings", href: "/company-dashboard/settings", icon: FaCog },
  ],
  fallback: { name: "Pro Plumbing Co.", email: "owner@plumberfinder.com", role: "Company" },
};

/** The company dashboard's top bar (see DashboardNavbar for the look). */
export default function CompanyNavbar({ onToggleSidebar }: { onToggleSidebar: () => void }) {
  return <DashboardNavbar config={config} onToggleSidebar={onToggleSidebar} />;
}
