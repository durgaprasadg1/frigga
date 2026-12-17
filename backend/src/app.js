const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const pinoHttp = require('pino-http');
const cookieParser = require('cookie-parser');
const env = require('./config/env');
const logger = require('./logger');
const { pingDatabase } = require('./config/db');
const asyncHandler = require('./utils/asyncHandler');
const AppError = require('./utils/AppError');
const { sendData } = require('./utils/responses');
const { globalRateLimiter } = require('./middlewares/rateLimiters');
const sanitize = require('./middlewares/sanitize');
const noStore = require('./middlewares/noStore');
const notFound = require('./middlewares/notFound');
const errorHandler = require('./middlewares/errorHandler');
const apiRoutes = require('./routes');

const app = express();

app.disable('x-powered-by');
app.set('trust proxy', env.TRUST_PROXY);

app.use(pinoHttp({ logger, autoLogging: env.NODE_ENV !== 'test' }));
app.use(helmet());
app.use(
  cors((req, callback) => {
    const origin = req.get('origin');
    if (origin && origin !== env.FRONTEND_ORIGIN) {
      callback(
        new AppError(403, 'ORIGIN_NOT_ALLOWED', 'Origin is not allowed'),
      );
      return;
    }
    callback(null, { origin: env.FRONTEND_ORIGIN, credentials: true });
  }),
);
app.use(globalRateLimiter);
app.use(express.json({ limit: '10kb' }));
app.use(cookieParser());
app.use(sanitize);

app.get(
  '/health',
  asyncHandler(async (req, res) => {
    try {
      await pingDatabase();
    } catch (error) {
      req.log.error({ err: error }, 'Health check failed');
      throw new AppError(
        503,
        'DATABASE_UNAVAILABLE',
        'Database is unavailable',
      );
    }
    return sendData(res, { status: 'ok', database: 'ok' });
  }),
);

app.use('/api/v1', noStore, apiRoutes);
app.use(notFound);
app.use(errorHandler);

module.exports = app;
