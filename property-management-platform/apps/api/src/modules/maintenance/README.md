# 17 — Maintenance

Status: planned scaffold; not an implemented business module.

Responsibility: Work orders, assignment, quotes and evidence.

Candidate collections (not finalized): work_orders, maintenance_assignments, maintenance_quotes, maintenance_invoices.

Before implementation: approve field schema, state transitions and applicable permissions. Add routes.ts (transport), controller.ts (HTTP), service.ts (domain/use cases), repository.ts (scoped persistence), model.ts (Mongoose), validator.ts (DTO), policy.ts (resource access) and tests. Export only public contracts. Do not create endpoints that bypass RBAC.
