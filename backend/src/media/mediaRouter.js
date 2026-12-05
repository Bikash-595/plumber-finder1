import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { Router } from "express";
import mongoose from "mongoose";
import { mediaSources } from "./mediaSources.js";

// GET /api/media/:kind/:id/:slot/:version — one uploaded picture (or clip) as a real file.
// The current version is cached for a year (`immutable`); an old version still answers, but must be revalidated.
// Decoded pictures are kept in a small in-memory cache (most recently used first) so popular ones skip the database.

const DATA_MEDIA = /^data:(image\/(?:png|jpe?g|webp|gif)|video\/(?:mp4|webm|ogg|quicktime));base64,(.+)$/s;
const CACHE_LIMIT_BYTES = 64 * 1024 * 1024;
const cache = new Map(); // key -> { type, body, etag }

// Current versions are also written to disk (MEDIA_CACHE_DIR, default: the system temp folder), so a restart —
// nodemon in development, a deploy or wake-up on the host — doesn't fetch every picture from the database again.
// A version never changes, so a file never goes stale; "MEDIA_CACHE_DIR=off" turns this off.
const diskDir = () => (process.env.MEDIA_CACHE_DIR === "off" ? null : process.env.MEDIA_CACHE_DIR || path.join(tmpdir(), "plumber-finder-media"));
const diskName = (key) => createHash("sha1").update(key).digest("hex");

async function fromDisk(key) {
  const dir = diskDir();
  if (!dir) return null;
  try {
    const [meta, body] = await Promise.all([readFile(path.join(dir, `${diskName(key)}.json`), "utf8"), readFile(path.join(dir, `${diskName(key)}.bin`))]);
    const { type, etag, version } = JSON.parse(meta);
    return { type, etag, version, body, immutable: true };
  } catch { return null; }
}

async function toDisk(key, entry) {
  const dir = diskDir();
  if (!dir) return;
  try {
    await mkdir(dir, { recursive: true });
    await writeFile(path.join(dir, `${diskName(key)}.bin`), entry.body);
    await writeFile(path.join(dir, `${diskName(key)}.json`), JSON.stringify({ type: entry.type, etag: entry.etag, version: entry.version }));
  } catch { /* a read-only or full disk only means the next start reads the database */ }
}
let cachedBytes = 0;

function remember(key, entry) {
  cache.set(key, entry);
  cachedBytes += entry.body.length;
  for (const [oldKey, old] of cache) {
    if (cachedBytes <= CACHE_LIMIT_BYTES) break;
    cache.delete(oldKey);
    cachedBytes -= old.body.length;
  }
}

async function load(source, id, field, index) {
  // One picture of a list is fetched alone ($slice), not the whole list of uploads.
  const projection = { [field]: index === undefined ? 1 : { $slice: [index, 1] }, updatedAt: 1 };
  const doc = await source.Model.findOne({ _id: id, ...(source.filter ?? {}) }, projection).lean();
  if (!doc) return null;
  const value = index === undefined ? doc[field] : Array.isArray(doc[field]) ? doc[field][0] : undefined;
  const match = typeof value === "string" ? DATA_MEDIA.exec(value) : null;
  if (!match) return null;
  const body = Buffer.from(match[2], "base64");
  return { type: match[1], body, etag: `"${createHash("sha1").update(body).digest("base64url")}"`, version: doc.updatedAt ? new Date(doc.updatedAt).getTime().toString(36) : "0" };
}

export const mediaRouter = Router();

mediaRouter.get("/:kind/:id/:slot/:version", async (req, res, next) => {
  try {
    const source = mediaSources[req.params.kind];
    const [, field, rawIndex] = /^([a-zA-Z]+)(?:-(\d{1,2}))?$/.exec(req.params.slot) ?? [];
    if (!source || !field || !source.fields.includes(field) || !mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ message: "Image not found." });
    const index = rawIndex === undefined ? undefined : Number(rawIndex);

    const key = `${req.params.kind}/${req.params.id}/${req.params.slot}/${req.params.version}`;
    let entry = cache.get(key);
    if (entry) { cache.delete(key); cache.set(key, entry); } // most recently used goes last
    else if ((entry = await fromDisk(key))) remember(key, entry);
    else {
      entry = await load(source, req.params.id, field, index);
      if (!entry) return res.status(404).json({ message: "Image not found." });
      // Only the current version may be cached for good; an old link gets today's picture without the promise.
      entry.immutable = entry.version === req.params.version;
      if (entry.immutable) { remember(key, entry); toDisk(key, entry); }
    }

    res.set({
      "Content-Type": entry.type,
      ETag: entry.etag,
      "Cache-Control": entry.immutable ? "public, max-age=31536000, immutable" : "public, max-age=0, must-revalidate",
      // The website shows these through its own /media/* address (same site), and image optimizers fetch them server-side.
      "Cross-Origin-Resource-Policy": "cross-origin",
    });
    if (req.headers["if-none-match"] === entry.etag) return res.status(304).end();
    res.set("Accept-Ranges", "bytes");
    // Browsers ask for videos in pieces (Range: bytes=start-end); Safari won't play a clip without it.
    const range = /^bytes=(\d*)-(\d*)$/.exec(String(req.headers.range ?? ""));
    if (range && (range[1] || range[2])) {
      const size = entry.body.length;
      let start = range[1] ? Number(range[1]) : size - Number(range[2]);
      let end = range[1] && range[2] ? Math.min(Number(range[2]), size - 1) : size - 1;
      start = Math.max(0, start);
      if (start > end || start >= size) return res.status(416).set("Content-Range", `bytes */${size}`).end();
      res.status(206).set("Content-Range", `bytes ${start}-${end}/${size}`);
      return res.send(entry.body.subarray(start, end + 1));
    }
    res.send(entry.body);
  } catch (error) { next(error); }
});

/** Test helper. */
export function clearMediaCache() {
  cache.clear();
  cachedBytes = 0;
}
