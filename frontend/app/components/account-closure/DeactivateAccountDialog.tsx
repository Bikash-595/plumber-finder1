"use client";

import { useState } from "react";
import { FaPauseCircle } from "react-icons/fa";
import ClosureDialog from "./ClosureDialog";
import { accountClosureApi, leaveAfterClosing } from "./accountClosureApi";

/** Temporary closing: no questions asked — one confirmation, then the account is switched off. */
export default function DeactivateAccountDialog({ open, onClose, days, isBusiness }: { open: boolean; onClose: () => void; days: number; isBusiness: boolean }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const confirm = async () => {
    setBusy(true);
    setError("");
    try {
      const result = await accountClosureApi.deactivate();
      leaveAfterClosing("deactivated", result.data?.deleteAfter);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not deactivate the account.");
      setBusy(false);
    }
  };

  return (
    <ClosureDialog open={open} onClose={() => !busy && onClose()}>
      <div className="space-y-4 p-6">
        <span className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-amber-100 text-amber-600"><FaPauseCircle className="h-5 w-5" /></span>
        <h2 className="text-lg font-bold text-gray-900">Deactivate your account?</h2>
        <ul className="space-y-1.5 text-sm text-gray-600">
          <li>• You&apos;ll be signed out on every device.</li>
          {isBusiness && <li>• Your listing is hidden from search and your profile page.</li>}
          <li>• Sign in again any time within <strong>{days} days</strong> and everything comes back.</li>
          <li>• If you don&apos;t sign in within {days} days, the account is <strong>deleted permanently</strong>.</li>
        </ul>
        {error && <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
        <div className="flex justify-end gap-2 pt-1">
          <button type="button" onClick={onClose} disabled={busy} className="rounded-full px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-100">Cancel</button>
          <button type="button" onClick={confirm} disabled={busy} className="rounded-full bg-amber-500 px-5 py-2 text-sm font-bold text-white hover:bg-amber-600 disabled:opacity-60">{busy ? "Deactivating…" : "Deactivate account"}</button>
        </div>
      </div>
    </ClosureDialog>
  );
}
