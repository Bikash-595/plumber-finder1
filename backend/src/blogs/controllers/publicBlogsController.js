import { CompanyBlog } from "../../company/blogs/models/CompanyBlog.js";
import { CompanyListing } from "../../company/listing/models/CompanyListing.js";
import { FreelancerBlog } from "../../freelancer/blogs/models/FreelancerBlog.js";
import { FreelancerListing } from "../../freelancer/listing/models/FreelancerListing.js";
import { PlatformBlog } from "../models/PlatformBlog.js";
import { withViews } from "../engagement/views.js";
import { publishedBlogs } from "../../shared/profileSections/publicFilters.js";
import { mediaMarkers, withMediaUrls } from "../../media/mediaUrls.js";
import { cachedDirectory } from "../../shared/business/directoryCache.js";

const MAX_POSTS = 200;
const readTime = (content = "") => Math.max(1, Math.round(content.split(/\s+/).filter(Boolean).length / 200));
const minutesFor = (words = 0) => Math.max(1, Math.round(words / 200));

/**
 * Feed cards for posts matching `filter`, newest first. The database does the heavy part: the article text is
 * reduced to its word count (for the read time) and an uploaded cover photo to a few-byte marker that becomes a
 * /media link — so a feed of 200 posts is a few kilobytes instead of megabytes of text and pictures.
 */
async function feedPosts(Model, filter, fields, kind) {
  const docs = await Model.aggregate([
    { $match: filter },
    { $sort: { publishDate: -1 } },
    { $limit: MAX_POSTS },
    { $project: { ...Object.fromEntries(fields.map((field) => [field, 1])), updatedAt: 1, words: { $size: { $split: [{ $trim: { input: { $ifNull: ["$content", ""] } } }, " "] } } } },
    mediaMarkers(["coverImage"]),
  ]);
  return docs.map(({ words, updatedAt, ...doc }) => ({ ...withMediaUrls(kind, { ...doc, updatedAt }, ["coverImage"]), readTime: minutesFor(words) }));
}

/** Published posts of published owners, newest first, without the full article text. */
async function postsFor(BlogModel, ListingModel, ownerField, type) {
  const listings = await ListingModel.find({ isPublished: true }).select(`${ownerField} slug companyName displayName rating`).lean();
  const byOwner = new Map(listings.map((listing) => [String(listing[ownerField]), listing]));
  const posts = await feedPosts(BlogModel, { [ownerField]: { $in: listings.map((listing) => listing[ownerField]) }, ...publishedBlogs() },
    [ownerField, "slug", "title", "category", "excerpt", "coverImage", "author", "publishDate", "tags"], `${type}-blog`);
  return (await withViews(posts, type)).map(({ [ownerField]: owner, _id, ...post }) => {
    const listing = byOwner.get(String(owner));
    return {
      ...post,
      id: String(_id),
      provider: { type, id: String(listing._id), slug: type === "company" ? listing.slug : undefined, name: listing.companyName ?? listing.displayName, rating: listing.rating ?? 0 },
    };
  });
}

// Plumber Finder's own articles appear in the feed as provider "platform" (their page is /blogs/<slug>).
const platformProvider = { type: "platform", id: "plumber-finder", name: "Plumber Finder", rating: 0 };
async function platformPosts() {
  const posts = await feedPosts(PlatformBlog, publishedBlogs(), ["slug", "title", "category", "excerpt", "coverImage", "author", "publishDate", "tags"], "platform-blog");
  return (await withViews(posts, "platform")).map(({ _id, ...post }) => ({ ...post, id: String(_id), provider: platformProvider }));
}

/** GET /api/blogs/platform/:slug — one of Plumber Finder's published articles, in full. */
export async function getPlatformBlog(req, res, next) {
  try {
    const post = await PlatformBlog.findOne({ slug: String(req.params.slug).toLowerCase(), ...publishedBlogs() }).select("-__v").lean();
    if (!post) return res.status(404).json({ message: "Article not found." });
    const [withCount] = await withViews([post], "platform");
    res.json({ data: { ...withCount, id: String(post._id), readTime: readTime(post.content), provider: platformProvider } });
  } catch (error) { next(error); }
}

async function loadFeed() {
  const [companies, freelancers, platform] = await Promise.all([
    postsFor(CompanyBlog, CompanyListing, "company", "company"),
    postsFor(FreelancerBlog, FreelancerListing, "freelancer", "freelancer"),
    platformPosts(),
  ]);
  return [...platform, ...companies, ...freelancers].sort((a, b) => new Date(b.publishDate) - new Date(a.publishDate)).slice(0, MAX_POSTS);
}

/**
 * GET /api/blogs — every published blog post from companies, freelancers, and Plumber Finder. Served from the
 * directory cache (rebuilt when a company, freelancer or admin saves something; view counts refresh within minutes).
 */
export const getPublicBlogs = cachedDirectory("blog-feed", loadFeed);
