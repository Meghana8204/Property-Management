# 32 — Analytics

Status: planned scaffold; not an implemented business module.

Responsibility: Aggregates and metrics.

Candidate collections (not finalized): analytics projections (proposed).

Before implementation: approve field schema, state transitions and applicable permissions. Add routes.ts (transport), controller.ts (HTTP), service.ts (domain/use cases), repository.ts (scoped persistence), model.ts (Mongoose), validator.ts (DTO), policy.ts (resource access) and tests. Export only public contracts. Do not create endpoints that bypass RBAC.
