-- Create database schema for review tracking system

CREATE TABLE IF NOT EXISTS reviews (
    id SERIAL PRIMARY KEY,
    review_id VARCHAR(255) UNIQUE,
    app_id VARCHAR(255),
    app_name VARCHAR(255),
    review_text TEXT,
    review_title VARCHAR(500),
    translated_review TEXT,
    rating INTEGER CHECK (rating >= 1 AND rating <= 5),
    review_date TIMESTAMP,
    country VARCHAR(10),
    review_language VARCHAR(10),
    platform VARCHAR(50),
    author VARCHAR(255),
    ai_label VARCHAR(500),
    semantic_categories VARCHAR(500),
    sentiment VARCHAR(50),
    app_version VARCHAR(50),
    version_code VARCHAR(50),
    device_name VARCHAR(255),
    os VARCHAR(100),
    likes INTEGER DEFAULT 0,
    dislikes INTEGER DEFAULT 0,
    permalink TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT unique_review_composite UNIQUE (app_id, author, review_date, review_text)
);

CREATE TABLE IF NOT EXISTS summaries (
    id SERIAL PRIMARY KEY,
    date_range_start DATE,
    date_range_end DATE,
    total_reviews INTEGER,
    average_rating DECIMAL(3,2),
    ai_summary TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_reviews_date ON reviews(review_date);
CREATE INDEX IF NOT EXISTS idx_reviews_rating ON reviews(rating);
CREATE INDEX IF NOT EXISTS idx_reviews_platform ON reviews(platform);
CREATE INDEX IF NOT EXISTS idx_reviews_app_id ON reviews(app_id);
CREATE INDEX IF NOT EXISTS idx_reviews_version ON reviews(app_version);
CREATE INDEX IF NOT EXISTS idx_reviews_country ON reviews(country);
CREATE INDEX IF NOT EXISTS idx_reviews_device ON reviews(device_name);
CREATE INDEX IF NOT EXISTS idx_reviews_os ON reviews(os);
CREATE INDEX IF NOT EXISTS idx_summaries_date_range ON summaries(date_range_start, date_range_end);