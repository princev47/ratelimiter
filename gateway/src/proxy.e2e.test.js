const request = require('supertest');
const express = require('express');
const http = require('http');

jest.mock('./middleware/apikey', () => (req, res, next) => {
  req.apiKey = 'test-key';
  next();
});

jest.mock('./kafka/producer', () => ({
  initKafka: jest.fn().mockResolvedValue(null),
  send: jest.fn().mockResolvedValue(null)
}));

let server;
let app;
let targetPort;

beforeAll((done) => {
  const target = express();
  target.get('/hello', (req, res) => {
    res.json({ ok: true, forwarded: true, headers: req.headers });
  });

  server = target.listen(0, () => {
    targetPort = server.address().port;
    process.env.TARGET_SERVICE_URL = `http://127.0.0.1:${targetPort}`;
    jest.resetModules();
    app = require('./app');
    done();
  });
});

afterAll((done) => {
  server.close(done);
});

describe('Gateway proxy e2e tests', () => {
  test('GET /proxy/hello forwards request to target backend', async () => {
    const res = await request(app).get('/proxy/hello');
    expect(res.statusCode).toBe(200);
    expect(res.body).toMatchObject({ ok: true, forwarded: true });
    expect(res.body.headers).toBeDefined();
    expect(res.body.headers['x-forwarded-api-key']).toBe('test-key');
  });
});
