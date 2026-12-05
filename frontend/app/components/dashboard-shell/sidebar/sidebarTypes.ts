import type { ReactNode } from "react";
import type { IconType } from "react-icons";

export type SidebarItem = { label: string; href: string; icon: IconType };
export type SidebarSection = { label: string; items: SidebarItem[] };

/** Everything that differs between the customer, company and freelancer sidebars. */
export type SidebarConfig = {
  /** Brand block at the top: "Plumber Finder" + which dashboard this is. */
  brand: { title: string; subtitle: string; href: string; icon: IconType };
  sections: SidebarSection[];
  /** Links that are only active on their own URL (overview pages whose sections have their own links). */
  exactRoutes: string[];
  /** A number shown beside a link (unread, active bookings, ...); 0 hides it. */
  badge?: (item: SidebarItem) => number;
  /** Short status card under the brand (open sidebar only). */
  status?: { title: string; text: string; icon: IconType };
  ariaLabel: string;
  /** Extra content above the logout button (e.g. a plan card). */
  footer?: ReactNode;
};
