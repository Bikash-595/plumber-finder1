"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { FaAlignCenter, FaAlignLeft, FaAlignRight, FaBold, FaCode, FaExpand, FaEye, FaHeading, FaInfoCircle, FaItalic, FaLink, FaListOl, FaListUl, FaMinus, FaPen, FaPlus, FaQuoteRight, FaStrikethrough, FaTasks, FaTimes, FaUnderline } from "react-icons/fa";
import { blogMarkdownToHtml, headingOutline } from "@/components/blog-editor/blogMarkdown";
import { htmlToBlogMarkdown } from "@/components/blog-editor/htmlToBlogMarkdown";
import { cloudinaryReady, uploadToCloudinary } from "@/components/blog-editor/cloudinary";

// A professional writing area for blog posts: a sticky formatting toolbar, an Insert menu for rich blocks (table,
// image, FAQ, HowTo, CTA, video, table-of-contents…), a "/" slash menu, a floating toolbar on selection, keyboard
// shortcuts, clean paste from Google Docs / Word, drag-&-paste image upload (Cloudinary), full-screen focus, live
// counts + reading time, a true-to-site Preview with focus-keyword highlighting, local autosave, and gentle
// SEO/readability checks. It writes the lightweight format the blog renderer understands — nothing extra to store.

type Props = { value: string; onChange: (value: string) => void; placeholder?: string; required?: boolean; maxLength?: number; rows?: number; id?: string; focusKeyword?: string };

const PROSE = "[&_a]:font-semibold [&_a]:text-[#f7672c] [&_a]:underline [&_blockquote]:my-3 [&_blockquote]:border-l-4 [&_blockquote]:border-[#f7672c] [&_blockquote]:bg-orange-50 [&_blockquote]:py-2 [&_blockquote]:pl-4 [&_h2]:mb-2 [&_h2]:mt-5 [&_h2]:text-xl [&_h2]:font-extrabold [&_h2]:text-[#0b1f3b] [&_h3]:mb-2 [&_h3]:mt-4 [&_h3]:text-lg [&_h3]:font-bold [&_h4]:mb-1 [&_h4]:mt-3 [&_h4]:font-bold [&_li]:mb-1 [&_ol]:mb-3 [&_ol]:list-decimal [&_ol]:pl-6 [&_p]:mb-3 [&_ul]:mb-3 [&_ul]:list-disc [&_ul]:pl-6 [&_.checklist]:list-none [&_.checklist]:pl-1 [&_mark]:bg-yellow-200 [&_mark]:rounded [&_mark]:px-0.5 [&_table]:w-full [&_th]:border [&_td]:border [&_th]:border-slate-200 [&_td]:border-slate-200 [&_th]:px-3 [&_th]:py-2 [&_td]:px-3 [&_td]:py-2 [&_summary]:cursor-pointer [&_details]:rounded-lg [&_details]:border [&_details]:border-slate-200 [&_details]:mb-2";

// Ready-made snippets for the Insert / slash menus.
const SNIPPETS = {
  h2: "## Heading", h3: "### Subheading",
  table: "| Column 1 | Column 2 |\n| --- | --- |\n| Cell | Cell |\n| Cell | Cell |",
  toc: "[[toc]]",
  faq: "[!FAQ]\nQ: Your question here?\nA: Your answer here.\nQ: Another question?\nA: Another answer.",
  howto: "[!HOWTO] How to …\n1. First step\n2. Second step\n3. Third step",
  cta: "[[cta:Find a plumber near you|https://]]",
  youtube: "[[youtube:https://youtu.be/VIDEO_ID]]",
  gallery: "![First image](IMAGE_URL)\n![Second image](IMAGE_URL)\n![Third image](IMAGE_URL)",
  tip: "> [!TIP]\n> A helpful tip for readers.",
  warning: "> [!WARNING]\n> Something to be careful about.",
  info: "> [!INFO]\n> Useful background information.",
  code: "```\ncode here\n```",
  divider: "---",
};

