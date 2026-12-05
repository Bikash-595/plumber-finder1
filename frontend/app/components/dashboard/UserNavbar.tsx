"use client";

import { FaCog, FaUser, FaWallet } from "react-icons/fa";
import DashboardNavbar from "@/components/dashboard-shell/navbar/DashboardNavbar";
import type { NavbarConfig } from "@/components/dashboard-shell/navbar/navbarTypes";
import DashboardSearch from "./DashboardSearch";
import UserNotificationBell from "./UserNotificationBell";

const config: NavbarConfig = {
  area: "Customer area",
  home: { href: "/dashboard", title: "Dashboard" },
  quickLinks: [
    { label: "Find", href: "/find" },
    { label: "Bookings", href: "/dashboard/bookings" },
    { label: "Saved", href: "/dashboard/saved" },
    { label: "Invoices", href: "/dashboard/invoices" },
  ],
  search: <DashboardSearch />,
  bell: <UserNotificationBell />,
  menu: [
    { label: "Profile", href: "/dashboard/profile", icon: FaUser },
    { label: "Wallet", href: "/dashboard/wallet", icon: FaWallet },
    { label: "Settings", href: "/dashboard/settings", icon: FaCog },
  ],
  fallback: { name: "Guest User", email: "customer@plumberfinder.com", role: "Customer" },
};

/** The customer dashboard's top bar (see DashboardNavbar for the look). */
export default function UserNavbar({ onToggleSidebar }: { onToggleSidebar: () => void }) {
  return <DashboardNavbar config={config} onToggleSidebar={onToggleSidebar} />;
}
