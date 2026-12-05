"use client";

import { useCallback, useState } from "react";
import { FaBriefcase, FaColumns, FaList } from "react-icons/fa";
import EmptyState from "@/components/dashboard/ui/EmptyState";
import Notice from "@/components/dashboard/ui/Notice";
import PageHeader from "@/components/dashboard/ui/PageHeader";
import SearchBox from "@/components/dashboard/ui/SearchBox";
import { SkeletonRows } from "@/components/dashboard/ui/Skeleton";
import { toneClasses } from "@/components/dashboard/ui/tones";
import { useCompanyData } from "../companyApi";
import { growthApi } from "../growthApi";
import { operationsApi, type JobsPage } from "../operationsApi";
import JobCard from "./JobCard";
import JobDrawer from "./JobDrawer";
import { jobStages } from "./jobStages";
import { dashBase } from "@/components/utils/providerSide";
import { isFreelancer } from "@/components/utils/providerSide";

const noTeam = () => Promise.resolve([] as never[]);

/** /company-dashboard/jobs — accepted jobs on a board by stage (or as a list), with a drawer for each job. */
export default function CompanyJobs() {
  const [q, setQ] = useState("");
  const [view, setView] = useState<"board" | "cancelled">("board");
  const [open, setOpen] = useState<string | null>(null);
  const [assignee, setAssignee] = useState("");
  const key = `company-jobs-${view}-${q}-${assignee}`;
  const { data, error, loading, reload } = useCompanyData<JobsPage>(key, () => operationsApi.jobs({ q, assignee, stage: view === "cancelled" ? "cancelled" : undefined }));
  // Freelancers work alone: no technician filter.
  const team = useCompanyData("company-team", isFreelancer() ? noTeam : growthApi.team).data;
  const onSearch = useCallback((value: string) => setQ(value), []);
  const jobs = data?.data ?? [];

  return (
    <div className="space-y-6">
      <PageHeader icon={FaBriefcase} title="Jobs" description="Work you've accepted, from scheduled to completed. Open a job to start it, mark it done, message the customer or add private notes."
        actions={<div className="flex rounded-full border border-gray-200 bg-white p-1 text-sm font-semibold">
          <button type="button" aria-pressed={view === "board"} onClick={() => setView("board")} className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 ${view === "board" ? "bg-white ring-2 ring-inset ring-[#FFD60A] shadow-sm text-black" : "text-gray-600"}`}><FaColumns className="h-3 w-3" />Board</button>
          <button type="button" aria-pressed={view === "cancelled"} onClick={() => setView("cancelled")} className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 ${view === "cancelled" ? "bg-white ring-2 ring-inset ring-[#FFD60A] shadow-sm text-black" : "text-gray-600"}`}><FaList className="h-3 w-3" />Cancelled{data?.counts ? ` (${data.counts.cancelled})` : ""}</button>
        </div>} />
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <SearchBox label="Search jobs" placeholder="Customer, service, address or BK- code" value={q} onChange={onSearch} />
        {!!team?.length && (
          <label className="flex items-center gap-2 text-sm text-gray-600">Technician
            <select value={assignee} onChange={(e) => setAssignee(e.target.value)} className="rounded-full border border-gray-200 bg-white px-3 py-2 text-sm font-semibold text-gray-800">
              <option value="">Everyone</option><option value="none">Not assigned</option>
              {team.map((m) => <option key={m._id} value={m._id}>{m.name}</option>)}
            </select>
          </label>
        )}
      </div>
      <Notice>{error}</Notice>

      {loading ? <SkeletonRows rows={2} className="h-40" /> : jobs.length === 0 ? (
        <EmptyState icon={FaBriefcase} title={q ? "No matching jobs" : view === "cancelled" ? "No cancelled jobs" : "No jobs yet"} text={view === "board" && !q ? "Accept a booking request and it becomes a job here." : undefined} action={view === "board" && !q ? { label: "See booking requests", href: `${dashBase()}/leads` } : undefined} />
      ) : view === "cancelled" ? (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{jobs.map((job) => <JobCard key={job._id} job={job} onOpen={() => setOpen(job._id)} />)}</div>
      ) : (
        <div className="-mx-1 flex snap-x gap-4 overflow-x-auto px-1 pb-2 lg:grid lg:grid-cols-5 lg:overflow-visible">
          {jobStages.map((stage) => {
            const column = jobs.filter((job) => job.status === stage.key);
            return (
              <section key={stage.key} aria-label={stage.label} className="w-72 shrink-0 snap-start rounded-2xl bg-gray-100/70 p-3 lg:w-auto">
                <header className="mb-3 flex items-center justify-between px-1">
                  <span className="flex items-center gap-2"><span className={`h-2 w-2 rounded-full ${toneClasses[stage.tone].dot}`} /><h2 className="text-sm font-bold text-gray-900">{stage.label}</h2></span>
                  <span className="rounded-full bg-white px-2 text-xs font-bold tabular-nums text-gray-600">{data?.counts?.[stage.key] ?? column.length}</span>
                </header>
                <p className="mb-2 px-1 text-[11px] text-gray-500">{stage.hint}</p>
                <div className="space-y-2">
                  {column.length ? column.map((job) => <JobCard key={job._id} job={job} onOpen={() => setOpen(job._id)} />) : <p className="rounded-xl border border-dashed border-gray-300 px-3 py-6 text-center text-xs text-gray-400">Nothing here</p>}
                </div>
              </section>
            );
          })}
        </div>
      )}
      {data?.nextCursor && <p className="text-center text-xs text-gray-500">Showing the {jobs.length} most recent jobs. Search to find older ones.</p>}
      <JobDrawer jobId={open} onClose={() => setOpen(null)} onChanged={reload} />
    </div>
  );
}
