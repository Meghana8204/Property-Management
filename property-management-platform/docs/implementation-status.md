# Iterative backend plan

Baseline: SAD-001 v1.0. All requirements preserve full property management + rental marketplace, residential/commercial, seven primary roles, web first and future mobile support.

| Order | Work item | Status |
|---|---|---|
| 0 | pnpm workspace, Express/TypeScript configuration, Mongoose connection, request ID, health/error standards | Implemented |
| 1 | Auth: email-first verification, password setup, login, JWT, rotation/replay, reset, logout, session validation | Implemented; isolated validation passed, live MongoDB test gate pending |
| 2 | Users: profile, verified contact, account lifecycle, disable/revocation and admin interface | Not started |
| 3 | Organizations, roles and permissions (dependency order reviewed together) | Not started |
| 4 | Audit foundations and scoped authorization | Not started |
| 5 | Owners, managers, properties, units, listings, media | Not started |
| 6 | Search, applications, screening, leases, tenants | Not started |
| 7 | Finance and payments, maintenance/vendors, inspections, support and governance (per SAD) | Not started |

The exact primary roles remain Property Owner; Tenant / Applicant; Property Manager; Maintenance Vendor / Technician; Finance Executive; Customer Support; Super Admin. No roles have been assigned in Auth. An anonymous browsing mode is not a role. Worker identities are not human roles.

## Completion and production gates

A new module starts only after implementation, validation, documentation and review of its predecessor. Auth is an initial executable increment, not approved for production. Remaining before production: external security review; privileged MFA/step-up before staff provisioning; distributed Redis-backed IP/account abuse controls and email abuse protection; durable audit/outbox-based asynchronous delivery and neutral response timing; key management and rotation with KMS/identity provider; breached-password checks; session/device management UI and centralized revocation on privilege changes; exact mobile identity flow; deployment TLS, ingress/trusted proxy, monitoring, provider configuration, privacy/retention and recovery. SMTP delivery is synchronous in this increment and may differ in timing; generic response content is not a complete anti-enumeration guarantee. The exact production parameters and providers remain open. The current local MongoDB setup has no auth only because it is loopback-bound and development-only. Production requires approved managed configuration.

Auth data: users (unique canonical email; verified, credentialVersion, disabled; one-time hashed verification/reset challenge); auth_sessions (random session ID, user ID, hashed current/prior refresh secrets, absolute expiry, rotation count, revocation). Unique challenge hash indexes; TTL on session expiry. No raw token or password persisted. The users collection is a minimal bridge to the next module, not a finalized database design.

## Validation in the authoring environment

TypeScript type checking, build, and 14 isolated HTTP/cryptography tests passed. Two additional live MongoDB tests are included. Attempts to launch MongoDB 8 and 7 inside this environment were blocked by runtime restrictions, so database integration is not verified. Run the live suite against a local test database before starting Users. SMTP delivery uses a fake mailer in tests; verify the real SMTP adapter through the Mailpit smoke test locally.

## Full-monorepo extension
The architecture starter adds React/Vite web screens, typed client/contracts, module-boundary scaffolds, Redis/BullMQ ping worker, local database/storage services, .env setup and Turbo build coordination. Auth remains the only domain with business endpoints. The remaining 34 modules are scaffolded, not completed. The local Compose stack and production infrastructure remain unverified in the authoring environment (Docker unavailable); run the local instructions. The proposed database collection catalog is NOT the complete approved database design.
