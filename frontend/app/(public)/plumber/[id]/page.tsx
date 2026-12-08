

"use client";

export const dynamic = "force-dynamic";

import { use, useEffect } from "react";
import { notFound, usePathname, useRouter } from "next/navigation";
import { usePlumber } from "@/components/plumber/usePlumber";
import { plumberHref } from "@/components/find/companyListing";
import ProfileHours from "@/components/plumber/ProfileHours";
import ProfileAbout from "@/components/plumber/ProfileAbout";
import ProfileHeader from "@/components/plumber/ProfileHeader";
import ProfileStats from "@/components/plumber/ProfileStats";
import ProfileServices from "@/components/plumber/ProfileServices";
// import ProfileAdditionalInfo from "@/components/plumber/ProfileAdditionalInfo";
import BookingPanel from "@/components/plumber/booking-panel/BookingPanel";
// import ProfileSeoCard from "@/components/plumber/profile-seo/ProfileSeoCard";
import ProfilePreviousProjects from "@/components/plumber/ProfilePreviousProjects";
import DiscountCard from "@/components/plumber/DiscountCard";
import ProfileFaq from "@/components/plumber/ProfileFaq";
import ProfileTeam from "@/components/plumber/ProfileTeam";
import ActionsPanel from "@/components/plumber/profile-actions/ActionsPanel";
import { useTrackView } from "@/components/activity/track";
import ProfileSkeleton from "@/components/loading/ProfileSkeleton";
import LazySection from "@/components/loading/LazySection";
import dynamicImport from "next/dynamic";

// Below-the-fold sections load as separate code, so the top of the profile is ready sooner. The gallery and the map
// (the heaviest: photos, videos, an embedded map) also wait until they are scrolled near; the reviews and articles
// are still rendered on the server so search engines read them.
const MediaGallery = dynamicImport(() => import("@/components/plumber/MediaGallery"));
const ProfileMap = dynamicImport(() => import("@/components/plumber/ProfileMap"));
const ProfileBlogSection = dynamicImport(() => import("@/components/plumber/ProfileBlogSection"));
const ProfileReviews = dynamicImport(() => import("@/components/plumber/ProfileReviews"));

const RECENT_DEALS_KEY = "plumberfinder_recent_deals";

export default function PlumberProfilePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  // Built-in demo plumber, or a company published through the dashboard (full profile from the backend).
  // undefined = still loading, null = not found.
  const plumber = usePlumber(id);
  const pathname = usePathname();
  const router = useRouter();
  // A profile visit (admins see visits per plumber); counted once per person per 30 minutes.
  useTrackView(plumber ? { providerType: plumber.providerType ?? "company", providerId: plumber.id, providerName: plumber.companyName, event: "profile_view" } : null);

  // One URL per company: /plumber/<id> and old slugs (from before a rename) go to /company/<current slug>.
  useEffect(() => {
    if (!plumber || plumber.providerType !== "company") return;
    const canonical = plumberHref(plumber);
    // Keep ?query and #anchor (e.g. a review-request link: ?review=<booking>#reviews).
    if (canonical !== pathname) router.replace(`${canonical}${window.location.search}${window.location.hash}`);
  }, [plumber, pathname, router]);

  useEffect(() => {
    if (!plumber) return;
    if (typeof window === "undefined") return;

    const nextEntry = {
      id: plumber.id,
      companyName: plumber.companyName,
      title: plumber.discount || plumber.specializations[0] || "Limited time offer",
      location: plumber.location,
      discount: plumber.discount,
      promoCode: plumber.promoCode,
      image: plumber.media?.images?.[0] || plumber.logo || "/Plumber.png",
      rating: plumber.rating,
      priceRange: plumber.priceRange,
    };

    try {
      const stored = window.localStorage.getItem(RECENT_DEALS_KEY);
      const parsed = stored ? (JSON.parse(stored) as Array<typeof nextEntry>) : [];
      const deduped = [nextEntry, ...parsed.filter((item) => item.id !== nextEntry.id)].slice(0, 6);
      window.localStorage.setItem(RECENT_DEALS_KEY, JSON.stringify(deduped));
    } catch {
      window.localStorage.setItem(RECENT_DEALS_KEY, JSON.stringify([nextEntry]));
    }
  }, [plumber]);

  if (plumber === undefined) return <ProfileSkeleton />;
  if (!plumber) return notFound();

  return (
    <main className="min-h-screen bg-gray-50 font-sans">
      <div className="mx-auto max-w-7xl px-3 py-5 sm:px-6 sm:py-8 lg:px-8">
        <div className="grid gap-5 lg:grid-cols-[minmax(0,2fr)_minmax(18rem,1fr)] lg:gap-8">
          <div className="min-w-0 space-y-5 sm:space-y-6">
            <ProfileHeader plumber={plumber} />
            <ProfileStats plumber={plumber} />
            <ProfileAbout plumber={plumber} />
            <ProfileServices plumber={plumber} />
            <ProfileHours plumber={plumber} />
            <ProfileTeam plumber={plumber} />

            {plumber.media && (plumber.media.images.length > 0 || plumber.media.videos.length > 0) && (
              <LazySection minHeight={360} label="photos and videos"><MediaGallery images={plumber.media.images} videos={plumber.media.videos} /></LazySection>
            )}
          
            {/* <ProfileAdditionalInfo plumber={plumber} /> */}

            {plumber.projects && plumber.projects.length > 0 && <ProfilePreviousProjects plumber={plumber} />}
            <ProfileFaq plumber={plumber} />
            
            <LazySection minHeight={300} label="service area map"><ProfileMap plumber={plumber} /></LazySection>

            <ProfileBlogSection plumber={plumber} />
            <ProfileReviews plumber={plumber} />
                        
          </div>
          <aside className="min-w-0 space-y-5 sm:space-y-6">
            {/* Save / Compare / Add to cart: sidebar card on desktop; opened from the bottom bar on phones. */}
            <ActionsPanel plumber={plumber} />
            <DiscountCard plumber={plumber} />
            {/* Sidebar card on desktop; a "Book now" bar and slide-up sheet on phones. */}
            <BookingPanel plumber={plumber} />
            {/* The provider's own about text, popular searches and areas (SEO & keywords). */}
            {/* <ProfileSeoCard plumber={plumber} /> */}
          </aside>
        </div>
      </div>
    </main>
  );
}
