export interface Migration {
  id: string;
  sql: string;
}

export const MIGRATIONS: Migration[] = [
  {
    id: '001_initial_schema',
    sql: `
      CREATE EXTENSION IF NOT EXISTS "pgcrypto";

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
        spouse_ids TEXT[], 
        children_ids TEXT[], 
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
    `
  },
  {
    id: '002_add_nickname_and_metadata',
    sql: `
      -- Example of an incremental change
      ALTER TABLE family_members ADD COLUMN IF NOT EXISTS nickname TEXT;
      
      -- Add a flexible metadata column to audit logs for future proofing
      ALTER TABLE audit_logs ADD COLUMN IF NOT EXISTS metadata JSONB;
    `
  },
  {
    id: '003_remove_occupation_pob',
    sql: `
      ALTER TABLE family_members 
      DROP COLUMN IF EXISTS occupation,
      DROP COLUMN IF EXISTS place_of_birth;
    `
  },
  {
    id: '004_add_ceremonial_events',
    sql: `
      CREATE TABLE IF NOT EXISTS ceremonial_events (
        id TEXT PRIMARY KEY,
        title TEXT NOT NULL,
        lunar_day INTEGER NOT NULL,
        lunar_month INTEGER NOT NULL,
        lunar_year INTEGER, -- Null means recurring annually
        description TEXT,
        type TEXT DEFAULT 'OTHER',
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );
    `
  },
  {
    id: '005_add_user_email',
    sql: `
      ALTER TABLE auth_users 
      ADD COLUMN IF NOT EXISTS email TEXT,
      ADD COLUMN IF NOT EXISTS email_verified BOOLEAN DEFAULT false,
      ADD COLUMN IF NOT EXISTS verification_token TEXT,
      ADD COLUMN IF NOT EXISTS verification_expires TIMESTAMP WITH TIME ZONE;
      
      CREATE UNIQUE INDEX IF NOT EXISTS idx_auth_users_email ON auth_users(email) WHERE email IS NOT NULL;
    `
  }
];