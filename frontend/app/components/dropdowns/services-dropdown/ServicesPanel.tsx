"use client";

import Link from "next/link";
import { FaArrowRight, FaBolt } from "react-icons/fa6";
import { serviceDefinitions } from "@/components/services/serviceData";
import { ServiceIcon } from "@/components/services/serviceIcons";

/** The open Services mega menu: every service with its icon, and the emergency card. Loaded only when opened. */
export default function ServicesPanel({ close }: { close: () => void }) {
  return (
    <div className="absolute inset-x-0 top-full z-50 pt-px">
      <div className="animate-nav-menu grid overflow-hidden rounded-b-2xl border border-t-0 border-slate-200 bg-white shadow-[0_24px_48px_-12px_rgba(11,31,59,0.25)] lg:grid-cols-[minmax(0,1fr)_16rem]">
        <div className="p-5 xl:p-6">
          <div className="mb-3 flex items-baseline justify-between gap-4">
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-slate-500">Plumbing services</p>
            <Link href="/services" onClick={close} className="inline-flex items-center gap-1.5 text-sm font-semibold text-black hover:underline hover:decoration-[#FFD60A] hover:decoration-2 hover:underline-offset-4">
              View all <FaArrowRight className="h-3 w-3" aria-hidden />
            </Link>
          </div>
          <ul className="grid grid-cols-2 gap-x-2 gap-y-1 xl:grid-cols-3">
            {serviceDefinitions.map((service) => (
              <li key={service.slug}>
                <Link
                  href={`/services/${service.slug}`}
                  onClick={close}
                  className="group flex items-start gap-3 rounded-xl p-2.5 transition-colors hover:bg-[#FFD60A]/15"
                >
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-slate-200 bg-white text-black transition-colors group-hover:border-[#FFD60A] group-hover:bg-[#FFD60A]">
                    <ServiceIcon slug={service.slug} className="h-4 w-4" />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-sm font-semibold text-slate-900">{service.name}</span>
                    <span className="mt-0.5 block truncate text-xs text-slate-500">{service.tagline}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <aside className="relative flex flex-col justify-between gap-6 overflow-hidden border-l border-slate-100 bg-gradient-to-b from-[#FFD60A]/15 via-white to-white p-6 text-slate-900">
          <div>
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-white text-black shadow-sm ring-1 ring-[#FFD60A]">
              <FaBolt className="h-4 w-4" aria-hidden />
            </span>
            <p className="mt-4 text-base font-bold">Plumbing emergency?</p>
            <p className="mt-1.5 text-sm leading-6 text-slate-600">
              Burst pipe, flooding, or no water? Reach plumbers who respond 24/7.
            </p>
          </div>
          <div className="space-y-3">
            <Link
              href="/services/emergency-plumbing"
              onClick={close}
              className="flex items-center justify-center gap-2 rounded-full border border-gray-300 bg-white px-4 py-2.5 text-sm font-bold text-black transition hover:border-[#FFD60A] hover:bg-[#FFD60A]"
            >
              Find 24/7 help <FaArrowRight className="h-3 w-3" aria-hidden />
            </Link>
            <Link href="/find" onClick={close} className="block text-center text-sm font-medium text-slate-600 hover:text-black hover:underline hover:decoration-[#FFD60A] hover:decoration-2 hover:underline-offset-4">
              Not sure? Compare all plumbers
            </Link>
          </div>
        </aside>
      </div>
    </div>
  );
}
