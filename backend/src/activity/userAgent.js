// A small, dependency-free read of a User-Agent string: device kind, browser and OS. Good enough for a "who
// visited" dashboard (not forensic). Unknown strings fall back to "Desktop" / "Unknown".

export function parseUserAgent(ua = "") {
  const s = String(ua);
  const device = /iPad|Tablet|PlayBook|Silk|(Android(?!.*Mobile))/i.test(s) ? "Tablet" : /Mobi|iPhone|iPod|Android.*Mobile|Windows Phone|IEMobile|BlackBerry|Opera Mini/i.test(s) ? "Mobile" : "Desktop";
  const os = /Windows NT 10/i.test(s) ? "Windows 10/11" : /Windows/i.test(s) ? "Windows"
    : /iPhone|iPad|iPod/i.test(s) ? "iOS" : /Mac OS X|Macintosh/i.test(s) ? "macOS"
    : /Android/i.test(s) ? "Android" : /CrOS/i.test(s) ? "ChromeOS" : /Linux/i.test(s) ? "Linux" : "Unknown";
  // Order matters: Edge/Opera/Brave pretend to be Chrome, Chrome pretends to be Safari.
  const browser = /Edg\//i.test(s) ? "Edge" : /OPR\/|Opera/i.test(s) ? "Opera" : /SamsungBrowser/i.test(s) ? "Samsung Internet"
    : /Firefox\//i.test(s) ? "Firefox" : /Chrome\//i.test(s) ? "Chrome" : /Version\/.*Safari/i.test(s) ? "Safari" : "Unknown";
  return { device, os, browser };
}

/** Where the visit came from, as a readable source: "Google", "Facebook", a bare domain, or "Direct". */
export function referrerSource(referrer, siteHosts = []) {
  const value = String(referrer || "").trim();
  if (!value) return "Direct";
  let host;
  try { host = new URL(value).hostname.replace(/^www\./, "").toLowerCase(); } catch { return "Direct"; }
  if (!host || siteHosts.includes(host)) return "Direct"; // from the site itself = not an external source
  const named = { "google.com": "Google", "google.co.uk": "Google", "bing.com": "Bing", "duckduckgo.com": "DuckDuckGo", "yahoo.com": "Yahoo", "facebook.com": "Facebook", "m.facebook.com": "Facebook", "instagram.com": "Instagram", "l.instagram.com": "Instagram", "t.co": "X (Twitter)", "x.com": "X (Twitter)", "linkedin.com": "LinkedIn", "lnkd.in": "LinkedIn", "youtube.com": "YouTube", "reddit.com": "Reddit", "pinterest.com": "Pinterest", "tiktok.com": "TikTok" };
  for (const [domain, label] of Object.entries(named)) if (host === domain || host.endsWith(`.${domain}`)) return label;
  return host;
}
