-- Run this SQL in your Neon Console to create the tables

CREATE TABLE IF NOT EXISTS family_members (
  id TEXT PRIMARY KEY,
  first_name TEXT NOT NULL,
  last_name TEXT NOT NULL,
  gender TEXT NOT NULL,
  birth_date DATE,
  death_date DATE,
  is_alive BOOLEAN DEFAULT true,
  photo_url TEXT,
  father_id TEXT,
  mother_id TEXT,
  spouse_ids TEXT[], -- Postgres Array of Strings
  children_ids TEXT[], -- Postgres Array of Strings
  occupation TEXT,
  place_of_birth TEXT,
  biography TEXT,
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS audit_logs (
  id SERIAL PRIMARY KEY,
  action TEXT NOT NULL,
  details TEXT,
  actor TEXT DEFAULT 'Admin',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Authentication Tables
CREATE TABLE IF NOT EXISTS auth_users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  username TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  role TEXT DEFAULT 'ADMIN',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS auth_sessions (
  token TEXT PRIMARY KEY,
  user_id UUID REFERENCES auth_users(id) ON DELETE CASCADE,
  expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- --- SEED DATA INSTRUCTIONS ---

-- To create your first admin user:
-- 1. Run: node scripts/hashPassword.js "your_password" locally.
-- 2. Replace 'YOUR_HASH' below with the output and run this SQL:

-- INSERT INTO auth_users (username, password_hash)
-- VALUES ('admin', 'YOUR_HASH')
-- ON CONFLICT (username) DO NOTHING;
