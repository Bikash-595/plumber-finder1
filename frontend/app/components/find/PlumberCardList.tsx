

"use client";

import Image from "next/image";
import Link from "next/link";
import { Plumber } from "./types";
import { FaCheckCircle, FaClock, FaUsers, FaMapMarkerAlt, FaImages, FaVideo, FaTag, FaLocationArrow } from "react-icons/fa";
import StarRating from "@/components/ui/StarRating";
import { plumberHref } from "@/components/find/companyListing";
import { distanceLabel } from "./distance";
import { useUserLocation } from "./useUserLocation";
import CardExtras from "./CardExtras";
import PremiumBadge, { premiumCardClass } from "@/components/premium/PremiumBadge";

interface Props {
  plumbers: Plumber[];
}

export default function PlumberCardList({ plumbers }: Props) {
  const { location: userLocation } = useUserLocation();
  return (
    <div className="space-y-4">
      {plumbers.map((plumber) => {
        const distance = distanceLabel(plumber, userLocation);
        return (
        <Link
          key={plumber.id}
          href={plumberHref(plumber)}
          className={`block rounded-2xl border bg-white p-5 transition hover:shadow-md ${premiumCardClass(plumber.premiumTier)}`}
        >
          <div className="flex flex-col sm:flex-row gap-5">
            {/* Company Logo */}
            <div className="relative h-24 w-24 rounded-full overflow-hidden flex-shrink-0">
              <Image
                src={plumber.logo}
                alt={plumber.companyName}
                fill
                sizes="96px"
                className="object-cover"
              />
            </div>

            {/* Main Info */}
            <div className="flex-1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="text-lg font-bold text-gray-900">{plumber.companyName}</h3>
                    {plumber.isVerified && <FaCheckCircle className="h-4 w-4 text-[#FFD60A]" />}
                    <PremiumBadge tier={plumber.premiumTier} />
                    {plumber.discount && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-green-100 px-2 py-0.5 text-xs font-semibold text-green-700">
                        <FaTag className="h-2 w-2" /> {plumber.discount}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-3 mt-1 flex-wrap">
                    {/* ⭐ Improved rating display with stars */}
                    <div className="flex items-center gap-1">
                      <StarRating rating={plumber.rating} size={14} />
                      <span className="text-sm font-medium text-gray-800">{plumber.rating}</span>
                    </div>
                    <span className="text-xs text-gray-500">({plumber.reviewCount} reviews)</span>
                    <span className="text-gray-300">•</span>
                    <span className="flex items-center gap-1 text-sm text-gray-600">
                      <FaMapMarkerAlt className="h-3 w-3" />
                      {plumber.location?.split(",")[0] || plumber.city}
                    </span>
                    {distance && (
                      <span className="flex items-center gap-1 text-xs font-semibold text-gray-600">
                        <FaLocationArrow className="h-3 w-3" />
                        {distance}
                      </span>
                    )}
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-xl font-bold text-[#FFD60A]">{plumber.priceRange}</div>
                  <div className="text-sm text-gray-500 flex items-center gap-1 justify-end">
                    <FaClock className="h-3 w-3" />
                    {plumber.responseTime}
                  </div>
                </div>
              </div>

              <p className="mt-2 text-sm text-gray-600 line-clamp-2">{plumber.description}</p>

              {/* Services Tags */}
              <div className="mt-3 flex flex-wrap gap-2">
                {plumber.services.slice(0, 3).map((s) => (
                  <span key={s} className="rounded-full bg-gray-100 px-3 py-1 text-xs text-gray-700">
                    {s}
                  </span>
                ))}
                {plumber.services.length > 3 && (
                  <span className="text-xs text-gray-400">+{plumber.services.length - 3}</span>
                )}
              </div>

              <CardExtras plumber={plumber} />

              {/* Bottom Row: Team Size, Emergency Badge, Media Preview */}
              <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-gray-500">
                <div className="flex items-center gap-1">
                  <FaUsers className="h-3 w-3" />
                  <span>{plumber.providerType === "freelancer" ? "Independent" : `${plumber.teamSize} plumbers`}</span>
                </div>
                {plumber.isEmergency && (
                  <span className="rounded-full bg-red-100 px-2 py-0.5 text-xs font-semibold text-red-600">
                    🚨 24/7 Emergency
                  </span>
                )}
                {/* Media badge with counts */}
                {plumber.media && (plumber.media.images.length > 0 || plumber.media.videos.length > 0) && (
                  <span className="flex items-center gap-1 rounded-full bg-blue-100 px-2 py-0.5 text-blue-700">
                    {plumber.media.images.length > 0 && <FaImages className="h-3 w-3" />}
                    {plumber.media.videos.length > 0 && <FaVideo className="h-3 w-3" />}
                    {plumber.media.images.length + plumber.media.videos.length}
                  </span>
                )}
              </div>
            </div>

            {/* Optional: Small thumbnail preview of first image (if available) */}
            {plumber.media?.images?.[0] && (
              <div className="hidden sm:block relative h-24 w-24 rounded-lg overflow-hidden flex-shrink-0">
                <Image
                  src={plumber.media.images[0]}
                  alt="Preview"
                  fill
                  sizes="96px"
                  className="object-cover"
                />
              </div>
            )}
          </div>
        </Link>
        );
      })}
    </div>
  );
}
