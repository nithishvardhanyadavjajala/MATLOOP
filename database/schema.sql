-- ReLoop Market (Loopora) MySQL Database Schema
-- Circular Economy B2B Reusable Materials Marketplace

CREATE DATABASE IF NOT EXISTS loopora_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE loopora_db;

CREATE TABLE IF NOT EXISTS users (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(120) NOT NULL,
    email VARCHAR(180) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(32) NOT NULL,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT uk_users_email UNIQUE (email),
    CONSTRAINT chk_users_role CHECK (role IN ('SUPPLIER', 'BUYER', 'NETWORK_VERIFIER'))
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS business_profiles (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT NOT NULL,
    organization_name VARCHAR(180) NOT NULL,
    business_type VARCHAR(100) NOT NULL,
    phone VARCHAR(40),
    address VARCHAR(255),
    city VARCHAR(100),
    service_area VARCHAR(150),
    verification_status VARCHAR(32) NOT NULL DEFAULT 'PENDING',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT uk_business_profiles_user UNIQUE (user_id),
    CONSTRAINT fk_business_profiles_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
    CONSTRAINT chk_business_verification CHECK (verification_status IN ('PENDING', 'VERIFIED', 'REJECTED'))
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS materials (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    supplier_id BIGINT NOT NULL,
    title VARCHAR(180) NOT NULL,
    category VARCHAR(60) NOT NULL,
    description TEXT NOT NULL,
    composition VARCHAR(255) NOT NULL,
    dimensions VARCHAR(150),
    quantity DECIMAL(12, 2) NOT NULL,
    available_quantity DECIMAL(12, 2) NOT NULL,
    reserved_quantity DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
    unit VARCHAR(40) NOT NULL,
    condition_grade VARCHAR(40) NOT NULL,
    location VARCHAR(180) NOT NULL,
    city VARCHAR(100),
    area_code VARCHAR(30),
    latitude DOUBLE,
    longitude DOUBLE,
    availability_start DATE,
    availability_end DATE,
    pickup_terms TEXT NOT NULL,
    status VARCHAR(40) NOT NULL DEFAULT 'ACTIVE',
    version BIGINT NOT NULL DEFAULT 0,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_materials_supplier FOREIGN KEY (supplier_id) REFERENCES users (id),
    CONSTRAINT chk_materials_qty CHECK (quantity > 0 AND available_quantity >= 0 AND reserved_quantity >= 0),
    CONSTRAINT chk_materials_condition CHECK (condition_grade IN ('NEW_SURPLUS', 'LIKE_NEW', 'GOOD', 'FAIR', 'REFURBISHED')),
    CONSTRAINT chk_materials_status CHECK (status IN ('ACTIVE', 'PARTIALLY_RESERVED', 'RESERVED', 'EXHAUSTED', 'FLAGGED', 'SUSPENDED', 'ARCHIVED'))
) ENGINE=InnoDB;

CREATE INDEX idx_materials_category ON materials (category);
CREATE INDEX idx_materials_condition ON materials (condition_grade);
CREATE INDEX idx_materials_status ON materials (status);
CREATE INDEX idx_materials_city ON materials (city);
CREATE INDEX idx_materials_supplier ON materials (supplier_id);
CREATE INDEX idx_materials_created ON materials (created_at);

CREATE TABLE IF NOT EXISTS material_images (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    listing_id BIGINT NOT NULL,
    file_url VARCHAR(500) NOT NULL,
    file_name VARCHAR(255),
    content_type VARCHAR(100),
    file_size BIGINT,
    display_order INT NOT NULL DEFAULT 0,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_material_images_listing FOREIGN KEY (listing_id) REFERENCES materials (id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE INDEX idx_material_images_listing ON material_images (listing_id);

CREATE TABLE IF NOT EXISTS material_requests (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    listing_id BIGINT NOT NULL,
    buyer_id BIGINT NOT NULL,
    requested_qty DECIMAL(12, 2) NOT NULL,
    agreed_qty DECIMAL(12, 2),
    quoted_price DECIMAL(12, 2),
    proposed_terms TEXT,
    preferred_pickup_date DATE,
    status VARCHAR(40) NOT NULL DEFAULT 'PENDING',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_requests_listing FOREIGN KEY (listing_id) REFERENCES materials (id),
    CONSTRAINT fk_requests_buyer FOREIGN KEY (buyer_id) REFERENCES users (id),
    CONSTRAINT chk_requests_qty CHECK (requested_qty > 0),
    CONSTRAINT chk_requests_status CHECK (status IN ('PENDING', 'COUNTERED_BY_SUPPLIER', 'COUNTERED_BY_BUYER', 'ACCEPTED', 'REJECTED', 'CANCELLED'))
) ENGINE=InnoDB;

CREATE INDEX idx_requests_listing ON material_requests (listing_id);
CREATE INDEX idx_requests_buyer ON material_requests (buyer_id);
CREATE INDEX idx_requests_status ON material_requests (status);

CREATE TABLE IF NOT EXISTS request_negotiations (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    request_id BIGINT NOT NULL,
    sender_id BIGINT NOT NULL,
    sender_role VARCHAR(32) NOT NULL,
    action_type VARCHAR(32) NOT NULL,
    proposed_qty DECIMAL(12, 2),
    proposed_price DECIMAL(12, 2),
    proposed_terms TEXT,
    message TEXT,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_negotiations_request FOREIGN KEY (request_id) REFERENCES material_requests (id) ON DELETE CASCADE,
    CONSTRAINT fk_negotiations_sender FOREIGN KEY (sender_id) REFERENCES users (id)
) ENGINE=InnoDB;

CREATE INDEX idx_negotiations_request ON request_negotiations (request_id);

CREATE TABLE IF NOT EXISTS exchanges (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    request_id BIGINT NOT NULL,
    listing_id BIGINT NOT NULL,
    supplier_id BIGINT NOT NULL,
    buyer_id BIGINT NOT NULL,
    agreed_qty DECIMAL(12, 2) NOT NULL,
    pickup_slot DATETIME,
    collection_location VARCHAR(255),
    schedule_notes TEXT,
    supplier_confirmed BOOLEAN NOT NULL DEFAULT FALSE,
    supplier_confirmed_qty DECIMAL(12, 2),
    supplier_confirmed_at DATETIME,
    buyer_confirmed BOOLEAN NOT NULL DEFAULT FALSE,
    buyer_confirmed_qty DECIMAL(12, 2),
    buyer_confirmed_at DATETIME,
    verified_qty DECIMAL(12, 2),
    status VARCHAR(40) NOT NULL DEFAULT 'RESERVED',
    completed_at DATETIME,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT uk_exchanges_request UNIQUE (request_id),
    CONSTRAINT fk_exchanges_request FOREIGN KEY (request_id) REFERENCES material_requests (id),
    CONSTRAINT fk_exchanges_listing FOREIGN KEY (listing_id) REFERENCES materials (id),
    CONSTRAINT fk_exchanges_supplier FOREIGN KEY (supplier_id) REFERENCES users (id),
    CONSTRAINT fk_exchanges_buyer FOREIGN KEY (buyer_id) REFERENCES users (id),
    CONSTRAINT chk_exchanges_qty CHECK (agreed_qty > 0),
    CONSTRAINT chk_exchanges_status CHECK (status IN ('RESERVED', 'SCHEDULED', 'SUPPLIER_HANDED_OVER', 'BUYER_COLLECTED', 'COMPLETED', 'DISPUTED', 'VERIFIED', 'CANCELLED'))
) ENGINE=InnoDB;

CREATE INDEX idx_exchanges_supplier ON exchanges (supplier_id);
CREATE INDEX idx_exchanges_buyer ON exchanges (buyer_id);
CREATE INDEX idx_exchanges_status ON exchanges (status);

CREATE TABLE IF NOT EXISTS handover_proofs (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    exchange_id BIGINT NOT NULL,
    submitted_by_id BIGINT,
    supplier_qty DECIMAL(12, 2),
    buyer_qty DECIMAL(12, 2),
    proof_url VARCHAR(500),
    notes TEXT,
    discrepancy_detected BOOLEAN NOT NULL DEFAULT FALSE,
    confirmed_at DATETIME,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT uk_handover_proof_exchange UNIQUE (exchange_id),
    CONSTRAINT fk_handover_exchange FOREIGN KEY (exchange_id) REFERENCES exchanges (id) ON DELETE CASCADE,
    CONSTRAINT fk_handover_submitter FOREIGN KEY (submitted_by_id) REFERENCES users (id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS listing_flags (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    listing_id BIGINT NOT NULL,
    reporter_id BIGINT NOT NULL,
    verifier_id BIGINT,
    reason VARCHAR(100) NOT NULL,
    description TEXT,
    status VARCHAR(40) NOT NULL DEFAULT 'OPEN',
    resolution_notes TEXT,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    resolved_at DATETIME,
    CONSTRAINT fk_flags_listing FOREIGN KEY (listing_id) REFERENCES materials (id),
    CONSTRAINT fk_flags_reporter FOREIGN KEY (reporter_id) REFERENCES users (id),
    CONSTRAINT fk_flags_verifier FOREIGN KEY (verifier_id) REFERENCES users (id),
    CONSTRAINT chk_flags_status CHECK (status IN ('OPEN', 'UNDER_REVIEW', 'APPROVED_LISTING', 'REJECTED_LISTING'))
) ENGINE=InnoDB;

CREATE INDEX idx_flags_listing ON listing_flags (listing_id);
CREATE INDEX idx_flags_status ON listing_flags (status);

CREATE TABLE IF NOT EXISTS exchange_verifications (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    exchange_id BIGINT NOT NULL,
    verifier_id BIGINT NOT NULL,
    decision VARCHAR(40) NOT NULL,
    verified_qty DECIMAL(12, 2) NOT NULL,
    notes TEXT,
    verified_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_verifications_exchange FOREIGN KEY (exchange_id) REFERENCES exchanges (id),
    CONSTRAINT fk_verifications_verifier FOREIGN KEY (verifier_id) REFERENCES users (id),
    CONSTRAINT chk_verifications_decision CHECK (decision IN ('VERIFIED', 'DISPUTE_RESOLVED', 'REJECTED'))
) ENGINE=InnoDB;

CREATE INDEX idx_verifications_exchange ON exchange_verifications (exchange_id);

CREATE TABLE IF NOT EXISTS notifications (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT NOT NULL,
    title VARCHAR(180) NOT NULL,
    message TEXT NOT NULL,
    type VARCHAR(50) NOT NULL,
    reference_type VARCHAR(50),
    reference_id BIGINT,
    is_read BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_notifications_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE INDEX idx_notifications_user_read ON notifications (user_id, is_read);

CREATE TABLE IF NOT EXISTS stored_files (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    file_key VARCHAR(180) NOT NULL,
    file_name VARCHAR(255),
    content_type VARCHAR(100) NOT NULL,
    file_size BIGINT NOT NULL,
    file_data LONGBLOB NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uk_stored_files_key UNIQUE (file_key)
) ENGINE=InnoDB;
