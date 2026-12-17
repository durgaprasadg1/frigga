module.exports = {
  testEnvironment: 'node',
  testMatch: ['**/tests/**/*.test.js'],
  setupFiles: ['<rootDir>/tests/helpers/setupEnv.js'],
  clearMocks: true,
  restoreMocks: true,
};
