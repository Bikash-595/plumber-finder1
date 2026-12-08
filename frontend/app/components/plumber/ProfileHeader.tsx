"use client";

import Image from "next/image";
import { useState } from "react";
import type { IconType } from "react-icons";
import {
  FaCalendarCheck,
  FaCheck,
  FaCheckCircle,
  FaClock,
  FaEnvelope,
  FaFacebook,
  FaGlobe,
  FaInstagram,
  FaLinkedin,
  FaMapMarkerAlt,
  FaPhoneAlt,
  FaShareAlt,
  FaStar,
  FaTiktok,
  FaUsers,
  FaUserTie,
  FaYoutube,
} from "react-icons/fa";
import { FaXTwitter } from "react-icons/fa6";
import type { Plumber } from "@/components/find/types";
import { openNowLabel } from "@/components/find/companyListing";
import CoverSlideshow from "./CoverSlideshow";
import { trackActivity, type ActivityEvent } from "@/components/activity/track";
import PremiumBadge from "@/components/premium/PremiumBadge";

const socialIcons: {
  key: keyof NonNullable<Plumber["socialLinks"]>;
  label: string;
  Icon: IconType;
}[] = [
  { key: "facebook", label: "Facebook", Icon: FaFacebook },
  { key: "instagram", label: "Instagram", Icon: FaInstagram },
  { key: "twitter", label: "X (Twitter)", Icon: FaXTwitter },
  { key: "linkedin", label: "LinkedIn", Icon: FaLinkedin },
  { key: "youtube", label: "YouTube", Icon: FaYoutube },
  { key: "tiktok", label: "TikTok", Icon: FaTiktok },
];
// Round 44px icon buttons (a comfortable tap size) for calling, emailing, the website and social profiles.
const iconButton =
  "inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0b1f3b] focus-visible:ring-offset-2 active:scale-95";

/**
 * Profile header: cover banner, logo, name and badges, rating/location/open-now, short description,
 * key facts, and contact and social icons. Stacks on phones, sits side by side from tablets up.
 */
