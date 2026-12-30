const { pool } = require('../config/db');
const ApiError = require('../utils/apiError');
const { ISSUE_SORT_COLUMNS } = require('../utils/constants');
const {
  isAdmin,
  canViewIssue,
  canEditIssue,
  canUpdateStatus,
  canAssignIssue,
  canDeleteIssue,
  recordHistory,
  getUserSummaryById,
} = require('../services/issueService');

const ISSUE_SELECT_SQL = `
  SELECT
    i.id,
    i.title,
    i.description,
    i.category,
    i.priority,
    i.status,
    i.created_by,
    i.assigned_to,
    i.created_at,
    i.updated_at,
    creator.name AS created_by_name,
    creator.email AS created_by_email,
    assignee.name AS assigned_to_name,
    assignee.email AS assigned_to_email,
    (SELECT COUNT(*) FROM comments c WHERE c.issue_id = i.id) AS comments_count
  FROM issues i
  INNER JOIN users creator ON creator.id = i.created_by
  LEFT JOIN users assignee ON assignee.id = i.assigned_to
`;

/**
 * POST /api/issues
 * Creates a new issue with default status 'Open' and logs initial history atomically.
 */
async function createIssue(req, res, next) {
  const connection = await pool.getConnection();
  try {
    const { title, description, category, priority } = req.body;
    const assignedTo = req.body.assigned_to ? Number(req.body.assigned_to) : null;

    await connection.beginTransaction();

    let assigneeUser = null;
    if (assignedTo !== null) {
      assigneeUser = await getUserSummaryById(connection, assignedTo);
      if (!assigneeUser) {
        throw new ApiError(400, 'Selected assigned user does not exist.');
      }
    }

    const [result] = await connection.execute(
      `INSERT INTO issues (title, description, category, priority, status, created_by, assigned_to)
       VALUES (?, ?, ?, ?, 'Open', ?, ?)`,
      [title.trim(), description.trim(), category, priority, req.user.id, assignedTo]
    );

    const issueId = result.insertId;

    await recordHistory(connection, {
      issueId,
      changedBy: req.user.id,
      actionType: 'CREATED',
      oldValue: null,
      newValue: `Issue created with status "Open", priority "${priority}", category "${category}"`,
    });

    if (assigneeUser) {
      await recordHistory(connection, {
        issueId,
        changedBy: req.user.id,
        actionType: 'ASSIGNED',
        oldValue: 'Unassigned',
        newValue: assigneeUser.name,
      });
    }

    await connection.commit();

    const [rows] = await pool.execute(`${ISSUE_SELECT_SQL} WHERE i.id = ? LIMIT 1`, [issueId]);

    res.status(201).json({
      success: true,
      message: 'Issue created successfully.',
      data: { issue: rows[0] },
    });
  } catch (err) {
    await connection.rollback();
    next(err);
  } finally {
    connection.release();
  }
}

/**
 * GET /api/issues
 * Supports search, status, priority, category, assignee, dateFrom, dateTo,
 * scope ('all' | 'mine' | 'assigned'), safe sorting, and pagination.
 * Non-admin users can ONLY view issues they created or are assigned to.
 */
