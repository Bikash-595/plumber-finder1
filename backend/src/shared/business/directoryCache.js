import { createHash } from "node:crypto";
import { gzipSync } from "node:zlib";

// The public directories (GET /api/companies/public, /api/freelancers/public) are the busiest reads on the site and
// the same for every visitor. Each one is built once, kept as ready-to-send JSON (plain and gzipped), and shared by
// every request until it is older than MAX_AGE_MS or something that shows on a card changes (see invalidateDirectories).
// Requests that arrive while it is being rebuilt wait for that one build instead of starting their own.
// With several API servers each keeps its own copy; MAX_AGE_MS bounds how stale another server's copy can be.

const MAX_AGE_MS = 30_000;
// A copy no change has ended is still sent for up to STALE_MS while a fresh one is built behind it, so visitors never
// wait for a rebuild just because time passed (a change ends the copy at once and the next visitor waits for it).
const STALE_MS = 10 * 60_000;
const entries = new Map(); // name -> { at, generation, json, gzip, etag }
const pending = new Map(); // name -> { generation, promise }
let generation = 0;

/** Marks every cached directory as out of date (called after any change that a directory card shows). */
export function invalidateDirectories() {
  generation += 1;
}

/** A number that changes whenever directory data changes (rankings use it to know when to rebuild). */
export const directoryVersion = () => generation;

async function build(name, load) {
  const startedAt = generation;
  const json = Buffer.from(JSON.stringify({ data: await load() }));
  const entry = { at: Date.now(), generation: startedAt, json, gzip: gzipSync(json, { level: 6 }), etag: `"${createHash("sha1").update(json).digest("base64url")}"` };
  entries.set(name, entry);
  return entry;
}

function rebuild(name, load) {
  const running = pending.get(name);
  if (running && running.generation === generation) return running.promise;
  const promise = build(name, load).finally(() => { if (pending.get(name)?.promise === promise) pending.delete(name); });
  pending.set(name, { generation, promise });
  return promise;
}

function current(name, load) {
  const entry = entries.get(name);
  if (entry && entry.generation === generation) {
    const age = Date.now() - entry.at;
    if (age < MAX_AGE_MS) return entry;
    if (age < STALE_MS) {
      rebuild(name, load).catch((error) => console.error(`Directory refresh failed (${name}):`, error.message));
      return entry;
    }
  }
  return rebuild(name, load);
}

/** Express handler that answers with the cached directory `name`, built by `load()` (which returns the data array). */
export function cachedDirectory(name, load) {
  return async (req, res, next) => {
    try {
      const entry = await current(name, load);
      res.set({ "Content-Type": "application/json; charset=utf-8", ETag: entry.etag, Vary: "Accept-Encoding", "Cache-Control": "public, max-age=0, must-revalidate" });
      if (req.headers["if-none-match"] === entry.etag) return res.status(304).end();
      if (/\bgzip\b/.test(String(req.headers["accept-encoding"] ?? ""))) {
        res.set("Content-Encoding", "gzip");
        return res.send(entry.gzip);
      }
      res.send(entry.json);
    } catch (error) { next(error); }
  };
}

/** Test helper. */
export function clearDirectoryCache() {
  entries.clear();
  pending.clear();
}
