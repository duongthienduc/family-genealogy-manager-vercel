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

  // 2. Get Current User context
  const currentUser = await getUserFromSession(token);
  if (!currentUser) {
      return res.status(401).json({ error: 'Unauthorized' });
  }

  // GET: List Users (Admin Only)
  if (req.method === 'GET') {
    if (currentUser.role !== 'ADMIN') {
        return res.status(403).json({ error: 'Forbidden: Admins only' });
    }

    try {
      const { rows } = await pool.query('SELECT id, username, role, email, email_verified, created_at FROM auth_users ORDER BY created_at DESC');
      const users = rows.map((r: any) => ({
          id: r.id,
          username: r.username,
          role: r.role,
          email: r.email,
          emailVerified: r.email_verified,
          createdAt: r.created_at
      }));
      return res.status(200).json(users);
    } catch (error) {
      console.error(error);
      return res.status(500).json({ error: 'Database error' });
    }
  }

  // POST: Create User (Admin Only)
  if (req.method === 'POST') {
    if (currentUser.role !== 'ADMIN') {
        return res.status(403).json({ error: 'Forbidden: Admins only' });
    }

    const { username, password, role } = req.body;
    
    if (!username || !password || !role) {
        return res.status(400).json({ error: 'Missing required fields' });
    }

    try {
        const salt = await bcrypt.genSalt(10);
        const hash = await bcrypt.hash(password, salt);

        const { rows } = await pool.query(
            'INSERT INTO auth_users (username, password_hash, role) VALUES ($1, $2, $3) RETURNING id, username, role, created_at',
            [username, hash, role]
        );
        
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
        if (error.code === '23505') { 
            return res.status(409).json({ error: 'Username already exists' });
        }
        console.error(error);
        return res.status(500).json({ error: 'Server error' });
    }
  }

  // PUT: Update User (Password Reset) - Admin or Self
  if (req.method === 'PUT') {
      const { id, password, currentPassword } = req.body;

      if (!id || !password) {
          return res.status(400).json({ error: 'Missing ID or Password' });
      }

      // Permissions check
      const isSelfUpdate = currentUser.id === id;
      const isAdmin = currentUser.role === 'ADMIN';

      if (!isAdmin && !isSelfUpdate) {
          return res.status(403).json({ error: 'Forbidden: You can only change your own password' });
      }

      try {
          // If user is updating their own password, verify current password
          if (isSelfUpdate) {
              if (!currentPassword) {
                  return res.status(400).json({ error: 'Current password is required' });
              }

              const { rows } = await pool.query('SELECT password_hash FROM auth_users WHERE id = $1', [id]);
              if (rows.length === 0) return res.status(404).json({ error: 'User not found' });

              const isValid = await bcrypt.compare(currentPassword, rows[0].password_hash);
              if (!isValid) {
                  return res.status(401).json({ error: 'Incorrect current password' });
              }
          }

          const salt = await bcrypt.genSalt(10);
          const hash = await bcrypt.hash(password, salt);

          await pool.query(
              'UPDATE auth_users SET password_hash = $1 WHERE id = $2',
              [hash, id]
          );

          // Fetch username for log
          const userResult = await pool.query('SELECT username FROM auth_users WHERE id = $1', [id]);
          const targetUsername = userResult.rows[0]?.username || id;

          await pool.query(
            'INSERT INTO audit_logs (action, details, actor) VALUES ($1, $2, $3)', 
            ['Reset Password', `Reset password for: ${targetUsername}`, currentUser.username]
          );

          return res.status(200).json({ success: true });

      } catch (error) {
          console.error(error);
          return res.status(500).json({ error: 'Database error' });
      }
  }

  // DELETE: Delete User (Admin Only)
  if (req.method === 'DELETE') {
      if (currentUser.role !== 'ADMIN') {
          return res.status(403).json({ error: 'Forbidden: Admins only' });
      }

      const { id } = req.query;
      
      if (!id) return res.status(400).json({ error: 'Missing ID' });
      
      try {
          const { rows } = await pool.query('SELECT username FROM auth_users WHERE id = $1', [id]);
          if (rows.length === 0) return res.status(404).json({ error: 'User not found' });
          
          const targetUsername = rows[0].username;
          
          // Basic check using username, though ID check logic is safer if passed from frontend correctly
          if (targetUsername === currentUser.username) {
              return res.status(400).json({ error: 'Cannot delete your own account' });
          }

          await pool.query('DELETE FROM auth_users WHERE id = $1', [id]);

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