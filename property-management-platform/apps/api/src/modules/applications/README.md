# 10 — Applications

Status: planned scaffold; not an implemented business module.

Responsibility: Rental applications and decisions.

Candidate collections (not finalized): applications.

Before implementation: approve field schema, state transitions and applicable permissions. Add routes.ts (transport), controller.ts (HTTP), service.ts (domain/use cases), repository.ts (scoped persistence), model.ts (Mongoose), validator.ts (DTO), policy.ts (resource access) and tests. Export only public contracts. Do not create endpoints that bypass RBAC.
