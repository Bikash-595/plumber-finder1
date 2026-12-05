import { Freelancer } from "../../../auth/freelancer/models/Freelancer.js";
import { withViews } from "../../../blogs/engagement/views.js";
import { cardOffer, publicOffer } from "../../../shared/profileSections/specialOffersSection.js";
import { currentOffers, publishedBlogs, visibleProjects } from "../../../shared/profileSections/publicFilters.js";
import { firstPoint, galleryCounts, publishedBlogCounts } from "../../../shared/profileSections/cardExtras.js";
import { FreelancerBlog } from "../../blogs/models/FreelancerBlog.js";
import { FreelancerBookingSettings } from "../../booking/models/FreelancerBookingSettings.js";
import { FreelancerFaq } from "../../faqs/models/FreelancerFaq.js";
import { FreelancerGalleryItem } from "../../gallery/models/FreelancerGalleryItem.js";
import { FreelancerHeaderProfile } from "../../header-profile/models/FreelancerHeaderProfile.js";
import { FreelancerOpeningHours } from "../../opening-hours/models/FreelancerOpeningHours.js";
import { FreelancerOverview } from "../../overview/models/FreelancerOverview.js";
import { FreelancerProject } from "../../previous-projects/models/FreelancerProject.js";
import { latestReviews, ratingsByAccount } from "../../../reviews/services/stats.js";
import { FreelancerServiceArea } from "../../service-areas/models/FreelancerServiceArea.js";
import { FreelancerServiceOffering } from "../../services/models/FreelancerServiceOffering.js";
import { SERVICE_LIST_SELECT } from "../../../shared/profileSections/servicesSection.js";
import { FreelancerSpecialOffer } from "../../special-offers/models/FreelancerSpecialOffer.js";
import { FreelancerSocialLinks } from "../../social-links/models/FreelancerSocialLinks.js";
import { publicHours } from "../../../shared/profileSections/openingHoursSection.js";
import { FreelancerContact } from "../../contact/models/FreelancerContact.js";
import { FreelancerLocation } from "../../location/models/FreelancerLocation.js";
import { FreelancerSeo } from "../../seo/models/FreelancerSeo.js";
import { publicSeo } from "../../../shared/profileSections/seoSection.js";
import { findWithMediaMarkers, withMediaUrls } from "../../../media/mediaUrls.js";

const hidden = "-freelancer -__v";
const byPosition = { position: 1, createdAt: 1 };
const byOwner = (docs) => new Map(docs.map((doc) => [String(doc.freelancer ?? doc._id), doc]));

/**
 * Card details for the directory (rating, experience, offer, hours, ...) for many freelancer
 * listings at once — one query per collection, not per freelancer.
 */
export async function cardSummaries(listings) {
  const freelancers = listings.map((listing) => listing.freelancer);
  const match = { freelancer: { $in: freelancers } };
  const [ratings, headers, overviews, offers, hours, emergencyServices, accounts, serviceAreas, blogCounts, mediaCounts, locations] = await Promise.all([
    // PlumberFinder rating: published customer reviews only (Google ratings are shown separately).
    ratingsByAccount("freelancer", freelancers),
    FreelancerHeaderProfile.find(match).select("freelancer licenseNumber insurance bio").lean(),
    FreelancerOverview.find(match).select("freelancer bio specialties certifications languages responseTime jobsCompleted averageCost emergencyAvailable").lean(),
    FreelancerSpecialOffer.find({ ...match, ...currentOffers() }).sort(byPosition).select("freelancer title discount promoCode coupons").lean(),
    FreelancerOpeningHours.find(match).select("freelancer weeklyHours availability24x7").lean(),
    FreelancerServiceOffering.find({ ...match, emergency: true }).select("freelancer").lean(),
    Freelancer.find({ _id: { $in: freelancers } }).select("verificationStatus").lean(),
    FreelancerServiceArea.find(match).select("freelancer latitude longitude branchLocation").lean(),
    publishedBlogCounts(FreelancerBlog, "freelancer", freelancers),
    galleryCounts(FreelancerGalleryItem, "freelancer", freelancers),
    FreelancerLocation.find(match).select("freelancer headquarters latitude longitude").lean(),
  ]);
  const areasByOwner = byOwner(serviceAreas);
  const locationsByOwner = byOwner(locations);
  const maps = { ratings, headers: byOwner(headers), overviews: byOwner(overviews), hours: byOwner(hours), accounts: byOwner(accounts) };
  const offerByOwner = new Map();
  // Every current offer per owner (in display order), summed up for the card.
  for (const offer of offers) offerByOwner.set(String(offer.freelancer), [...(offerByOwner.get(String(offer.freelancer)) ?? []), offer]);
  const emergency = new Set(emergencyServices.map((item) => String(item.freelancer)));

  return new Map(listings.map((listing) => {
    const key = String(listing.freelancer);
    const rating = maps.ratings.get(key);
    const header = maps.headers.get(key) ?? {};
    const overview = maps.overviews.get(key) ?? {};
    const week = maps.hours.get(key) ?? {};
    const offer = cardOffer(offerByOwner.get(key) ?? []);
    const area = areasByOwner.get(key) ?? {};
    const place = locationsByOwner.get(key) ?? {};
    return [key, {
      // The Service Areas pin wins; freelancers who only set their map location use that.
      coordinates: firstPoint({ lat: area.latitude, lng: area.longitude }, { lat: place.latitude, lng: place.longitude }),
      baseLocation: area.branchLocation || place.headquarters || undefined,
      blogCount: blogCounts.get(key) ?? 0,
      galleryCounts: mediaCounts.get(key) ?? { images: 0, videos: 0 },
      rating: rating?.rating ?? 0,
      reviewCount: rating?.reviewCount ?? 0,
      verified: maps.accounts.get(key)?.verificationStatus === "verified",
      licenseNumber: header.licenseNumber,
      insurance: header.insurance,
      headerBio: header.bio,
      bio: overview.bio,
      specialties: overview.specialties ?? [],
      certifications: overview.certifications,
      languages: overview.languages ?? [],
      responseTime: overview.responseTime,
      jobsCompleted: overview.jobsCompleted,
      averageCost: overview.averageCost,
      offer,
      isEmergency: Boolean(overview.emergencyAvailable || week.availability24x7 || emergency.has(key)),
      weeklyHours: week.weeklyHours ?? [],
    }];
  }));
}

