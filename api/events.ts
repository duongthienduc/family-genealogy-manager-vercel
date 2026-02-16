import pool from './_lib/db.js';
import { verifySession, getUserFromSession } from './_lib/auth.js';

export const config = {
  runtime: 'nodejs',
};

// Helper to map DB row to frontend object
const mapRow = (row: any) => ({
  id: row.id,
  title: row.title,
  lunarDay: row.lunar_day,
  lunarMonth: row.lunar_month,
  lunarYear: row.lunar_year,
  description: row.description,
  type: row.type
});

export default async function handler(req: any, res: any) {
  // GET: List Events
  if (req.method === 'GET') {
    try {
      const { rows } = await pool.query('SELECT * FROM ceremonial_events ORDER BY lunar_month ASC, lunar_day ASC');
      const events = rows.map(mapRow);
      return res.status(200).json(events);
    } catch (error) {
      console.error(error);
      return res.status(500).json({ error: 'Database error' });
    }
  }

  // POST: Create/Update Event (Admin/Editor)
  if (req.method === 'POST') {
    const authHeader = req.headers.authorization;
    const token = authHeader?.replace('Bearer ', '');
    
    if (!token || !(await verifySession(token))) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const user = await getUserFromSession(token);
    if (!user || user.role === 'READ_ONLY') {
        return res.status(403).json({ error: 'Forbidden' });
    }

    try {
      const { id, title, lunarDay, lunarMonth, lunarYear, description, type } = req.body;
      
      const query = `
        INSERT INTO ceremonial_events (
          id, title, lunar_day, lunar_month, lunar_year, description, type
        ) VALUES ($1, $2, $3, $4, $5, $6, $7)
        ON CONFLICT (id) DO UPDATE SET
          title = EXCLUDED.title,
          lunar_day = EXCLUDED.lunar_day,
          lunar_month = EXCLUDED.lunar_month,
          lunar_year = EXCLUDED.lunar_year,
          description = EXCLUDED.description,
          type = EXCLUDED.type
        RETURNING *;
      `;

      const { rows } = await pool.query(query, [id, title, lunarDay, lunarMonth, lunarYear || null, description, type]);
      
      // Audit log
      await pool.query(
        'INSERT INTO audit_logs (action, details, actor) VALUES ($1, $2, $3)', 
        ['Update Event', `Updated event: ${title}`, user.username]
      );

      return res.status(200).json(mapRow(rows[0]));
    } catch (error) {
      console.error(error);
      return res.status(500).json({ error: 'Failed to save event' });
    }
  }

  // DELETE: Remove Event
  if (req.method === 'DELETE') {
    const authHeader = req.headers.authorization;
    const token = authHeader?.replace('Bearer ', '');
    
    if (!token || !(await verifySession(token))) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const user = await getUserFromSession(token);
    if (!user || user.role === 'READ_ONLY') {
        return res.status(403).json({ error: 'Forbidden' });
    }

    const { id } = req.query;

    try {
      await pool.query('DELETE FROM ceremonial_events WHERE id = $1', [id]);
      
      await pool.query(
        'INSERT INTO audit_logs (action, details, actor) VALUES ($1, $2, $3)', 
        ['Delete Event', `Deleted event ID: ${id}`, user.username]
      );

      return res.status(200).json({ success: true });
    } catch (error) {
      console.error(error);
      return res.status(500).json({ error: 'Failed to delete event' });
    }
  }

  return res.status(405).json({ error: 'Method not allowed' });
}