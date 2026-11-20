import type { ProfileVisitor } from "../companyApi";

// Downloads the visitor list as a real Excel file — no library needed. Excel opens a worksheet written as an HTML
// table (`application/vnd.ms-excel`), keeping columns, headers and highlighting. Repeat visitors get a shaded row.

const esc = (value: unknown) => String(value ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const when = (iso: string | null) => (iso ? new Date(iso).toLocaleString() : "");
const actionsText = (v: ProfileVisitor) => [v.actions.call && `${v.actions.call}× call`, v.actions.email && `${v.actions.email}× email`, v.actions.website && `${v.actions.website}× website`, v.actions.share && `${v.actions.share}× share`, v.actions.projectViews && `${v.actions.projectViews}× project`].filter(Boolean).join(", ");

const COLUMNS: { label: string; value: (v: ProfileVisitor) => string }[] = [
  { label: "Visitor", value: (v) => v.name },
  { label: "Type", value: (v) => (v.registered ? "Registered" : "Anonymous") },
  { label: "Email", value: (v) => v.email },
  { label: "Phone", value: (v) => v.phone },
  { label: "Location", value: (v) => v.location },
  { label: "IP address", value: (v) => v.ip },
  { label: "Device", value: (v) => v.device },
  { label: "Browser", value: (v) => v.browser },
  { label: "OS", value: (v) => v.os },
  { label: "Source", value: (v) => v.source },
  { label: "Visits", value: (v) => String(v.visitCount) },
  { label: "Engaged", value: (v) => (v.engaged ? "Yes" : "No") },
  { label: "Actions", value: actionsText },
  { label: "Landing page", value: (v) => v.landingPage },
  { label: "Last page", value: (v) => v.lastPage },
  { label: "First visit", value: (v) => when(v.firstVisitAt) },
  { label: "Last visit", value: (v) => when(v.lastVisitAt) },
  { label: "All visit times", value: (v) => v.visits.map(when).join(" | ") },
];

export function exportVisitorsExcel(visitors: ProfileVisitor[]) {
  const head = `<tr>${COLUMNS.map((c) => `<th style="background:#0b1f3b;color:#fff;text-align:left;padding:6px;border:1px solid #cbd5e1">${esc(c.label)}</th>`).join("")}</tr>`;
  const body = visitors.map((v) => {
    const shade = v.repeat ? "background:#FFF7CC;" : "";
    return `<tr>${COLUMNS.map((c) => `<td style="${shade}padding:6px;border:1px solid #e2e8f0;mso-number-format:'\\@'">${esc(c.value(v))}</td>`).join("")}</tr>`;
  }).join("");
  const html = `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel"><head><meta charset="utf-8"></head><body><table>${head}${body}</table></body></html>`;
  const url = URL.createObjectURL(new Blob(["\ufeff", html], { type: "application/vnd.ms-excel;charset=utf-8" }));
  const date = new Date().toISOString().slice(0, 10);
  Object.assign(document.createElement("a"), { href: url, download: `profile-visitors-${date}.xls` }).click();
  URL.revokeObjectURL(url);
}