/** Area services that no longer exist in the Services section are dropped (renamed or deleted services). */
function withCurrentServices(serviceArea, services) {
  if (!serviceArea?.areaDetails) return serviceArea ?? null;
  const names = new Set(services.map((service) => service.name.toLowerCase()));
  return { ...serviceArea, areaDetails: serviceArea.areaDetails.map((area) => ({ ...area, services: (area.services ?? []).filter((name) => names.has(name.toLowerCase())) })) };
}

/** Everything shown on a freelancer's public profile page, for one published listing. */
export async function fullProfile(listing) {
  const freelancer = listing.freelancer;
  const [summaries, services, gallery, projects, reviews, faqs, blogs, offers, booking, serviceArea, hours, socialLinks, contact, seo] = await Promise.all([
    cardSummaries([listing]),
    // Uploads arrive as short markers (not whole data URLs) and become /media/... links below.
    findWithMediaMarkers(FreelancerServiceOffering, { freelancer }, { sort: byPosition, select: `${hidden} ${SERVICE_LIST_SELECT}`, fields: ["image"] }),
    findWithMediaMarkers(FreelancerGalleryItem, { freelancer }, { sort: byPosition, select: hidden, fields: ["media"] }),
    findWithMediaMarkers(FreelancerProject, { freelancer, ...visibleProjects() }, { sort: byPosition, select: hidden, fields: ["beforeImage", "afterImage"] }),
    latestReviews("freelancer", listing._id),
    FreelancerFaq.find({ freelancer }).sort(byPosition).select(hidden).lean(),
    findWithMediaMarkers(FreelancerBlog, { freelancer, ...publishedBlogs() }, { sort: { publishDate: -1 }, select: hidden, fields: ["coverImage"] }),
    findWithMediaMarkers(FreelancerSpecialOffer, { freelancer, ...currentOffers() }, { sort: byPosition, select: hidden, fields: ["image"] }),
    FreelancerBookingSettings.findOne({ freelancer }).select(hidden).lean(),
    FreelancerServiceArea.findOne({ freelancer }).select(hidden).lean(),
    FreelancerOpeningHours.findOne({ freelancer }).select(hidden).lean(),
    FreelancerSocialLinks.findOne({ freelancer }).select(`${hidden} -_id -createdAt -updatedAt`).lean(),
    FreelancerContact.findOne({ freelancer }).select("secondaryPhone whatsapp emergencyHotline email website").lean(),
    FreelancerSeo.findOne({ freelancer }).lean(),
  ]);
  const { freelancer: _owner, __v, ...ownListing } = listing;
  // Uploaded pictures become /media/... links (media/mediaUrls.js), so the page loads them separately and cached.
  const publicListing = withMediaUrls("freelancer-listing", ownListing, ["photo", "coverImage", "coverImages"]);
  const media = (kind, fields) => (doc) => withMediaUrls(kind, doc, fields);
  return {
    ...publicListing,
    ...summaries.get(String(freelancer)),
    services: services.length ? services.map(media("freelancer-service", ["image", "images"])) : (listing.services ?? []).map((name) => ({ name })),
    gallery: gallery.map(media("freelancer-gallery", ["media"])), projects: projects.map(media("freelancer-project", ["beforeImage", "afterImage"])), reviews, faqs,
    blogs: await withViews(blogs.map(media("freelancer-blog", ["coverImage"])), "freelancer"), offers: offers.map(media("freelancer-offer", ["image"])).map(publicOffer),
    booking: booking ?? null,
    serviceArea: withCurrentServices(serviceArea, services),
    socialLinks: socialLinks ?? {},
    hours: publicHours(hours) ?? { weeklyHours: [] },
    // Extra ways to reach the freelancer (Contact Information section); the main phone is on the listing.
    contact: contact ? Object.fromEntries(Object.entries(contact).filter(([key, value]) => key !== "_id" && value)) : {},
    seo: publicSeo(seo),
  };
}
