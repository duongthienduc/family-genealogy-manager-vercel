import pool from './db.js';
import bcrypt from 'bcryptjs';

// Verify if a session token is valid and active
export const verifySession = async (token: string): Promise<boolean> => {
  try {
    const { rows } = await pool.query(
      'SELECT * FROM auth_sessions WHERE token = $1 AND expires_at > NOW()',
      [token]
    );
    return rows.length > 0;
  } catch (error) {
    console.error('Session verification error:', error);
    return false;
  }
};

// Get user info from session
export const getUserFromSession = async (token: string) => {
    try {
        const { rows } = await pool.query(`
            SELECT u.id, u.username, u.role 
            FROM auth_sessions s
            JOIN auth_users u ON s.user_id = u.id
            WHERE s.token = $1 AND s.expires_at > NOW()
        `, [token]);
        return rows[0] || null;
    } catch (error) {
        return null;
    }
}

export const hashPassword = async (password: string) => {
    return await bcrypt.hash(password, 10);
}