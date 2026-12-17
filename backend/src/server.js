const http = require('node:http');
const env = require('./config/env');
const logger = require('./logger');
const { connectDatabase, closeDatabase } = require('./config/db');
const app = require('./app');

let server;
let shuttingDown = false;

async function start() {
  await connectDatabase();
  server = http.createServer(app);
  server.listen(env.PORT, () => {
    logger.info({ port: env.PORT }, 'Lendbook API listening');
  });
}

async function shutdown(signal) {
  if (shuttingDown) {
    return;
  }
  shuttingDown = true;
  logger.info({ signal }, 'Shutting down');

  try {
    if (server) {
      await new Promise((resolve, reject) => {
        server.close((error) => (error ? reject(error) : resolve()));
      });
    }
    await closeDatabase();
    process.exitCode = 0;
  } catch (error) {
    logger.error({ err: error }, 'Graceful shutdown failed');
    process.exitCode = 1;
  }
}

process.on('SIGINT', () => void shutdown('SIGINT'));
process.on('SIGTERM', () => void shutdown('SIGTERM'));

start().catch((error) => {
  logger.fatal({ err: error }, 'API startup failed');
  process.exitCode = 1;
});
