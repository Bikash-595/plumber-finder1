import Link from "next/link";
import { FaArrowRight, FaCalendarCheck, FaClock, FaShieldAlt } from "react-icons/fa";
import type { ServiceDetail } from "@/components/find/types";
import { bookService } from "./serviceVisuals";
import CardPhoto from "@/components/plumber/services/service-card/CardPhoto";
import PriceTag from "@/components/plumber/services/service-card/PriceTag";

/**
 * A service card. Every card has the same size: a 4:3 picture, then room for a two-line name, a two-line summary
 * and one line of facts (time, guarantee), so cards line up in grids and carousels whatever they contain.
 * The whole card opens the service's page when it has one (`href`).
 * `simple` (a provider's profile): no price and no buttons. Otherwise a footer with the price, Book and Details;
 * `bookOnPage`: Book fills in this page's booking form, else it opens the service page's form.
 */
export default function ServiceCard({ service, href, bookOnPage = true, simple = false }: { service: ServiceDetail; href?: string; bookOnPage?: boolean; simple?: boolean }) {
  const summary = service.tagline || service.description;
  const button = "relative z-10 inline-flex h-9 items-center justify-center gap-1.5 rounded-xl px-2 text-xs font-extrabold transition active:scale-[0.97]";
  return (
    <article className={`group relative flex h-full flex-col overflow-hidden rounded-2xl bg-white shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-[#0b1f3b]/10 ${service.featured ? "ring-2 ring-[#FFD60A]" : "ring-1 ring-gray-200/80 hover:ring-[#0b1f3b]/20"}`}>
      <CardPhoto service={service} linked={Boolean(href)} />

      <div className="flex flex-1 flex-col p-3 sm:p-3.5">
        {/* Fixed heights (two lines each) keep every card the same size. */}
        <h3 className="line-clamp-2 min-h-10 text-sm font-extrabold leading-5 text-[#0b1f3b] sm:text-[15px]">
          {href
            // The link covers the whole card (after:inset-0); the buttons sit above it.
            ? <Link href={href} className="after:absolute after:inset-0 after:content-[''] focus-visible:outline-none focus-visible:after:rounded-2xl focus-visible:after:ring-2 focus-visible:after:ring-[#0b1f3b]">{service.name}</Link>
            : service.name}
        </h3>
        <p className="mt-1 line-clamp-2 min-h-8 text-xs leading-4 text-gray-500">{summary || "Ask for details and a free quote."}</p>
        <p className="mt-2 flex h-5 min-w-0 items-center gap-1.5 text-[11px] font-semibold">
          {service.duration && <span className="inline-flex min-w-0 items-center gap-1 rounded-full bg-gray-100 px-2 py-0.5 text-gray-700"><FaClock className="h-2.5 w-2.5 shrink-0 text-gray-400" aria-hidden /><span className="truncate">{service.duration}</span></span>}
          {/* Next to a time on a narrow (phone) card the guarantee is just its shield, so the time stays readable. */}
          {service.warranty && <span title={`Guarantee: ${service.warranty}`} className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-emerald-700"><FaShieldAlt className="h-2.5 w-2.5" aria-hidden /><span className={service.duration ? "sr-only sm:not-sr-only" : ""}>Guarantee</span></span>}
        </p>

        {!simple && (
          <div className="mt-auto pt-3">
            <div className="flex h-6 items-center border-t border-gray-100 pt-3"><PriceTag price={service.price} /></div>
            <div className={`mt-2.5 grid gap-1.5 ${href ? "grid-cols-2" : "grid-cols-1"}`}>
              {!bookOnPage && href
                ? <Link href={`${href}#booking`} aria-label={`Book ${service.name}`} className={`${button} border border-gray-300 bg-white text-black hover:border-[#FFD60A] hover:bg-[#FFD60A]`}><FaCalendarCheck className="h-3 w-3" aria-hidden /> Book</Link>
                : <button type="button" onClick={() => bookService(service.name)} aria-label={`Book ${service.name}`} className={`${button} border border-gray-300 bg-white text-black hover:border-[#FFD60A] hover:bg-[#FFD60A]`}><FaCalendarCheck className="h-3 w-3" aria-hidden /> Book</button>}
              {href && <Link href={href} aria-label={`${service.name} — details, photos and videos`} className={`${button} border border-gray-300 bg-white text-black hover:border-[#FFD60A] hover:bg-[#FFD60A]`}>Details <FaArrowRight className="h-2.5 w-2.5" aria-hidden /></Link>}
            </div>
          </div>
        )}
      </div>
    </article>
  );
}
