# Redis and BullMQ
Local Redis is durable for the test queue (AOF, noeviction). Worker has an actual foundation-health queue and smoke producer; no business jobs are registered. Add transactional outbox, deduplication and separate queue policies before processing real business events. API does not depend on Redis yet. Production rate limits and caches remain pending.
