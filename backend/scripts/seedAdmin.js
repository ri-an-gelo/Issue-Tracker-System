/**
 * Safely initializes or promotes the primary administrator account.
 * Usage (from backend/ directory):
 *   npm run seed:admin
 *
 * Reads ADMIN_NAME, ADMIN_EMAIL, and ADMIN_PASSWORD from backend/.env.
 */
require('dotenv').config();
const bcrypt = require('bcryptjs');
const { pool } = require('../config/db');

async function seedAdmin() {
  const name = (process.env.ADMIN_NAME || 'System Administrator').trim();
  const email = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD || '';

  if (!email || !email.includes('@')) {
    throw new Error('Please set a valid ADMIN_EMAIL in backend/.env.');
  }
  if (password.length < 8) {
    throw new Error('Please set ADMIN_PASSWORD with at least 8 characters in backend/.env.');
  }

  const hashedPassword = await bcrypt.hash(password, 10);

  const [existing] = await pool.execute('SELECT id, role FROM users WHERE email = ? LIMIT 1', [email]);

  if (existing.length > 0) {
    await pool.execute(
      "UPDATE users SET name = ?, password = ?, role = 'admin' WHERE id = ?",
      [name, hashedPassword, existing[0].id]
    );
    console.log(`Updated existing account (${email}) as administrator.`);
  } else {
    await pool.execute(
      "INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, 'admin')",
      [name, email, hashedPassword]
    );
    console.log(`Created new administrator account: ${email}`);
  }
}

seedAdmin()
  .then(async () => {
    await pool.end();
    process.exit(0);
  })
  .catch(async (err) => {
    console.error('Failed to seed administrator:', err.message);
    try {
      await pool.end();
    } catch (_) {
      // ignore close error
    }
    process.exit(1);
  });
