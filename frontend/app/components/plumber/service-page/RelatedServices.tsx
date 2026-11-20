import Link from "next/link";
import { FaArrowRight } from "react-icons/fa";
import { hasServicePage, serviceSegment } from "@/components/find/serviceLinks";
import type { ServiceDetail } from "@/components/find/types";
import ServicesCarousel from "../services/ServicesCarousel";

/**
 * Other services from the same provider (same category first, then featured ones), shown exactly like the
 * profile's Services section: the same simple cards in the same carousel, each opening its own page.
 */
export default function RelatedServices({ services, current, category, profileHref }: { services: ServiceDetail[]; current: string; category?: string; profileHref: string }) {
  const others = services.filter((s) => s.id !== current && hasServicePage(s.id)).sort((a, b) => Number(b.category === category) - Number(a.category === category) || Number(b.featured) - Number(a.featured));
  if (!others.length) return null;
  const hrefs = Object.fromEntries(others.map((service) => [service.id, `${profileHref}/services/${serviceSegment(service.name, service.id)}`]));
  return (
    // @container: the carousel shows two cards on narrow widths and three where there's room, as on the profile.
    <section aria-labelledby="related-services" className="@container">
      <div className="flex items-end justify-between gap-3">
        <h2 id="related-services" className="text-xl font-extrabold text-[#0b1f3b] sm:text-2xl">More services</h2>
        <Link href={`${profileHref}/services`} className="inline-flex items-center gap-1.5 text-sm font-bold text-[#0b1f3b] hover:underline">See all <FaArrowRight className="h-3 w-3" aria-hidden /></Link>
      </div>
      <div className="mt-4"><ServicesCarousel services={others} hrefs={hrefs} /></div>
    </section>
  );
}
