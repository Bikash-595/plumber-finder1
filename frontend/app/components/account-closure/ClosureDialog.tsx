"use client";

import { useEffect, useRef } from "react";

/** The native <dialog> frame both closing dialogs use (Esc and the backdrop close it). */
export default function ClosureDialog({ open, onClose, children, wide = false }: { open: boolean; onClose: () => void; children: React.ReactNode; wide?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);
  return (
    <dialog ref={ref} onClose={onClose} onCancel={onClose} onClick={(event) => { if (event.target === ref.current) onClose(); }}
      className={`m-auto max-h-[calc(100vh-2rem)] rounded-2xl border-0 p-0 shadow-2xl backdrop:bg-black/50 backdrop:backdrop-blur-sm open:animate-[pf-dialog-in_180ms_ease-out] ${wide ? "w-[min(34rem,calc(100vw-2rem))]" : "w-[min(28rem,calc(100vw-2rem))]"}`}>
      {children}
    </dialog>
  );
}
