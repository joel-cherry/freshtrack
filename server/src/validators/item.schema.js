const { z } = require('zod');
const { CATEGORIES, LOCATIONS, UNITS, STATUSES } = require('../models/Item');

const MIN_DATE = new Date('2000-01-01');
const MAX_DATE = new Date('2100-01-01');

const expiryDate = z.coerce
  .date({ error: 'Expiry date must be a valid date' })
  .min(MIN_DATE, 'Expiry date is too far in the past')
  .max(MAX_DATE, 'Expiry date is too far in the future');

const itemFields = {
  name: z
    .string({ error: 'Name is required' })
    .trim()
    .min(1, 'Name is required')
    .max(80, 'Name must be at most 80 characters'),
  category: z.enum(CATEGORIES, { error: `Category must be one of: ${CATEGORIES.join(', ')}` }),
  location: z.enum(LOCATIONS, { error: `Location must be one of: ${LOCATIONS.join(', ')}` }),
  quantity: z.coerce
    .number({ error: 'Quantity must be a number' })
    .positive('Quantity must be greater than 0')
    .max(100000, 'Quantity is too large'),
  unit: z.enum(UNITS, { error: `Unit must be one of: ${UNITS.join(', ')}` }),
  expiryDate,
  notes: z.string().trim().max(500, 'Notes must be at most 500 characters'),
};

const createItem = z.object({
  ...itemFields,
  category: itemFields.category.default('other'),
  location: itemFields.location.default('pantry'),
  unit: itemFields.unit.default('pcs'),
  notes: itemFields.notes.default(''),
});

const updateItem = z
  .object(itemFields)
  .partial()
  .strict()
  .refine((data) => Object.keys(data).length > 0, 'Provide at least one field to update');

const updateStatus = z.object({
  status: z.enum(STATUSES, { error: `Status must be one of: ${STATUSES.join(', ')}` }),
});

const SORTS = {
  expiry: { expiryDate: 1, _id: 1 },
  '-expiry': { expiryDate: -1, _id: 1 },
  name: { name: 1, _id: 1 },
  newest: { createdAt: -1, _id: 1 },
};

const listQuery = z.object({
  q: z.string().trim().max(80).optional(),
  category: z.enum(CATEGORIES).optional(),
  location: z.enum(LOCATIONS).optional(),
  freshness: z.enum(['expired', 'expiring', 'fresh']).optional(),
  status: z.enum([...STATUSES, 'closed']).default('active'),
  sort: z.enum(Object.keys(SORTS)).default('expiry'),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

module.exports = { createItem, updateItem, updateStatus, listQuery, SORTS };
