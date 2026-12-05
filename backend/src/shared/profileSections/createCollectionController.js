import mongoose from "mongoose";
import { findWithMediaMarkers } from "../../media/mediaUrls.js";
/**
 * Controller for profile sections that hold a list of items per owner (a company or a freelancer).
 * Every query is scoped to the signed-in owner, so nobody can read or change another owner's items.
 *  - ownerField: the model field holding the owner id ("company" or "freelancer"); it is also
 *    passed to hooks by name, e.g. { company } or { freelancer }.
 *  - resolvePublishedOwner(listingId): maps a public listing id to the owner id, or null.
 * Hooks:
 *  - beforeWrite(values, ctx & { id }) may add derived fields (slug, media kind, ...).
 *  - afterChange(ctx) runs after create/update/delete (e.g. to sync the public listing).
 *  - publicFilter() returns extra conditions for the public endpoint (e.g. only published blogs).
 *  - listSelect leaves heavy fields out of lists (e.g. "-images -overview"); getOne / getPublicOne return everything.
 *  - publicView(item) shapes each item the public endpoints return (e.g. uploaded pictures → /media/... links).
 *  - publicMedia { fields, listFields } names the upload fields publicView links: public endpoints then read them as
 *    short markers inside MongoDB (media/mediaUrls.js) instead of downloading every picture and clip.
 */
export function createCollectionController({ Model, config, ownerField, resolvePublishedOwner, beforeWrite, afterChange, publicFilter, listSelect = "", publicView, publicMedia }) {
  const notFound = (res) => res.status(404).json({ message: `${config.label} not found.` });
  const sort = { position: 1, createdAt: 1 };
  const context = (ownerId) => ({ owner: ownerId, [ownerField]: ownerId });
  const toPublic = (item) => (publicView ? publicView(item.toJSON()) : item);

  return {
    list: async (req, res, next) => {
      try {
        res.json({ data: await Model.find({ [ownerField]: req.auth.sub }).sort(sort).select(listSelect) });
      } catch (error) { next(error); }
    },

    create: async (req, res, next) => {
      try {
        const ownerId = req.auth.sub;
        const count = await Model.countDocuments({ [ownerField]: ownerId });
        if (count >= config.maxItems) {
          return res.status(409).json({ message: `You can add up to ${config.maxItems} ${config.labelPlural}.` });
        }
        const values = { ...req.validated };
        await beforeWrite?.(values, context(ownerId));
        const doc = await Model.create({ ...values, [ownerField]: ownerId, position: count });
        await afterChange?.(context(ownerId));
        res.status(201).json({ message: `${config.label} added.`, data: doc });
      } catch (error) { next(error); }
    },

    getOne: async (req, res, next) => {
      try {
        const doc = await Model.findOne({ _id: req.params.id, [ownerField]: req.auth.sub });
        if (!doc) return notFound(res);
        res.json({ data: doc });
      } catch (error) { next(error); }
    },

    update: async (req, res, next) => {
      try {
        const ownerId = req.auth.sub;
        const scope = { _id: req.params.id, [ownerField]: ownerId };
        const values = { ...req.validated };
        if (config.validate) {
          // Cross-field rules (e.g. offer end date after start date) must hold for the merged record,
          // not just for the fields sent in this partial update.
          const existing = await Model.findOne(scope).lean();
          if (!existing) return notFound(res);
          const errors = config.validate({ ...existing, ...values }) ?? {};
          if (Object.keys(errors).length) return res.status(400).json({ message: `Please check the ${config.label} details.`, errors });
        }
        await beforeWrite?.(values, { ...context(ownerId), id: req.params.id });
        const doc = await Model.findOneAndUpdate(scope, { $set: values }, { new: true, runValidators: true });
        if (!doc) return notFound(res);
        await afterChange?.(context(ownerId));
        res.json({ message: `${config.label} updated.`, data: doc });
      } catch (error) { next(error); }
    },

    remove: async (req, res, next) => {
      try {
        const ownerId = req.auth.sub;
        const doc = await Model.findOneAndDelete({ _id: req.params.id, [ownerField]: ownerId });
        if (!doc) return notFound(res);
        await afterChange?.(context(ownerId));
        res.json({ message: `${config.label} deleted.`, data: { _id: doc._id } });
      } catch (error) { next(error); }
    },

    listPublic: async (req, res, next) => {
      try {
        const ownerId = await resolvePublishedOwner(req.params.listingId);
        if (!ownerId) return res.status(404).json({ message: "Listing not found." });
        const filter = { [ownerField]: ownerId, ...(publicFilter?.() ?? {}) };
        const select = `-${ownerField} -__v ${listSelect}`.trim();
        if (publicMedia && publicView) {
          const items = await findWithMediaMarkers(Model, filter, { sort, select, ...publicMedia });
          return res.json({ data: items.map((item) => publicView(item)) });
        }
        const items = await Model.find(filter).sort(sort).select(select);
        res.json({ data: items.map(toPublic) });
      } catch (error) { next(error); }
    },

    // GET /public/:listingId/:id — one item with every field (e.g. a service's own page).
    getPublicOne: async (req, res, next) => {
      try {
        const ownerId = await resolvePublishedOwner(req.params.listingId);
        if (!ownerId) return res.status(404).json({ message: "Listing not found." });
        const filter = { _id: req.params.id, [ownerField]: ownerId, ...(publicFilter?.() ?? {}) };
        if (publicMedia && publicView) {
          if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: "Invalid resource id." });
          const found = await findWithMediaMarkers(Model, filter, { one: true, select: `-${ownerField} -__v`, ...publicMedia });
          return found ? res.json({ data: publicView(found) }) : notFound(res);
        }
        const item = await Model.findOne(filter).select(`-${ownerField} -__v`);
        if (!item) return notFound(res);
        res.json({ data: toPublic(item) });
      } catch (error) { next(error); }
    },
  };
}
