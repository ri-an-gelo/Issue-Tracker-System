const { pool } = require('../config/db');
const { isAdmin } = require('../services/issueService');

/**
 * GET /api/dashboard/stats
 * Returns SQL-calculated dashboard metrics scoped strictly to the user's role.
 */
async function getStats(req, res, next) {
  try {
    const admin = isAdmin(req.user);
    const userId = req.user.id;

    const accessWhere = admin ? '' : 'WHERE (created_by = ? OR assigned_to = ?)';
    const accessParams = admin ? [] : [userId, userId];

    const [[summary]] = await pool.query(
      `SELECT
         COUNT(*) AS total_issues,
         COALESCE(SUM(status = 'Open'), 0) AS open_issues,
         COALESCE(SUM(status = 'In Progress'), 0) AS in_progress_issues,
         COALESCE(SUM(status = 'Closed'), 0) AS closed_issues,
         COALESCE(SUM(priority IN ('High', 'Critical')), 0) AS high_priority_issues,
         COALESCE(SUM(priority = 'Low'), 0) AS priority_low,
         COALESCE(SUM(priority = 'Medium'), 0) AS priority_medium,
         COALESCE(SUM(priority = 'High'), 0) AS priority_high,
         COALESCE(SUM(priority = 'Critical'), 0) AS priority_critical
       FROM issues
       ${accessWhere}`,
      accessParams
    );

    const statusDistribution = [
      { name: 'Open', value: Number(summary.open_issues) },
      { name: 'In Progress', value: Number(summary.in_progress_issues) },
      { name: 'Closed', value: Number(summary.closed_issues) },
    ];

    const priorityDistribution = [
      { name: 'Low', value: Number(summary.priority_low) },
      { name: 'Medium', value: Number(summary.priority_medium) },
      { name: 'High', value: Number(summary.priority_high) },
      { name: 'Critical', value: Number(summary.priority_critical) },
    ];

    const [recentActivity] = await pool.query(
      `SELECT
         h.id,
         h.issue_id,
         i.title AS issue_title,
         u.name AS changed_by_name,
         h.action_type,
         h.old_value,
         h.new_value,
         h.changed_at
       FROM issue_history h
       INNER JOIN issues i ON i.id = h.issue_id
       INNER JOIN users u ON u.id = h.changed_by
       ${admin ? '' : 'WHERE (i.created_by = ? OR i.assigned_to = ?)'}
       ORDER BY h.changed_at DESC, h.id DESC
       LIMIT 8`,
      accessParams
    );

    if (admin) {
      const [[userStats]] = await pool.query('SELECT COUNT(*) AS total_users FROM users');

      return res.status(200).json({
        success: true,
        data: {
          role: 'admin',
          totalUsers: Number(userStats.total_users),
          totalIssues: Number(summary.total_issues),
          openIssues: Number(summary.open_issues),
          inProgressIssues: Number(summary.in_progress_issues),
          closedIssues: Number(summary.closed_issues),
          highPriorityIssues: Number(summary.high_priority_issues),
          statusDistribution,
          priorityDistribution,
          recentActivity,
        },
      });
    }

    const [[personalStats]] = await pool.query(
      `SELECT
         COALESCE(SUM(created_by = ?), 0) AS created_by_me,
         COALESCE(SUM(assigned_to = ?), 0) AS assigned_to_me
       FROM issues`,
      [userId, userId]
    );

    return res.status(200).json({
      success: true,
      data: {
        role: 'user',
        createdByMe: Number(personalStats.created_by_me),
        assignedToMe: Number(personalStats.assigned_to_me),
        totalIssues: Number(summary.total_issues),
        openIssues: Number(summary.open_issues),
        inProgressIssues: Number(summary.in_progress_issues),
        closedIssues: Number(summary.closed_issues),
        highPriorityIssues: Number(summary.high_priority_issues),
        statusDistribution,
        priorityDistribution,
        recentActivity,
      },
    });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/dashboard/recent-issues
 * Returns recently created, recently updated, and (for users) assigned issues.
 */
async function getRecentIssues(req, res, next) {
  try {
    const admin = isAdmin(req.user);
    const userId = req.user.id;
    const limit = Math.min(20, Math.max(1, Number(req.query.limit) || 5));

    const baseSelect = `
      SELECT
        i.id,
        i.title,
        i.category,
        i.priority,
        i.status,
        i.created_by,
        i.assigned_to,
        i.created_at,
        i.updated_at,
        creator.name AS created_by_name,
        assignee.name AS assigned_to_name
      FROM issues i
      INNER JOIN users creator ON creator.id = i.created_by
      LEFT JOIN users assignee ON assignee.id = i.assigned_to
    `;

    const accessWhere = admin ? '' : 'WHERE (i.created_by = ? OR i.assigned_to = ?)';
    const accessParams = admin ? [] : [userId, userId];

    const [recentCreated] = await pool.query(
      `${baseSelect} ${accessWhere} ORDER BY i.created_at DESC, i.id DESC LIMIT ?`,
      [...accessParams, limit]
    );

    const [recentUpdated] = await pool.query(
      `${baseSelect} ${accessWhere} ORDER BY i.updated_at DESC, i.id DESC LIMIT ?`,
      [...accessParams, limit]
    );

    const [assignedTasks] = await pool.query(
      `${baseSelect} WHERE i.assigned_to = ? AND i.status <> 'Closed' ORDER BY FIELD(i.priority, 'Critical', 'High', 'Medium', 'Low'), i.updated_at DESC LIMIT ?`,
      [userId, limit]
    );

    res.status(200).json({
      success: true,
      data: {
        recentCreated,
        recentUpdated,
        assignedTasks,
      },
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getStats,
  getRecentIssues,
};
