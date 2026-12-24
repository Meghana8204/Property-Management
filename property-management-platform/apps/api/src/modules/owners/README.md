# 14 — Owners

Status: planned scaffold; not an implemented business module.

Responsibility: Owner profiles and ownership relations.

Candidate collections (not finalized): owners.

Before implementation: approve field schema, state transitions and applicable permissions. Add routes.ts (transport), controller.ts (HTTP), service.ts (domain/use cases), repository.ts (scoped persistence), model.ts (Mongoose), validator.ts (DTO), policy.ts (resource access) and tests. Export only public contracts. Do not create endpoints that bypass RBAC.
