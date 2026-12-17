const http = require('node:http');
const env = require('./config/env');
const logger = require('./logger');
const { connectDatabase, closeDatabase } = require('./config/db');
const app = require('./app');

const SHUTDOWN_TIMEOUT_MS = 10_000;

let server;
let shuttingDown = false;

async function start() {
  await connectDatabase();
  server = http.createServer(app);
  server.on('error', (error) => {
    logger.fatal({ err: error }, 'HTTP server error');
    process.exit(1);
  });
  server.listen(env.PORT, () => {
    logger.info({ port: env.PORT }, 'Lendbook API listening');
  });
}

async function shutdown(signal, exitCode = 0) {
  if (shuttingDown) {
    return;
  }
  shuttingDown = true;
  logger.info({ signal }, 'Shutting down');

  // Never hang forever on stuck keep-alive connections.
  const forceExit = setTimeout(() => {
    logger.error('Shutdown timed out; forcing exit');
    process.exit(1);
  }, SHUTDOWN_TIMEOUT_MS);
  forceExit.unref();

  try {
    if (server) {
      await new Promise((resolve, reject) => {
        server.close((error) => (error ? reject(error) : resolve()));
        server.closeIdleConnections();
      });
    }
    await closeDatabase();
    process.exitCode = exitCode;
  } catch (error) {
    logger.error({ err: error }, 'Graceful shutdown failed');
    process.exitCode = 1;
  }
}

process.on('SIGINT', () => void shutdown('SIGINT'));
process.on('SIGTERM', () => void shutdown('SIGTERM'));
process.on('unhandledRejection', (reason) => {
  logger.fatal({ err: reason }, 'Unhandled promise rejection');
  void shutdown('unhandledRejection', 1);
});
process.on('uncaughtException', (error) => {
  logger.fatal({ err: error }, 'Uncaught exception');
  void shutdown('uncaughtException', 1);
});

start().catch((error) => {
  logger.fatal({ err: error }, 'API startup failed');
  process.exitCode = 1;
});
