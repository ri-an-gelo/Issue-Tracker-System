-- ============================================================================
-- Issue Tracker System — MySQL Database Schema
-- Database: issue_tracker_db
-- Engine: InnoDB (for foreign keys and transactions)
-- Charset: utf8mb4 (full Unicode support)
-- Timestamps: Stored and retrieved in UTC
-- ============================================================================

CREATE DATABASE IF NOT EXISTS issue_tracker_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE issue_tracker_db;

-- ----------------------------------------------------------------------------
-- Table: users
-- Stores registered accounts for administrators and regular users.
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(150) NOT NULL,
  password VARCHAR(255) NOT NULL,
  role ENUM('admin', 'user') NOT NULL DEFAULT 'user',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT uq_users_email UNIQUE (email),
  INDEX idx_users_role (role),
  INDEX idx_users_created_at (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- Table: issues
-- Core issue records with category, priority, status, creator, and assignee.
--
-- Deletion rules:
-- - created_by uses ON DELETE RESTRICT so issues cannot be silently orphaned.
--   (The backend provides safe reassignment before user deletion.)
-- - assigned_to uses ON DELETE SET NULL so removing an assignee unassigns
--   their issues without losing issue history.
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS issues (
  id INT AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(200) NOT NULL,
  description TEXT NOT NULL,
  category ENUM('Bug', 'Feature Request', 'Improvement', 'Other') NOT NULL DEFAULT 'Bug',
  priority ENUM('Low', 'Medium', 'High', 'Critical') NOT NULL DEFAULT 'Medium',
  status ENUM('Open', 'In Progress', 'Closed') NOT NULL DEFAULT 'Open',
  created_by INT NOT NULL,
  assigned_to INT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_issues_created_by
    FOREIGN KEY (created_by) REFERENCES users(id)
    ON DELETE RESTRICT
    ON UPDATE CASCADE,
  CONSTRAINT fk_issues_assigned_to
    FOREIGN KEY (assigned_to) REFERENCES users(id)
    ON DELETE SET NULL
    ON UPDATE CASCADE,
  INDEX idx_issues_status (status),
  INDEX idx_issues_priority (priority),
  INDEX idx_issues_category (category),
  INDEX idx_issues_created_by (created_by),
  INDEX idx_issues_assigned_to (assigned_to),
  INDEX idx_issues_created_at (created_at),
  INDEX idx_issues_updated_at (updated_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- Table: comments
-- Discussion thread attached to each issue.
--
-- Deletion rules:
-- - issue_id uses ON DELETE CASCADE so deleting an issue removes its comments.
-- - user_id uses ON DELETE RESTRICT so comment authorship is preserved.
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS comments (
  id INT AUTO_INCREMENT PRIMARY KEY,
  issue_id INT NOT NULL,
  user_id INT NOT NULL,
  comment_text TEXT NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_comments_issue_id
    FOREIGN KEY (issue_id) REFERENCES issues(id)
    ON DELETE CASCADE
    ON UPDATE CASCADE,
  CONSTRAINT fk_comments_user_id
    FOREIGN KEY (user_id) REFERENCES users(id)
    ON DELETE RESTRICT
    ON UPDATE CASCADE,
  INDEX idx_comments_issue_id (issue_id),
  INDEX idx_comments_user_id (user_id),
  INDEX idx_comments_created_at (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- Table: issue_history
-- Audit trail of issue creation, status updates, assignments, and edits.
--
-- Deletion rules:
-- - issue_id uses ON DELETE CASCADE so deleting an issue removes its history.
-- - changed_by uses ON DELETE RESTRICT so audit accountability is preserved.
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS issue_history (
  id INT AUTO_INCREMENT PRIMARY KEY,
  issue_id INT NOT NULL,
  changed_by INT NOT NULL,
  action_type VARCHAR(50) NOT NULL,
  old_value TEXT NULL,
  new_value TEXT NULL,
  changed_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_history_issue_id
    FOREIGN KEY (issue_id) REFERENCES issues(id)
    ON DELETE CASCADE
    ON UPDATE CASCADE,
  CONSTRAINT fk_history_changed_by
    FOREIGN KEY (changed_by) REFERENCES users(id)
    ON DELETE RESTRICT
    ON UPDATE CASCADE,
  INDEX idx_history_issue_id (issue_id),
  INDEX idx_history_changed_by (changed_by),
  INDEX idx_history_changed_at (changed_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
