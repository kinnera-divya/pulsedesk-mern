const config = require('./config/env');
const { connectDatabase, disconnectDatabase } = require('./config/db');
const createApp = require('./app');

async function startServer() {
  try {
    await connectDatabase(config.mongoUri);
    console.log(`[DB] Connected to MongoDB at ${config.mongoUri}`);

    const app = createApp();
    const server = app.listen(config.port, () => {
      console.log(`[API] PulseDesk server listening on http://localhost:${config.port}`);
    });

    const shutdown = async (signal) => {
      console.log(`[API] Received ${signal}. Shutting down gracefully...`);
      server.close(async () => {
        await disconnectDatabase();
        process.exit(0);
      });
    };

    process.on('SIGINT', () => shutdown('SIGINT'));
    process.on('SIGTERM', () => shutdown('SIGTERM'));
  } catch (error) {
    console.error('[Startup Error] Failed to start PulseDesk server:', error.message);
    process.exit(1);
  }
}

startServer();
