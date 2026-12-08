-- Photo bytes for hosts without a persistent disk (app.storage.mode=db, e.g. Render free tier).
-- With the default disk mode this table simply stays empty.
CREATE TABLE photo_files (
    file_path  VARCHAR(255) PRIMARY KEY,
    content    BYTEA        NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);
