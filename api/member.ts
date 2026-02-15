import pool from './_lib/db.js';
import { verifySession, getUserFromSession } from './_lib/auth.js';

export const config = {
  runtime: 'nodejs',
};

export default async function handler(req: Request) {
  if (req.method === 'DELETE') {
     // Security check
    const authHeader = req.headers.get('Authorization');
    const token = authHeader?.replace('Bearer ', '');
    
    if (!token || !(await verifySession(token))) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401 });
    }

    // Get actor for audit log
    const user = await getUserFromSession(token);
    const actorName = user ? user.username : 'Unknown Admin';

    const url = new URL(req.url);
    const id = url.searchParams.get('id');

    if (!id) {
       return new Response(JSON.stringify({ error: 'Missing ID' }), { status: 400 });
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

      return new Response(JSON.stringify({ success: true }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' }
      });
    } catch (error) {
      console.error(error);
      return new Response(JSON.stringify({ error: 'Database error' }), { status: 500 });
    }
  }
}