"use client";

import { type MouseEvent, useCallback, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { clearStoredUser } from "@/components/utils/auth";
import type { SidebarSection } from "./sidebarTypes";

const modified = (event: MouseEvent<HTMLAnchorElement>) => event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0;

/** Which link is active, which groups are open, link clicks (closing the phone drawer) and logging out. */
export function useSidebarNavigation(sections: SidebarSection[], exactRoutes: string[], onLinkClick?: () => void) {
  const pathname = usePathname();
  const router = useRouter();
  const [opened, setOpened] = useState<string[]>([]);
  const [closed, setClosed] = useState<string[]>([]);

  const isActive = useCallback((href: string) => {
    if (exactRoutes.includes(href)) return pathname === href;
    return pathname === href || pathname.startsWith(`${href}/`);
  }, [pathname, exactRoutes]);

  const activeSection = sections.find((section) => section.items.some((item) => isActive(item.href)))?.label ?? sections[0]?.label;
  // The group holding the current page starts open; any group can be opened or closed by hand.
  const isOpen = (label: string) => (label === activeSection ? !closed.includes(label) : opened.includes(label));
  const toggle = (label: string) => {
    if (label === activeSection) setClosed((list) => (list.includes(label) ? list.filter((item) => item !== label) : [...list, label]));
    else setOpened((list) => (list.includes(label) ? list.filter((item) => item !== label) : [...list, label]));
  };

  const navigate = (event: MouseEvent<HTMLAnchorElement>, href: string) => {
    if (modified(event)) return;
    event.preventDefault();
    router.push(href);
    onLinkClick?.();
  };
  const logout = () => {
    clearStoredUser();
    router.push("/");
    onLinkClick?.();
  };
  return { isActive, isOpen, toggle, navigate, logout };
}
