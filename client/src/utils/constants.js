// Keep in sync with server/src/models/Item.js
export const CATEGORIES = ['produce', 'dairy', 'meat', 'seafood', 'bakery', 'grains', 'canned', 'frozen', 'snacks', 'beverages', 'condiments', 'other'];
export const LOCATIONS = ['fridge', 'freezer', 'pantry'];
export const UNITS = ['pcs', 'g', 'kg', 'ml', 'l', 'pack'];
export const FRESHNESS = ['expired', 'expiring', 'fresh'];

export const SORT_OPTIONS = [
  { value: 'expiry', label: 'Expiring first' },
  { value: '-expiry', label: 'Expiring last' },
  { value: 'name', label: 'Name (A–Z)' },
  { value: 'newest', label: 'Recently added' },
];

export const FRESHNESS_LABELS = { expired: 'Expired', expiring: 'Use soon', fresh: 'Fresh' };
