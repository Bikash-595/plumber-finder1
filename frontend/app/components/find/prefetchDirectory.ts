import { fetchPublishedPlumbers } from "./companyListing";
import type { Plumber } from "./types";

const WAIT_MS = 1_500;

/**
 * Server only. The directory for a server-rendered page (the backend answers it from its cache in a few
 * milliseconds). If the backend is slow — e.g. waking up — the page doesn't wait longer than WAIT_MS: it renders
 * with null and the browser loads the directory itself, as before.
 */
export async function prefetchDirectory(): Promise<Plumber[] | null> {
  const timeout = new Promise<null>((resolve) => setTimeout(() => resolve(null), WAIT_MS));
  try {
    return await Promise.race([fetchPublishedPlumbers().then((list) => (list.length ? list : null)), timeout]);
  } catch {
    return null;
  }
}
