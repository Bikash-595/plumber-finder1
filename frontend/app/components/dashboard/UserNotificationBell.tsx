"use client";

import Link from "next/link";
import { FaBell } from "react-icons/fa";
import { userApi } from "../utils/userApi";
import { useUserData } from "./useUserData";

/** The customer's notification bell with the unread count (same cached request as the dashboard home). */
export default function UserNotificationBell() {
  const unread = useUserData(userApi.dashboard).data?.counts.unreadNotifications ?? 0;
  return (
    <Link href="/dashboard/notifications" aria-label={unread ? `Notifications (${unread} unread)` : "Notifications"}
      className="relative grid h-10 w-10 place-items-center rounded-xl border border-gray-200 bg-white text-gray-600 shadow-sm transition hover:border-[#FFD60A] hover:bg-[#FFD60A] hover:text-black">
      <FaBell className="h-4 w-4" aria-hidden />
      {unread > 0 && <span className="absolute -right-1.5 -top-1.5 grid h-5 min-w-5 place-items-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white ring-2 ring-white">{unread > 99 ? "99+" : unread}</span>}
    </Link>
  );
}
