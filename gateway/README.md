# API Gateway

Quick start:

```bash
cd gateway
npm install
cp .env.example .env
# configure .env
npm run dev
```

Gateway features:
- Validates `x-api-key` against `api_keys` table in MySQL
- Accepts JWT Bearer tokens
- Measures request latency and forwards to target service
- Emits request logs to Kafka (configurable)