async function listIssues(req, res, next) {
  try {
    const {
      search = '',
      status = '',
      priority = '',
      category = '',
      assignee = '',
      dateFrom = '',
      dateTo = '',
      scope = 'all',
      sortBy = 'created_at',
      sortOrder = 'desc',
    } = req.query;

    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 10));
    const offset = (page - 1) * limit;

    const conditions = [];
    const params = [];

    // Enforce row-level visibility permissions on the backend
    if (scope === 'mine') {
      conditions.push('i.created_by = ?');
      params.push(req.user.id);
    } else if (scope === 'assigned') {
      conditions.push('i.assigned_to = ?');
      params.push(req.user.id);
    } else if (!isAdmin(req.user)) {
      conditions.push('(i.created_by = ? OR i.assigned_to = ?)');
      params.push(req.user.id, req.user.id);
    }

    if (search.trim()) {
      const term = `%${search.trim()}%`;
      conditions.push('(i.title LIKE ? OR i.description LIKE ? OR CAST(i.id AS CHAR) LIKE ?)');
      params.push(term, term, term);
    }

    if (status) {
      conditions.push('i.status = ?');
      params.push(status);
    }

    if (priority) {
      conditions.push('i.priority = ?');
      params.push(priority);
    }

    if (category) {
      conditions.push('i.category = ?');
      params.push(category);
    }

    if (assignee === 'unassigned') {
      conditions.push('i.assigned_to IS NULL');
    } else if (assignee && Number.isInteger(Number(assignee)) && Number(assignee) > 0) {
      conditions.push('i.assigned_to = ?');
      params.push(Number(assignee));
    }

    if (dateFrom) {
      conditions.push('DATE(i.created_at) >= ?');
      params.push(dateFrom);
    }

    if (dateTo) {
      conditions.push('DATE(i.created_at) <= ?');
      params.push(dateTo);
    }

    const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const orderColumn = ISSUE_SORT_COLUMNS[sortBy] || ISSUE_SORT_COLUMNS.created_at;
    const orderDirection = sortOrder.toLowerCase() === 'asc' ? 'ASC' : 'DESC';

    const [[countRow]] = await pool.query(
      `SELECT COUNT(*) AS total FROM issues i ${whereClause}`,
      params
    );

    const [issues] = await pool.query(
      `${ISSUE_SELECT_SQL}
       ${whereClause}
       ORDER BY ${orderColumn} ${orderDirection}, i.id DESC
       LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    );

    const total = Number(countRow.total);

    res.status(200).json({
      success: true,
      data: {
        issues,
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
 * GET /api/issues/:id
 * Returns full issue details along with its chronological activity history.
 */
async function getIssueById(req, res, next) {
  try {
    const issueId = Number(req.params.id);

    const [rows] = await pool.execute(`${ISSUE_SELECT_SQL} WHERE i.id = ? LIMIT 1`, [issueId]);
    if (!rows.length) {
      throw new ApiError(404, 'Issue not found.');
    }

    const issue = rows[0];
    if (!canViewIssue(req.user, issue)) {
      throw new ApiError(403, 'You do not have permission to view this issue.');
    }

    const [history] = await pool.execute(
      `SELECT
         h.id,
         h.issue_id,
         h.changed_by,
         u.name AS changed_by_name,
         u.role AS changed_by_role,
         h.action_type,
         h.old_value,
         h.new_value,
         h.changed_at
       FROM issue_history h
       INNER JOIN users u ON u.id = h.changed_by
       WHERE h.issue_id = ?
       ORDER BY h.changed_at DESC, h.id DESC`,
      [issueId]
    );

    res.status(200).json({
      success: true,
      data: {
        issue,
        history,
        permissions: {
          canEdit: canEditIssue(req.user, issue),
          canUpdateStatus: canUpdateStatus(req.user, issue),
          canAssign: canAssignIssue(req.user),
          canDelete: canDeleteIssue(req.user),
        },
      },
    });
  } catch (err) {
    next(err);
  }
}

/**
 * PUT /api/issues/:id
 * Allows administrators and the issue creator to edit permitted fields.
 * Logs every meaningful change to issue_history inside a transaction.
 */
async function updateIssue(req, res, next) {
  const connection = await pool.getConnection();
  try {
    const issueId = Number(req.params.id);

    await connection.beginTransaction();

    const [rows] = await connection.execute(
      'SELECT * FROM issues WHERE id = ? LIMIT 1',
      [issueId]
    );

    if (!rows.length) {
      throw new ApiError(404, 'Issue not found.');
    }

    const existing = rows[0];
    if (!canEditIssue(req.user, existing)) {
      throw new ApiError(403, 'You do not have permission to edit this issue.');
    }

    const nextTitle = req.body.title !== undefined ? req.body.title.trim() : existing.title;
    const nextDescription =
      req.body.description !== undefined ? req.body.description.trim() : existing.description;
    const nextCategory =
      req.body.category !== undefined ? req.body.category : existing.category;
    const nextPriority =
      req.body.priority !== undefined ? req.body.priority : existing.priority;
    const nextStatus =
      req.body.status !== undefined ? req.body.status : existing.status;

    // Only admins can change assignee via full update
    let nextAssignedTo = existing.assigned_to;
    if (req.body.assigned_to !== undefined) {
      if (!isAdmin(req.user)) {
        throw new ApiError(403, 'Only administrators can reassign issues.');
      }
      nextAssignedTo = req.body.assigned_to ? Number(req.body.assigned_to) : null;
    }

    let oldAssignee = null;
    let newAssignee = null;
    if (nextAssignedTo !== existing.assigned_to) {
      oldAssignee = await getUserSummaryById(connection, existing.assigned_to);
      if (nextAssignedTo !== null) {
        newAssignee = await getUserSummaryById(connection, nextAssignedTo);
        if (!newAssignee) {
          throw new ApiError(400, 'Selected assigned user does not exist.');
        }
      }
    }

    await connection.execute(
      `UPDATE issues
       SET title = ?, description = ?, category = ?, priority = ?, status = ?, assigned_to = ?
       WHERE id = ?`,
      [nextTitle, nextDescription, nextCategory, nextPriority, nextStatus, nextAssignedTo, issueId]
    );

    if (nextTitle !== existing.title) {
      await recordHistory(connection, {
        issueId,
        changedBy: req.user.id,
        actionType: 'TITLE_UPDATED',
        oldValue: existing.title,
        newValue: nextTitle,
      });
    }

    if (nextDescription !== existing.description) {
      await recordHistory(connection, {
        issueId,
        changedBy: req.user.id,
        actionType: 'DESCRIPTION_UPDATED',
        oldValue: 'Previous description',
        newValue: 'Description updated',
      });
    }

    if (nextCategory !== existing.category) {
      await recordHistory(connection, {
        issueId,
        changedBy: req.user.id,
        actionType: 'CATEGORY_UPDATED',
        oldValue: existing.category,
        newValue: nextCategory,
      });
    }

    if (nextPriority !== existing.priority) {
      await recordHistory(connection, {
        issueId,
        changedBy: req.user.id,
        actionType: 'PRIORITY_UPDATED',
        oldValue: existing.priority,
        newValue: nextPriority,
      });
    }

    if (nextStatus !== existing.status) {
      await recordHistory(connection, {
        issueId,
        changedBy: req.user.id,
        actionType: 'STATUS_CHANGED',
        oldValue: existing.status,
        newValue: nextStatus,
      });
    }

    if (nextAssignedTo !== existing.assigned_to) {
      await recordHistory(connection, {
        issueId,
        changedBy: req.user.id,
        actionType: existing.assigned_to ? 'REASSIGNED' : 'ASSIGNED',
        oldValue: oldAssignee ? oldAssignee.name : 'Unassigned',
        newValue: newAssignee ? newAssignee.name : 'Unassigned',
      });
    }

    await connection.commit();

    const [updatedRows] = await pool.execute(`${ISSUE_SELECT_SQL} WHERE i.id = ? LIMIT 1`, [issueId]);

    res.status(200).json({
      success: true,
      message: 'Issue updated successfully.',
      data: { issue: updatedRows[0] },
    });
  } catch (err) {
    await connection.rollback();
    next(err);
  } finally {
    connection.release();
  }
}

/**
 * PATCH /api/issues/:id/status
 * Admins, issue creators, and assigned users can update status.
 */
async function updateIssueStatus(req, res, next) {
  const connection = await pool.getConnection();
  try {
    const issueId = Number(req.params.id);
    const { status } = req.body;

    await connection.beginTransaction();

    const [rows] = await connection.execute(
      'SELECT id, status, created_by, assigned_to FROM issues WHERE id = ? LIMIT 1',
      [issueId]
    );

    if (!rows.length) {
      throw new ApiError(404, 'Issue not found.');
    }

    const issue = rows[0];
    if (!canUpdateStatus(req.user, issue)) {
      throw new ApiError(403, 'You do not have permission to update the status of this issue.');
    }

    if (issue.status !== status) {
      await connection.execute('UPDATE issues SET status = ? WHERE id = ?', [status, issueId]);
      await recordHistory(connection, {
        issueId,
        changedBy: req.user.id,
        actionType: 'STATUS_CHANGED',
        oldValue: issue.status,
        newValue: status,
      });
    }

    await connection.commit();

    const [updatedRows] = await pool.execute(`${ISSUE_SELECT_SQL} WHERE i.id = ? LIMIT 1`, [issueId]);

    res.status(200).json({
      success: true,
      message: `Issue status updated to "${status}".`,
      data: { issue: updatedRows[0] },
    });
  } catch (err) {
    await connection.rollback();
    next(err);
  } finally {
    connection.release();
  }
}

/**
 * PATCH /api/issues/:id/assign (Admin only)
 */
async function assignIssue(req, res, next) {
  const connection = await pool.getConnection();
  try {
    const issueId = Number(req.params.id);
    const rawAssignedTo = req.body.assigned_to;
    const assignedTo =
      rawAssignedTo === null || rawAssignedTo === '' || rawAssignedTo === undefined
        ? null
        : Number(rawAssignedTo);

    if (!canAssignIssue(req.user)) {
      throw new ApiError(403, 'Only administrators can assign or reassign issues.');
    }

    await connection.beginTransaction();

    const [rows] = await connection.execute(
      'SELECT id, assigned_to FROM issues WHERE id = ? LIMIT 1',
      [issueId]
    );

    if (!rows.length) {
      throw new ApiError(404, 'Issue not found.');
    }

    const issue = rows[0];
    let newAssignee = null;
    if (assignedTo !== null) {
      newAssignee = await getUserSummaryById(connection, assignedTo);
      if (!newAssignee) {
        throw new ApiError(400, 'Selected user does not exist.');
      }
    }

    if (issue.assigned_to !== assignedTo) {
      const oldAssignee = await getUserSummaryById(connection, issue.assigned_to);
      await connection.execute('UPDATE issues SET assigned_to = ? WHERE id = ?', [
        assignedTo,
        issueId,
      ]);

      await recordHistory(connection, {
        issueId,
        changedBy: req.user.id,
        actionType: issue.assigned_to ? 'REASSIGNED' : 'ASSIGNED',
        oldValue: oldAssignee ? oldAssignee.name : 'Unassigned',
        newValue: newAssignee ? newAssignee.name : 'Unassigned',
      });
    }

    await connection.commit();

    const [updatedRows] = await pool.execute(`${ISSUE_SELECT_SQL} WHERE i.id = ? LIMIT 1`, [issueId]);

    res.status(200).json({
      success: true,
      message: newAssignee
        ? `Issue assigned to ${newAssignee.name}.`
        : 'Issue unassigned successfully.',
      data: { issue: updatedRows[0] },
    });
  } catch (err) {
    await connection.rollback();
    next(err);
  } finally {
    connection.release();
  }
}

/**
 * DELETE /api/issues/:id (Admin only)
 * Cascades cleanly to comments and issue_history via foreign key constraints.
 */
async function deleteIssue(req, res, next) {
  try {
    const issueId = Number(req.params.id);

    if (!canDeleteIssue(req.user)) {
      throw new ApiError(403, 'Only administrators can delete issues.');
    }

    const [result] = await pool.execute('DELETE FROM issues WHERE id = ?', [issueId]);
    if (result.affectedRows === 0) {
      throw new ApiError(404, 'Issue not found.');
    }

    res.status(200).json({
      success: true,
      message: 'Issue deleted successfully.',
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  createIssue,
  listIssues,
  getIssueById,
  updateIssue,
  updateIssueStatus,
  assignIssue,
  deleteIssue,
};
