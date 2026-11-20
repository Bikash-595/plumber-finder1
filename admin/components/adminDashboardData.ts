import {
  FaBell,
  FaBuilding,
  FaBullhorn,
  FaChartBar,
  FaClipboardList,
  FaCog,
  FaCrown,
  FaDollarSign,
  FaHome,
  FaLifeRing,
  FaListOl,
  FaMapMarkedAlt,
  FaNewspaper,
  FaShieldAlt,
  FaStar,
  FaUserTie,
  FaUsers,
} from "react-icons/fa";
import type { IconType } from "react-icons";

export type AdminSidebarState = "open" | "icons";

export type AdminNavSubItem = {
  label: string;
  href: string;
};

export type AdminNavItem = {
  label: string;
  href: string;
  icon: IconType;
  stats?: { label: string; value: string }[];
  subItems?: AdminNavSubItem[];
};

export const adminNavSections = [
  {
    label: "Dashboard",
    items: [
      { label: "Overview", href: "/", icon: FaHome },
      { label: "Activity", href: "/activity", icon: FaChartBar },
    ],
  },
  {
    label: "Accounts",
    items: [
      { label: "Customers", href: "/users", icon: FaUsers },
      {
        label: "Companies",
        href: "/companies",
        icon: FaBuilding,
        subItems: [
          { label: "All companies", href: "/companies" },
          { label: "Pending approval", href: "/companies?status=pending" },
          { label: "Approved", href: "/companies?status=approved" },
          { label: "Suspended", href: "/companies?status=suspended" },
        ],
      },
      {
        label: "Freelancers",
        href: "/freelancers",
        icon: FaUserTie,
        subItems: [
          { label: "All freelancers", href: "/freelancers" },
          { label: "Pending approval", href: "/freelancers?status=pending" },
          { label: "Verified", href: "/freelancers?status=verified" },
          { label: "Rejected", href: "/freelancers?status=rejected" },
        ],
      },
      { label: "New registrations", href: "/new-registrations", icon: FaClipboardList },
      { label: "Pending approvals", href: "/pending-approvals", icon: FaShieldAlt },
    ],
  },
  {
    label: "Operations",
    items: [
      {
        label: "Bookings",
        href: "/bookings",
        icon: FaClipboardList,
        subItems: [
          { label: "All bookings", href: "/bookings" },
          { label: "Waiting for plumber", href: "/bookings?status=pending" },
          { label: "Confirmed", href: "/bookings?status=scheduled" },
          { label: "Completed", href: "/bookings?status=completed" },
          { label: "Disputed", href: "/bookings?status=disputed" },
          { label: "Cancelled", href: "/bookings?status=cancelled" },
        ],
      },
      { label: "Reviews", href: "/reviews", icon: FaStar },
      {
        label: "Premium plans",
        href: "/premium",
        icon: FaCrown,
        subItems: [
          { label: "Requests", href: "/premium?status=pending" },
          { label: "Active plans", href: "/premium?status=active" },
          { label: "All plans", href: "/premium" },
        ],
      },
      {
        label: "Directory & SEO",
        href: "/directory",
        icon: FaListOl,
        subItems: [
          { label: "Ranking settings", href: "/directory?tab=settings" },
          { label: "Premium eligibility", href: "/directory?tab=premium" },
          { label: "Preview & exclusions", href: "/directory?tab=preview" },
          { label: "Landing pages & SEO", href: "/directory?tab=pages" },
          { label: "Featured & sponsored", href: "/directory?tab=placements" },
          { label: "Sitemaps & indexing", href: "/directory?tab=sitemap" },
          { label: "Search analytics", href: "/directory?tab=search" },
        ],
      },
      { label: "Blogs", href: "/blogs", icon: FaNewspaper },
      { label: "Locations", href: "/locations", icon: FaMapMarkedAlt },
      { label: "Notifications", href: "/notifications", icon: FaBell },
    ],
  },
  {
    // Planned areas — not live yet. Grouped and de-emphasised so the working tools stay clear.
    label: "Coming soon",
    items: [
      { label: "Revenue & payments", href: "/revenue-analytics", icon: FaDollarSign },
      { label: "Marketing", href: "/marketing", icon: FaBullhorn },
      { label: "Support & complaints", href: "/support", icon: FaLifeRing },
      { label: "Settings", href: "/settings", icon: FaCog },
    ],
  },
];

export const adminQuickLinks = [
  { label: "Overview", href: "/" },
  { label: "Customers", href: "/users" },
  { label: "Companies", href: "/companies" },
  { label: "Freelancers", href: "/freelancers" },
  { label: "Bookings", href: "/bookings" },
  { label: "Reviews", href: "/reviews" },
  { label: "Directory", href: "/directory" },
];
