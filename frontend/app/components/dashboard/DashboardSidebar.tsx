"use client";

import {
  FaHeart, FaBell, FaBuilding, FaQuestionCircle, FaShieldAlt, FaFileInvoice, FaHistory, FaUser, FaWallet, FaCog,
  FaChartBar, FaHome, FaSearch, FaTools, FaCheckCircle, FaShoppingCart, FaStar, FaComments,
} from "react-icons/fa";
import type { IconType } from "react-icons";
import DashboardSidebarNav from "@/components/dashboard-shell/sidebar/DashboardSidebarNav";
import type { SidebarConfig } from "@/components/dashboard-shell/sidebar/sidebarTypes";
import { userApi, type DashboardSummary } from "../utils/userApi";
import { useUserData } from "./useUserData";

type BadgeKey = "bookings" | "notifications" | "cart";

export type DashboardSidebarState = "open" | "icons";

type NavItem = { label: string; href: string; icon: IconType; badge?: BadgeKey };

const navSections: { label: string; items: NavItem[] }[] = [
  {
    label: "Dashboard",
    items: [
      { label: "Home", href: "/dashboard", icon: FaHome },
      { label: "Overview", href: "/dashboard/overview", icon: FaChartBar },
    ],
  },
  {
    label: "Services",
    items: [
      { label: "Find Plumbers", href: "/find", icon: FaSearch },
      { label: "My Bookings", href: "/dashboard/bookings", icon: FaHistory, badge: "bookings" },
      { label: "Saved Plumbers", href: "/dashboard/saved", icon: FaHeart },
      { label: "Compare Plumbers", href: "/dashboard/compare", icon: FaBuilding },
      { label: "My Cart", href: "/checkout", icon: FaShoppingCart, badge: "cart" },
      { label: "My Reviews", href: "/dashboard/reviews", icon: FaStar },
    ],
  },
  {
    label: "Account",
    items: [
      { label: "Profile", href: "/dashboard/profile", icon: FaUser },
      { label: "Settings", href: "/dashboard/settings", icon: FaCog },
      { label: "Wallet & Payments", href: "/dashboard/wallet", icon: FaWallet },
      { label: "Invoices", href: "/dashboard/invoices", icon: FaFileInvoice },
    ],
  },
  {
    label: "Support",
    items: [
      { label: "Messages", href: "/dashboard/messages", icon: FaComments },
      { label: "Notifications", href: "/dashboard/notifications", icon: FaBell, badge: "notifications" },
      { label: "Help & Support", href: "/contact", icon: FaQuestionCircle },
      { label: "Security", href: "/dashboard/security", icon: FaShieldAlt },
    ],
  },
];

const badgeCount = (counts: DashboardSummary["counts"] | undefined, key?: BadgeKey) => {
  if (!counts || !key) return 0;
  return key === "bookings" ? counts.activeBookings : key === "notifications" ? counts.unreadNotifications : counts.cart;
};

const badgeKeys = new Map(navSections.flatMap((section) => section.items).filter((item) => item.badge).map((item) => [item.href, item.badge!]));

interface DashboardSidebarProps {
  sidebarState?: DashboardSidebarState;
  onLinkClick?: () => void;
}

/** The customer dashboard's sidebar (see DashboardSidebarNav for the look). */
export default function DashboardSidebar({ sidebarState = "open", onLinkClick }: DashboardSidebarProps) {
  // Same cached request as the dashboard home and navbar, so the badges cost nothing extra.
  const counts = useUserData(userApi.dashboard).data?.counts;
  const config: SidebarConfig = {
    brand: { title: "Plumber Finder", subtitle: "Customer dashboard", href: "/dashboard", icon: FaTools },
    sections: navSections,
    exactRoutes: ["/dashboard"],
    badge: (item) => badgeCount(counts, badgeKeys.get(item.href)),
    status: {
      icon: FaCheckCircle,
      title: counts?.activeBookings ? `${counts.activeBookings} active booking${counts.activeBookings === 1 ? "" : "s"}` : "Ready to book",
      text: counts?.pendingBookings ? `${counts.pendingBookings} waiting for a plumber to reply.` : "Compare verified plumbers, deals and invoices in one place.",
    },
    ariaLabel: "Customer dashboard",
  };
  return <DashboardSidebarNav config={config} mode={sidebarState} onLinkClick={onLinkClick} />;
}
