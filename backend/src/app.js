const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const pinoHttp = require('pino-http');
const { rateLimit } = require('express-rate-limit');
const cookieParser = require('cookie-parser');
const env = require('./config/env');
const logger = require('./logger');
const { pingDatabase } = require('./config/db');
const asyncHandler = require('./utils/asyncHandler');
const AppError = require('./utils/AppError');
const { sendData, sendError } = require('./utils/responses');
const sanitize = require('./middlewares/sanitize');
const notFound = require('./middlewares/notFound');
const errorHandler = require('./middlewares/errorHandler');
const apiRoutes = require('./routes');

const app = express();

app.disable('x-powered-by');
app.use(helmet());
app.use(
  cors((req, callback) => {
    const origin = req.get('origin');
    if (origin && origin !== env.FRONTEND_ORIGIN) {
      callback(new AppError(403, 'ORIGIN_NOT_ALLOWED', 'Origin is not allowed'));
      return;
    }
    callback(null, { origin: env.FRONTEND_ORIGIN, credentials: true });
  }),
);
app.use(
  rateLimit({
    windowMs: env.RATE_LIMIT_WINDOW_MS,
    limit: env.RATE_LIMIT_MAX,
    standardHeaders: true,
    legacyHeaders: false,
    handler: (req, res) =>
      sendError(res, 429, 'RATE_LIMITED', 'Too many requests; try again later'),
  }),
);
app.use(express.json({ limit: '10kb' }));
app.use(cookieParser());
app.use(sanitize);
app.use(pinoHttp({ logger, autoLogging: env.NODE_ENV !== 'test' }));

app.get(
  '/health',
  asyncHandler(async (req, res) => {
    try {
      await pingDatabase();
      return sendData(res, { status: 'ok', database: 'ok' });
    } catch (error) {
      throw new AppError(503, 'DATABASE_UNAVAILABLE', 'Database is unavailable');
    }
  }),
);

app.use('/api/v1', apiRoutes);
app.use(notFound);
app.use(errorHandler);

module.exports = app;
