

"use client";

import Link from "next/link";
import { Plumber } from "./types";
import { FaCheckCircle, FaMapMarkerAlt, FaTag, FaImage, FaVideo, FaClock, FaUsers } from "react-icons/fa";
import StarRating from "@/components/ui/StarRating";
import { plumberHref } from "@/components/find/companyListing";
import { distanceLabel } from "./distance";
import { useUserLocation } from "./useUserLocation";
import CardExtras from "./CardExtras";
import CardMediaCarousel from "./CardMediaCarousel";
import PremiumBadge, { premiumCardClass } from "@/components/premium/PremiumBadge";

interface Props {
  plumbers: Plumber[];
}

export default function PlumberCardGrid({ plumbers }: Props) {
  const { location: userLocation } = useUserLocation();
  return (
    // Container query: columns follow the space the grid actually has (e.g. beside a sidebar), not the screen width.
    <div className="@container">
    {/* Two columns even on phones; three once there is room. */}
    <div className="grid grid-cols-2 gap-2.5 @[26rem]:gap-4 @[40rem]:gap-5 @[52rem]:grid-cols-3 @[52rem]:gap-6">
      {plumbers.map((plumber, cardIndex) => {
        const hasDiscount = !!plumber.discount;
        // Real distance from the visitor when both locations are known; otherwise the plumber's city.
        const distance = distanceLabel(plumber, userLocation);
        const imageCount = (plumber.media?.images?.length ?? 0) + (plumber.galleryCounts?.images ?? 0);
        const videoCount = (plumber.media?.videos?.length ?? 0) + (plumber.galleryCounts?.videos ?? 0);
        const place = plumber.location?.split(",")[0] || plumber.city || "";

        return (
          <Link
            key={plumber.id}
            href={plumberHref(plumber)}
            className={`group block min-w-0 overflow-hidden rounded-xl border bg-white transition hover:-translate-y-1 hover:shadow-lg sm:rounded-2xl ${premiumCardClass(plumber.premiumTier)}`}
          >
            {/* Image section */}
            <div className="relative h-32 w-full bg-gray-100 sm:h-44 lg:h-48">
              {/* Every photo and video, changing on its own. */}
              <CardMediaCarousel plumber={plumber} eager={cardIndex < 3} sizes="(max-width: 640px) 50vw, (max-width: 1024px) 50vw, 33vw" />
              {hasDiscount && (
                <div className="absolute right-2 top-2 z-10 max-w-[calc(100%-1rem)] truncate rounded-full bg-green-500 px-2 py-1 text-[10px] font-bold text-white shadow-md sm:right-3 sm:top-3 sm:text-xs">
                  <FaTag className="h-2 w-2" />
                  {plumber.discount}
                  {(plumber.couponCount ?? 0) > 1 && <span className="ml-1 font-semibold opacity-90">· {plumber.couponCount} codes</span>}
                </div>
              )}
              {(distance || place) && (
                <div className="absolute bottom-2 left-2 z-10 flex max-w-[calc(100%-1rem)] items-center gap-1 truncate rounded-full bg-black/60 px-2 py-1 text-[10px] text-white backdrop-blur-sm sm:bottom-3 sm:left-3 sm:text-xs">
                  <FaMapMarkerAlt className="h-2 w-2" />
                  {distance ?? place}
                </div>
              )}
            </div>

            {/* Content section */}
            <div className="p-2.5 sm:p-4">
              <div className="flex flex-col gap-1.5 sm:flex-row sm:items-start sm:justify-between sm:gap-2">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <h3 className="line-clamp-1 text-sm font-bold text-gray-900 sm:text-base">{plumber.companyName || "Unknown"}</h3>
                    {plumber.isVerified && <FaCheckCircle className="h-3.5 w-3.5 shrink-0 text-[#FFD60A] sm:h-4 sm:w-4" />}
                  </div>
                  {plumber.premiumTier && <div className="mt-1"><PremiumBadge tier={plumber.premiumTier} /></div>}
                  <div className="flex items-center gap-2 mt-1 flex-wrap">
                    <div className="flex items-center gap-1">
                      <StarRating rating={plumber.rating ?? 0} size={12} />
                      <span className="text-sm font-medium text-gray-800">{plumber.rating ?? 0}</span>
                      <span className="text-xs text-gray-500">({plumber.reviewCount ?? 0})</span>
                    </div>
                    {place && <span className="text-gray-300">•</span>}
                    <span className="text-xs text-gray-600">{place}</span>
                  </div>
                </div>
                <div className="flex min-w-0 flex-col gap-0.5 sm:block sm:text-right">
                  <div className="truncate text-xs font-bold text-[#b59a00] sm:text-lg sm:text-[#FFD60A]">{plumber.priceRange || ""}</div>
                  <div className="flex min-w-0 items-center gap-1 text-[11px] text-gray-500 sm:justify-end sm:text-xs">
                    <FaClock className="h-3 w-3 shrink-0" />
                    <span className="truncate">{plumber.responseTime || ""}</span>
                  </div>
                </div>
              </div>

              {/* Services tags */}
              <div className="mt-2 flex flex-wrap gap-1 sm:mt-3">
                {(plumber.services ?? []).slice(0, 2).map((s) => (
                  <span key={s} className="max-w-full truncate rounded-full bg-gray-100 px-2 py-0.5 text-[11px] text-gray-700 sm:text-xs">
                    {s}
                  </span>
                ))}
                {(plumber.services ?? []).length > 2 && (
                  <span className="text-xs text-gray-400">+{(plumber.services ?? []).length - 2}</span>
                )}
              </div>

              <CardExtras plumber={plumber} compact />

              {/* Bottom row: media, emergency, team size */}
              <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-gray-500 sm:mt-3 sm:text-xs">
                <div className="flex min-w-0 items-center gap-2">
                  {/* Photos and videos in the slideshow: the card's own media plus the gallery (live listings). */}
                  {imageCount + videoCount > 0 && (
                      <span className="flex items-center gap-1">
                        {imageCount > 0 && <FaImage className="h-3 w-3" />}
                        {videoCount > 0 && <FaVideo className="h-3 w-3" />}
                        <span>{imageCount + videoCount}</span>
                      </span>
                    )}
                  {plumber.isEmergency && (
                    <span className="rounded-full bg-red-100 px-2 py-0.5 font-semibold text-red-600">
                      🚨 24/7
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-1">
                  <FaUsers className="h-3 w-3" />
                  <span>{plumber.teamSize ?? 0}</span>
                </div>
              </div>
            </div>
          </Link>
        );
      })}
    </div>
    </div>
  );
}

