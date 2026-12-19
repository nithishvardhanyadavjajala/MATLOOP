-- Phase 3 safe schema hardening for MATLOOP (preserves all existing MySQL data)

ALTER TABLE email_outbox
    MODIFY COLUMN status VARCHAR(32) NOT NULL;

ALTER TABLE notifications
    MODIFY COLUMN type VARCHAR(50) NOT NULL;

ALTER TABLE direct_exchanges
    MODIFY COLUMN status VARCHAR(32) NOT NULL;

ALTER TABLE listing_flags
    MODIFY COLUMN status VARCHAR(32) NOT NULL;

CREATE TABLE IF NOT EXISTS audit_logs (
    id BIGINT NOT NULL AUTO_INCREMENT,
    actor_id BIGINT NULL,
    actor_email VARCHAR(180) NULL,
    actor_role VARCHAR(40) NULL,
    action VARCHAR(80) NOT NULL,
    resource_type VARCHAR(60) NOT NULL,
    resource_id BIGINT NULL,
    reference_code VARCHAR(80) NULL,
    previous_state VARCHAR(60) NULL,
    new_state VARCHAR(60) NULL,
    reason VARCHAR(500) NULL,
    created_at DATETIME(6) NOT NULL,
    PRIMARY KEY (id),
    KEY idx_audit_created (created_at),
    KEY idx_audit_resource (resource_type, resource_id),
    KEY idx_audit_action (action)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
