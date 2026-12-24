# 33 — Administration

Status: planned scaffold; not an implemented business module.

Responsibility: Governance and regional policies.

Candidate collections (not finalized): system_settings, regional_policy_versions.

Before implementation: approve field schema, state transitions and applicable permissions. Add routes.ts (transport), controller.ts (HTTP), service.ts (domain/use cases), repository.ts (scoped persistence), model.ts (Mongoose), validator.ts (DTO), policy.ts (resource access) and tests. Export only public contracts. Do not create endpoints that bypass RBAC.
