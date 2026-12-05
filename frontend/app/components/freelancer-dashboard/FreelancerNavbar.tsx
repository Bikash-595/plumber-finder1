"use client";

import { FaCog, FaUserTie } from "react-icons/fa";
import DashboardNavbar from "@/components/dashboard-shell/navbar/DashboardNavbar";
import SearchField from "@/components/dashboard-shell/navbar/SearchField";
import NotificationBell from "@/components/bookings/NotificationBell";
import type { NavbarConfig } from "@/components/dashboard-shell/navbar/navbarTypes";

const config: NavbarConfig = {
  area: "Freelancer area",
  home: { href: "/freelancer", title: "Freelancer Dashboard" },
  quickLinks: [
    { label: "Dashboard", href: "/freelancer" },
    { label: "Leads", href: "/freelancer/leads" },
    { label: "Jobs", href: "/freelancer/jobs" },
    { label: "Messages", href: "/freelancer/messages" },
    { label: "Schedule", href: "/freelancer/schedule" },
  ],
  search: <SearchField placeholder="Search leads, jobs, customers, reviews" />,
  bell: <NotificationBell base="/freelancers" href="/freelancer/notifications" />,
  menu: [
    { label: "Profile", href: "/freelancer/profile", icon: FaUserTie },
    { label: "Settings", href: "/freelancer/settings", icon: FaCog },
  ],
  fallback: { name: "Freelancer Pro", email: "freelancer@plumberfinder.com", role: "Freelancer" },
};

/** The freelancer dashboard's top bar (see DashboardNavbar for the look). */
export default function FreelancerNavbar({ onToggleSidebar }: { onToggleSidebar: () => void }) {
  return <DashboardNavbar config={config} onToggleSidebar={onToggleSidebar} />;
}
