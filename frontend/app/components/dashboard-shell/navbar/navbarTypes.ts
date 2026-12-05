import type { ReactNode } from "react";
import type { IconType } from "react-icons";

export type NavbarLink = { label: string; href: string };
export type MenuLink = { label: string; href: string; icon: IconType };

/** What differs between the customer, company and freelancer top bars. */
export type NavbarConfig = {
  /** "Customer area", "Business portal", ... */
  area: string;
  /** The dashboard's home URL and the title shown there. */
  home: { href: string; title: string };
  quickLinks?: NavbarLink[];
  /** The search field (each dashboard searches its own things). */
  search?: ReactNode;
  /** Notification bell. */
  bell?: ReactNode;
  /** Links in the account menu. */
  menu: MenuLink[];
  /** Shown until the signed-in account has loaded. */
  fallback: { name: string; email: string; role: string };
};
