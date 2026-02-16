import pool from './_lib/db.js';

export const config = {
  runtime: 'nodejs',
};

export default async function handler(req: Request) {
  try {
    const schemaSql = `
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
    `;

    await pool.query(schemaSql);
    
    return new Response(JSON.stringify({ 
      success: true, 
      message: "Database initialized successfully. Tables created." 
    }), {
      status: 200, 
      headers: { 'Content-Type': 'application/json' }
    });
  } catch (error: any) {
    console.error('Setup error:', error);
    return new Response(JSON.stringify({ 
      error: 'Failed to setup database', 
      details: error.message 
    }), { status: 500 });
  }
}