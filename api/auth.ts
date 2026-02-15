import pool from '../lib/db';
import bcrypt from 'bcryptjs';
import { randomUUID } from 'crypto';

export const config = {
  runtime: 'nodejs',
};

export default async function handler(req: Request) {
  if (req.method === 'POST') {
    try {
      const body = await req.json();
      const { username, password } = body;

      if (!username || !password) {
        return new Response(JSON.stringify({ error: 'Username and Password required' }), { status: 400 });
      }

      // Check user
      const { rows } = await pool.query('SELECT * FROM auth_users WHERE username = $1', [username]);
      const user = rows[0];

      // Fallback for first run/demo if DB is empty (Optional safety net, though SQL seed is preferred)
      if (!user && username === 'admin' && password === 'admin123') {
           // We could auto-create here, but let's rely on the user running schema.sql
           // or we can return a specific error telling them to seed.
           return new Response(JSON.stringify({ error: 'User not found. Please ensure database is seeded.' }), { status: 401 });
      }

      if (user && await bcrypt.compare(password, user.password_hash)) {
        // Create Session
        const token = randomUUID();
        // Expires in 24 hours
        const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();

        await pool.query(
            'INSERT INTO auth_sessions (token, user_id, expires_at) VALUES ($1, $2, $3)',
            [token, user.id, expiresAt]
        );

        return new Response(JSON.stringify({ success: true, token }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' }
        });
      } else {
        return new Response(JSON.stringify({ error: 'Invalid credentials' }), { status: 401 });
      }
    } catch (error) {
      console.error(error);
      return new Response(JSON.stringify({ error: 'Server error' }), { status: 500 });
    }
  }
  
  return new Response(JSON.stringify({ error: 'Method not allowed' }), { status: 405 });
}