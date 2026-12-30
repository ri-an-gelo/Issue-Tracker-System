const { pool } = require('../config/db');
const ApiError = require('../utils/apiError');
const { canViewIssue, recordHistory } = require('../services/issueService');

/**
 * GET /api/issues/:id/comments
 * Lists comments chronologically (oldest first) for an accessible issue.
 */
async function getComments(req, res, next) {
  try {
    const issueId = Number(req.params.id);

    const [issueRows] = await pool.execute(
      'SELECT id, created_by, assigned_to FROM issues WHERE id = ? LIMIT 1',
      [issueId]
    );

    if (!issueRows.length) {
      throw new ApiError(404, 'Issue not found.');
    }

    if (!canViewIssue(req.user, issueRows[0])) {
      throw new ApiError(403, 'You do not have permission to view comments for this issue.');
    }

    const [comments] = await pool.execute(
      `SELECT
         c.id,
         c.issue_id,
         c.user_id,
         u.name AS author_name,
         u.email AS author_email,
         u.role AS author_role,
         c.comment_text,
         c.created_at
       FROM comments c
       INNER JOIN users u ON u.id = c.user_id
       WHERE c.issue_id = ?
       ORDER BY c.created_at ASC, c.id ASC`,
      [issueId]
    );

    res.status(200).json({
      success: true,
      data: { comments },
    });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/issues/:id/comments
 * Adds a comment and records a corresponding activity history entry in one transaction.
 */
async function addComment(req, res, next) {
  const connection = await pool.getConnection();
  try {
    const issueId = Number(req.params.id);
    const { comment_text } = req.body;

    await connection.beginTransaction();

    const [issueRows] = await connection.execute(
      'SELECT id, created_by, assigned_to FROM issues WHERE id = ? LIMIT 1',
      [issueId]
    );

    if (!issueRows.length) {
      throw new ApiError(404, 'Issue not found.');
    }

    if (!canViewIssue(req.user, issueRows[0])) {
      throw new ApiError(403, 'You do not have permission to comment on this issue.');
    }

    const [result] = await connection.execute(
      'INSERT INTO comments (issue_id, user_id, comment_text) VALUES (?, ?, ?)',
      [issueId, req.user.id, comment_text.trim()]
    );

    await recordHistory(connection, {
      issueId,
      changedBy: req.user.id,
      actionType: 'COMMENT_ADDED',
      oldValue: null,
      newValue:
        comment_text.trim().length > 120
          ? `${comment_text.trim().slice(0, 120)}...`
          : comment_text.trim(),
    });

    await connection.commit();

    const [commentRows] = await pool.execute(
      `SELECT
         c.id,
         c.issue_id,
         c.user_id,
         u.name AS author_name,
         u.email AS author_email,
         u.role AS author_role,
         c.comment_text,
         c.created_at
       FROM comments c
       INNER JOIN users u ON u.id = c.user_id
       WHERE c.id = ?
       LIMIT 1`,
      [result.insertId]
    );

    res.status(201).json({
      success: true,
      message: 'Comment added successfully.',
      data: { comment: commentRows[0] },
    });
  } catch (err) {
    await connection.rollback();
    next(err);
  } finally {
    connection.release();
  }
}

module.exports = {
  getComments,
  addComment,
};
