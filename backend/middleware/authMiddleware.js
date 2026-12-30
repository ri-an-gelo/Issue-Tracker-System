const { pool } = require('../config/db');
const ApiError = require('../utils/apiError');
const { AUTH_COOKIE_NAME } = require('../utils/constants');
const { verifyToken } = require('../utils/jwt');

/**
 * Extracts a JWT from either the HTTP-only cookie (primary browser strategy)
 * or an Authorization: Bearer <token> header (for API clients / automated tests).
 */
function extractToken(req) {
  if (req.cookies && req.cookies[AUTH_COOKIE_NAME]) {
    return req.cookies[AUTH_COOKIE_NAME];
  }

  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }

  return null;
}

async function authenticate(req, res, next) {
  try {
    const token = extractToken(req);
    if (!token) {
      return next(new ApiError(401, 'Authentication required. Please log in.'));
    }

    let decoded;
    try {
      decoded = verifyToken(token);
    } catch (err) {
      if (err.name === 'TokenExpiredError') {
        return next(new ApiError(401, 'Your session has expired. Please log in again.'));
      }
      return next(new ApiError(401, 'Invalid authentication token.'));
    }

    const [rows] = await pool.execute(
      'SELECT id, name, email, role, created_at, updated_at FROM users WHERE id = ? LIMIT 1',
      [decoded.id]
    );

    if (!rows.length) {
      return next(new ApiError(401, 'Account associated with this session no longer exists.'));
    }

    req.user = rows[0];
    return next();
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  authenticate,
  extractToken,
};
