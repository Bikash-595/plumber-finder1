// Turns the lightweight writing format used in the blog editor into safe article HTML. Everything is HTML-escaped
// first, so no raw HTML from an author ever reaches the page; only these markers become tags:
//   # / ## / ### / ####  heading (clamped to h2–h4, auto-anchored)  · blank line = new paragraph · single newline = <br>
//   - or *  bullet list        · 1.  numbered list        · - [ ] / - [x]  checklist
//   > quote                    · > [!TIP|WARNING|INFO|NOTE]  callout box      · ---  divider
//   ```lang … ```  code block  · `code`  inline code       · | a | b |  table (with --- separator row)
//   [!FAQ] + Q:/A: lines  FAQ accordion (+ Google FAQ schema) · [!HOWTO] title + steps  HowTo block
//   ::center / ::right / ::left / ::justify  aligned block   · [[toc]]  table of contents from the headings
//   [[cta:Label|https://…]]  call-to-action button           · [[youtube:ID or URL]]  responsive video embed
//   ![alt](url "caption"){center}  image/figure              · a block of 2+ images  gallery grid
//   **bold**  *italic*  ~~strikethrough~~  ++underline++  [text](https://…) link
// Links/images/embeds are limited to http(s), mailto, in-site paths and YouTube IDs, so a "javascript:" URL can't slip through.

