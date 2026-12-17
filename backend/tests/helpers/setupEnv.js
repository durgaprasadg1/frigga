process.env.NODE_ENV = 'test';
process.env.MONGODB_URI =
  process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/lendbook_test';
process.env.FRONTEND_ORIGIN =
  process.env.FRONTEND_ORIGIN || 'http://localhost:5173';
process.env.JWT_SECRET =
  process.env.JWT_SECRET || 'test-only-secret-that-is-at-least-32-characters';
