const DAY_MS = 24 * 60 * 60 * 1000;
const EXPIRING_SOON_DAYS = 3;

/** Midnight UTC of the given date, so comparisons ignore time of day. */
function startOfDayUTC(date) {
  const d = new Date(date);
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
}

/** Whole days from `now` until `expiryDate` (negative once expired). */
function daysUntil(expiryDate, now = new Date()) {
  return Math.round((startOfDayUTC(expiryDate) - startOfDayUTC(now)) / DAY_MS);
}

/** 'expired' | 'expiring' | 'fresh' */
function freshnessOf(expiryDate, now = new Date()) {
  const days = daysUntil(expiryDate, now);
  if (days < 0) return 'expired';
  if (days <= EXPIRING_SOON_DAYS) return 'expiring';
  return 'fresh';
}

/**
 * Expiry-date range (as a Mongo filter fragment) that matches a freshness value.
 * Lets us filter by freshness in the database instead of in memory.
 */
function expiryRangeFor(freshness, now = new Date()) {
  const today = startOfDayUTC(now);
  const soonLimit = new Date(today.getTime() + (EXPIRING_SOON_DAYS + 1) * DAY_MS);
  switch (freshness) {
    case 'expired':
      return { $lt: today };
    case 'expiring':
      return { $gte: today, $lt: soonLimit };
    case 'fresh':
      return { $gte: soonLimit };
    default:
      return undefined;
  }
}

module.exports = { DAY_MS, EXPIRING_SOON_DAYS, startOfDayUTC, daysUntil, freshnessOf, expiryRangeFor };
