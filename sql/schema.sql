-- FindIT Database Schema - Final Version
-- PostgreSQL schema for Campus Lost & Found System

-- Users table
CREATE TABLE IF NOT EXISTS users (
    id VARCHAR(50) PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    short_name VARCHAR(100),
    initials VARCHAR(10),
    student_id VARCHAR(50) NOT NULL UNIQUE,
    department VARCHAR(255),
    email VARCHAR(255),
    phone VARCHAR(30),
    verification_method VARCHAR(20),
    is_verified BOOLEAN DEFAULT FALSE,
    password_hash TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

ALTER TABLE users ADD COLUMN IF NOT EXISTS password_hash TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS phone VARCHAR(30);
ALTER TABLE users ADD COLUMN IF NOT EXISTS verification_method VARCHAR(20);
ALTER TABLE users ADD COLUMN IF NOT EXISTS is_verified BOOLEAN DEFAULT FALSE;

-- OTP Codes table for email/SMS verification
CREATE TABLE IF NOT EXISTS otp_codes (
    id VARCHAR(50) PRIMARY KEY,
    user_id VARCHAR(50) NOT NULL,
    contact_value VARCHAR(255) NOT NULL,
    contact_type VARCHAR(10) NOT NULL, -- 'email' or 'phone'
    code_hash TEXT NOT NULL,
    purpose VARCHAR(20) NOT NULL, -- 'signup', 'password_reset', 'verify'
    expires_at TIMESTAMP NOT NULL,
    attempts INTEGER DEFAULT 0,
    consumed_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_otp_codes_user ON otp_codes(user_id);
CREATE INDEX IF NOT EXISTS idx_otp_codes_contact ON otp_codes(contact_value, contact_type);
CREATE INDEX IF NOT EXISTS idx_otp_codes_expires ON otp_codes(expires_at);

-- Items table
CREATE TABLE IF NOT EXISTS items (
    id VARCHAR(50) PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    category VARCHAR(100) NOT NULL,
    description TEXT,
    zone VARCHAR(100) NOT NULL,
    location_detail TEXT,
    date_found VARCHAR(20),
    reported_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    custody_status VARCHAR(100) DEFAULT 'Held by Finder',
    status VARCHAR(20) DEFAULT 'active',
    finder_id VARCHAR(50),
    finder_name VARCHAR(255),
    secret_question TEXT,
    secret_answer TEXT,
    handover_note TEXT,
    private_photo TEXT,
    recovered_at TIMESTAMP
);

-- Claims table
CREATE TABLE IF NOT EXISTS claims (
    id VARCHAR(50) PRIMARY KEY,
    item_id VARCHAR(50) NOT NULL,
    claimant_id VARCHAR(50) NOT NULL,
    claimant_name VARCHAR(255),
    answer TEXT,
    note TEXT,
    status VARCHAR(20) DEFAULT 'pending',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    reviewed_at TIMESTAMP,
    handover JSON,
    reviewer_notes TEXT
);

ALTER TABLE claims ADD COLUMN IF NOT EXISTS reviewer_notes TEXT;

-- Notifications table
CREATE TABLE IF NOT EXISTS notifications (
    id VARCHAR(50) PRIMARY KEY,
    type VARCHAR(100) NOT NULL,
    message TEXT NOT NULL,
    timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    read BOOLEAN DEFAULT FALSE,
    target_view VARCHAR(50),
    target_id VARCHAR(50),
    audience_user_id VARCHAR(50)
);

-- Create indexes after tables are created
CREATE INDEX IF NOT EXISTS idx_items_status ON items(status);
CREATE INDEX IF NOT EXISTS idx_items_zone ON items(zone);
CREATE INDEX IF NOT EXISTS idx_items_finder ON items(finder_id);
CREATE INDEX IF NOT EXISTS idx_items_created_at ON items(reported_at);

CREATE INDEX IF NOT EXISTS idx_claims_item ON claims(item_id);
CREATE INDEX IF NOT EXISTS idx_claims_claimant ON claims(claimant_id);
CREATE INDEX IF NOT EXISTS idx_claims_status ON claims(status);

CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(audience_user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_timestamp ON notifications(timestamp);
CREATE INDEX IF NOT EXISTS idx_notifications_read ON notifications(read);

-- Page views table for traffic tracking
CREATE TABLE IF NOT EXISTS page_views (
    id VARCHAR(50) PRIMARY KEY,
    page VARCHAR(100) NOT NULL,
    user_id VARCHAR(50),
    timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_page_views_timestamp ON page_views(timestamp);
CREATE INDEX IF NOT EXISTS idx_page_views_page ON page_views(page);

-- Insert demo data
INSERT INTO users (id, name, short_name, initials, student_id, department, email) VALUES
('USR-101', 'Tanmay Gupta', 'Tanmay', 'TG', 'MAINS-43925', 'B.Tech Computer Science', 'tanmay.gupta@campus.edu'),
('USR-102', 'Riya Sharma', 'Riya', 'RS', 'MAINS-44108', 'B.Sc Physics', 'riya.sharma@campus.edu'),
('USR-103', 'Arjun Mehta', 'Arjun', 'AM', 'MAINS-43712', 'B.Tech Mechanical Engineering', 'arjun.mehta@campus.edu')
ON CONFLICT (id) DO NOTHING;

INSERT INTO items (id, title, category, description, zone, location_detail, date_found, custody_status, status, finder_id, finder_name, secret_question, secret_answer, handover_note, recovered_at) VALUES
('ITM-1001', 'Black Charger', 'Electronics', 'Found plugged near a second-floor reading desk after evening study hours.', 'Library', '2nd Floor Reading Wing', '2026-11-18', 'Held by Finder', 'active', 'USR-101', 'Tanmay Gupta', 'What initials or text are written on the cable tape?', 'T: CS', 'Meet at Main Gate Guard Booth around 4:00 PM.', NULL),
('ITM-1002', 'Physics Notebook', 'Notebooks & Books', 'Handwritten lab notebook spotted near the corridor bench.', 'Science Block', 'Science Block Guard Booth', '2026-11-17', 'At Specific Guard Booth', 'active', 'USR-102', 'Riya Sharma', 'What topic is written on the first page header?', 'Optics Lab Readings', 'Collect from Science Block Guard Booth.', NULL),
('ITM-1003', 'Water Bottle', 'Water Bottles & Personal', 'Insulated metal bottle left on the corner bench.', 'Cafeteria', 'East Exit Wooden Bench', '2026-11-19', 'Left on Bench', 'active', 'USR-102', 'Riya Sharma', 'What colour sticker is placed near the base?', 'Yellow mountain sticker', 'Left on the east exit wooden bench.', NULL),
('ITM-1004', 'Bike Keys', 'Keys & Cards', 'Set of two-wheeler keys found along the walkway.', 'Main Gate', 'Main Gate Parking Walkway', '2026-11-19', 'Held by Finder', 'active', 'USR-101', 'Tanmay Gupta', 'What shape or symbol is on the attached keyring?', 'Blue helmet tag', 'Available near Main Gate Security Cabin after 5:00 PM.', NULL),
('ITM-1005', 'Earbuds Case', 'Audio & Accessories', 'Wireless audio charging case found on the basketball court.', 'Sports Complex', 'Sports Complex Guard Cabin', '2026-11-18', 'At Specific Guard Booth', 'active', 'USR-103', 'Arjun Mehta', 'What small mark or scratch is on the inside of the lid?', 'Blue dot near hinge', 'Collect from Sports Complex Guard Cabin with campus ID.', NULL),
('ITM-1006', 'Student ID Card', 'Keys & Cards', 'First-year campus ID card spotted on a cafeteria table.', 'Cafeteria', 'Admin Block Reception Desk', '2026-11-14', 'At Specific Guard Booth', 'recovered', 'USR-103', 'Arjun Mehta', 'What are the last four digits of the enrollment ID?', '4821', 'Collected from Admin Block reception desk.', '2026-11-15T10:15:00.000Z')
ON CONFLICT (id) DO NOTHING;

INSERT INTO claims (id, item_id, claimant_id, claimant_name, answer, note, status, created_at) VALUES
('CLM-2001', 'ITM-1001', 'USR-102', 'Riya Sharma', 'T: CS', 'I was sitting near the window sockets on the 2nd floor.', 'pending', '2026-11-19T09:30:00.000Z')
ON CONFLICT (id) DO NOTHING;

INSERT INTO claims (id, item_id, claimant_id, claimant_name, answer, note, status, created_at, reviewed_at, handover) VALUES
('CLM-2002', 'ITM-1002', 'USR-101', 'Tanmay Gupta', 'Optics Lab Readings', 'It also has a folded graph sheet inside.', 'approved', '2026-11-18T11:15:00.000Z', '2026-11-18T13:00:00.000Z', '{"pickupLocation":"Science Block Guard Booth","date":"2026-11-20","time":"4:00 PM","instructions":"Meet at Science Block Guard Booth with student ID."}')
ON CONFLICT (id) DO NOTHING;

INSERT INTO notifications (id, type, message, timestamp, read, target_view, target_id, audience_user_id) VALUES
('NTF-3001', 'New Ownership Claim', 'Riya Sharma submitted an ownership claim for Black Charger.', '2026-11-19T09:30:00.000Z', FALSE, 'review-claim', 'CLM-2001', 'USR-101'),
('NTF-3002', 'Claim Approved', 'Your claim for Physics Notebook was approved.', '2026-11-18T13:00:00.000Z', FALSE, 'handover', 'CLM-2002', 'USR-101'),
('NTF-3003', 'Item Recovered', 'Student ID Card was verified and marked as recovered.', '2026-11-15T10:15:00.000Z', TRUE, 'browse', NULL, 'ALL')
ON CONFLICT (id) DO NOTHING;