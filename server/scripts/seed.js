const env = require('../src/config/env');
const { connectDB, disconnectDB } = require('../src/config/db');
const { seedDemoData } = require('./demoData');

(async () => {
  try {
    await connectDB(env.mongoUri);
    const { credentials } = await seedDemoData();
    console.log(`Seeded demo data. Log in with ${credentials.email} / ${credentials.password}`);
  } catch (err) {
    console.error('Seeding failed:', err.message);
    process.exitCode = 1;
  } finally {
    await disconnectDB();
  }
})();
