# Global Property Management Platform (GPMP)

**Architecture starter v0.1 — web-first enterprise MERN modular monolith.**
This is one runnable development monorepo, not a completed ERP. Auth is the first executable domain. The other 34 backend module boundaries are intentionally scaffolded (no dummy business endpoints or privileged access). Residential, commercial and the seven confirmed roles remain unchanged.

## 1. Open in Android Studio on Windows

Extract the ZIP. Use **File > Open** and select the root folder containing package.json and pnpm-workspace.yaml. This is a TypeScript monorepo, not a Kotlin/Gradle project. Open the Terminal tab using PowerShell. Install Node.js 24, npm and Docker Desktop separately if needed.

```powershell
node -v
npm -v
npm install -g pnpm@11.25.0
pnpm install --frozen-lockfile
pnpm setup
docker compose up -d --wait
pnpm dev
```

The setup script creates .env files and a random API JWT secret on first run without overwriting existing configuration. Never commit these files. Start Docker Desktop before running Compose. If PowerShell blocks pnpm.ps1, use pnpm.cmd for all pnpm commands rather than weakening execution policy.

## 2. Open the running services

Use **localhost** (not 127.0.0.1) in web browser URLs to match the configured web Origin.

| Service | Address |
|---|---|
| React web application | http://localhost:5173 |
| API liveness | http://localhost:5000/health/live |
| API readiness | http://localhost:5000/health/ready |
| Local test mailbox | http://localhost:8025 |
| MongoDB | mongodb://127.0.0.1:27017/gpmp?replicaSet=rs0&directConnection=true |
| Redis | redis://127.0.0.1:6379 |
| Object storage console (future Media module) | http://localhost:9001 |

All Compose ports bind to loopback; never use these unauthenticated/development-only services in production. The web app has real login, registration, verification, password reset and protected account workspace screens. Register a disposable local test email, open Mailpit, follow the link, set a password and sign in. Do not use real applicant information.

## 3. Build and verify

In a separate terminal at the root:

```powershell
pnpm check
$env:TEST_MONGODB_URI = "mongodb://127.0.0.1:27017/?replicaSet=rs0&directConnection=true"
pnpm test
pnpm worker:smoke
```

Mongo integration tests create their own uniquely named test database and clean it up. The worker smoke test requires the running worker and Redis and enqueues a harmless ping. Stop with Ctrl+C and docker compose stop. Do not run docker compose down -v unless deliberately deleting local development data.

Individual processes:
- pnpm dev:api
- pnpm dev:web
- pnpm dev:worker

If using installed services rather than Docker, copy the examples using pnpm setup and configure MONGODB_URI, SMTP_HOST/PORT and REDIS_URL for your services. Local financial/occupancy transactions later require a replica set. Cloud and provider selections remain open.

## 4. Source layout and next step

See docs/ARCHITECTURE.md for exact folders, docs/module-catalog.md for all 35 logical modules, docs/auth-api.md and docs/openapi.json for Auth contracts, docs/implementation-status.md for completion gates, and infrastructure/database/collection-catalog.json for proposed collection ownership.

Do not begin Users until Authentication is tested locally with real MongoDB and Mailpit, and the review gate is satisfied. Other modules must be added one at a time using the same architecture; future mobile app uses the same backend contracts after the web phase.

Do not deploy this starter publicly. Security hardening, production cloud configuration, business schemas and integrations require separate implementation and approvals.
