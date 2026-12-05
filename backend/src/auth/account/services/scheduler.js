import { isDatabaseReady } from "../../../config/databaseAvailability.js";
import { deleteExpiredAccounts } from "./accountClosure.js";

// Every hour: accounts closed temporarily and not signed in to within the grace period are deleted for good.
export function startAccountScheduler({ everyMs = 60 * 60_000 } = {}) {
  let running = false;
  const tick = async () => {
    if (running || !isDatabaseReady()) return;
    running = true;
    try {
      const deleted = await deleteExpiredAccounts();
      if (deleted) console.log(`Deleted ${deleted} account(s) that stayed deactivated past the grace period.`);
    } catch (error) { console.error("Account cleanup failed:", error.message); } finally { running = false; }
  };
  const timer = setInterval(tick, everyMs);
  timer.unref();
  setTimeout(tick, 30_000).unref();
  return () => clearInterval(timer);
}
