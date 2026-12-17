const mongoose = require('mongoose');
const env = require('./env');
const logger = require('../logger');

mongoose.set('sanitizeFilter', true);
mongoose.set('strictQuery', true);

async function connectDatabase() {
  await mongoose.connect(env.MONGODB_URI, {
    serverSelectionTimeoutMS: 5000,
  });

  // Make sure every index exists before serving traffic. In particular the
  // unique email index is what actually prevents duplicate accounts.
  await Promise.all(
    Object.values(mongoose.models).map((model) => model.init()),
  );
  logger.info('Connected to MongoDB');
}

async function pingDatabase() {
  if (!mongoose.connection.db) {
    throw new Error('MongoDB is not connected');
  }
  await mongoose.connection.db.admin().ping();
}

async function closeDatabase() {
  await mongoose.disconnect();
}

module.exports = { connectDatabase, pingDatabase, closeDatabase };
