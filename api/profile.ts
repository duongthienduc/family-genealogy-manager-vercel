import pool from './_lib/db.js';
import { verifySession, getUserFromSession } from './_lib/auth.js';
import { randomInt } from 'crypto';

export const config = {
  runtime: 'nodejs',
};

// Helper to send email via Resend
async function sendVerificationEmail(email: string, code: string) {
  const apiKey = process.env.RESEND_API_KEY;
  
  // Fallback to console if no API key configured
  if (!apiKey) {
    console.log(`\n--- [EMAIL SIMULATION] ---`);
    console.log(`To: ${email}`);
    console.log(`Subject: Verify your email`);
    console.log(`Your verification code is: ${code}`);
    console.log(`--------------------------\n`);
    return;
  }

  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        from: 'Family Tree App <onboarding@resend.dev>', // Default testing sender
        to: email,
        subject: 'Verify your email address',
        html: `
          <div style="font-family: sans-serif; padding: 20px; color: #333;">
            <h2>Verify your email</h2>
            <p>You requested to update your email address for the Family Tree application.</p>
            <p>Your verification code is:</p>
            <div style="background: #f4f4f5; padding: 15px; border-radius: 8px; font-size: 24px; font-weight: bold; letter-spacing: 5px; text-align: center; margin: 20px 0;">
              ${code}
            </div>
            <p style="font-size: 12px; color: #666;">This code expires in 15 minutes.</p>
          </div>
        `
      })
    });

    if (!response.ok) {
      const errorData = await response.json();
      console.error('Resend API Error:', errorData);
      throw new Error('Failed to send email via Resend');
    }
  } catch (error) {
    console.error('Email Send Error:', error);
    // Fallback log so dev can still proceed if email fails
    console.log(`[Fallback] Code for ${email}: ${code}`);
  }
}

export default async function handler(req: any, res: any) {
  // Security Check: Verify Session
  const authHeader = req.headers.authorization;
  const token = authHeader?.replace('Bearer ', '');
  
  if (!token || !(await verifySession(token))) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  // Get Current User
  const currentUser = await getUserFromSession(token);
  if (!currentUser) {
      return res.status(401).json({ error: 'Unauthorized' });
  }

  // POST: Update Email (Initiate Verification)
  if (req.method === 'POST') {
    const { email } = req.body;

    if (!email) {
        return res.status(400).json({ error: 'Email is required' });
    }

    // Basic email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
        return res.status(400).json({ error: 'Invalid email format' });
    }

    try {
        // Generate 6-digit code
        const verificationCode = randomInt(100000, 999999).toString();
        const expiresAt = new Date(Date.now() + 15 * 60 * 1000); // 15 mins

        // Update DB
        await pool.query(
            `UPDATE auth_users 
             SET email = $1, email_verified = false, verification_token = $2, verification_expires = $3 
             WHERE id = $4`,
            [email, verificationCode, expiresAt.toISOString(), currentUser.id]
        );

        // Audit Log
        await pool.query(
            'INSERT INTO audit_logs (action, details, actor) VALUES ($1, $2, $3)', 
            ['Update Email', `User ${currentUser.username} updated email to ${email}`, currentUser.username]
        );

        // Send Email (Real or Simulation)
        await sendVerificationEmail(email, verificationCode);

        return res.status(200).json({ success: true, message: 'Verification code sent' });
    } catch (error: any) {
        if (error.code === '23505') { // Unique violation
            return res.status(409).json({ error: 'Email already in use by another account' });
        }
        console.error(error);
        return res.status(500).json({ error: 'Database error' });
    }
  }

  // PUT: Verify Email Code
  if (req.method === 'PUT') {
      const { code } = req.body;

      if (!code) {
          return res.status(400).json({ error: 'Verification code required' });
      }

      try {
          // Check code
          const { rows } = await pool.query(
              `SELECT verification_token, verification_expires FROM auth_users WHERE id = $1`,
              [currentUser.id]
          );

          const user = rows[0];

          if (!user || user.verification_token !== code) {
              return res.status(400).json({ error: 'Invalid verification code' });
          }

          if (new Date() > new Date(user.verification_expires)) {
              return res.status(400).json({ error: 'Verification code expired' });
          }

          // Mark verified
          await pool.query(
              `UPDATE auth_users 
               SET email_verified = true, verification_token = NULL, verification_expires = NULL 
               WHERE id = $1`,
              [currentUser.id]
          );

          await pool.query(
            'INSERT INTO audit_logs (action, details, actor) VALUES ($1, $2, $3)', 
            ['Verify Email', `User ${currentUser.username} verified their email`, currentUser.username]
        );

          return res.status(200).json({ success: true });

      } catch (error) {
          console.error(error);
          return res.status(500).json({ error: 'Database error' });
      }
  }

  return res.status(405).json({ error: 'Method not allowed' });
}