export default function ProfileHeader({ plumber }: { plumber: Plumber }) {
  const [expanded, setExpanded] = useState(false);
  const [copied, setCopied] = useState(false);
  const isFreelancer = plumber.providerType === "freelancer";
  // Cover photos for the banner slideshow; sample plumbers use their first gallery photos.
  const covers = plumber.coverImages?.length
    ? plumber.coverImages
    : plumber.coverImage
      ? [plumber.coverImage]
      : (plumber.media?.images ?? []).slice(0, 4);
  const status = openNowLabel(plumber.openingHours?.weekly);
  const socials = socialIcons.filter(({ key }) => plumber.socialLinks?.[key]);
  const contacts: {
    key: string;
    label: string;
    href: string;
    Icon: IconType;
    external?: boolean;
    event: ActivityEvent;
    primary?: boolean;
  }[] = [
    ...(plumber.phone
      ? [
          {
            key: "call",
            label: `Call ${plumber.phone}`,
            href: `tel:${plumber.phone.replace(/[^\d+]/g, "")}`,
            Icon: FaPhoneAlt,
            event: "call_click" as const,
            primary: true,
          },
        ]
      : []),
    ...(plumber.email
      ? [
          {
            key: "email",
            label: `Email ${plumber.email}`,
            href: `mailto:${plumber.email}`,
            Icon: FaEnvelope,
            event: "email_click" as const,
          },
        ]
      : []),
    ...(plumber.website
      ? [
          {
            key: "website",
            label: "Visit website",
            href: plumber.website,
            Icon: FaGlobe,
            external: true,
            event: "website_click" as const,
          },
        ]
      : []),
  ];
  const longDescription = plumber.description.length > 180;

  // Contact and share clicks are recorded for the plumber's activity (admins see them).
  const track = (event: ActivityEvent) =>
    trackActivity({
      providerType: plumber.providerType ?? "company",
      providerId: plumber.id,
      providerName: plumber.companyName,
      event,
    });

  const share = async () => {
    track("share");
    const url = window.location.href;
    try {
      if (navigator.share)
        return await navigator.share({ title: plumber.companyName, url });
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Share sheet closed or clipboard blocked: nothing to do.
    }
  };

  return (
    <header className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
      {/* Cover banner */}
      <div className="relative h-32 bg-gradient-to-br from-[#0b1f3b] via-[#17345a] to-[#0b1f3b] sm:h-44 lg:h-52">
        <CoverSlideshow images={covers} name={plumber.companyName} />
        <div
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/55 via-black/10 to-black/20"
          aria-hidden
        />
        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5 sm:left-5 sm:top-4">
          <PremiumBadge tier={plumber.premiumTier} size="md" />
          {plumber.isVerified && (
            <span className="inline-flex items-center gap-1 rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-bold text-[#0b1f3b] shadow sm:text-xs">
              <FaCheckCircle className="text-emerald-600" aria-hidden />{" "}
              Verified
            </span>
          )}
          {plumber.isEmergency && (
            <span className="inline-flex items-center gap-1 rounded-full bg-red-600 px-2.5 py-1 text-[11px] font-bold text-white shadow sm:text-xs">
              24/7 Emergency
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={share}
          aria-label="Share this profile"
          className="absolute right-3 top-3 inline-flex h-9 items-center gap-1.5 rounded-full bg-white/95 px-3 text-xs font-bold text-[#0b1f3b] shadow transition hover:bg-[#FFD60A] sm:right-5 sm:top-4"
        >
          {copied ? <FaCheck aria-hidden /> : <FaShareAlt aria-hidden />}{" "}
          <span className="hidden sm:inline">
            {copied ? "Link copied" : "Share"}
          </span>
        </button>
      </div>

      <div className="px-4 pb-5 sm:px-6 sm:pb-6">
        {/* Logo + name */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:gap-5">
          <div className="relative -mt-12 h-24 w-24 shrink-0 overflow-hidden rounded-2xl border-4 border-white bg-white shadow-md sm:-mt-16 sm:h-32 sm:w-32">
            <Image
              src={plumber.logo}
              alt={`${plumber.companyName} logo`}
              fill
              sizes="(max-width: 640px) 96px, 128px"
              className="object-cover"
            />
          </div>
          <div className="min-w-0 flex-1 sm:pb-1">
            {/* <p className="text-[11px] font-bold uppercase tracking-wider text-[#f7672c] sm:text-xs">{isFreelancer ? "Independent plumber" : "Plumbing company"}</p> */}
            <h1 className="mt-0.5 break-words text-2xl font-extrabold leading-tight text-gray-900 sm:text-3xl">
              {plumber.companyName}
              {plumber.isVerified && (
                <FaCheckCircle
                  className="ml-2 inline-block h-5 w-5 -translate-y-0.5 align-middle text-[#FFD60A]"
                  aria-label="Verified"
                />
              )}
            </h1>
            {plumber.tagline && (
              <p className="mt-1 text-sm font-semibold text-[#0b1f3b] sm:text-base">
                {plumber.tagline}
              </p>
            )}
          </div>
        </div>

        {/* Rating, location, open now, experience */}
        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-gray-600">
          <a
            href="#reviews"
            className="inline-flex items-center gap-1.5 hover:underline"
          >
            <span className="inline-flex" aria-hidden>
              {[1, 2, 3, 4, 5].map((n) => (
                <FaStar
                  key={n}
                  className={`h-3.5 w-3.5 ${n <= Math.round(plumber.rating) ? "text-[#FFD60A]" : "text-gray-200"}`}
                />
              ))}
            </span>
            {plumber.reviewCount > 0 ? (
              <>
                <span className="font-bold text-gray-900">
                  {plumber.rating.toFixed(1)}
                </span>
                <span className="text-gray-500">
                  ({plumber.reviewCount} review
                  {plumber.reviewCount === 1 ? "" : "s"})
                </span>
              </>
            ) : (
              <span className="text-gray-500">No reviews yet</span>
            )}
          </a>
          {plumber.location && (
            <span className="inline-flex min-w-0 items-center gap-1.5">
              <FaMapMarkerAlt
                className="h-3.5 w-3.5 shrink-0 text-[#f7672c]"
                aria-hidden
              />
              <span className="break-words">{plumber.location}</span>
            </span>
          )}

          {status && (
            <a
              href="#hours"
              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-bold ${status === "Open now" ? "bg-emerald-50 text-emerald-700" : "bg-gray-100 text-gray-600"}`}
            >
              <FaClock className="h-3 w-3" aria-hidden /> {status}
            </a>
          )}
          {/* {plumber.yearsInBusiness > 0 && (
            <span className="inline-flex items-center gap-1.5">
              <FaCalendarCheck
                className="h-3.5 w-3.5 text-gray-400"
                aria-hidden
              />
              {plumber.yearsInBusiness}+ years
            </span>
          )} */}
        </div>

        {/* Description */}
        {plumber.description && (
          <div className="mt-4 max-w-3xl">
            <p
              className={`text-sm leading-relaxed text-gray-600 sm:text-[15px] ${expanded ? "" : "line-clamp-3"}`}
            >
              {plumber.description}
            </p>
            {longDescription && (
              <button
                type="button"
                onClick={() => setExpanded((open) => !open)}
                className="mt-1 text-sm font-semibold text-[#0b1f3b] hover:underline"
              >
                {expanded ? "Show less" : "Read more"}
              </button>
            )}
          </div>
        )}

        {/* Key facts */}
        <div className="mt-4 flex flex-wrap gap-2 text-xs sm:text-sm">
          {plumber.ownerName && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-gray-100 px-3 py-1 text-gray-700">
              <FaUserTie className="text-gray-500" aria-hidden /> Owner:{" "}
              <span className="font-semibold text-gray-900">
                {plumber.ownerName}
              </span>
            </span>
          )}
          {!isFreelancer && plumber.teamSize > 0 && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-gray-100 px-3 py-1 text-gray-700">
              <FaUsers className="text-gray-500" aria-hidden />
              <span className="font-semibold text-gray-900">
                {plumber.teamSize}
              </span>{" "}
              plumbers
            </span>
          )}
          {plumber.responseTime && !/^contact/i.test(plumber.responseTime) && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-gray-100 px-3 py-1 text-gray-700">
              <FaClock className="text-gray-500" aria-hidden /> Responds{" "}
              {plumber.responseTime.toLowerCase().startsWith("within")
                ? ""
                : "in "}
              <span className="font-semibold text-gray-900">
                {plumber.responseTime}
              </span>
            </span>
          )}
        </div>
        {/* Contact and social links: icons only (named for screen readers, with a tooltip on hover). Booking lives
            in the sidebar on desktop and the bottom bar on phones. */}
        {(contacts.length > 0 || socials.length > 0) && (
          <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-gray-100 pt-5 sm:gap-2.5">
            {contacts.map(
              ({ key, label, href, Icon, external, event, primary }) => (
                <a
                  key={key}
                  href={href}
                  onClick={() => track(event)}
                  title={label}
                  aria-label={label}
                  {...(external
                    ? { target: "_blank", rel: "noopener noreferrer" }
                    : {})}
                  className={`${iconButton} ${primary ? "bg-white ring-2 ring-inset ring-[#FFD60A] text-black shadow-sm hover:bg-[#FFD60A]" : "border border-gray-200 bg-white text-[#0b1f3b] hover:border-[#0b1f3b] hover:bg-[#0b1f3b] hover:text-white"}`}
                >
                  <Icon className="h-[18px] w-[18px]" aria-hidden />
                </a>
              ),
            )}
            {contacts.length > 0 && socials.length > 0 && (
              <span className="mx-1 h-7 w-px bg-gray-200" aria-hidden />
            )}
            {socials.map(({ key, label, Icon }) => (
              <a
                key={key}
                href={plumber.socialLinks![key]}
                target="_blank"
                rel="noopener noreferrer"
                title={label}
                aria-label={label}
                className={`${iconButton} border border-gray-200 bg-white text-gray-700 hover:border-[#0b1f3b] hover:bg-[#0b1f3b] hover:text-white`}
              >
                <Icon className="h-4 w-4" aria-hidden />
              </a>
            ))}
          </div>
        )}
      </div>
    </header>
  );
}
