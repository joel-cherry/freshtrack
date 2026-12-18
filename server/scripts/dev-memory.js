/**
 * Runs the API against an in-memory MongoDB pre-loaded with demo data,
 * so the app can be tried without installing MongoDB.
 * Data is lost when the process exits.
 */
const { MongoMemoryServer } = require('mongodb-memory-server');
const { start } = require('../src/server');
const { seedDemoData } = require('./demoData');

(async () => {
  const mongod = await MongoMemoryServer.create();
  process.on('exit', () => mongod.stop());
  await start(mongod.getUri('freshtrack'));
  const { credentials } = await seedDemoData();
  console.log('Using in-memory MongoDB (data is lost on restart)');
  console.log(`Demo login: ${credentials.email} / ${credentials.password}`);
})();
