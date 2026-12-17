const jwt = require('jsonwebtoken');
const env = require('../../src/config/env');
const { AuthService } = require('../../src/services/auth.service');
const { hashPassword, comparePassword, COST } = require('../../src/utils/password');
const { verifyToken, TOKEN_TTL_SECONDS } = require('../../src/utils/token');

describe('password utilities', () => {
  test('hashes with bcrypt cost 12 and compares credentials', async () => {
    const hash = await hashPassword('Securepass123');

    expect(hash).not.toBe('Securepass123');
    expect(hash).toMatch(/^\$2[aby]\$12\$/);
    await expect(comparePassword('Securepass123', hash)).resolves.toBe(true);
    await expect(comparePassword('Wrongpass123', hash)).resolves.toBe(false);
    expect(COST).toBe(12);
  });
});

describe('token verification', () => {
  test('rejects expired tokens', () => {
    const expiredToken = jwt.sign({ sub: 'user-id' }, env.JWT_SECRET, {
      expiresIn: -1,
      algorithm: 'HS256',
    });

    expect(() => verifyToken(expiredToken)).toThrow('jwt expired');
    expect(TOKEN_TTL_SECONDS).toBe(2 * 60 * 60);
  });
});

describe('authentication lockout', () => {
  test('locks an account after five incorrect password attempts', async () => {
    const user = {
      _id: 'user-id',
      email: 'person@example.com',
      passwordHash: 'stored-hash',
      failedLoginAttempts: 0,
    };
    const userRepository = {
      findByEmail: jest.fn().mockResolvedValue(user),
      recordFailedLogin: jest.fn().mockImplementation(async () => {
        user.failedLoginAttempts += 1;
        return user;
      }),
    };
    const password = {
      comparePassword: jest.fn().mockResolvedValue(false),
    };
    const service = new AuthService(userRepository, password);

    for (let attempt = 1; attempt < 5; attempt += 1) {
      await expect(
        service.login({ email: user.email, password: 'wrong-password' }),
      ).rejects.toMatchObject({ statusCode: 401, code: 'INVALID_CREDENTIALS' });
    }

    await expect(
      service.login({ email: user.email, password: 'wrong-password' }),
    ).rejects.toMatchObject({ statusCode: 423, code: 'ACCOUNT_LOCKED' });
    expect(userRepository.recordFailedLogin).toHaveBeenCalledTimes(5);
  });
});
