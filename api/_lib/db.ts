import pg from 'pg';
const { Pool } = pg;

if (!process.env.DATABASE_URL) {
  console.error("CRITICAL ERROR: DATABASE_URL is missing from environment variables.");
}

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: {
      rejectUnauthorized: true, // Neon requires SSL
  }
});

// Simple error handler for the pool to prevent crashing on idle connection loss
pool.on('error', (err) => {
  console.error('Unexpected error on idle client', err);
  // Fix TS error: Property 'exit' does not exist on type 'Process'
  (process as any).exit(-1);
});

export default pool;