const escapeHtml = (text: string) => text.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));
const safeUrl = (raw: string) => { const url = raw.trim(); return /^(https?:\/\/|mailto:|\/)[^\s"']*$/i.test(url) ? url : ""; };

/** A url-safe slug for heading anchors (so the table of contents can link to them). */
export const slugify = (text: string) => text.toLowerCase().replace(/<[^>]*>/g, "").replace(/[^\w\s-]/g, "").trim().replace(/\s+/g, "-").slice(0, 60) || "section";

/** The YouTube video id from a bare id or any common YouTube URL, or "" if it isn't one. */
function youtubeId(raw: string): string {
  const s = raw.trim();
  if (/^[A-Za-z0-9_-]{6,20}$/.test(s)) return s;
  const m = s.match(/(?:youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{6,20})/);
  return m ? m[1] : "";
}

/** Inline formatting on ALREADY-ESCAPED text: inline image, code, links, bold, underline, italic, strikethrough. */
function inline(escaped: string): string {
  // Inline images first (so the link rule below doesn't eat the [alt](url) part). Block images get figure/caption.
  let out = escaped.replace(/!\[([^\]]*)\]\(([^)\s]+)(?:\s+&quot;([^&]*)&quot;)?\)/g, (whole, alt: string, href: string) => {
    const url = safeUrl(href.replace(/&amp;/g, "&"));
    return url ? `<img src="${escapeHtml(url)}" alt="${alt}" loading="lazy" class="my-1 inline-block max-w-full rounded" />` : whole;
  });
  out = out.replace(/`([^`]+)`/g, '<code class="rounded bg-slate-100 px-1.5 py-0.5 text-[0.9em] text-slate-800">$1</code>');
  out = out.replace(/\[([^\]]+)\]\(([^)\s]+)\)(\{([a-z ,]+)\})?/g, (whole, text: string, href: string, _opt, attrs: string) => {
    const url = safeUrl(href.replace(/&amp;/g, "&"));
    if (!url) return whole;
    const rel = ["noopener", "noreferrer", ...(/nofollow/.test(attrs ?? "") ? ["nofollow"] : []), ...(/sponsored/.test(attrs ?? "") ? ["sponsored"] : [])];
    return `<a href="${escapeHtml(url)}" target="_blank" rel="${rel.join(" ")}">${text}</a>`;
  });
  out = out.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  out = out.replace(/\+\+([^+]+)\+\+/g, "<u>$1</u>");
  out = out.replace(/~~([^~]+)~~/g, "<del>$1</del>");
  out = out.replace(/(^|[^*])\*([^*]+)\*(?!\*)/g, "$1<em>$2</em>");
  out = out.replace(/(^|[^\w])_([^_]+)_(?![\w])/g, "$1<em>$2</em>");
  return out;
}
const fmt = (line: string) => inline(escapeHtml(line));

const CALLOUTS: Record<string, { label: string; cls: string }> = {
  TIP: { label: "Tip", cls: "border-emerald-300 bg-emerald-50 text-emerald-900" },
  WARNING: { label: "Warning", cls: "border-amber-300 bg-amber-50 text-amber-900" },
  INFO: { label: "Info", cls: "border-sky-300 bg-sky-50 text-sky-900" },
  NOTE: { label: "Note", cls: "border-slate-300 bg-slate-50 text-slate-800" },
};
const ALIGN: Record<string, string> = { center: "text-center", right: "text-right", left: "text-left", justify: "text-justify" };
const IMG_LINE = /^!\[[^\]]*\]\([^)\s]+(?:\s+"[^"]*")?\)(\{[a-z ,]+\})?$/;

/** One ![alt](url "caption"){align} line → a <figure>. */
function figure(line: string, inGallery = false): string {
  const m = line.match(/^!\[([^\]]*)\]\(([^)\s]+)(?:\s+"([^"]*)")?\)(?:\{([a-z ,]+)\})?$/);
  if (!m) return "";
  const url = safeUrl(m[2].replace(/&amp;/g, "&"));
  if (!url) return "";
  const alt = escapeHtml(m[1] ?? ""); const caption = m[3] ? escapeHtml(m[3]) : "";
  const attrs = m[4] ?? "";
  const align = /\bcenter\b/.test(attrs) ? "mx-auto" : /\bright\b/.test(attrs) ? "ml-auto" : /\bleft\b/.test(attrs) ? "mr-auto" : "mx-auto";
  const width = inGallery ? "" : /\bsmall\b/.test(attrs) ? "max-w-sm" : /\bfull\b/.test(attrs) ? "w-full" : "max-w-2xl";
  const cls = inGallery ? "h-48 w-full rounded-lg object-cover" : `block ${width} ${align} rounded-xl`;
  return `<figure class="${inGallery ? "" : "my-5"}"><img src="${escapeHtml(url)}" alt="${alt}" loading="lazy" class="${cls}" />${caption && !inGallery ? `<figcaption class="mt-2 text-center text-sm text-slate-500">${caption}</figcaption>` : ""}</figure>`;
}

/** The Q/A pairs inside a [!FAQ] block (used for rendering and for FAQ schema). */
function faqPairs(lines: string[]): { q: string; a: string }[] {
  const pairs: { q: string; a: string }[] = [];
  for (const line of lines) {
    const q = line.match(/^Q:\s*(.+)$/i); const a = line.match(/^A:\s*(.+)$/i);
    if (q) pairs.push({ q: q[1].trim(), a: "" });
    else if (a && pairs.length) pairs[pairs.length - 1].a += (pairs[pairs.length - 1].a ? " " : "") + a[1].trim();
    else if (pairs.length) pairs[pairs.length - 1].a += (pairs[pairs.length - 1].a ? " " : "") + line.trim();
  }
  return pairs.filter((p) => p.q);
}

/** Every FAQ pair across the whole article — for the page to emit as FAQPage JSON-LD. */
export function extractFaqSchema(text: string): { q: string; a: string }[] {
  const source = String(text ?? "").replace(/\r\n/g, "\n");
  const out: { q: string; a: string }[] = [];
  for (const block of source.split(/\n\s*\n/)) {
    const lines = block.trim().split("\n").map((l) => l.replace(/^>\s?/, "").trim()).filter(Boolean);
    if (lines[0] && /^\[!FAQ\]/i.test(lines[0])) out.push(...faqPairs(lines.slice(1)));
  }
  return out;
}

/** The lightweight blog format → safe HTML (used both to render posts and to preview them in the editor). */
export function blogMarkdownToHtml(text: string): string {
  const source = String(text ?? "").replace(/\r\n/g, "\n").trim();
  const outline = headingOutline(source);
  // Pull fenced code blocks out first so their blank lines don't split paragraphs; restore them at the end.
  const code: string[] = [];
  const withoutCode = source.replace(/```[ \t]*([a-z0-9+#-]*)\n([\s\S]*?)```/gi, (_m, lang: string, body: string) => {
    code.push(`<pre class="my-5 overflow-x-auto rounded-xl bg-slate-900 p-4 text-sm leading-6 text-slate-100"><code${lang ? ` data-lang="${escapeHtml(lang)}"` : ""}>${escapeHtml(body.replace(/\n$/, ""))}</code></pre>`);
    return `\u0000CODE${code.length - 1}\u0000`;
  });

  const html = withoutCode.split(/\n\s*\n/).map((block) => {
    const raw = block.trim();
    const placeholder = raw.match(/^\u0000CODE(\d+)\u0000$/);
    if (placeholder) return code[Number(placeholder[1])];
    const lines = raw.split("\n").map((l) => l.trim()).filter(Boolean);
    if (!lines.length) return "";
    if (lines.length === 1 && /^(---|\*\*\*|___)$/.test(lines[0])) return '<hr class="my-8 border-slate-200" />';

    // Table of contents — [[toc]]
    if (lines.length === 1 && /^\[\[toc\]\]$/i.test(lines[0])) {
      if (!outline.length) return "";
      const items = outline.map((h) => `<li class="${h.level === 3 ? "ml-4" : h.level === 4 ? "ml-8" : ""}"><a href="#${h.id}" class="text-[#f7672c] hover:underline">${fmt(h.text)}</a></li>`).join("");
      return `<nav class="my-6 rounded-xl border border-slate-200 bg-slate-50 p-4"><p class="mb-2 text-xs font-bold uppercase tracking-wide text-slate-500">On this page</p><ul class="space-y-1 text-sm">${items}</ul></nav>`;
    }
    // Call-to-action button — [[cta:Label|url]]
    const cta = raw.match(/^\[\[cta:\s*([^|\]]+)\|\s*([^\]]+)\]\]$/i);
    if (cta) {
      const url = safeUrl(cta[2]); if (!url) return "";
      return `<div class="my-6 text-center"><a href="${escapeHtml(url)}" class="inline-block rounded-full border border-gray-300 bg-white px-7 py-3 font-bold text-black no-underline shadow-sm transition hover:border-[#FFD60A] hover:bg-[#FFD60A]">${fmt(cta[1].trim())}</a></div>`;
    }
    // YouTube embed — [[youtube:ID or URL]]
    const yt = raw.match(/^\[\[(?:youtube|embed):\s*([^\]]+)\]\]$/i);
    if (yt) {
      const id = youtubeId(yt[1]); if (!id) return "";
      return `<div class="my-6 aspect-video w-full overflow-hidden rounded-xl"><iframe class="h-full w-full" src="https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}" title="Video" loading="lazy" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe></div>`;
    }
    // Heading (auto-anchored for the table of contents)
    if (lines.length === 1 && /^#{1,4}\s/.test(lines[0])) {
      const level = Math.min(Math.max(lines[0].match(/^#+/)![0].length, 2), 4);
      const txt = lines[0].replace(/^#+\s*/, "");
      return `<h${level} id="${slugify(txt)}">${fmt(txt)}</h${level}>`;
    }
    // Markdown table — first row of cells, a |---| separator, then body rows
    if (lines.length >= 2 && lines.every((l) => /^\|.*\|$/.test(l)) && /^\|[\s:|-]+\|$/.test(lines[1])) {
      const cells = (l: string) => l.replace(/^\|/, "").replace(/\|$/, "").split("|").map((c) => c.trim());
      const head = cells(lines[0]); const body = lines.slice(2).map(cells);
      const thead = `<thead><tr>${head.map((c) => `<th class="border border-slate-200 bg-slate-50 px-3 py-2 text-left font-bold">${fmt(c)}</th>`).join("")}</tr></thead>`;
      const tbody = `<tbody>${body.map((r) => `<tr>${head.map((_, i) => `<td class="border border-slate-200 px-3 py-2 align-top">${fmt(r[i] ?? "")}</td>`).join("")}</tr>`).join("")}</tbody>`;
      return `<div class="my-5 overflow-x-auto"><table class="w-full border-collapse text-sm">${thead}${tbody}</table></div>`;
    }
    // Image(s) — one figure, or a gallery grid for 2+
    if (lines.every((l) => IMG_LINE.test(l))) {
      if (lines.length === 1) return figure(lines[0]);
      return `<div class="my-5 grid grid-cols-2 gap-3 sm:grid-cols-3">${lines.map((l) => figure(l, true)).join("")}</div>`;
    }
    const bare = lines.map((l) => l.replace(/^>\s?/, "")); // allow optional "> " in front of the special blocks
    // FAQ accordion
    if (/^\[!FAQ\]/i.test(bare[0])) {
      const pairs = faqPairs(bare.slice(1)); if (!pairs.length) return "";
      const items = pairs.map((p) => `<details class="group rounded-lg border border-slate-200 bg-white p-0"><summary class="cursor-pointer list-none px-4 py-3 font-semibold text-[#0b1f3b] marker:hidden">${fmt(p.q)}</summary><div class="border-t border-slate-100 px-4 py-3 text-slate-700">${fmt(p.a)}</div></details>`).join("");
      return `<section class="my-6 space-y-2"><h3 class="text-lg font-bold text-[#0b1f3b]">Frequently asked questions</h3>${items}</section>`;
    }
    // HowTo / step-by-step
    if (/^\[!HOWTO\]/i.test(bare[0])) {
      const title = bare[0].replace(/^\[!HOWTO\]\s*/i, "").trim();
      const steps = bare.slice(1).map((l) => l.replace(/^(\d+[.)]|[-*])\s*/, "")).filter(Boolean);
      const items = steps.map((s, i) => `<li class="flex gap-3"><span class="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#f7672c] text-sm font-bold text-white">${i + 1}</span><span class="pt-0.5">${fmt(s)}</span></li>`).join("");
      return `<section class="my-6 rounded-xl border border-slate-200 bg-slate-50 p-5">${title ? `<h3 class="mb-3 text-lg font-bold text-[#0b1f3b]">${fmt(title)}</h3>` : ""}<ol class="space-y-3">${items}</ol></section>`;
    }
    // Aligned block — ::center / ::right / ::left / ::justify
    const alignM = bare[0].match(/^::(center|right|left|justify)\s*$/i);
    if (alignM) {
      const body = bare.slice(1).map(fmt).join("<br />");
      return `<div class="my-3 ${ALIGN[alignM[1].toLowerCase()]}">${body}</div>`;
    }
    // Callout box — > [!TIP|WARNING|INFO|NOTE]
    const callout = lines[0].match(/^>\s*\[!(TIP|WARNING|INFO|NOTE)\]\s*$/i);
    if (callout) {
      const kind = CALLOUTS[callout[1].toUpperCase()];
      const body = lines.slice(1).map((l) => fmt(l.replace(/^>\s?/, ""))).join("<br />");
      return `<div class="my-5 rounded-xl border-l-4 p-4 ${kind.cls}"><p class="mb-1 text-xs font-bold uppercase tracking-wide">${kind.label}</p><p>${body}</p></div>`;
    }
    if (lines.every((l) => /^[-*]\s\[[ xX]\]\s/.test(l))) {
      return `<ul class="checklist">${lines.map((l) => { const done = /\[[xX]\]/.test(l); return `<li data-checked="${done}"><span aria-hidden="true">${done ? "☑" : "☐"}</span> ${fmt(l.replace(/^[-*]\s\[[ xX]\]\s*/, ""))}</li>`; }).join("")}</ul>`;
    }
    if (lines.every((l) => /^\d+[.)]\s/.test(l))) return `<ol>${lines.map((l) => `<li>${fmt(l.replace(/^\d+[.)]\s*/, ""))}</li>`).join("")}</ol>`;
    if (lines.every((l) => /^[-*]\s/.test(l))) return `<ul>${lines.map((l) => `<li>${fmt(l.replace(/^[-*]\s*/, ""))}</li>`).join("")}</ul>`;
    if (lines.every((l) => /^>\s?/.test(l))) return `<blockquote>${lines.map((l) => fmt(l.replace(/^>\s?/, ""))).join("<br />")}</blockquote>`;
    return `<p>${lines.map(fmt).join("<br />")}</p>`;
  }).join("");
  return html;
}

/** Headings in the text, for the heading-structure check and the table of contents (with anchor ids). */
export function headingOutline(text: string): { level: number; text: string; id: string }[] {
  return String(text ?? "").split("\n").map((l) => l.trim()).filter((l) => /^#{1,4}\s/.test(l))
    .map((l) => { const text = l.replace(/^#+\s*/, ""); return { level: Math.min(Math.max(l.match(/^#+/)![0].length, 2), 4), text, id: slugify(text) }; });
}
