# RateLimiter

A modular API Gateway and rate limiting platform with auth, API key management, distributed Redis rate limiting, Kafka analytics, Prometheus monitoring, Grafana dashboards, and React admin UI.

## Architecture

- **Gateway**: Express-based reverse proxy that validates JWT/api keys, enforces rate limits, forwards traffic, and emits request logs to Kafka.
- **Backend**: Express service with authentication, API key management, rate limit configuration, audit logging, and analytics APIs.
- **Frontend**: React admin UI for login, API key management, rate limit config, and analytics browsing.
- **Redis**: Caching and rate limit counters.
- **MySQL**: Persistent user, API key, request log, audit log, and config storage.
- **Kafka**: Request log stream for analytics processing.
- **Prometheus & Grafana**: Metrics, dashboards, and observability.
- **Nginx**: Single reverse proxy entry point for the frontend and routed backend/gateway paths.

## Quick start

### 1. Build and run with Docker Compose

```bash
docker compose up --build
```

This starts:

- `mysql` on port `3306`
- `redis` on port `6379`
- `zookeeper` on port `2181`
- `kafka` on port `9092`
- `backend` on port `3000`
- `gateway` on port `8080`
- `proxy` on port `80`
- `prometheus` on port `9090`
- `grafana` on port `3000`

### 2. Access the app

- UI: `http://localhost`
- Gateway proxy: `http://localhost/proxy/`
- Backend API docs: `http://localhost/docs`
- Prometheus: `http://localhost:9090`
- Grafana: `http://localhost:3000`

## Local development

### Backend

```bash
cd backend
npm install
npm run dev
```

### Gateway

```bash
cd gateway
npm install
npm run dev
```

### Frontend

```bash
cd frontend
npm install
npm run dev
```

## Run without Docker

You can run this project without Docker by installing the required services locally and using a `.env` file for configuration.

### Required local services
- MySQL on `127.0.0.1:3306`
- Redis on `127.0.0.1:6379`
- Kafka on `127.0.0.1:9092` (or a Kafka-compatible alternative such as Redpanda)

### Recommended local env file
Copy `.env.example` to `.env` at the repository root and update values as needed.

### Start local services
If you are on Windows with WSL1, you can still run Node and local services, but Docker requires WSL2.

Example service startup commands (WSL / Linux):

```bash
sudo service mysql start
sudo service redis-server start
# Start Kafka or Redpanda separately if installed
```

### Run the project apps

```bash
cd backend && npm install && npm run dev
cd gateway && npm install && npm run dev
cd frontend && npm install && npm run dev
```

If your gateway and backend are both running locally, set `TARGET_SERVICE_URL=http://localhost:3000` and `VITE_API_BASE_URL=http://localhost:3000` in `.env`.

### Verify
- Backend: `http://localhost:3000`
- Gateway: `http://localhost:8080`
- Frontend: `http://localhost:5173` (or the port shown by Vite)

## Testing

### Run tests locally

- Backend: `cd backend && npm test`
- Gateway: `cd gateway && npm test`
- Frontend: `cd frontend && npm test`

### CI

The repository includes GitHub Actions workflow at `.github/workflows/ci.yml`.

## Notes

- Frontend API calls are routed through Nginx to backend paths like `/auth` and `/admin`.
- Backend auth uses JWT and supports `register`, `login`, `apikeys`, and `me` endpoints.
- Rate limiting is configurable per user, api key, or default via Redis and MySQL.
- Analytics endpoints are cached with Redis and exposed under `/admin/analytics`.
