# Rate Limiter Backend

Quick start:

1. Copy `.env.example` to `.env` and set values.
2. Install deps:

```bash
cd backend
npm install
```

3. Start server:

```bash
npm run dev
```

Endpoints:
- `POST /auth/register` - register user
- `POST /auth/login` - login, returns JWT
- `POST /auth/apikeys` - create API key (protected)
- `GET /admin/rate-limits` - list rate limit configs (admin)
- `POST /admin/rate-limits` - create/update rate limit config (admin)
- `DELETE /admin/rate-limits/:id` - delete rate limit config (admin)
- `GET /admin/audit-logs` - list audit logs (admin)
- `GET /admin/analytics/overview` - analytics overview (admin)
- `GET /admin/analytics/top-apis` - top APIs by request count (admin)
- `GET /admin/analytics/trends` - traffic trends (admin)
- `GET /admin/analytics/usage` - API key and user usage statistics (admin)

Kafka consumer:
- `npm run consumer` starts a service that consumes Kafka `request-logs` messages and writes them to the MySQL `request_logs` table.
