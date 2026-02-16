import pool from './_lib/db.js';
import { verifySession, getUserFromSession } from './_lib/auth.js';
import bcrypt from 'bcryptjs';

export const config = {
  runtime: 'nodejs',
};

export default async function handler(req: any, res: any) {
  // 1. Security Check: Verify Session
  const authHeader = req.headers.authorization;
  const token = authHeader?.replace('Bearer ', '');
  
  if (!token || !(await verifySession(token))) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  // 2. Security Check: Verify Role is ADMIN
  const currentUser = await getUserFromSession(token);
  if (!currentUser || currentUser.role !== 'ADMIN') {
      return res.status(403).json({ error: 'Forbidden: Admins only' });
  }

  // GET: List Users
  if (req.method === 'GET') {
    try {
      const { rows } = await pool.query('SELECT id, username, role, created_at FROM auth_users ORDER BY created_at DESC');
      // Normalize keys to camelCase for frontend
      const users = rows.map((r: any) => ({
          id: r.id,
          username: r.username,
          role: r.role,
          createdAt: r.created_at
      }));
      return res.status(200).json(users);
    } catch (error) {
      console.error(error);
      return res.status(500).json({ error: 'Database error' });
    }
  }

  // POST: Create User
  if (req.method === 'POST') {
    const { username, password, role } = req.body;
    
    if (!username || !password || !role) {
        return res.status(400).json({ error: 'Missing required fields' });
    }

    try {
        // Hash password
        const salt = await bcrypt.genSalt(10);
        const hash = await bcrypt.hash(password, salt);

        const { rows } = await pool.query(
            'INSERT INTO auth_users (username, password_hash, role) VALUES ($1, $2, $3) RETURNING id, username, role, created_at',
            [username, hash, role]
        );
        
        // Audit Log
        await pool.query(
            'INSERT INTO audit_logs (action, details, actor) VALUES ($1, $2, $3)', 
            ['Create User', `Created user: ${username} (${role})`, currentUser.username]
        );

        const newUser = {
            id: rows[0].id,
            username: rows[0].username,
            role: rows[0].role,
            createdAt: rows[0].created_at
        };

        return res.status(201).json(newUser);
    } catch (error: any) {
        if (error.code === '23505') { // Unique violation
            return res.status(409).json({ error: 'Username already exists' });
        }
        console.error(error);
        return res.status(500).json({ error: 'Server error' });
    }
  }

  // DELETE: Delete User
  if (req.method === 'DELETE') {
      const { id } = req.query;
      
      if (!id) return res.status(400).json({ error: 'Missing ID' });
      
      // Prevent deleting self (simple check, ideally check ID)
      // We'll rely on frontend to block UI, backend check is getting current user ID
      // To keep it simple in this architecture, we fetch the target user first
      
      try {
          const { rows } = await pool.query('SELECT username FROM auth_users WHERE id = $1', [id]);
          if (rows.length === 0) return res.status(404).json({ error: 'User not found' });
          
          const targetUsername = rows[0].username;
          
          if (targetUsername === currentUser.username) {
              return res.status(400).json({ error: 'Cannot delete your own account' });
          }

          await pool.query('DELETE FROM auth_users WHERE id = $1', [id]);

          // Audit Log
          await pool.query(
            'INSERT INTO audit_logs (action, details, actor) VALUES ($1, $2, $3)', 
            ['Delete User', `Deleted user: ${targetUsername}`, currentUser.username]
          );

          return res.status(200).json({ success: true });
      } catch (error) {
          console.error(error);
          return res.status(500).json({ error: 'Database error' });
      }
  }

  return res.status(405).json({ error: 'Method not allowed' });
}