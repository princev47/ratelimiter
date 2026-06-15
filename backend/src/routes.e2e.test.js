const request = require('supertest');

const userPassword = 'TestPass123!';
const existingUserPasswordHash = '$2b$10$g3LISKxCZ6kNGmfK3Ze1aeFWaf9CnUMgNinNzov2O3XQztGlDOu4G';

jest.mock('./middleware/auth', () => {
  return jest.fn((req, res, next) => {
    req.user = { id: 1, is_admin: 1 };
    next();
  });
});

jest.mock('./redis', () => ({ del: jest.fn().mockResolvedValue(1) }));

jest.mock('./models/userModel', () => ({
  createUser: jest.fn(async ({ email, passwordHash, name }) => ({ id: 1, email, name, password: passwordHash })),
  getUserByEmail: jest.fn(async (email) => {
    if (email === 'existing@example.com') {
      return { id: 2, email, password: existingUserPasswordHash, name: 'Existing User', is_admin: 0 };
    }
    return null;
  }),
  createApiKey: jest.fn(async ({ userId, apiKey, name }) => ({ id: 1, apiKey, name })),
  listApiKeys: jest.fn(async () => [{ id: 1, apiKey: 'abc123', name: 'test', createdAt: new Date().toISOString() }])
}));

jest.mock('./db', () => ({
  getAllRateLimitConfigs: jest.fn(async () => [{ id: 1, subject_type: 'default', subject_id: null, algorithm: 'fixed', request_limit: 100, window_seconds: 60 }]),
  upsertRateLimitConfig: jest.fn(async (payload) => ({ id: 1, ...payload })),
  getRateLimitConfigById: jest.fn(async (id) => ({ id, subject_type: 'default', subject_id: null, algorithm: 'fixed', request_limit: 100, window_seconds: 60 })),
  deleteRateLimitConfig: jest.fn(async () => true),
  insertAuditLog: jest.fn(async () => null)
}));

const userModelMock = require('./models/userModel');
const dbMock = require('./db');

let app;

beforeAll(async () => {
  app = require('./app');
});

describe('Backend route e2e tests', () => {
  test('POST /auth/register creates a user', async () => {
    const res = await request(app).post('/auth/register').send({ email: 'new@example.com', password: userPassword, name: 'New User' });
    expect(res.statusCode).toBe(200);
    expect(res.body).toMatchObject({ id: 1, email: 'new@example.com', name: 'New User' });
    expect(userModelMock.createUser).toHaveBeenCalledWith(expect.objectContaining({ email: 'new@example.com' }));
  });

  test('POST /auth/login returns a JWT token', async () => {
    const res = await request(app).post('/auth/login').send({ email: 'existing@example.com', password: userPassword });
    expect(res.statusCode).toBe(200);
    expect(res.body.token).toBeDefined();
  });

  test('GET /admin/rate-limits returns configs with auth', async () => {
    const res = await request(app).get('/admin/rate-limits');
    expect(res.statusCode).toBe(200);
    expect(res.body).toEqual(expect.arrayContaining([expect.objectContaining({ subject_type: 'default' })]));
  });

  test('POST /admin/rate-limits upserts a rate limit config', async () => {
    const payload = {
      subject_type: 'api_key',
      subject_id: 'test-key',
      algorithm: 'fixed',
      request_limit: 50,
      window_seconds: 60
    };
    const res = await request(app).post('/admin/rate-limits').send(payload);
    expect(res.statusCode).toBe(200);
    expect(res.body).toMatchObject(payload);
    expect(dbMock.insertAuditLog).toHaveBeenCalled();
  });
});
