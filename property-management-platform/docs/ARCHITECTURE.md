# Code architecture — SAD-001 v1.0

```text
property-management-platform/
|-- apps/
|   |-- web/                      React + TypeScript + Vite
|   |   |-- src/app/              Router and module catalog
|   |   |-- src/components/       Shared layout
|   |   |-- src/modules/auth/     Auth screens, provider and API calls
|   |   |-- src/modules/marketplace/ Public starter overview
|   |   |-- src/modules/portals/  Protected account workspace
|   |   |-- src/styles/          Responsive design
|   |   |-- .env.example
|   |-- api/                     Express + Node + TypeScript
|   |   |-- src/config/          Runtime environment validation
|   |   |-- src/common/          Error envelope, request ID
|   |   |-- src/database/        MongoDB connection/composition
|   |   |-- src/modules/         All 35 domain boundaries
|   |   |   |-- auth/            Executable auth
|   |   |   +-- users/ ...       Planned module scaffolds
|   |   |-- src/app.ts           HTTP composition
|   |   |-- src/server.ts        Process lifecycle
|   |   |-- test/                Isolated HTTP and optional real DB tests
|   |   |-- .env.example
|   +-- worker/                  BullMQ worker and smoke producer
|       |-- src/
|       +-- .env.example
|-- packages/
|   |-- shared-types/            Auth DTOs, seven roles, property types, catalog
|   |-- permissions/             Deny-by-default role/permission identifiers
|   |-- validation/              Zod schemas for shared UI validation
|   +-- api-client/              Typed browser-compatible REST client
|-- infrastructure/
|   |-- database/               Collection planning, local DB notes
|   |-- docker/                 Environment setup notes
|   |-- redis/                  Queue notes
|   |-- storage/                S3-compatible storage notes
|   +-- monitoring/             Observability baseline
|-- scripts/setup-env.mjs        Safe first-run .env generation
|-- docs/                        Auth API, OpenAPI, module status and catalog
|-- .github/workflows/backend.yml CI templates
|-- compose.yaml                 MongoDB single-node replica set, Redis, Mailpit, MinIO
|-- pnpm-workspace.yaml
|-- pnpm-lock.yaml
|-- turbo.json
|-- package.json
+-- README.md
```

Request path: browser -> typed API client -> Express router/middleware -> Auth service -> Mongoose repository / SMTP adapter. Future modules must follow these boundaries using explicit domain service interfaces, scoped repositories and server-side policy checks. Redis workers receive versioned jobs; the current worker only demonstrates the queue lifecycle. Auth sessions use a rotating HttpOnly refresh cookie and memory-only JWT access token. The browser Web Locks API is used if available to serialize refresh requests across tabs. Auth does not grant any role.

Storage boundaries: MongoDB owns authoritative records; Redis is not a financial or lease source of truth; object storage holds future protected file/media blobs; Atlas Search is planned for public listing projections. No empty financial models are presented as final schemas. Authentication collections and indexes are real; remaining schemas require design and review.

Web first; native React Native/Expo phase later, so there is intentionally no Android or mobile application code now.

## Pending architecture choices
Provider, launch geography, compliance, final permissions, accounting rules, production infrastructure, storage adapter, search indexing, audit/outbox, mobile identity, MFA and operational hardening remain open. The starter uses local-only MongoDB, Redis, MinIO and Mailpit as practical development defaults, not approved production providers.
