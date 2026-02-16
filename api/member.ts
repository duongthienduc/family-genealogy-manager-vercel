import pool from './_lib/db.js';
import { verifySession, getUserFromSession } from './_lib/auth.js';

export const config = {
  runtime: 'nodejs',
};

export default async function handler(req: any, res: any) {
  if (req.method === 'DELETE') {
     // Security check
    const authHeader = req.headers.authorization;
    const token = authHeader?.replace('Bearer ', '');
    
    if (!token || !(await verifySession(token))) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    // Get actor for audit log
    const user = await getUserFromSession(token);
    const actorName = user ? user.username : 'Unknown Admin';

    // Vercel puts query params in req.query
    const { id } = req.query;

    if (!id) {
       return res.status(400).json({ error: 'Missing ID' });
    }

    try {
      // Fetch name for log before delete
      const { rows } = await pool.query('SELECT first_name, last_name FROM family_members WHERE id = $1', [id]);
      const name = rows[0] ? `${rows[0].first_name} ${rows[0].last_name}` : id;

      await pool.query('DELETE FROM family_members WHERE id = $1', [id]);

      // Audit Log
      try {
        await pool.query(
          'INSERT INTO audit_logs (action, details, actor) VALUES ($1, $2, $3)', 
          ['Delete Member', name, actorName]
        );
      } catch (logErr) {
        console.error("Audit Log Error", logErr);
      }

      return res.status(200).json({ success: true });
    } catch (error) {
      console.error(error);
      return res.status(500).json({ error: 'Database error' });
    }
  }

  return res.status(405).json({ error: 'Method not allowed' });
}