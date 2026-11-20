// Converts pasted HTML (from Google Docs, Word, or a web page) into the blog editor's lightweight format, keeping
// headings, bold, italic, links and lists but dropping the messy inline styles that paste normally brings along.
// Runs only in the browser (uses DOMParser), where paste happens.

function inlineText(node: Node): string {
  if (node.nodeType === Node.TEXT_NODE) return (node.textContent ?? "").replace(/\s+/g, " ");
  if (node.nodeType !== Node.ELEMENT_NODE) return "";
  const el = node as HTMLElement;
  const inner = Array.from(el.childNodes).map(inlineText).join("");
  const tag = el.tagName.toLowerCase();
  const style = (el.getAttribute("style") || "").toLowerCase();
  if (!inner.trim() && tag !== "br") return "";
  if (tag === "br") return "\n";
  if (tag === "strong" || tag === "b" || /font-weight:\s*(bold|[6-9]00)/.test(style)) return `**${inner.trim()}**`;
  if (tag === "em" || tag === "i" || /font-style:\s*italic/.test(style)) return `*${inner.trim()}*`;
  if (tag === "del" || tag === "s" || tag === "strike") return `~~${inner.trim()}~~`;
  if (tag === "code") return `\`${inner.trim()}\``;
  if (tag === "a") { const href = el.getAttribute("href") || ""; return /^https?:|^mailto:|^\//.test(href) ? `[${inner.trim()}](${href})` : inner; }
  return inner;
}

function blockText(el: HTMLElement): string {
  const tag = el.tagName.toLowerCase();
  const text = inlineText(el).replace(/[ \t]+\n/g, "\n").trim();
  if (/^h[1-6]$/.test(tag)) { const level = Math.min(Math.max(Number(tag[1]), 2), 4); return text ? `${"#".repeat(level)} ${text.replace(/\n/g, " ")}` : ""; }
  if (tag === "blockquote") return text ? text.split("\n").map((l) => `> ${l}`.trim()).join("\n") : "";
  if (tag === "pre") return text ? "```\n" + (el.textContent ?? "").trim() + "\n```" : "";
  if (tag === "ul" || tag === "ol") {
    let n = 0;
    return Array.from(el.children).filter((c) => c.tagName.toLowerCase() === "li")
      .map((li) => `${tag === "ol" ? `${++n}. ` : "- "}${inlineText(li).replace(/\n/g, " ").trim()}`).join("\n");
  }
  if (tag === "hr") return "---";
  return text; // paragraph / div
}

export function htmlToBlogMarkdown(rawHtml: string): string {
  if (typeof window === "undefined") return rawHtml;
  const doc = new DOMParser().parseFromString(rawHtml, "text/html");
  doc.querySelectorAll("style, script, meta").forEach((n) => n.remove());
  const root = doc.body;
  // Walk the top-level blocks; if the paste is just inline content, treat the body as one paragraph.
  const blockTags = new Set(["p", "div", "h1", "h2", "h3", "h4", "h5", "h6", "ul", "ol", "blockquote", "pre", "hr", "table", "section", "article"]);
  const blocks: string[] = [];
  const hasBlocks = Array.from(root.children).some((c) => blockTags.has(c.tagName.toLowerCase()));
  if (!hasBlocks) {
    const t = inlineText(root).trim();
    return t;
  }
  const walk = (parent: Element) => {
    for (const child of Array.from(parent.children)) {
      const tag = child.tagName.toLowerCase();
      if (tag === "div" || tag === "section" || tag === "article") {
        // A wrapper div: recurse unless it directly holds text.
        if (Array.from(child.children).some((c) => blockTags.has(c.tagName.toLowerCase()))) { walk(child); continue; }
      }
      if (blockTags.has(tag) || tag === "li") { const t = blockText(child as HTMLElement); if (t) blocks.push(t); }
    }
  };
  walk(root);
  return blocks.filter(Boolean).join("\n\n").replace(/\n{3,}/g, "\n\n").trim();
}
