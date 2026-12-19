ALTER TABLE users
    ADD COLUMN warning_count INT NOT NULL DEFAULT 0,
    ADD COLUMN suspended_until TIMESTAMP NULL,
    ADD COLUMN blacklisted BOOLEAN NOT NULL DEFAULT FALSE,
    ADD COLUMN ban_reason VARCHAR(500) NULL;

ALTER TABLE exchanges
    ADD COLUMN dispute_photo_url VARCHAR(500) NULL,
    ADD COLUMN dispute_reason VARCHAR(500) NULL,
    ADD COLUMN dispute_notes TEXT NULL,
    ADD COLUMN dispute_raised_at TIMESTAMP NULL,
    ADD COLUMN verifier_intimated_at TIMESTAMP NULL,
    ADD COLUMN verifier_intimation_message TEXT NULL,
    ADD COLUMN verifier_requested_resolution VARCHAR(40) NULL,
    ADD COLUMN supplier_dispute_response TEXT NULL,
    ADD COLUMN supplier_dispute_action VARCHAR(40) NULL,
    ADD COLUMN supplier_responded_at TIMESTAMP NULL,
    ADD COLUMN dispute_escalation_level INT NOT NULL DEFAULT 0,
    ADD COLUMN management_refund_issued BOOLEAN NOT NULL DEFAULT FALSE,
    ADD COLUMN management_refund_amount DECIMAL(12,2) NULL,
    ADD COLUMN management_refund_at TIMESTAMP NULL;
