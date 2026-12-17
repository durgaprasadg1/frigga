const request = require('supertest');
const app = require('../../src/app');
const { COOKIE_NAME } = require('../../src/utils/authCookie');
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

async function registerUser() {
  const response = await request(app).post('/api/v1/auth/register').send({
    name: 'Test User',
    email: 'test@example.com',
    password: 'Securepass123',
  });
  expect(response.status).toBe(201);
  return response.body.data;
}

describe('authentication and user management', () => {
  test('registers normalized accounts and rejects duplicate or weak credentials', async () => {
    const weakPassword = await request(app).post('/api/v1/auth/register').send({
      name: 'Test User',
      email: 'test@example.com',
      password: 'weak',
    });
    expect(weakPassword.status).toBe(400);

    const user = await registerUser();
    expect(user.email).toBe('test@example.com');
    expect(user).not.toHaveProperty('passwordHash');

    const duplicate = await request(app).post('/api/v1/auth/register').send({
      name: 'Other User',
      email: ' TEST@example.com ',
      password: 'Securepass123',
    });
    expect(duplicate.status).toBe(409);
    expect(duplicate.body.error.code).toBe('EMAIL_ALREADY_EXISTS');
  });

  test('sets the authentication cookie and protects current-user/logout routes', async () => {
    await registerUser();

    const anonymous = await request(app).get('/api/v1/auth/me');
    expect(anonymous.status).toBe(401);

    const login = await request(app).post('/api/v1/auth/login').send({
      email: 'TEST@example.com',
      password: 'Securepass123',
    });
    expect(login.status).toBe(200);
    expect(login.body.data).not.toHaveProperty('passwordHash');
    const cookie = login.headers['set-cookie'][0];
    expect(cookie).toContain(`${COOKIE_NAME}=`);
    expect(cookie).toMatch(/HttpOnly/i);
    expect(cookie).toMatch(/SameSite=Strict/i);
    expect(cookie).not.toMatch(/;\s*Secure/i);
    const cookiePair = cookie.split(';', 1)[0];

    const currentUser = await request(app)
      .get('/api/v1/auth/me')
      .set('Cookie', cookiePair);
    expect(currentUser.status).toBe(200);
    expect(currentUser.body.data.email).toBe('test@example.com');

    const logout = await request(app)
      .post('/api/v1/auth/logout')
      .set('Cookie', cookiePair);
    expect(logout.status).toBe(200);
    expect(logout.headers['set-cookie'][0]).toMatch(
      /Expires=Thu, 01 Jan 1970/i,
    );
  });

  test('logout works without a session and still clears the cookie', async () => {
    const logout = await request(app).post('/api/v1/auth/logout');

    expect(logout.status).toBe(200);
    expect(logout.headers['set-cookie'][0]).toMatch(
      /Expires=Thu, 01 Jan 1970/i,
    );
  });

  test('API responses are never cached', async () => {
    const response = await request(app).get('/api/v1/auth/me');

    expect(response.headers['cache-control']).toBe('no-store');
  });

  test('uses a generic login error and locks an account after five failures', async () => {
    await registerUser();

    const unknownEmail = await request(app).post('/api/v1/auth/login').send({
      email: 'missing@example.com',
      password: 'Wrongpass123',
    });
    const wrongPassword = await request(app).post('/api/v1/auth/login').send({
      email: 'test@example.com',
      password: 'Wrongpass123',
    });
    expect(unknownEmail.status).toBe(401);
    expect(wrongPassword.status).toBe(401);
    expect(unknownEmail.body.error.message).toBe(
      wrongPassword.body.error.message,
    );

    for (let attempt = 1; attempt < 4; attempt += 1) {
      await request(app).post('/api/v1/auth/login').send({
        email: 'test@example.com',
        password: 'Wrongpass123',
      });
    }
    const locked = await request(app).post('/api/v1/auth/login').send({
      email: 'test@example.com',
      password: 'Wrongpass123',
    });
    expect(locked.status).toBe(423);
    expect(locked.body.error.code).toBe('ACCOUNT_LOCKED');
  });

  test('updates the profile and changes password only after verifying the current one', async () => {
    await registerUser();
    const login = await request(app).post('/api/v1/auth/login').send({
      email: 'test@example.com',
      password: 'Securepass123',
    });
    const cookie = login.headers['set-cookie'][0];
    const cookiePair = cookie.split(';', 1)[0];

    const profile = await request(app)
      .patch('/api/v1/users/me')
      .set('Cookie', cookiePair)
      .send({ name: 'Updated User' });
    expect(profile.status).toBe(200);
    expect(profile.body.data.name).toBe('Updated User');
    expect(profile.body.data).not.toHaveProperty('passwordHash');

    const change = await request(app)
      .patch('/api/v1/users/me/password')
      .set('Cookie', cookiePair)
      .send({
        currentPassword: 'Securepass123',
        newPassword: 'Differentpass456',
      });
    expect(change.status).toBe(200);

    const oldPassword = await request(app).post('/api/v1/auth/login').send({
      email: 'test@example.com',
      password: 'Securepass123',
    });
    const newPassword = await request(app).post('/api/v1/auth/login').send({
      email: 'test@example.com',
      password: 'Differentpass456',
    });
    expect(oldPassword.status).toBe(401);
    expect(newPassword.status).toBe(200);
  });

  test('rejects NoSQL operator injection during authentication', async () => {
    const response = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: { $ne: null }, password: 'Securepass123' });

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('INVALID_KEY');
  });
});
