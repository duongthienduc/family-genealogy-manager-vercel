import pool from './_lib/db.js';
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

      console.log(`Attempting login for user: ${username}`);

      // Check user
      let rows;
      try {
        const result = await pool.query('SELECT * FROM auth_users WHERE username = $1', [username]);
        rows = result.rows;
      } catch (dbError: any) {
        console.error("Database Query Error:", dbError);
        // Check for "relation does not exist" error (Postgres error code 42P01)
        if (dbError.code === '42P01') {
           return new Response(JSON.stringify({ 
             error: 'Database tables not found. Please visit /api/setup to initialize the database.' 
           }), { status: 500 });
        }
        throw dbError;
      }
      
      const user = rows[0];

      if (!user) {
          console.log("User not found in DB.");
          if (username === 'admin' && password === 'admin123') {
             return new Response(JSON.stringify({ error: 'User not found. Please ensure database is seeded.' }), { status: 401 });
          }
          return new Response(JSON.stringify({ error: 'Invalid credentials' }), { status: 401 });
      }

      const isValid = await bcrypt.compare(password, user.password_hash);

      if (isValid) {
        console.log("Password valid. Creating session.");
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
        console.log("Invalid password.");
        return new Response(JSON.stringify({ error: 'Invalid credentials' }), { status: 401 });
      }
    } catch (error) {
      console.error("Login Handler Error:", error);
      return new Response(JSON.stringify({ error: 'Server error' }), { status: 500 });
    }
  }
  
  return new Response(JSON.stringify({ error: 'Method not allowed' }), { status: 405 });
}