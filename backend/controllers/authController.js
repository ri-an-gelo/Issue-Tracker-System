const bcrypt = require('bcryptjs');
const { pool } = require('../config/db');
const ApiError = require('../utils/apiError');
const { signToken, setAuthCookie, clearAuthCookie } = require('../utils/jwt');

const BCRYPT_SALT_ROUNDS = 10;

/**
 * POST /api/auth/register
 * Public registration ALWAYS creates a regular user (role = 'user').
 * Any role passed in req.body is intentionally ignored to prevent privilege escalation.
 */
async function register(req, res, next) {
  try {
    const { name, email, password } = req.body;

    const [existing] = await pool.execute(
      'SELECT id FROM users WHERE email = ? LIMIT 1',
      [email]
    );

    if (existing.length > 0) {
      throw new ApiError(409, 'An account with this email address already exists.');
    }

    const hashedPassword = await bcrypt.hash(password, BCRYPT_SALT_ROUNDS);

    const [result] = await pool.execute(
      `INSERT INTO users (name, email, password, role)
       VALUES (?, ?, ?, 'user')`,
      [name.trim(), email, hashedPassword]
    );

    const [rows] = await pool.execute(
      'SELECT id, name, email, role, created_at, updated_at FROM users WHERE id = ? LIMIT 1',
      [result.insertId]
    );

    const user = rows[0];
    const token = signToken({ id: user.id, role: user.role });
    setAuthCookie(res, token);

    res.status(201).json({
      success: true,
      message: 'Account created successfully.',
      data: { user, token },
    });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/auth/login
 */
async function login(req, res, next) {
  try {
    const { email, password } = req.body;

    const [rows] = await pool.execute(
      'SELECT id, name, email, password, role, created_at, updated_at FROM users WHERE email = ? LIMIT 1',
      [email]
    );

    if (!rows.length) {
      throw new ApiError(401, 'Invalid email or password.');
    }

    const userRecord = rows[0];
    const isPasswordValid = await bcrypt.compare(password, userRecord.password);

    if (!isPasswordValid) {
      throw new ApiError(401, 'Invalid email or password.');
    }

    const user = {
      id: userRecord.id,
      name: userRecord.name,
      email: userRecord.email,
      role: userRecord.role,
      created_at: userRecord.created_at,
      updated_at: userRecord.updated_at,
    };

    const token = signToken({ id: user.id, role: user.role });
    setAuthCookie(res, token);

    res.status(200).json({
      success: true,
      message: 'Logged in successfully.',
      data: { user, token },
    });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/auth/logout
 */
async function logout(req, res) {
  clearAuthCookie(res);
  res.status(200).json({
    success: true,
    message: 'Logged out successfully.',
  });
}

/**
 * GET /api/auth/me
 */
async function getMe(req, res) {
  res.status(200).json({
    success: true,
    data: { user: req.user },
  });
}

/**
 * PATCH /api/auth/profile
 * Users can update only their own name and email. Protected fields like role are ignored.
 */
async function updateProfile(req, res, next) {
  try {
    const { name, email } = req.body;
    const userId = req.user.id;

    const [existing] = await pool.execute(
      'SELECT id FROM users WHERE email = ? AND id <> ? LIMIT 1',
      [email, userId]
    );

    if (existing.length > 0) {
      throw new ApiError(409, 'This email address is already used by another account.');
    }

    await pool.execute(
      'UPDATE users SET name = ?, email = ? WHERE id = ?',
      [name.trim(), email, userId]
    );

    const [rows] = await pool.execute(
      'SELECT id, name, email, role, created_at, updated_at FROM users WHERE id = ? LIMIT 1',
      [userId]
    );

    res.status(200).json({
      success: true,
      message: 'Profile updated successfully.',
      data: { user: rows[0] },
    });
  } catch (err) {
    next(err);
  }
}

/**
 * PATCH /api/auth/password
 */
async function changePassword(req, res, next) {
  try {
    const { currentPassword, newPassword } = req.body;
    const userId = req.user.id;

    const [rows] = await pool.execute(
      'SELECT password FROM users WHERE id = ? LIMIT 1',
      [userId]
    );

    if (!rows.length) {
      throw new ApiError(404, 'User account not found.');
    }

    const isCurrentValid = await bcrypt.compare(currentPassword, rows[0].password);
    if (!isCurrentValid) {
      throw new ApiError(400, 'Current password is incorrect.');
    }

    const isSamePassword = await bcrypt.compare(newPassword, rows[0].password);
    if (isSamePassword) {
      throw new ApiError(400, 'New password must be different from your current password.');
    }

    const hashedPassword = await bcrypt.hash(newPassword, BCRYPT_SALT_ROUNDS);
    await pool.execute('UPDATE users SET password = ? WHERE id = ?', [hashedPassword, userId]);

    res.status(200).json({
      success: true,
      message: 'Password changed successfully.',
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  register,
  login,
  logout,
  getMe,
  updateProfile,
  changePassword,
};
