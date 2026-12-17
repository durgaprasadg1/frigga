const request = require('supertest');
const app = require('../../src/app');
const {
  connectTestDatabase,
  clearTestDatabase,
  closeTestDatabase,
} = require('../helpers/testDb');

beforeAll(async () => {
  await connectTestDatabase();
});

afterEach(async () => {
  await clearTestDatabase();
});

afterAll(async () => {
  await closeTestDatabase();
});

describe('backend foundation', () => {
  test('health endpoint confirms the database is reachable', async () => {
    const response = await request(app).get('/health');

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ data: { status: 'ok', database: 'ok' } });
  });

  test('unknown routes return a JSON 404', async () => {
    const response = await request(app).get('/not-a-route');

    expect(response.status).toBe(404);
    expect(response.body.error.code).toBe('NOT_FOUND');
    expect(response.headers['content-type']).toMatch(/application\/json/);
  });

  test('rejects request bodies larger than 10 KB', async () => {
    const response = await request(app)
      .post('/not-a-route')
      .send({ payload: 'x'.repeat(11 * 1024) });

    expect(response.status).toBe(413);
    expect(response.body.error.code).toBe('PAYLOAD_TOO_LARGE');
  });

  test('rejects keys that could be used for NoSQL operators', async () => {
    const response = await request(app)
      .post('/not-a-route')
      .send({ $where: 'this.enabled' });

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('INVALID_KEY');
  });

  test('rate limits requests after the configured threshold', async () => {
    const responses = await Promise.all(
      Array.from({ length: 101 }, () => request(app).get('/not-a-route')),
    );

    expect(responses.some((response) => response.status === 429)).toBe(true);
  });
});
