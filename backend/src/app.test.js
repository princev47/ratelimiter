const request = require('supertest');
const app = require('./app');

describe('Backend app', () => {
  test('GET / returns healthy status', async () => {
    const res = await request(app).get('/');
    expect(res.statusCode).toBe(200);
    expect(res.body).toEqual({ ok: true, msg: 'Rate Limiter Backend' });
  });

  test('GET /docs returns Swagger UI HTML', async () => {
    const res = await request(app).get('/docs/');
    expect(res.statusCode).toBe(200);
    expect(res.text).toContain('Swagger UI');
  });

  test('GET /metrics returns metrics text', async () => {
    const res = await request(app).get('/metrics');
    expect(res.statusCode).toBe(200);
    expect(res.headers['content-type']).toMatch(/text\/plain/);
    expect(res.text).toContain('# HELP');
  });
});
