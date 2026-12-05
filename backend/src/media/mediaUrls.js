import mongoose from "mongoose";

// Turns uploaded pictures and clips (data URLs) in public responses into short links:
// /media/<kind>/<id>/<field>[-<n>]/<version>. The link is relative to the website, which forwards /media/* to
// GET /api/media/* (frontend next.config.ts). The version changes whenever the record is saved, so browsers and
// CDNs may cache each link forever. Links (http/https), YouTube addresses and empty values are returned unchanged.

const DATA_MEDIA = /^data:(image|video)\//;

const versionOf = (doc) => (doc?.updatedAt ? new Date(doc.updatedAt).getTime().toString(36) : "0");

/** The public link for one image/video value, or the value itself when it isn't an upload. */
export function mediaUrl(kind, doc, field, value, index) {
  if (typeof value !== "string" || !DATA_MEDIA.test(value) || !doc?._id) return value;
  return `/media/${kind}/${doc._id}/${index === undefined ? field : `${field}-${index}`}/${versionOf(doc)}`;
}

// "data:image/" and "data:video/" are both 11 characters: an upload is swapped for that prefix inside MongoDB.
const MARKERS = ["data:image/", "data:video/"];
const prefixOf = (value) => ({ $substrCP: [{ $cond: [{ $eq: [{ $type: value }, "string"] }, value, ""] }, 0, 11] });
const markerFor = (value) => ({ $cond: [{ $in: [prefixOf(value), MARKERS] }, prefixOf(value), value] });

/**
 * An aggregation stage that swaps uploads for a short marker inside MongoDB, so queries don't send megabytes of
 * pictures and clips over the network only to replace them with links. withMediaUrls() turns the marker into the
 * link. `listFields` hold arrays of uploads.
 */
export function mediaMarkers(fields, listFields = []) {
  return {
    $set: Object.fromEntries([
      ...fields.map((field) => [field, markerFor(`$${field}`)]),
      ...listFields.map((field) => [field, { $cond: [{ $isArray: `$${field}` }, { $map: { input: `$${field}`, as: "item", in: markerFor("$$item") } }, `$${field}`] }]),
    ]),
  };
}

/** A copy of `doc` with every listed upload field (single values and lists) replaced by its link. */
export function withMediaUrls(kind, doc, fields) {
  if (!doc) return doc;
  const copy = { ...doc };
  for (const field of fields) {
    const value = copy[field];
    if (Array.isArray(value)) copy[field] = value.map((item, index) => mediaUrl(kind, doc, field, item, index));
    else if (value !== undefined) copy[field] = mediaUrl(kind, doc, field, value);
  }
  return copy;
}

const asObjectId = (value) => (typeof value === "string" && mongoose.isValidObjectId(value) ? new mongoose.Types.ObjectId(value) : value);
/** Aggregation does not cast like find() does: id strings in the top level of a filter become ObjectIds. */
const castFilter = (filter) => Object.fromEntries(Object.entries(filter).map(([key, value]) => [key, ["_id", "company", "freelancer", "user"].includes(key) ? asObjectId(value) : value]));

/** "-company -__v" → { company: 0, __v: 0 } (exclusions only). */
const exclusions = (select = "") => Object.fromEntries(String(select).split(/\s+/).filter((field) => field.startsWith("-")).map((field) => [field.slice(1), 0]));

/**
 * Like Model.find(filter).sort(sort).select(select).lean(), but uploads in `fields` / `listFields` arrive as
 * markers (a few bytes) instead of whole data URLs. `one: true` returns the first match or null.
 */
export async function findWithMediaMarkers(Model, filter, { sort, select, fields = [], listFields = [], one = false, skip, limit } = {}) {
  const pipeline = [{ $match: castFilter(filter) }];
  if (sort) pipeline.push({ $sort: sort });
  if (skip) pipeline.push({ $skip: skip });
  if (one) pipeline.push({ $limit: 1 });
  else if (limit) pipeline.push({ $limit: limit });
  if (fields.length || listFields.length) pipeline.push(mediaMarkers(fields, listFields));
  const hidden = exclusions(select);
  if (Object.keys(hidden).length) pipeline.push({ $project: hidden });
  const docs = await Model.aggregate(pipeline);
  return one ? docs[0] ?? null : docs;
}
