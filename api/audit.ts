import pool from './_lib/db.js';

export const config = {
  runtime: 'nodejs',
};

export default async function handler(req: Request) {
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

      return new Response(JSON.stringify(logs), {
        status: 200,
        headers: { 'Content-Type': 'application/json' }
      });
    } catch (error) {
      console.error(error);
      return new Response(JSON.stringify({ error: 'Database error' }), { status: 500 });
    }
  }
  
  return new Response(JSON.stringify({ error: 'Method not allowed' }), { status: 405 });
}