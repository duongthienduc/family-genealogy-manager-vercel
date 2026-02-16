import pool from './_lib/db.js';
import bcrypt from 'bcryptjs';
import { randomUUID } from 'crypto';

export const config = {
  runtime: 'nodejs',
};

export default async function handler(req: any, res: any) {
  if (req.method === 'POST') {
    try {
      // Vercel parses the body automatically for application/json
      const { username, password } = req.body;

      if (!username || !password) {
        return res.status(400).json({ error: 'Username and Password required' });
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
           return res.status(500).json({ 
             error: 'Database tables not found. Please visit /api/setup to initialize the database.' 
           });
        }
        throw dbError;
      }
      
      const user = rows[0];

      if (!user) {
          console.log("User not found in DB.");
          if (username === 'admin' && password === 'admin123') {
             return res.status(401).json({ error: 'User not found. Please ensure database is seeded.' });
          }
          return res.status(401).json({ error: 'Invalid credentials' });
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

        return res.status(200).json({ 
            success: true, 
            token,
            user: {
                id: user.id,
                username: user.username,
                role: user.role
            }
        });
      } else {
        console.log("Invalid password.");
        return res.status(401).json({ error: 'Invalid credentials' });
      }
    } catch (error) {
      console.error("Login Handler Error:", error);
      return res.status(500).json({ error: 'Server error' });
    }
  }
  
  return res.status(405).json({ error: 'Method not allowed' });
}