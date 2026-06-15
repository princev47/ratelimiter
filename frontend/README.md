# Frontend — RateLimiter Admin

Run locally:

```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:5173 and sign in via the login form. The app stores the admin JWT in `localStorage` and sends it with backend requests.

The Audit Logs and Rate Limit Configs pages call `/admin/*` endpoints via the Vite proxy to the backend (configured to `http://localhost:3000`).
