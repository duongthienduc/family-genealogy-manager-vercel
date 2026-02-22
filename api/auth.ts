import pool from './_lib/db.js';
import bcrypt from 'bcryptjs';
import { randomUUID } from 'crypto';
import { verifySession, getUserFromSession } from './_lib/auth.js';

export const config = {
  runtime: 'nodejs',
};

export default async function handler(req: any, res: any) {
  // Validate Session Endpoint
  if (req.method === 'GET') {
    const authHeader = req.headers.authorization;
    const token = authHeader?.replace('Bearer ', '');
    
    if (!token || !(await verifySession(token))) {
      return res.status(401).json({ error: 'Invalid session' });
    }

    // Updated to return email fields using the raw session query inside getUserFromSession or modifying it there.
    // However, getUserFromSession is in _lib/auth.ts. Let's do a direct query here to be safe and extend it.
    try {
        const { rows } = await pool.query(`
            SELECT u.id, u.username, u.role, u.email, u.email_verified
            FROM auth_sessions s
            JOIN auth_users u ON s.user_id = u.id
            WHERE s.token = $1 AND s.expires_at > NOW()
        `, [token]);
        
        const user = rows[0];

        if (!user) return res.status(401).json({ error: 'User not found' });

        return res.status(200).json({
            id: user.id,
            username: user.username,
            role: user.role,
            email: user.email,
            emailVerified: user.email_verified
        });
    } catch (e) {
         return res.status(500).json({ error: 'Database error' });
    }
  }

  // Login Endpoint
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
                role: user.role,
                // Although not strictly needed for the immediate login response payload logic used in frontend currently, 
                // it's good practice. The frontend currently re-validates session on load usually.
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