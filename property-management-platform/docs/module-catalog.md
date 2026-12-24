# Module catalog

35 logical modules from SAD-001. Only Auth has executable business endpoints.

| # | Folder | Responsibility | Candidate collections | Status |
|---|---|---|---|---|
|1|apps/api/src/modules/auth|Identity and session lifecycle|users, auth_sessions|Implemented; live Mongo tests pending|
|2|apps/api/src/modules/users|Account profiles and status|users|Planned scaffold|
|3|apps/api/src/modules/roles-permissions|Role definitions, permission grants and resource policies|roles, permissions|Planned scaffold|
|4|apps/api/src/modules/organizations|Organizations and scoped memberships|organizations, memberships|Planned scaffold|
|5|apps/api/src/modules/properties|Property registration and verification|properties, property_documents|Planned scaffold|
|6|apps/api/src/modules/units|Rentable units and occupancy reservation|units, occupancy_reservations|Planned scaffold|
|7|apps/api/src/modules/listings|Publication and approved public projection|listings|Planned scaffold|
|8|apps/api/src/modules/media|File metadata, scan and approved assets|media|Planned scaffold|
|9|apps/api/src/modules/search|Public search, favourites and viewing enquiries|saved_searches, favourites, enquiries, viewing_appointments|Planned scaffold|
|10|apps/api/src/modules/applications|Rental applications and decisions|applications|Planned scaffold|
|11|apps/api/src/modules/screening|Consent-based applicant checks|screening_records|Planned scaffold|
|12|apps/api/src/modules/leases|Contracts, signing and renewals|leases, lease_documents|Planned scaffold|
|13|apps/api/src/modules/tenants|Tenant onboarding and lifecycle|tenants|Planned scaffold|
|14|apps/api/src/modules/owners|Owner profiles and ownership relations|owners|Planned scaffold|
|15|apps/api/src/modules/property-managers|Manager profile and scoped assignments|property_manager_profiles (proposed)|Planned scaffold|
|16|apps/api/src/modules/vendors|Maintenance vendor profiles|vendors|Planned scaffold|
|17|apps/api/src/modules/maintenance|Work orders, assignment, quotes and evidence|work_orders, maintenance_assignments, maintenance_quotes, maintenance_invoices|Planned scaffold|
|18|apps/api/src/modules/inspections|Inspection findings and schedules|inspections|Planned scaffold|
|19|apps/api/src/modules/support|Ticket lifecycle and resolution|tickets|Planned scaffold|
|20|apps/api/src/modules/complaints|Formal complaint cases|complaints|Planned scaffold|
|21|apps/api/src/modules/escalations|Escalation state and SLA handling|escalations|Planned scaffold|
|22|apps/api/src/modules/communication|Conversations and messages|conversations, messages|Planned scaffold|
|23|apps/api/src/modules/notifications|Templates and delivery events|notifications|Planned scaffold|
|24|apps/api/src/modules/finance|Balanced ledger, reconciliation and payouts|ledger_entries, reconciliation_batches, owner_statements, payouts|Planned scaffold|
|25|apps/api/src/modules/invoices|Billing obligations and adjustments|invoices|Planned scaffold|
|26|apps/api/src/modules/payments|Checkout and provider confirmation|payments|Planned scaffold|
|27|apps/api/src/modules/deposits|Deposit liabilities and settlement|deposits|Planned scaffold|
|28|apps/api/src/modules/expenses|Expense verification and approval|expenses|Planned scaffold|
|29|apps/api/src/modules/refunds|Refund requests and reversals|refunds|Planned scaffold|
|30|apps/api/src/modules/reviews|Eligible reviews and moderation|reviews|Planned scaffold|
|31|apps/api/src/modules/reports|Scoped reporting and exports|report projections (proposed)|Planned scaffold|
|32|apps/api/src/modules/analytics|Aggregates and metrics|analytics projections (proposed)|Planned scaffold|
|33|apps/api/src/modules/administration|Governance and regional policies|system_settings, regional_policy_versions|Planned scaffold|
|34|apps/api/src/modules/audit|Append-only audit history|audit_logs|Planned scaffold|
|35|apps/api/src/modules/integrations|Provider adapters and webhook records|webhook_events, integration_logs|Planned scaffold|
