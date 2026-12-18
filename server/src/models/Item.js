const mongoose = require('mongoose');
const { daysUntil, freshnessOf } = require('../utils/expiry');

const CATEGORIES = ['produce', 'dairy', 'meat', 'seafood', 'bakery', 'grains', 'canned', 'frozen', 'snacks', 'beverages', 'condiments', 'other'];
const LOCATIONS = ['fridge', 'freezer', 'pantry'];
const UNITS = ['pcs', 'g', 'kg', 'ml', 'l', 'pack'];
const STATUSES = ['active', 'consumed', 'discarded'];

const itemSchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 80 },
    category: { type: String, enum: CATEGORIES, default: 'other' },
    location: { type: String, enum: LOCATIONS, default: 'pantry' },
    quantity: { type: Number, required: true, min: 0.01 },
    unit: { type: String, enum: UNITS, default: 'pcs' },
    expiryDate: { type: Date, required: true },
    notes: { type: String, trim: true, maxlength: 500, default: '' },
    // Active items are in the pantry; consumed/discarded items are kept for waste stats.
    status: { type: String, enum: STATUSES, default: 'active' },
    closedAt: { type: Date },
  },
  { timestamps: true }
);

// Supports the main list query: a user's active items ordered by expiry.
itemSchema.index({ owner: 1, status: 1, expiryDate: 1 });

itemSchema.set('toJSON', {
  transform(doc, ret) {
    ret.id = ret._id.toString();
    ret.daysUntilExpiry = daysUntil(doc.expiryDate);
    ret.freshness = freshnessOf(doc.expiryDate);
    delete ret._id;
    delete ret.__v;
    delete ret.owner;
    return ret;
  },
});

const Item = mongoose.model('Item', itemSchema);

module.exports = { Item, CATEGORIES, LOCATIONS, UNITS, STATUSES };
