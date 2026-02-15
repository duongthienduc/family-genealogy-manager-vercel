import pool from './_lib/db.js';
import { verifySession, getUserFromSession } from './_lib/auth.js';

export const config = {
  runtime: 'nodejs',
};

// Helper to map DB row to frontend object
const mapRow = (row: any) => ({
  id: row.id,
  firstName: row.first_name,
  lastName: row.last_name,
  gender: row.gender,
  birthDate: row.birth_date ? new Date(row.birth_date).toISOString().split('T')[0] : undefined,
  deathDate: row.death_date ? new Date(row.death_date).toISOString().split('T')[0] : undefined,
  isAlive: row.is_alive,
  photoUrl: row.photo_url,
  fatherId: row.father_id,
  motherId: row.mother_id,
  spouseIds: row.spouse_ids || [],
  childrenIds: row.children_ids || [],
  occupation: row.occupation,
  placeOfBirth: row.place_of_birth,
  biography: row.biography,
  notes: row.notes
});

export default async function handler(req: Request) {
  if (req.method === 'GET') {
    try {
      const { rows } = await pool.query('SELECT * FROM family_members ORDER BY created_at ASC');
      const members = rows.map(mapRow);
      return new Response(JSON.stringify(members), {
        status: 200,
        headers: { 'Content-Type': 'application/json' }
      });
    } catch (error) {
      console.error(error);
      return new Response(JSON.stringify({ error: 'Database error' }), { status: 500 });
    }
  }

  if (req.method === 'POST') {
    // Security check: Verify session token
    const authHeader = req.headers.get('Authorization');
    const token = authHeader?.replace('Bearer ', '');
    
    if (!token || !(await verifySession(token))) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401 });
    }

    // Get actor for audit log
    const user = await getUserFromSession(token);
    const actorName = user ? user.username : 'Unknown Admin';

    try {
      const body = await req.json();
      
      const query = `
        INSERT INTO family_members (
          id, first_name, last_name, gender, birth_date, death_date, is_alive, 
          father_id, mother_id, spouse_ids, children_ids, occupation, place_of_birth, notes, photo_url
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15)
        ON CONFLICT (id) DO UPDATE SET
          first_name = EXCLUDED.first_name,
          last_name = EXCLUDED.last_name,
          gender = EXCLUDED.gender,
          birth_date = EXCLUDED.birth_date,
          death_date = EXCLUDED.death_date,
          is_alive = EXCLUDED.is_alive,
          father_id = EXCLUDED.father_id,
          mother_id = EXCLUDED.mother_id,
          spouse_ids = EXCLUDED.spouse_ids,
          children_ids = EXCLUDED.children_ids,
          occupation = EXCLUDED.occupation,
          place_of_birth = EXCLUDED.place_of_birth,
          notes = EXCLUDED.notes,
          photo_url = EXCLUDED.photo_url
        RETURNING *;
      `;

      const values = [
        body.id, body.firstName, body.lastName, body.gender, 
        body.birthDate || null, body.deathDate || null, body.isAlive,
        body.fatherId || null, body.motherId || null, 
        body.spouseIds || [], body.childrenIds || [],
        body.occupation || null, body.placeOfBirth || null, body.notes || null,
        body.photoUrl || null
      ];

      const { rows } = await pool.query(query, values);
      const savedMember = rows[0];

      // Audit Log
      try {
        await pool.query(
          'INSERT INTO audit_logs (action, details, actor) VALUES ($1, $2, $3)', 
          ['Update Member', `${savedMember.first_name} ${savedMember.last_name} (${savedMember.id})`, actorName]
        );
      } catch (logErr) {
        console.error("Audit Log Error", logErr);
      }

      return new Response(JSON.stringify(mapRow(savedMember)), {
         status: 200,
         headers: { 'Content-Type': 'application/json' }
      });

    } catch (error) {
      console.error(error);
      return new Response(JSON.stringify({ error: 'Failed to save member' }), { status: 500 });
    }
  }
}