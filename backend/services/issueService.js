/**
 * Centralized authorization helpers for issue records.
 * Keeps permission rules consistent across controllers.
 */

function isAdmin(user) {
  return Boolean(user && user.role === 'admin');
}

function canViewIssue(user, issue) {
  if (!user || !issue) return false;
  if (isAdmin(user)) return true;
  return issue.created_by === user.id || issue.assigned_to === user.id;
}

function canEditIssue(user, issue) {
  if (!user || !issue) return false;
  if (isAdmin(user)) return true;
  return issue.created_by === user.id;
}

function canUpdateStatus(user, issue) {
  if (!user || !issue) return false;
  if (isAdmin(user)) return true;
  return issue.assigned_to === user.id || issue.created_by === user.id;
}

function canAssignIssue(user) {
  return isAdmin(user);
}

function canDeleteIssue(user) {
  return isAdmin(user);
}

/**
 * Records an entry in issue_history using the provided connection or pool.
 */
async function recordHistory(executor, { issueId, changedBy, actionType, oldValue = null, newValue = null }) {
  await executor.execute(
    `INSERT INTO issue_history (issue_id, changed_by, action_type, old_value, new_value)
     VALUES (?, ?, ?, ?, ?)`,
    [issueId, changedBy, actionType, oldValue, newValue]
  );
}

/**
 * Validates that an assignee user ID exists in the database and returns their name.
 */
async function getUserSummaryById(executor, userId) {
  if (!userId) return null;
  const [rows] = await executor.execute(
    'SELECT id, name, email, role FROM users WHERE id = ? LIMIT 1',
    [userId]
  );
  return rows[0] || null;
}

module.exports = {
  isAdmin,
  canViewIssue,
  canEditIssue,
  canUpdateStatus,
  canAssignIssue,
  canDeleteIssue,
  recordHistory,
  getUserSummaryById,
};
