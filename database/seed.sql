-- ReLoop Market Representative SQL Seed Data (MySQL)
-- Note: The Spring Boot application also includes DataSeeder.java which automatically
-- hashes passwords with BCrypt and seeds demo records when the users table is empty.
-- Password for all demo users below (when seeded by DataSeeder): Demo@1234

USE loopora_db;

INSERT IGNORE INTO users (id, name, email, password_hash, role, active) VALUES
(1, 'Arjun Mehta', 'supplier@reloop.market', '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', 'SUPPLIER', TRUE),
(2, 'Meera Nair', 'events@reloop.market', '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', 'SUPPLIER', TRUE),
(3, 'Rohan Kulkarni', 'buyer@reloop.market', '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', 'BUYER', TRUE),
(4, 'Ananya Rao', 'makers@reloop.market', '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', 'BUYER', TRUE),
(5, 'Dr. Kavita Sharma', 'verifier@reloop.market', '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', 'NETWORK_VERIFIER', TRUE);

INSERT IGNORE INTO business_profiles (id, user_id, organization_name, business_type, phone, address, city, service_area, verification_status) VALUES
(1, 1, 'GreenMill Woodworks Pvt Ltd', 'Manufacturer', '+91-98450-11223', 'Plot 42, Peenya Industrial Area', 'Bengaluru', '560058', 'VERIFIED'),
(2, 2, 'StageCraft Expo & Fixtures', 'Event Organizer', '+91-98450-44556', 'Sector 14, Whitefield Hub', 'Bengaluru', '560066', 'VERIFIED'),
(3, 3, 'EcoBuild Modular Studio', 'Design & Build Studio', '+91-98450-77889', 'Indiranagar 100ft Rd', 'Bengaluru', '560038', 'VERIFIED'),
(4, 4, 'Community Repair Collective', 'Community Repair Lab', '+91-98450-99001', 'Jayanagar 4th Block', 'Bengaluru', '560011', 'VERIFIED'),
(5, 5, 'Circularity Trust Council', 'Network Verification Body', '+91-98450-00112', 'MG Road Civic Center', 'Bengaluru', '560001', 'VERIFIED');

INSERT IGNORE INTO materials (id, supplier_id, title, category, description, composition, dimensions, quantity, available_quantity, reserved_quantity, unit, condition_grade, location, city, area_code, pickup_terms, status, version) VALUES
(1, 1, 'Kiln-Dried Birch Plywood Offcuts', 'WOOD', 'Clean CNC-cut birch plywood sheets left over from cabinetry batch production.', '100% FSC Baltic Birch Veneer Core', '1200mm x 600mm x 18mm', 180.00, 140.00, 40.00, 'sheets', 'NEW_SURPLUS', 'Peenya Phase II, Dock 4, Bengaluru', 'Bengaluru', '560058', 'Forklift loading available Mon-Sat 9:00-17:00.', 'PARTIALLY_RESERVED', 0),
(2, 2, 'Modular Anodized Aluminum Stage Trusses', 'EVENT_FIXTURES', 'Reusable interlocking 2m aluminum box truss segments used for two indoor tech summits.', '6082-T6 Structural Aluminum Alloy', '2000mm x 290mm x 290mm', 45.00, 45.00, 0.00, 'pieces', 'LIKE_NEW', 'Whitefield Expo Warehouse, Bengaluru', 'Bengaluru', '560066', 'Pickup by appointment with 24h notice.', 'ACTIVE', 0),
(3, 1, 'Heavy-Duty Collapsible HDPE Euro Crates', 'PACKAGING', 'Sanitized reusable ventilated plastic crates suitable for dry component transport.', 'Recyclable High-Density Polyethylene (HDPE)', '600mm x 400mm x 220mm', 320.00, 220.00, 100.00, 'units', 'GOOD', 'Peenya Phase II, Dock 2, Bengaluru', 'Bengaluru', '560058', 'Palletized in stacks of 40.', 'PARTIALLY_RESERVED', 0);
