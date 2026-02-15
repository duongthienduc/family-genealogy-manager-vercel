import { Pool } from '@neondatabase/serverless';

// Cast Pool to any to bypass strict type checks on constructor and return types
const pool = new (Pool as any)({
  connectionString: process.env.DATABASE_URL,
});

export default pool;