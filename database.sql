-- Create database
CREATE DATABASE pastebin_db;

-- Connect to database
\c pastebin_db;

-- Create pastes table
CREATE TABLE pastes (
    id VARCHAR(16) PRIMARY KEY,
    content TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    expires_at TIMESTAMP WITH TIME ZONE,
    max_views INTEGER,
    view_count INTEGER DEFAULT 0,
    is_active BOOLEAN DEFAULT TRUE,
    CONSTRAINT valid_max_views CHECK (max_views IS NULL OR max_views >= 1)
);

-- Indexes for performance
CREATE INDEX idx_pastes_expires_at ON pastes(expires_at) WHERE expires_at IS NOT NULL;
CREATE INDEX idx_pastes_is_active ON pastes(is_active);
CREATE INDEX idx_pastes_created_at ON pastes(created_at DESC);

-- Optional: Cleanup function for expired pastes
CREATE OR REPLACE FUNCTION deactivate_expired_pastes()
RETURNS void AS $$
BEGIN
    UPDATE pastes 
    SET is_active = FALSE 
    WHERE (expires_at < CURRENT_TIMESTAMP AND is_active = TRUE)
       OR (max_views IS NOT NULL AND view_count >= max_views AND is_active = TRUE);
END;
$$ LANGUAGE plpgsql;