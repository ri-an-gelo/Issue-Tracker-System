-- ============================================================================
-- Issue Tracker System — Optional Development Seed Data
-- Run AFTER database/schema.sql and AFTER backend/scripts/seedAdmin.js
--
-- NOTE: Do NOT run this file in production unless you explicitly want sample
-- demo data. All seeded users share password: User@12345 (change immediately).
-- Password hash generated with bcrypt (10 rounds).
-- ============================================================================

USE issue_tracker_db;

-- Insert sample regular users only if their emails do not already exist.
INSERT IGNORE INTO users (name, email, password, role) VALUES
  ('Alice Johnson', 'alice@example.com', '$2a$10$7JgucyBMwGNcEzIvp019reth7CpBK5/mBcQKJYoaquh6gyFClptQG', 'user'),
  ('Brian Patel', 'brian@example.com', '$2a$10$7JgucyBMwGNcEzIvp019reth7CpBK5/mBcQKJYoaquh6gyFClptQG', 'user');

-- Fetch IDs for sample users
SET @alice_id = (SELECT id FROM users WHERE email = 'alice@example.com' LIMIT 1);
SET @brian_id = (SELECT id FROM users WHERE email = 'brian@example.com' LIMIT 1);

-- Insert sample issues only if the issues table is currently empty
INSERT INTO issues (title, description, category, priority, status, created_by, assigned_to)
SELECT * FROM (
  SELECT
    'Login page flickers on mobile Safari' AS title,
    'On iOS Safari, the login card shifts briefly when the virtual keyboard opens. Adjusting viewport height handling should fix the layout jump.' AS description,
    'Bug' AS category,
    'High' AS priority,
    'Open' AS status,
    @alice_id AS created_by,
    @brian_id AS assigned_to
  UNION ALL
  SELECT
    'Add CSV export for filtered issues',
    'Allow users and administrators to export the currently filtered issue table to CSV for weekly status reviews.',
    'Feature Request',
    'Medium',
    'In Progress',
    @alice_id,
    @alice_id
  UNION ALL
  SELECT
    'Improve keyboard navigation in issue filters',
    'Add visible focus rings and proper ARIA labels to status, priority, and category filter controls.',
    'Improvement',
    'Low',
    'Closed',
    @brian_id,
    @alice_id
  UNION ALL
  SELECT
    'Database connection timeout during peak import',
    'When importing a large batch of records, the pool connection timed out after 10 seconds. Review pool limits and timeout configuration.',
    'Bug',
    'Critical',
    'Open',
    @brian_id,
    @brian_id
) AS seed_data
WHERE @alice_id IS NOT NULL
  AND @brian_id IS NOT NULL
  AND (SELECT COUNT(*) FROM issues) = 0;

-- Insert initial history records for seeded issues if issue_history is empty
INSERT INTO issue_history (issue_id, changed_by, action_type, old_value, new_value)
SELECT i.id, i.created_by, 'CREATED', NULL, CONCAT('Issue created with status: ', i.status)
FROM issues i
WHERE (SELECT COUNT(*) FROM issue_history) = 0;

-- Insert a sample comment on the first issue if comments is empty
INSERT INTO comments (issue_id, user_id, comment_text)
SELECT i.id, @brian_id, 'I reproduced this on iOS 17 Safari. Switching to min-height: 100dvh resolves the shift.'
FROM issues i
WHERE @brian_id IS NOT NULL
  AND (SELECT COUNT(*) FROM comments) = 0
ORDER BY i.id ASC
LIMIT 1;
