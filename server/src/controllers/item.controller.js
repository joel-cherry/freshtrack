const { Item } = require('../models/Item');
const ApiError = require('../utils/ApiError');
const { expiryRangeFor, startOfDayUTC, DAY_MS, EXPIRING_SOON_DAYS } = require('../utils/expiry');
const { SORTS } = require('../validators/item.schema');

function escapeRegex(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** Loads an item that belongs to the current user, or throws 404 (never 403, to avoid leaking ids). */
async function findOwnItem(req) {
  const item = await Item.findOne({ _id: req.valid.params.id, owner: req.user._id });
  if (!item) throw ApiError.notFound('Item not found');
  return item;
}

async function listItems(req, res) {
  const { q, category, location, freshness, status, sort, page, limit } = req.valid.query;

  const filter = { owner: req.user._id };
  filter.status = status === 'closed' ? { $in: ['consumed', 'discarded'] } : status;
  if (q) filter.name = { $regex: escapeRegex(q), $options: 'i' };
  if (category) filter.category = category;
  if (location) filter.location = location;
  if (freshness) filter.expiryDate = expiryRangeFor(freshness);

  const [items, total] = await Promise.all([
    Item.find(filter)
      .sort(SORTS[sort])
      .skip((page - 1) * limit)
      .limit(limit),
    Item.countDocuments(filter),
  ]);

  res.json({
    items,
    pagination: { page, limit, total, pages: Math.max(1, Math.ceil(total / limit)) },
  });
}

async function getItem(req, res) {
  res.json({ item: await findOwnItem(req) });
}

async function createItem(req, res) {
  const item = await Item.create({ ...req.valid.body, owner: req.user._id });
  res.status(201).json({ item });
}

async function updateItem(req, res) {
  const item = await findOwnItem(req);
  item.set(req.valid.body);
  await item.save();
  res.json({ item });
}

async function updateStatus(req, res) {
  const item = await findOwnItem(req);
  const { status } = req.valid.body;
  item.status = status;
  item.closedAt = status === 'active' ? undefined : new Date();
  await item.save();
  res.json({ item });
}

async function deleteItem(req, res) {
  const item = await findOwnItem(req);
  await item.deleteOne();
  res.status(204).end();
}

async function getStats(req, res) {
  const owner = req.user._id;
  const today = startOfDayUTC(new Date());
  const soonLimit = new Date(today.getTime() + (EXPIRING_SOON_DAYS + 1) * DAY_MS);
  const thirtyDaysAgo = new Date(Date.now() - 30 * DAY_MS);

  const [freshnessAgg, categoryAgg, outcomeAgg, useSoon] = await Promise.all([
    Item.aggregate([
      { $match: { owner, status: 'active' } },
      {
        $group: {
          _id: null,
          total: { $sum: 1 },
          expired: { $sum: { $cond: [{ $lt: ['$expiryDate', today] }, 1, 0] } },
          expiring: {
            $sum: {
              $cond: [{ $and: [{ $gte: ['$expiryDate', today] }, { $lt: ['$expiryDate', soonLimit] }] }, 1, 0],
            },
          },
        },
      },
    ]),
    Item.aggregate([
      { $match: { owner, status: 'active' } },
      { $group: { _id: '$category', count: { $sum: 1 } } },
      { $sort: { count: -1, _id: 1 } },
    ]),
    Item.aggregate([
      { $match: { owner, status: { $in: ['consumed', 'discarded'] }, closedAt: { $gte: thirtyDaysAgo } } },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
    Item.find({ owner, status: 'active', expiryDate: { $lt: soonLimit } })
      .sort({ expiryDate: 1 })
      .limit(5),
  ]);

  const f = freshnessAgg[0] || { total: 0, expired: 0, expiring: 0 };
  const outcomes = Object.fromEntries(outcomeAgg.map((o) => [o._id, o.count]));
  const consumed = outcomes.consumed || 0;
  const discarded = outcomes.discarded || 0;
  const closed = consumed + discarded;

  res.json({
    active: {
      total: f.total,
      expired: f.expired,
      expiring: f.expiring,
      fresh: f.total - f.expired - f.expiring,
    },
    byCategory: categoryAgg.map((c) => ({ category: c._id, count: c.count })),
    last30Days: {
      consumed,
      discarded,
      // null when there's nothing to measure yet, so the UI can show "—" instead of 0%.
      wasteRate: closed === 0 ? null : Math.round((discarded / closed) * 100),
    },
    useSoon,
  });
}

module.exports = { listItems, getItem, createItem, updateItem, updateStatus, deleteItem, getStats };
