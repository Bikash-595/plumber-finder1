"use client";

import { useEffect, useState } from "react";
import { FaExclamationTriangle, FaPauseCircle, FaTrashAlt } from "react-icons/fa";
import { Skeleton } from "@/components/dashboard/ui/Skeleton";
import DeactivateAccountDialog from "./DeactivateAccountDialog";
import DeleteAccountDialog from "./DeleteAccountDialog";
import { accountClosureApi, type ClosureOptions } from "./accountClosureApi";

/**
 * "Close your account" in the customer, company and freelancer settings: deactivate for now (deleted automatically
 * after the grace period unless the owner signs in again) or delete permanently (with a reason).
 */
export default function AccountClosurePanel({ isBusiness = false }: { isBusiness?: boolean }) {
  const [options, setOptions] = useState<ClosureOptions | null>(null);
  const [error, setError] = useState("");
  const [dialog, setDialog] = useState<"deactivate" | "delete" | null>(null);

  useEffect(() => {
    let cancelled = false;
    accountClosureApi.options().then((value) => { if (!cancelled) setOptions(value); }).catch((caught) => { if (!cancelled) setError(caught instanceof Error ? caught.message : "Could not load."); });
    return () => { cancelled = true; };
  }, []);

  const days = options?.deactivationDays ?? 30;
  return (
    <section className="rounded-2xl border border-red-200 bg-red-50/40 p-5 sm:p-6">
      <h2 className="flex items-center gap-2 font-bold text-red-900"><FaExclamationTriangle className="h-4 w-4" /> Close your account</h2>
      <p className="mt-1 text-sm text-red-800/80">Take a break or leave for good.</p>
      {error && <p role="alert" className="mt-3 text-sm text-red-700">{error}</p>}
      {!options && !error ? (
        <div className="mt-4 grid gap-3 sm:grid-cols-2"><Skeleton className="h-36 rounded-xl" /><Skeleton className="h-36 rounded-xl" /></div>
      ) : options && (
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <div className="flex flex-col rounded-xl border border-amber-200 bg-white p-4">
            <p className="flex items-center gap-2 text-sm font-bold text-gray-900"><FaPauseCircle className="h-4 w-4 text-amber-500" /> Deactivate temporarily</p>
            <p className="mt-1 flex-1 text-xs text-gray-600">{isBusiness ? "Your listing is hidden. " : ""}Sign in within {days} days to come back; otherwise the account is deleted automatically.</p>
            <button type="button" onClick={() => setDialog("deactivate")} className="mt-3 self-start rounded-full border border-amber-400 px-4 py-1.5 text-sm font-semibold text-amber-700 transition hover:bg-amber-50">Deactivate</button>
          </div>
          <div className="flex flex-col rounded-xl border border-red-200 bg-white p-4">
            <p className="flex items-center gap-2 text-sm font-bold text-gray-900"><FaTrashAlt className="h-3.5 w-3.5 text-red-600" /> Delete permanently</p>
            <p className="mt-1 flex-1 text-xs text-gray-600">Your account and data are deleted right away. This can&apos;t be undone.</p>
            <button type="button" onClick={() => setDialog("delete")} className="mt-3 self-start rounded-full bg-red-600 px-4 py-1.5 text-sm font-semibold text-white transition hover:bg-red-700">Delete account</button>
          </div>
        </div>
      )}
      <DeactivateAccountDialog open={dialog === "deactivate"} onClose={() => setDialog(null)} days={days} isBusiness={isBusiness} />
      {options && <DeleteAccountDialog open={dialog === "delete"} onClose={() => setDialog(null)} options={options} />}
    </section>
  );
}