/** The editor's selection/insert primitives — kept in a hook so refs aren't touched during render. */
function useEditorActions(value: string, onChange: (v: string) => void, ref: React.RefObject<HTMLTextAreaElement | null>) {
  const apply = useCallback((next: string, selStart: number, selEnd: number) => {
    onChange(next);
    requestAnimationFrame(() => { const el = ref.current; if (el) { el.focus(); el.setSelectionRange(selStart, selEnd); } });
  }, [onChange, ref]);
  const sel = useCallback(() => { const el = ref.current; const start = el?.selectionStart ?? value.length; const end = el?.selectionEnd ?? value.length; return { start, end, text: value.slice(start, end) }; }, [ref, value]);
  const wrap = (marker: string, placeholderWord: string) => {
    const { start, end, text } = sel(); const inner = text || placeholderWord;
    apply(value.slice(0, start) + marker + inner + marker + value.slice(end), start + marker.length, start + marker.length + inner.length);
  };
  const linePrefix = (prefix: string, numbered = false) => {
    const { start, end } = sel(); const lineStart = value.lastIndexOf("\n", start - 1) + 1; const block = value.slice(lineStart, end); let n = 0;
    const replaced = block.split("\n").map((line) => `${numbered ? `${++n}. ` : prefix}${line.replace(/^(\s*)([#>\-*]\s+(\[[ xX]\]\s+)?|\d+[.)]\s+)?/, "$1")}`).join("\n");
    apply(value.slice(0, lineStart) + replaced + value.slice(end), lineStart, lineStart + replaced.length);
  };
  const insertAtLine = useCallback((snippet: string) => {
    const { start } = sel(); const lineStart = value.lastIndexOf("\n", start - 1) + 1;
    const before = value.slice(0, lineStart); const pad = before && !before.endsWith("\n\n") ? "\n\n" : "";
    const next = before + pad + snippet + "\n\n" + value.slice(lineStart);
    apply(next, before.length + pad.length, before.length + pad.length + snippet.length);
  }, [apply, sel, value]);
  const insertInline = useCallback((snippet: string) => {
    const { start, end } = sel();
    apply(value.slice(0, start) + snippet + value.slice(end), start + snippet.length, start + snippet.length);
  }, [apply, sel, value]);
  const align = (dir: string) => insertAtLine(`::${dir}\nYour text here`);
  const link = () => {
    const { start, end, text } = sel();
    const url = window.prompt("Link URL (https://…)", "https://"); if (!url) return;
    const nf = window.confirm("Add rel=\"nofollow sponsored\"? (for affiliate / paid outside links)");
    const label = text || "link text"; const snippet = `[${label}](${url.trim()})${nf ? "{nofollow sponsored}" : ""}`;
    apply(value.slice(0, start) + snippet + value.slice(end), start + 1, start + 1 + label.length);
  };
  const clearFormat = () => {
    const { start, end, text } = sel(); if (!text) return;
    const cleaned = text.replace(/\*\*|~~|\+\+|`|^#{1,4}\s*|^[-*]\s(\[[ xX]\]\s)?|^\d+[.)]\s|^>\s?/gm, "").replace(/\[([^\]]+)\]\([^)]*\)(\{[^}]*\})?/g, "$1").replace(/(^|[^*])\*([^*]+)\*/g, "$1$2").replace(/_([^_]+)_/g, "$1");
    apply(value.slice(0, start) + cleaned + value.slice(end), start, start + cleaned.length);
  };
  const onKeyDown = (e: React.KeyboardEvent) => {
    const mod = e.metaKey || e.ctrlKey; if (!mod) return;
    const k = e.key.toLowerCase();
    if (k === "b") { e.preventDefault(); wrap("**", "bold text"); }
    else if (k === "i") { e.preventDefault(); wrap("*", "italic text"); }
    else if (k === "u") { e.preventDefault(); wrap("++", "underlined text"); }
    else if (k === "k") { e.preventDefault(); link(); }
  };
  return { apply, sel, wrap, linePrefix, insertAtLine, insertInline, align, link, clearFormat, onKeyDown };
}

export default function RichTextEditor({ value, onChange, placeholder, required, maxLength, rows = 14, id, focusKeyword }: Props) {
  const ref = useRef<HTMLTextAreaElement>(null);
  const [tab, setTab] = useState<"write" | "preview">("write");
  const [full, setFull] = useState(false);
  const [menu, setMenu] = useState(false); // Insert ▾ dropdown
  const [slash, setSlash] = useState<{ query: string; at: number } | null>(null);
  const [floating, setFloating] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [saved, setSaved] = useState<"idle" | "saving" | "saved">("idle");
  const [restorable, setRestorable] = useState<string | null>(null);
  const a = useEditorActions(value, onChange, ref);
  const draftKey = `pf-blog-draft:${id ?? "default"}`;

  const html = useMemo(() => highlightKeyword(blogMarkdownToHtml(value), focusKeyword), [value, focusKeyword]);
  const words = value.trim() ? value.trim().split(/\s+/).length : 0;
  const minutes = Math.max(1, Math.round(words / 200));
  const checks = useMemo(() => buildChecks(value, focusKeyword), [value, focusKeyword]);

  // Local autosave (per-viewer safety net; the form still saves to the server on submit).
  useEffect(() => {
    // One-time read of an external store (localStorage) on mount to offer draft recovery.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    try { const d = localStorage.getItem(draftKey); if (d && d.trim().length > value.trim().length + 20) setRestorable(d); } catch { /* localStorage unavailable */ }
  }, [draftKey]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!value) return;
    const t = setTimeout(() => { try { localStorage.setItem(draftKey, value); setSaved("saved"); } catch { setSaved("idle"); } }, 700);
    return () => clearTimeout(t);
  }, [value, draftKey]);

  const insert = (snippet: string) => { setMenu(false); a.insertAtLine(snippet); };

  // "/" slash menu: open when a line begins with "/" and track the query after it.
  const onChangeText = (text: string) => {
    onChange(text);
    if (text) setSaved("saving");
    const el = ref.current; const caret = el?.selectionStart ?? text.length;
    const before = text.slice(0, caret); const m = before.match(/(?:^|\n)\/([a-z]*)$/i);
    setSlash(m ? { query: m[1].toLowerCase(), at: caret - m[1].length - 1 } : null);
  };
  const runSlash = (snippet: string) => {
    if (!slash) return;
    const el = ref.current; const caret = el?.selectionStart ?? value.length;
    const next = value.slice(0, slash.at) + snippet + value.slice(caret);
    setSlash(null);
    a.apply(next, slash.at + snippet.length, slash.at + snippet.length);
  };

  const uploadFiles = useCallback(async (files: FileList | File[]) => {
    const imgs = Array.from(files).filter((f) => f.type.startsWith("image/"));
    if (!imgs.length) return;
    if (!cloudinaryReady()) { window.alert("Image upload isn't set up yet.\n\nAdd NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME and NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET to enable drag-and-drop photo upload."); return; }
    setUploading(true);
    try {
      const urls: string[] = [];
      for (const f of imgs) urls.push(await uploadToCloudinary(f));
      const snippet = urls.length > 1 ? urls.map((u) => `![Image](${u})`).join("\n") : `![Describe this image for SEO](${urls[0]} "Optional caption")`;
      a.insertAtLine(snippet);
    } catch (err) { window.alert(err instanceof Error ? err.message : "Upload failed."); }
    finally { setUploading(false); }
  }, [a]);

  const onPaste = (e: React.ClipboardEvent) => {
    if (e.clipboardData.files.length && Array.from(e.clipboardData.files).some((f) => f.type.startsWith("image/"))) { e.preventDefault(); void uploadFiles(e.clipboardData.files); return; }
    const rich = e.clipboardData.getData("text/html"); if (!rich) return;
    e.preventDefault(); const md = htmlToBlogMarkdown(rich); const { start, end } = a.sel();
    a.apply(value.slice(0, start) + md + value.slice(end), start + md.length, start + md.length);
  };
  const onDrop = (e: React.DragEvent) => { if (e.dataTransfer.files.length) { e.preventDefault(); void uploadFiles(e.dataTransfer.files); } };
  const onSelect = () => { const el = ref.current; setFloating(Boolean(el && el.selectionStart !== el.selectionEnd)); };

  const pickImage = () => {
    setMenu(false);
    const inp = document.createElement("input"); inp.type = "file"; inp.accept = "image/*"; inp.multiple = true;
    inp.onchange = () => { if (inp.files) void uploadFiles(inp.files); };
    inp.click();
  };

  const tools: { label: string; icon: typeof FaBold; onClick: () => void }[] = [
    { label: "Heading 2", icon: FaHeading, onClick: () => a.linePrefix("## ") },
    { label: "Bold (Ctrl+B)", icon: FaBold, onClick: () => a.wrap("**", "bold text") },
    { label: "Italic (Ctrl+I)", icon: FaItalic, onClick: () => a.wrap("*", "italic text") },
    { label: "Underline (Ctrl+U)", icon: FaUnderline, onClick: () => a.wrap("++", "underlined text") },
    { label: "Strikethrough", icon: FaStrikethrough, onClick: () => a.wrap("~~", "text") },
    { label: "Bulleted list", icon: FaListUl, onClick: () => a.linePrefix("- ") },
    { label: "Numbered list", icon: FaListOl, onClick: () => a.linePrefix("", true) },
    { label: "Checklist", icon: FaTasks, onClick: () => a.linePrefix("- [ ] ") },
    { label: "Quote", icon: FaQuoteRight, onClick: () => a.linePrefix("> ") },
    { label: "Link (Ctrl+K)", icon: FaLink, onClick: a.link },
    { label: "Code block", icon: FaCode, onClick: () => insert(SNIPPETS.code) },
    { label: "Divider", icon: FaMinus, onClick: () => insert(SNIPPETS.divider) },
  ];
  const insertItems: { label: string; snippet?: string; onClick?: () => void }[] = [
    { label: "🖼  Image (upload)", onClick: pickImage },
    { label: "🗂  Gallery", snippet: SNIPPETS.gallery },
    { label: "📊  Table", snippet: SNIPPETS.table },
    { label: "❓  FAQ (with Google schema)", snippet: SNIPPETS.faq },
    { label: "🪜  How-to steps", snippet: SNIPPETS.howto },
    { label: "🔘  Call-to-action button", snippet: SNIPPETS.cta },
    { label: "▶️  YouTube video", snippet: SNIPPETS.youtube },
    { label: "📑  Table of contents", snippet: SNIPPETS.toc },
    { label: "💡  Tip box", snippet: SNIPPETS.tip },
    { label: "⚠️  Warning box", snippet: SNIPPETS.warning },
    { label: "ℹ️  Info box", snippet: SNIPPETS.info },
  ];
  const slashItems = insertItems.filter((i) => i.snippet && i.label.toLowerCase().includes(slash?.query ?? ""));
  const btn = "inline-flex h-8 w-8 items-center justify-center rounded-lg text-gray-600 transition hover:bg-white hover:text-[#0b1f3b] disabled:opacity-40";
  const disabled = tab === "preview";

  return (
    <div className={full ? "fixed inset-0 z-[9998] flex flex-col bg-white p-4 sm:p-6" : "relative overflow-hidden rounded-xl border border-gray-200 bg-white focus-within:border-[#FFD60A]"}>
      <div className={`sticky top-0 z-20 flex flex-wrap items-center gap-1 border-b border-gray-100 bg-gray-50 px-2 py-1.5 ${full ? "rounded-t-xl border-x border-t" : ""}`}>
        <div className="flex flex-wrap items-center gap-0.5">
          {tools.map((t) => <button key={t.label} type="button" title={t.label} aria-label={t.label} onMouseDown={(e) => e.preventDefault()} onClick={t.onClick} disabled={disabled} className={btn}><t.icon className="h-3.5 w-3.5" aria-hidden /></button>)}
          <span className="mx-1 h-5 w-px bg-gray-200" />
          {([["left", FaAlignLeft], ["center", FaAlignCenter], ["right", FaAlignRight]] as const).map(([dir, Icon]) => (
            <button key={dir} type="button" title={`Align ${dir}`} aria-label={`Align ${dir}`} onMouseDown={(e) => e.preventDefault()} onClick={() => a.align(dir)} disabled={disabled} className={btn}><Icon className="h-3 w-3" aria-hidden /></button>
          ))}
          <button type="button" title="Clear formatting" aria-label="Clear formatting" onMouseDown={(e) => e.preventDefault()} onClick={a.clearFormat} disabled={disabled} className={`${btn} text-[11px] font-bold`}>T<span className="text-[8px]">×</span></button>
          <span className="mx-1 h-5 w-px bg-gray-200" />
          <div className="relative">
            <button type="button" title="Insert block" aria-label="Insert block" onMouseDown={(e) => e.preventDefault()} onClick={() => setMenu((v) => !v)} disabled={disabled} className="inline-flex h-8 items-center gap-1 rounded-lg px-2 text-xs font-semibold text-gray-600 transition hover:bg-white hover:text-[#0b1f3b] disabled:opacity-40"><FaPlus className="h-3 w-3" aria-hidden /> Insert</button>
            {menu && (
              <>
              <button type="button" aria-hidden tabIndex={-1} className="fixed inset-0 z-20 cursor-default" onClick={() => setMenu(false)} />
              <div className="absolute left-0 top-9 z-30 w-60 overflow-hidden rounded-xl border border-gray-200 bg-white py-1 text-sm shadow-xl">
                {insertItems.map((i) => <button key={i.label} type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => (i.onClick ? i.onClick() : insert(i.snippet!))} className="block w-full px-3 py-1.5 text-left hover:bg-gray-50">{i.label}</button>)}
              </div>
              </>
            )}
          </div>
        </div>
        <div className="ml-auto flex items-center gap-2">
          {uploading && <span className="text-xs font-medium text-[#f7672c]">Uploading…</span>}
          {saved === "saved" && <span className="hidden text-xs text-emerald-600 sm:inline">Saved ✓</span>}
          {saved === "saving" && <span className="hidden text-xs text-gray-400 sm:inline">Saving…</span>}
          <button type="button" onClick={() => setFull((v) => !v)} title={full ? "Exit full screen" : "Full screen"} aria-label="Toggle full screen" className={btn}>{full ? <FaTimes className="h-3.5 w-3.5" aria-hidden /> : <FaExpand className="h-3 w-3" aria-hidden />}</button>
          <div className="inline-flex rounded-lg bg-gray-200/70 p-0.5 text-xs font-semibold">
            <button type="button" onClick={() => setTab("write")} className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 ${tab === "write" ? "bg-white text-[#0b1f3b] shadow-sm" : "text-gray-500"}`}><FaPen className="h-2.5 w-2.5" aria-hidden /> Write</button>
            <button type="button" onClick={() => setTab("preview")} className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 ${tab === "preview" ? "bg-white text-[#0b1f3b] shadow-sm" : "text-gray-500"}`}><FaEye className="h-2.5 w-2.5" aria-hidden /> Preview</button>
          </div>
        </div>
      </div>

      {restorable && tab === "write" && (
        <div className="flex items-center justify-between gap-2 border-b border-amber-100 bg-amber-50 px-3 py-1.5 text-xs text-amber-800">
          <span>A more recent local draft was found.</span>
          <span className="flex gap-2">
            <button type="button" className="font-semibold underline" onClick={() => { onChange(restorable); setRestorable(null); }}>Restore it</button>
            <button type="button" className="text-amber-600" onClick={() => setRestorable(null)}>Dismiss</button>
          </span>
        </div>
      )}

      {tab === "write" ? (
        <div className="relative" onDrop={onDrop} onDragOver={(e) => e.preventDefault()}>
          {floating && (
            <div className="absolute left-1/2 top-2 z-30 flex -translate-x-1/2 items-center gap-0.5 rounded-lg border border-gray-200 bg-white px-1 py-0.5 shadow-lg">
              {([["Bold", FaBold, () => a.wrap("**", "bold text")], ["Italic", FaItalic, () => a.wrap("*", "italic text")], ["Underline", FaUnderline, () => a.wrap("++", "underlined text")], ["Link", FaLink, a.link]] as const).map(([label, Icon, fn]) => (
                <button key={label} type="button" title={label} onMouseDown={(e) => e.preventDefault()} onClick={fn} className="inline-flex h-7 w-7 items-center justify-center rounded text-gray-600 hover:bg-gray-100 hover:text-[#0b1f3b]"><Icon className="h-3 w-3" aria-hidden /></button>
              ))}
            </div>
          )}
          <textarea ref={ref} id={id} value={value} required={required} maxLength={maxLength} rows={full ? undefined : rows} spellCheck
            onChange={(e) => onChangeText(e.target.value)} onKeyDown={a.onKeyDown} onPaste={onPaste} onSelect={onSelect} onMouseUp={onSelect} onKeyUp={onSelect} onBlur={() => setTimeout(() => setFloating(false), 150)}
            placeholder={placeholder ?? "Write your article here. Use the toolbar, the Insert menu, or type “/” for blocks. Ctrl+B / I / U / K for formatting. Drag or paste an image to upload."}
            className={`block w-full resize-y px-4 py-3 text-sm leading-7 text-gray-900 outline-none ${full ? "min-h-0 flex-1 border-x" : ""}`} />
          {slash && slashItems.length > 0 && (
            <div className="absolute left-4 top-10 z-30 w-60 overflow-hidden rounded-xl border border-gray-200 bg-white py-1 text-sm shadow-xl">
              <p className="px-3 py-1 text-[10px] font-bold uppercase tracking-wide text-gray-400">Insert block</p>
              {slashItems.map((i) => <button key={i.label} type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => runSlash(i.snippet!)} className="block w-full px-3 py-1.5 text-left hover:bg-gray-50">{i.label}</button>)}
            </div>
          )}
        </div>
      ) : html ? (
        <div className={`${PROSE} ${full ? "min-h-0 flex-1 border-x" : "max-h-[60vh] min-h-[12rem]"} overflow-y-auto px-4 py-3 text-[15px] leading-7 text-gray-800`} dangerouslySetInnerHTML={{ __html: html }} />
      ) : (
        <p className={`px-4 py-8 text-center text-sm text-gray-400 ${full ? "flex-1 border-x" : ""}`}>Nothing to preview yet — switch to Write and start your article.</p>
      )}

      <div className={`flex flex-wrap items-center justify-between gap-2 border-t border-gray-100 bg-gray-50 px-3 py-1.5 text-xs text-gray-400 ${full ? "rounded-b-xl border-x border-b" : ""}`}>
        <span className="hidden sm:inline">Type <b>/</b> for blocks · **bold** *italic* ++underline++ ## heading · drag an image in to upload</span>
        <span>{words} words · {value.length} chars · {minutes} min read</span>
      </div>

      {checks.length > 0 && tab === "write" && (
        <ul className="mt-2 space-y-1 text-xs">
          {checks.map((c) => <li key={c} className="flex items-start gap-1.5 text-amber-700"><FaInfoCircle className="mt-0.5 h-3 w-3 shrink-0" aria-hidden />{c}</li>)}
        </ul>
      )}
    </div>
  );
}

/** Wrap occurrences of the focus keyword in <mark>, but only in text — never inside an HTML tag. */
function highlightKeyword(html: string, keyword?: string): string {
  const kw = keyword?.trim(); if (!kw) return html;
  const re = new RegExp(`(${kw.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")})`, "gi");
  return html.split(/(<[^>]+>)/).map((part) => (part.startsWith("<") ? part : part.replace(re, "<mark>$1</mark>"))).join("");
}

/** Gentle SEO / readability hints shown under the editor. */
function buildChecks(value: string, focusKeyword?: string): string[] {
  const out: string[] = [];
  const headings = headingOutline(value);
  for (let i = 1; i < headings.length; i++) {
    if (headings[i].level > headings[i - 1].level + 1) { out.push(`Heading levels skip from H${headings[i - 1].level} to H${headings[i].level} — use the next level down for a clear structure.`); break; }
  }
  if (/!\[\s*\]\(/.test(value) || /!\[Describe this image for SEO\]/.test(value)) out.push("An image is missing descriptive alt text — add it for SEO and accessibility.");
  const longPara = value.split(/\n\s*\n/).map((b) => b.trim()).find((b) => b && !/^[#>\-*\d`|[]/.test(b) && b.split(/\s+/).length > 120);
  if (longPara) out.push("A paragraph is very long (120+ words) — shorter paragraphs are easier to read.");
  if (focusKeyword?.trim()) {
    const kw = focusKeyword.trim().toLowerCase();
    if (!value.toLowerCase().includes(kw)) out.push(`Your focus keyword “${focusKeyword.trim()}” doesn't appear in the article yet.`);
    else if (!headings.some((h) => h.text.toLowerCase().includes(kw))) out.push(`Consider using “${focusKeyword.trim()}” in a heading for SEO.`);
  }
  if (value.trim() && value.trim().split(/\s+/).length < 300) out.push("Short article (under 300 words) — longer, helpful posts tend to rank better.");
  return out;
}
