import pool from './_lib/db.js';

export const config = {
  runtime: 'nodejs',
};

export default async function handler(req: any, res: any) {
  if (req.method === 'GET') {
    try {
      const { rows } = await pool.query('SELECT * FROM audit_logs ORDER BY created_at DESC LIMIT 50');
      
      const logs = rows.map((r: any) => ({
        id: r.id,
        action: r.action,
        details: r.details,
        actor: r.actor,
        createdAt: r.created_at
      }));

      return res.status(200).json(logs);
    } catch (error) {
      console.error(error);
      return res.status(500).json({ error: 'Database error' });
    }
  }
  
  return res.status(405).json({ error: 'Method not allowed' });
}