/** "/company-dashboard/business-profile" → "Business Profile"; the dashboard home gets its own title. */
export function pageTitle(pathname: string, home: { href: string; title: string }) {
  if (pathname === home.href) return home.title;
  const last = pathname.split("/").filter(Boolean).at(-1);
  if (!last) return home.title;
  return decodeURIComponent(last).split("-").map((word) => word.charAt(0).toUpperCase() + word.slice(1)).join(" ");
}
