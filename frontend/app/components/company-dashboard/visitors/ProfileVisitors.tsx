"use client";

import { useMemo, useState } from "react";
import { FaBolt, FaDownload, FaRedo, FaSearch, FaUserCheck, FaUsers, FaUserSecret } from "react-icons/fa";
import { companyApi, useCompanyData, type ProfileVisitor } from "../companyApi";
import { exportVisitorsExcel } from "./exportVisitorsExcel";
import VisitorRow from "./VisitorRow";

type Filter = "all" | "registered" | "anonymous" | "repeat" | "engaged";

const matches = (v: ProfileVisitor, filter: Filter) =>
  filter === "all" || (filter === "registered" && v.registered) || (filter === "anonymous" && !v.registered) || (filter === "repeat" && v.repeat) || (filter === "engaged" && v.engaged);

/**
 * "Profile Visitors": everyone who viewed this business's public profile. Registered visitors show their name,
 * email, phone and location; anonymous ones show their IP and best-effort location. Repeat visitors are
 * highlighted. The list filters and searches, and exports to Excel. Shared by the company and freelancer dashboards.
 */
export default function ProfileVisitors() {
  const { data, error, loading } = useCompanyData("profile-visitors", () => companyApi.visitors());
  const [filter, setFilter] = useState<Filter>("all");
  const [query, setQuery] = useState("");
  const [openId, setOpenId] = useState<string | null>(null);

  const visitors = useMemo(() => data?.visitors ?? [], [data]);
  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return visitors.filter((v) => matches(v, filter) && (!q || [v.name, v.email, v.phone, v.location, v.ip].some((f) => f.toLowerCase().includes(q))));
  }, [visitors, filter, query]);

  const tiles = [
    { key: "all" as const, label: "All visitors", value: data?.summary.total ?? 0, icon: FaUsers },
    { key: "registered" as const, label: "Registered", value: data?.summary.registered ?? 0, icon: FaUserCheck },
    { key: "anonymous" as const, label: "Anonymous", value: data?.summary.anonymous ?? 0, icon: FaUserSecret },
    { key: "repeat" as const, label: "Repeat visitors", value: data?.summary.repeat ?? 0, icon: FaRedo },
    { key: "engaged" as const, label: "Engaged", value: data?.summary.engaged ?? 0, icon: FaBolt },
  ];

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-[#0b1f3b]">Profile Visitors</h1>
          <p className="mt-1 text-sm text-gray-500">Who viewed your profile, how many times, and when. Repeat visitors are highlighted.</p>
        </div>
        <button type="button" onClick={() => exportVisitorsExcel(shown)} disabled={!shown.length} className="inline-flex items-center gap-2 rounded-xl border border-gray-300 bg-white px-4 py-2.5 text-sm font-bold text-black transition hover:border-[#FFD60A] hover:bg-[#FFD60A] disabled:opacity-50">
          <FaDownload className="h-3.5 w-3.5" aria-hidden /> Export to Excel
        </button>
      </div>

      <div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-5">
        {tiles.map((tile) => (
          <button key={tile.key} type="button" onClick={() => setFilter(tile.key)} aria-pressed={filter === tile.key}
            className={`flex items-center gap-3 rounded-2xl border p-4 text-left transition ${filter === tile.key ? "border-[#FFD60A] bg-white ring-2 ring-inset ring-[#FFD60A] shadow-sm text-black" : "border-gray-200 bg-white hover:border-[#0b1f3b]/30"}`}>
            <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl ${filter === tile.key ? "bg-black/10 text-black" : "bg-[#FFD60A]/20 text-[#0b1f3b]"}`}><tile.icon className="h-4 w-4" aria-hidden /></span>
            <span><span className="block text-xl font-extrabold tabular-nums">{tile.value}</span><span className={`block text-xs ${filter === tile.key ? "text-black/60" : "text-gray-500"}`}>{tile.label}</span></span>
          </button>
        ))}
      </div>

      <div className="mt-5 rounded-2xl border border-gray-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 p-3">
          <label className="relative w-full sm:w-72">
            <span className="sr-only">Search visitors</span>
            <FaSearch className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-gray-400" aria-hidden />
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search name, email, location, IP" className="h-10 w-full rounded-xl border border-gray-200 pl-9 pr-3 text-sm outline-none focus:border-[#0b1f3b]" />
          </label>
          <p className="text-sm text-gray-500">{shown.length} of {visitors.length} shown</p>
        </div>

        {error ? <p className="p-6 text-sm text-red-700">{error}</p>
          : loading && !data ? <div className="space-y-2 p-4">{Array.from({ length: 6 }).map((_, i) => <div key={i} className="h-12 animate-pulse rounded-lg bg-gray-100" />)}</div>
          : shown.length === 0 ? (
            <div className="p-10 text-center">
              <FaUsers className="mx-auto h-8 w-8 text-gray-300" aria-hidden />
              <p className="mt-3 font-bold text-gray-900">{visitors.length ? "No visitors match" : "No visitors yet"}</p>
              <p className="mt-1 text-sm text-gray-500">{visitors.length ? "Try another filter or search." : "When people view your public profile, they'll show up here."}</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] text-left text-sm">
                <thead><tr className="border-b border-gray-100 text-xs font-bold uppercase tracking-wide text-gray-500">
                  <th className="px-3 py-2.5">Visitor</th>
                  <th className="hidden px-3 py-2.5 sm:table-cell">Location</th>
                  <th className="hidden px-3 py-2.5 md:table-cell">Device</th>
                  <th className="hidden px-3 py-2.5 lg:table-cell">Source</th>
                  <th className="px-3 py-2.5">Visits</th>
                  <th className="hidden px-3 py-2.5 sm:table-cell">Last visit</th>
                  <th className="px-2 py-2.5"><span className="sr-only">Details</span></th>
                </tr></thead>
                <tbody>{shown.map((v) => <VisitorRow key={v.id} visitor={v} open={openId === v.id} onToggle={() => setOpenId((id) => (id === v.id ? null : v.id))} />)}</tbody>
              </table>
            </div>
          )}
      </div>
      <p className="mt-3 text-xs text-gray-400">Click a visitor for full detail — every visit time, device, source and what they did. Repeat visitors are shaded; a green dot means they contacted you. A visit is one view per 30 minutes.</p>
    </div>
  );
}
