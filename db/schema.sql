-- Cloudflare D1 schema for Personal Dairy Manager
-- Database: personal-dairy-manager (0fe2ce80-ceef-4ef9-bba9-771f0d5bc24f)

CREATE TABLE IF NOT EXISTS items (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('url', 'note', 'youtube', 'reminder')),
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  tags TEXT NOT NULL DEFAULT '[]',
  favorite INTEGER NOT NULL DEFAULT 0,
  archived INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  reminder_date TEXT,
  reminder_sent INTEGER NOT NULL DEFAULT 0,
  reminder_phone TEXT,
  reminder_email TEXT,
  metadata TEXT
);

CREATE INDEX IF NOT EXISTS idx_items_user_created ON items (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_items_user_type ON items (user_id, type);
