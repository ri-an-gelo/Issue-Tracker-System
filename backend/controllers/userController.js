const { pool } = require('../config/db');
const ApiError = require('../utils/apiError');
const { USER_SORT_COLUMNS } = require('../utils/constants');

/**
 * GET /api/users/assignable
 * Authenticated users need a safe list of users (without sensitive fields)
 * to populate assignee dropdowns and filters.
 */
async function listAssignableUsers(req, res, next) {
  try {
    const [users] = await pool.execute(
      'SELECT id, name, email, role FROM users ORDER BY name ASC'
    );

    res.status(200).json({
      success: true,
      data: { users },
    });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/users (Admin only)
 * Supports search, role filter, allowlisted sorting, and pagination.
 */
async function listUsers(req, res, next) {
  try {
    const {
      search = '',
      role = '',
      sortBy = 'created_at',
      sortOrder = 'desc',
    } = req.query;

    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 10));
    const offset = (page - 1) * limit;

    const conditions = [];
    const params = [];

    if (search.trim()) {
      conditions.push('(u.name LIKE ? OR u.email LIKE ?)');
      const term = `%${search.trim()}%`;
      params.push(term, term);
    }

    if (role && ['admin', 'user'].includes(role)) {
      conditions.push('u.role = ?');
      params.push(role);
    }

    const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const orderColumn = USER_SORT_COLUMNS[sortBy] || USER_SORT_COLUMNS.created_at;
    const orderDirection = sortOrder.toLowerCase() === 'asc' ? 'ASC' : 'DESC';

    const [[countRow]] = await pool.query(
      `SELECT COUNT(*) AS total FROM users u ${whereClause}`,
      params
    );

    const [users] = await pool.query(
      `SELECT
         u.id,
         u.name,
         u.email,
         u.role,
         u.created_at,
         u.updated_at,
         (SELECT COUNT(*) FROM issues i WHERE i.created_by = u.id) AS created_issues_count,
         (SELECT COUNT(*) FROM issues i WHERE i.assigned_to = u.id) AS assigned_issues_count,
         (SELECT COUNT(*) FROM comments c WHERE c.user_id = u.id) AS comments_count
       FROM users u
       ${whereClause}
       ORDER BY ${orderColumn} ${orderDirection}
       LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    );

    const total = Number(countRow.total);

    res.status(200).json({
      success: true,
      data: {
        users,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.max(1, Math.ceil(total / limit)),
        },
      },
    });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/users/:id (Admin only)
 */
async function getUserById(req, res, next) {
  try {
    const userId = Number(req.params.id);

    const [rows] = await pool.execute(
      `SELECT
         u.id,
         u.name,
         u.email,
         u.role,
         u.created_at,
         u.updated_at,
         (SELECT COUNT(*) FROM issues i WHERE i.created_by = u.id) AS created_issues_count,
         (SELECT COUNT(*) FROM issues i WHERE i.assigned_to = u.id) AS assigned_issues_count,
         (SELECT COUNT(*) FROM comments c WHERE c.user_id = u.id) AS comments_count
       FROM users u
       WHERE u.id = ?
       LIMIT 1`,
      [userId]
    );

    if (!rows.length) {
      throw new ApiError(404, 'User not found.');
    }

    res.status(200).json({
      success: true,
      data: { user: rows[0] },
    });
  } catch (err) {
    next(err);
  }
}

/**
 * PUT /api/users/:id (Admin only)
 * Protects against demoting the last remaining administrator.
 */
async function updateUser(req, res, next) {
  try {
    const userId = Number(req.params.id);
    const { name, email, role } = req.body;

    const [rows] = await pool.execute(
      'SELECT id, name, email, role FROM users WHERE id = ? LIMIT 1',
      [userId]
    );

    if (!rows.length) {
      throw new ApiError(404, 'User not found.');
    }

    const targetUser = rows[0];
    const nextName = name !== undefined ? name.trim() : targetUser.name;
    const nextEmail = email !== undefined ? email : targetUser.email;
    const nextRole = role !== undefined ? role : targetUser.role;

    if (nextEmail !== targetUser.email) {
      const [duplicate] = await pool.execute(
        'SELECT id FROM users WHERE email = ? AND id <> ? LIMIT 1',
        [nextEmail, userId]
      );
      if (duplicate.length > 0) {
        throw new ApiError(409, 'Email address is already in use by another user.');
      }
    }

    // Prevent demoting the last administrator
    if (targetUser.role === 'admin' && nextRole !== 'admin') {
      const [[adminCountRow]] = await pool.execute(
        "SELECT COUNT(*) AS count FROM users WHERE role = 'admin'"
      );
      if (Number(adminCountRow.count) <= 1) {
        throw new ApiError(400, 'Cannot demote the last remaining administrator.');
      }
    }

    await pool.execute(
      'UPDATE users SET name = ?, email = ?, role = ? WHERE id = ?',
      [nextName, nextEmail, nextRole, userId]
    );

    const [updatedRows] = await pool.execute(
      'SELECT id, name, email, role, created_at, updated_at FROM users WHERE id = ? LIMIT 1',
      [userId]
    );

    res.status(200).json({
      success: true,
      message: 'User account updated successfully.',
      data: { user: updatedRows[0] },
    });
  } catch (err) {
    next(err);
  }
}

/**
 * DELETE /api/users/:id (Admin only)
 * Safety checks:
 * 1. Cannot delete your own account.
 * 2. Cannot delete the last remaining administrator.
 * 3. Cannot delete a user who owns issues, comments, or history records
 *    without explicitly passing ?reassignTo=<userId> to safely transfer ownership.
 */
async function deleteUser(req, res, next) {
  const connection = await pool.getConnection();
  try {
    const userId = Number(req.params.id);
    const reassignToRaw = req.query.reassignTo || (req.body && req.body.reassignTo);
    const reassignTo = reassignToRaw ? Number(reassignToRaw) : null;

    if (userId === req.user.id) {
      throw new ApiError(400, 'You cannot delete your own administrator account while signed in.');
    }

    await connection.beginTransaction();

    const [rows] = await connection.execute(
      'SELECT id, name, role FROM users WHERE id = ? LIMIT 1',
      [userId]
    );

    if (!rows.length) {
      throw new ApiError(404, 'User not found.');
    }

    const targetUser = rows[0];

    if (targetUser.role === 'admin') {
      const [[adminCountRow]] = await connection.execute(
        "SELECT COUNT(*) AS count FROM users WHERE role = 'admin'"
      );
      if (Number(adminCountRow.count) <= 1) {
        throw new ApiError(400, 'Cannot delete the last remaining administrator.');
      }
    }

    const [[issueCount]] = await connection.execute(
      'SELECT COUNT(*) AS count FROM issues WHERE created_by = ?',
      [userId]
    );
    const [[commentCount]] = await connection.execute(
      'SELECT COUNT(*) AS count FROM comments WHERE user_id = ?',
      [userId]
    );
    const [[historyCount]] = await connection.execute(
      'SELECT COUNT(*) AS count FROM issue_history WHERE changed_by = ?',
      [userId]
    );

    const hasOwnedRecords =
      Number(issueCount.count) > 0 ||
      Number(commentCount.count) > 0 ||
      Number(historyCount.count) > 0;

    if (hasOwnedRecords) {
      if (!reassignTo || !Number.isInteger(reassignTo) || reassignTo === userId) {
        throw new ApiError(
          409,
          `This user owns ${issueCount.count} issue(s), ${commentCount.count} comment(s), and ${historyCount.count} history record(s). Please specify a valid reassignTo user ID to transfer ownership before deletion.`
        );
      }

      const [targetRecipient] = await connection.execute(
        'SELECT id FROM users WHERE id = ? LIMIT 1',
        [reassignTo]
      );

      if (!targetRecipient.length) {
        throw new ApiError(400, 'The specified reassignment target user does not exist.');
      }

      await connection.execute('UPDATE issues SET created_by = ? WHERE created_by = ?', [
        reassignTo,
        userId,
      ]);
      await connection.execute('UPDATE comments SET user_id = ? WHERE user_id = ?', [
        reassignTo,
        userId,
      ]);
      await connection.execute('UPDATE issue_history SET changed_by = ? WHERE changed_by = ?', [
        reassignTo,
        userId,
      ]);
    }

    // Unassign any issues assigned to the user
    await connection.execute('UPDATE issues SET assigned_to = NULL WHERE assigned_to = ?', [userId]);

    await connection.execute('DELETE FROM users WHERE id = ?', [userId]);
    await connection.commit();

    res.status(200).json({
      success: true,
      message: hasOwnedRecords
        ? 'User records were safely reassigned and the account was deleted.'
        : 'User account deleted successfully.',
    });
  } catch (err) {
    await connection.rollback();
    next(err);
  } finally {
    connection.release();
  }
}

module.exports = {
  listAssignableUsers,
  listUsers,
  getUserById,
  updateUser,
  deleteUser,
};
