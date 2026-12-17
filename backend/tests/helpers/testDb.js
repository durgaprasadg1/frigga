const mongoose = require('mongoose');
const env = require('../../src/config/env');

async function connectTestDatabase() {
  await mongoose.connect(env.MONGODB_URI, {
    dbName: 'lendbook_test',
    serverSelectionTimeoutMS: 5000,
    autoIndex: true,
  });
}

async function clearTestDatabase() {
  const collections = await mongoose.connection.db.collections();
  await Promise.all(collections.map((collection) => collection.deleteMany({})));
}

async function closeTestDatabase() {
  await mongoose.disconnect();
}

module.exports = { connectTestDatabase, clearTestDatabase, closeTestDatabase };
