import pool from './_lib/db.js';
import { MIGRATIONS } from './_lib/migrationsRegistry.js';

export const config = {
  runtime: 'nodejs',
};

export default async function handler(req: any, res: any) {
  const client = await pool.connect();

  try {
    // 1. Create the migrations tracking table if it doesn't exist
    await client.query(`
      CREATE TABLE IF NOT EXISTS _migrations (
        id TEXT PRIMARY KEY,
        applied_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // 2. Get list of already applied migrations
    const { rows: appliedRows } = await client.query('SELECT id FROM _migrations');
    const appliedIds = new Set(appliedRows.map((row: any) => row.id));

    const appliedResults = [];

    // 3. Iterate through registry and apply missing ones
    for (const migration of MIGRATIONS) {
      if (!appliedIds.has(migration.id)) {
        console.log(`Applying migration: ${migration.id}`);
        
        try {
          // Start transaction for this specific migration
          await client.query('BEGIN');
          
          // Run the migration SQL
          await client.query(migration.sql);
          
          // Record it as applied
          await client.query('INSERT INTO _migrations (id) VALUES ($1)', [migration.id]);
          
          await client.query('COMMIT');
          
          appliedResults.push(migration.id);
          console.log(`Success: ${migration.id}`);
        } catch (err: any) {
          await client.query('ROLLBACK');
          console.error(`Failed migration ${migration.id}:`, err);
          throw new Error(`Migration ${migration.id} failed: ${err.message}`);
        }
      }
    }

    return res.status(200).json({ 
      success: true, 
      message: appliedResults.length > 0 
        ? `Applied ${appliedResults.length} new migrations: ${appliedResults.join(', ')}` 
        : "Database is up to date.",
      applied: appliedResults
    });

  } catch (error: any) {
    console.error('Migration Runner Error:', error);
    return res.status(500).json({ 
      error: 'Migration failed', 
      details: error.message 
    });
  } finally {
    client.release();
  }
}