
CREATE TABLE IF NOT EXISTS properties (
    id VARCHAR(64) PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    street VARCHAR(255),
    city VARCHAR(100),
    state VARCHAR(50),
    zip_code VARCHAR(20),
    price NUMERIC(12, 2),
    bedrooms INTEGER,
    bathrooms NUMERIC(3, 1),
    square_feet INTEGER,
    image_url TEXT,
    image_alt TEXT,
    property_type VARCHAR(50)
);

CREATE TABLE IF NOT EXISTS sponsors (
    id VARCHAR(64) PRIMARY KEY,
    business_name VARCHAR(255) NOT NULL,
    headline TEXT,
    cta_text VARCHAR(100),
    target_url TEXT,
    logo_url TEXT,
    logo_alt TEXT
);

CREATE TABLE IF NOT EXISTS sponsor_clicks (
    id SERIAL PRIMARY KEY,
    sponsor_id VARCHAR(64) REFERENCES sponsors(id),
    clicked_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS property_inquiries (
    id SERIAL PRIMARY KEY,
    property_id VARCHAR(64) REFERENCES properties(id),
    customer_name VARCHAR(150) NOT NULL,
    customer_email VARCHAR(255) NOT NULL,
    message TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

INSERT INTO properties (
    id, title, street, city, state, zip_code, price,
    bedrooms, bathrooms, square_feet, image_url, image_alt, property_type
)
VALUES
(
    'prop-101',
    'Mid-Century Modern Villa',
    '123 Oak Street',
    'Pasadena',
    'CA',
    '91101',
    1250000,
    4,
    3,
    2400,
    'https://images.unsplash.com/photo-1600585154340-be6161a56a0c',
    'Modern villa exterior',
    'single-family'
),
(
    'prop-102',
    'Downtown High-Rise Loft',
    '456 Grand Avenue',
    'Los Angeles',
    'CA',
    '90012',
    850000,
    2,
    2,
    1400,
    'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c',
    'Modern apartment interior',
    'condo'
),
(
    'prop-103',
    'Craftsman Family Residence',
    '789 Pine Avenue',
    'Long Beach',
    'CA',
    '90802',
    975000,
    3,
    2,
    1900,
    'https://images.unsplash.com/photo-1600566753086-00f18fb6b3ea',
    'Craftsman style home',
    'single-family'
)
ON CONFLICT (id) DO NOTHING;

INSERT INTO sponsors (
    id, business_name, headline, cta_text, target_url, logo_url, logo_alt
)
VALUES (
    'spon-01',
    'Pacific Coast Mortgage',
    'Lock in 30-year fixed rates under 5.8% this week only.',
    'Check Eligibility',
    'https://example.com/rates',
    'https://via.placeholder.com/100',
    'Pacific Coast Mortgage logo'
)
ON CONFLICT (id) DO NOTHING;
