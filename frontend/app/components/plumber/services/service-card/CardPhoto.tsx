import Image from "next/image";
import { FaArrowRight, FaBolt, FaCamera, FaPlay, FaStar } from "react-icons/fa";
import type { ServiceDetail } from "@/components/find/types";
import { serviceIcon } from "../serviceVisuals";
import MediaFrame from "./MediaFrame";

/** The card's picture (photo, video still or an icon), its badges, the media count and the category. */
export default function CardPhoto({ service, linked }: { service: ServiceDetail; linked: boolean }) {
  const photos = service.photoCount ?? (service.image ? 1 : 0);
  const videos = service.videoCount ?? 0;
  return (
    <MediaFrame>
      {service.image ? (
        <Image src={service.image} alt="" fill sizes="(max-width: 640px) 50vw, 25vw" unoptimized={service.image.startsWith("data:")} className="object-cover transition duration-500 group-hover:scale-105" />
      ) : service.poster ? (
        // YouTube's stills have black bars above and below the picture, so they're zoomed in to crop them.
        // eslint-disable-next-line @next/next/no-img-element -- YouTube stills come from i.ytimg.com
        <img loading="lazy" decoding="async" src={service.poster} alt="" className="h-full w-full scale-[1.34] object-cover transition duration-500 group-hover:scale-[1.4]" />
      ) : (
        <span className="absolute inset-0 grid place-items-center bg-[radial-gradient(90%_90%_at_100%_0%,#2a4d7d_0%,transparent_60%),linear-gradient(150deg,#0b1f3b,#14305a)]">
          <span className="grid h-14 w-14 place-items-center rounded-2xl bg-[#FFD60A] shadow-lg shadow-black/25 transition duration-300 group-hover:scale-110">{serviceIcon(`${service.name} ${service.category ?? ""}`, "h-6 w-6 text-[#0b1f3b]")}</span>
        </span>
      )}
      <span className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/60 to-transparent" aria-hidden />
      <span className="absolute left-2 top-2 flex flex-wrap gap-1">
        {service.featured && <span className="inline-flex items-center gap-1 rounded-full bg-[#FFD60A] px-2 py-0.5 text-[10px] font-extrabold uppercase text-[#0b1f3b] shadow"><FaStar className="h-2.5 w-2.5" aria-hidden /> Top</span>}
        {service.emergency && <span className="inline-flex items-center gap-1 rounded-full bg-red-600 px-2 py-0.5 text-[10px] font-extrabold uppercase text-white shadow"><FaBolt className="h-2.5 w-2.5" aria-hidden /> 24/7</span>}
      </span>
      {(photos > 1 || videos > 0) && (
        <span className="absolute right-2 top-2 inline-flex items-center gap-1.5 rounded-full bg-black/60 px-2 py-0.5 text-[10px] font-bold text-white backdrop-blur-sm" aria-label={`${photos} photos, ${videos} videos`}>
          {photos > 0 && <span className="inline-flex items-center gap-0.5"><FaCamera className="h-2.5 w-2.5" aria-hidden /> {photos}</span>}
          {videos > 0 && <span className="inline-flex items-center gap-0.5"><FaPlay className="h-2 w-2" aria-hidden /> {videos}</span>}
        </span>
      )}
      {service.category && <span className="absolute bottom-2 left-2 max-w-[calc(100%-3rem)] truncate rounded-full bg-white/95 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wide text-[#0b1f3b] shadow-sm">{service.category}</span>}
      {linked && <span className="absolute bottom-2 right-2 grid h-7 w-7 translate-y-1 place-items-center rounded-full bg-[#FFD60A] text-[#0b1f3b] opacity-0 shadow transition duration-300 group-hover:translate-y-0 group-hover:opacity-100" aria-hidden><FaArrowRight className="h-3 w-3" /></span>}
    </MediaFrame>
  );
}
