const env = require('./config/env');
const { connectDB, disconnectDB } = require('./config/db');
const { createApp } = require('./app');

async function start(mongoUri = env.mongoUri) {
  try {
    await connectDB(mongoUri);
    console.log('MongoDB connected');
  } catch (err) {
    console.error(`Could not connect to MongoDB at ${mongoUri}\n  ${err.message}`);
    console.error('Start MongoDB (e.g. `docker compose up -d mongo`) or run `npm run dev:memory`.');
    process.exit(1);
  }

  const server = createApp().listen(env.port, () => {
    console.log(`API listening on http://localhost:${env.port}`);
  });

  const shutdown = async (signal) => {
    console.log(`${signal} received, shutting down`);
    server.close();
    await disconnectDB();
    process.exit(0);
  };
  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

if (require.main === module) {
  start();
}

module.exports = { start };
