"use client";

import { useState } from "react";
import { FaTrashAlt } from "react-icons/fa";
import ClosureDialog from "./ClosureDialog";
import { accountClosureApi, ClosureError, leaveAfterClosing, type ClosureOptions } from "./accountClosureApi";

const input = "mt-1 w-full rounded-xl border border-gray-200 px-3 py-2 text-sm outline-none focus:border-red-400 focus:ring-2 focus:ring-red-200";
const FieldError = ({ text }: { text?: string }) => (text ? <p className="mt-1 text-xs font-medium text-red-600">{text}</p> : null);

/** Permanent deletion: why (required), then the password (if any) and the typed confirmation. */
export default function DeleteAccountDialog({ open, onClose, options }: { open: boolean; onClose: () => void; options: ClosureOptions }) {
  const [reason, setReason] = useState("");
  const [details, setDetails] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState("");

  const reset = () => { setReason(""); setDetails(""); setPassword(""); setConfirm(""); setErrors({}); setError(""); };
  const close = () => { if (busy) return; reset(); onClose(); };
  const ready = reason && (reason !== "other" || details.trim().length >= 5) && confirm === options.confirmation && (!options.hasPassword || password);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!reason) return setErrors({ reason: "Please tell us why you are deleting your account." });
    setBusy(true);
    setErrors({});
    setError("");
    try {
      await accountClosureApi.deletePermanently({ reason, details: details.trim(), confirm, password });
      leaveAfterClosing("deleted");
    } catch (caught) {
      if (caught instanceof ClosureError && Object.keys(caught.errors).length) setErrors(caught.errors);
      else setError(caught instanceof Error ? caught.message : "Could not delete the account.");
      setBusy(false);
    }
  };

  return (
    <ClosureDialog open={open} onClose={close} wide>
      <form onSubmit={submit} className="max-h-[calc(100vh-2rem)] space-y-5 overflow-y-auto p-6">
        <div>
          <span className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-red-100 text-red-600"><FaTrashAlt className="h-4 w-4" /></span>
          <h2 className="mt-3 text-lg font-bold text-gray-900">Delete your account permanently</h2>
          <p className="mt-1 text-sm text-gray-600">This can&apos;t be undone. Your account, profile, listing and saved data are deleted right away.</p>
        </div>

        <fieldset>
          <legend className="text-sm font-semibold text-gray-900">Why do you want to delete your account? <span className="text-red-600">*</span></legend>
          <div className="mt-2 grid gap-2 sm:grid-cols-2">
            {options.reasons.map((item) => (
              <label key={item.id} className={`flex cursor-pointer items-start gap-2 rounded-xl border px-3 py-2 text-sm transition ${reason === item.id ? "border-red-400 bg-red-50 text-red-900" : "border-gray-200 text-gray-700 hover:border-gray-300"}`}>
                <input type="radio" name="reason" value={item.id} checked={reason === item.id} onChange={() => setReason(item.id)} className="mt-0.5 accent-red-600" />
                {item.label}
              </label>
            ))}
          </div>
          <FieldError text={errors.reason} />
        </fieldset>

        <label className="block text-sm font-medium text-gray-700">
          {reason === "other" ? <>Tell us more <span className="text-red-600">*</span></> : "Anything else you'd like to tell us? (optional)"}
          <textarea value={details} onChange={(event) => setDetails(event.target.value)} rows={3} maxLength={1000} className={input} placeholder="Your feedback helps us improve." />
          <FieldError text={errors.details} />
        </label>

        {options.hasPassword && (
          <label className="block text-sm font-medium text-gray-700">Your password <span className="text-red-600">*</span>
            <input type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} className={input} />
            <FieldError text={errors.password} />
          </label>
        )}

        <label className="block text-sm font-medium text-gray-700">Type <strong className="font-mono text-red-600">{options.confirmation}</strong> to confirm <span className="text-red-600">*</span>
          <input value={confirm} onChange={(event) => setConfirm(event.target.value)} autoComplete="off" spellCheck={false} className={`${input} font-mono`} />
          <FieldError text={errors.confirm} />
        </label>

        {error && <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
        <div className="flex justify-end gap-2">
          <button type="button" onClick={close} disabled={busy} className="rounded-full px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-100">Cancel</button>
          <button type="submit" disabled={busy || !ready} className="rounded-full bg-red-600 px-5 py-2 text-sm font-bold text-white hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50">{busy ? "Deleting…" : "Delete permanently"}</button>
        </div>
      </form>
    </ClosureDialog>
  );
}
