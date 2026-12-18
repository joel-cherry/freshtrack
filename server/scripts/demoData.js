const User = require('../src/models/User');
const { Item } = require('../src/models/Item');
const { DAY_MS } = require('../src/utils/expiry');

const DEMO_USER = { name: 'Demo User', email: 'demo@freshtrack.app', password: 'demo1234' };

const daysFromNow = (n) => new Date(Date.now() + n * DAY_MS);

const ITEMS = [
  { name: 'Greek yoghurt', category: 'dairy', location: 'fridge', quantity: 2, unit: 'pcs', expiry: -1 },
  { name: 'Baby spinach', category: 'produce', location: 'fridge', quantity: 200, unit: 'g', expiry: 1 },
  { name: 'Whole milk', category: 'dairy', location: 'fridge', quantity: 1, unit: 'l', expiry: 2 },
  { name: 'Sourdough loaf', category: 'bakery', location: 'pantry', quantity: 1, unit: 'pcs', expiry: 3, notes: 'Freeze half if not used by Friday' },
  { name: 'Chicken thighs', category: 'meat', location: 'fridge', quantity: 600, unit: 'g', expiry: 4 },
  { name: 'Cheddar', category: 'dairy', location: 'fridge', quantity: 250, unit: 'g', expiry: 21 },
  { name: 'Frozen peas', category: 'frozen', location: 'freezer', quantity: 1, unit: 'kg', expiry: 120 },
  { name: 'Salmon fillets', category: 'seafood', location: 'freezer', quantity: 2, unit: 'pcs', expiry: 60 },
  { name: 'Basmati rice', category: 'grains', location: 'pantry', quantity: 2, unit: 'kg', expiry: 365 },
  { name: 'Chopped tomatoes', category: 'canned', location: 'pantry', quantity: 4, unit: 'pcs', expiry: 540 },
  { name: 'Orange juice', category: 'beverages', location: 'fridge', quantity: 1, unit: 'l', expiry: 6 },
  { name: 'Hummus', category: 'condiments', location: 'fridge', quantity: 1, unit: 'pack', expiry: 5 },
];

const HISTORY = [
  { name: 'Bananas', category: 'produce', status: 'consumed', closed: 2 },
  { name: 'Eggs', category: 'dairy', status: 'consumed', closed: 4 },
  { name: 'Lettuce', category: 'produce', status: 'discarded', closed: 5 },
  { name: 'Bagels', category: 'bakery', status: 'consumed', closed: 9 },
  { name: 'Cream', category: 'dairy', status: 'discarded', closed: 12 },
  { name: 'Mince', category: 'meat', status: 'consumed', closed: 15 },
];

/** Replaces the demo user's data with a fresh, realistic pantry. */
async function seedDemoData() {
  await User.deleteOne({ email: DEMO_USER.email });
  const user = await User.create(DEMO_USER);
  await Item.deleteMany({ owner: user._id });

  await Item.insertMany([
    ...ITEMS.map(({ expiry, ...rest }) => ({ ...rest, owner: user._id, expiryDate: daysFromNow(expiry) })),
    ...HISTORY.map(({ closed, ...rest }) => ({
      ...rest,
      owner: user._id,
      quantity: 1,
      unit: 'pcs',
      location: 'fridge',
      expiryDate: daysFromNow(-closed + 1),
      closedAt: daysFromNow(-closed),
    })),
  ]);
  return { user, credentials: DEMO_USER };
}

module.exports = { seedDemoData, DEMO_USER };
