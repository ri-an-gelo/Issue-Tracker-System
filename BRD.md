# Business Requirements Document (BRD)

**Project:** Issue Tracker System  
**Version:** 1.0  
**Architecture:** Full-Stack Web Application (React + Express + MySQL)

---

## 1. Introduction

This Business Requirements Document defines the functional, technical, security, and deployment requirements for the **Issue Tracker System** as implemented in this repository.

## 2. Project Overview

The Issue Tracker System is a multi-user SaaS-style web application that enables organizations and software teams to report bugs, request features, assign ownership, monitor progress, collaborate via comments, and inspect a complete audit history of changes.

## 3. Problem Statement

Without a dedicated tracking system, teams rely on informal messages, emails, and spreadsheets. This causes lost bug reports, unclear accountability, lack of prioritization, and zero visibility into overall project health.

## 4. Business Objectives

1. Centralize all issue reporting and status tracking in a relational MySQL database.
2. Enforce strict role-based security so users only view and modify authorized records.
3. Provide real-time SQL-driven dashboard analytics for administrators and individual contributors.
4. Maintain an immutable audit trail (`issue_history`) for accountability and traceability.

## 5. Scope

### In Scope
- User registration, login, logout, session restoration, profile updates, and password changes.
- Role-based access control (`admin` and `user`).
- Full issue lifecycle management (Create, Read, Update, Delete, Assign, Status Transition).
- Comments and transactional activity history on every issue.
- Dynamic Admin and User dashboards with Recharts visualizations.
- Server-side search, multi-filter querying, allowlisted sorting, and pagination.
- Admin user management with safe ownership transfer before deletion.
- Production deployment configuration for Vercel, Render, and managed MySQL.

### Out of Scope (v1.0)
- Third-party OAuth / SSO logins.
- Real-time WebSocket push notifications.
- Email/SMS delivery service integration.
- File attachments / cloud blob storage.

## 6. Stakeholders

- **System Administrators:** Manage users, oversee all issues, assign workloads, monitor KPIs.
- **Regular Users (Developers / QA / Team Members):** Report issues, track assigned tasks, collaborate via comments, update statuses.
- **Academic Evaluators / Reviewers:** Assess code quality, architecture, database integrity, security, and usability.

## 7. User Roles

| Capability | Administrator | Regular User |
| --- | :---: | :---: |
| Register / Login / Logout / Update own profile | Yes | Yes |
| Create new issues | Yes | Yes |
| View all issues | Yes | No (created or assigned only) |
| Edit issue details | All issues | Own created issues |
| Update issue status | All issues | Created or assigned issues |
| Assign / reassign issues | Yes | No (except initial assignee on create) |
| Delete issues | Yes | No |
| Comment on accessible issues | Yes | Yes |
| View activity history | All issues | Accessible issues |
| View Admin Dashboard KPIs | Yes | No (User Dashboard only) |
| Manage users & roles | Yes | No |

## 8. Functional Requirements

- **FR-01 Authentication:** Secure signup (always creates `user` role), login with bcrypt verification, HTTP-only JWT cookie sessions, logout, and `/api/auth/me` restoration.
- **FR-02 Profile Management:** Users may edit their own name/email and change their password after verifying the current password.
- **FR-03 Issue Management:** Support categories (`Bug`, `Feature Request`, `Improvement`, `Other`), priorities (`Low`, `Medium`, `High`, `Critical`), and statuses (`Open`, `In Progress`, `Closed`).
- **FR-04 Assignment:** Admins can assign or reassign issues to any existing user or leave them unassigned.
- **FR-05 Comments:** Accessible users can post and read chronological comments on issues.
- **FR-06 Activity History:** Issue creation, edits, status transitions, assignments, reassignments, and comments are logged in `issue_history` within MySQL transactions.
- **FR-07 Search & Filtering:** Server-side filtering by search text, status, priority, category, assignee, and created date range, with allowlisted sorting and pagination.
- **FR-08 Dashboards:** SQL-computed KPI cards, status distribution pie chart, priority breakdown bar chart, recent issues, and activity timeline.
- **FR-09 Safe User Deletion:** Prevents self-deletion, prevents deleting the last admin, and requires transferring owned issues/comments/history to another user before deletion.

## 9. Non-Functional Requirements

- **Security:** Password hashing (bcrypt, 10 rounds), parameterized SQL queries, Helmet headers, CORS allowlisting, rate limiting, and server-side validation.
- **Performance:** Indexed MySQL columns on foreign keys, status, priority, category, and timestamps; server-side pagination capped at 100 rows per page.
- **Usability:** Responsive layout using Bootstrap 5 with collapsible mobile sidebar, toast notifications, loading indicators, empty states, and confirmation dialogs.
- **Reliability:** Multi-step writes wrapped in InnoDB transactions to keep `issues`, `comments`, and `issue_history` consistent.

## 10. Business Rules

1. Public registration **must** always assign `role = 'user'`.
2. Every newly created issue starts with `status = 'Open'`.
3. The last remaining administrator account cannot be demoted or deleted.
4. Administrators cannot delete their own account while signed in.
5. Regular users cannot access issues they neither created nor are assigned to.
6. Sort columns must match a strict backend allowlist (`ISSUE_SORT_COLUMNS` / `USER_SORT_COLUMNS`).

## 11. Use Cases

1. **UC-01 Register & Login:** A new user creates an account, is issued an HTTP-only JWT cookie, and lands on their User Dashboard.
2. **UC-02 Report a Bug:** A user creates a High-priority Bug issue; the API inserts the record and writes a `CREATED` history entry.
3. **UC-03 Triage & Assign:** An administrator reviews the Admin Dashboard, opens the issue, assigns it to a developer, and the history records `ASSIGNED`.
4. **UC-04 Resolve & Comment:** The assigned developer posts a comment, transitions the status to `In Progress`, and later to `Closed`. Both events update the timeline and dashboard KPIs.
5. **UC-05 Safe User Removal:** An administrator deletes a departing user and transfers their existing issues and comments to an active account atomically.

## 12. System Workflows

`Report Issue (Open)` → `Admin Triages & Assigns` → `Assignee Sets "In Progress"` → `Discussion via Comments` → `Status Updated to "Closed"` → `Dashboard Metrics Recalculated from SQL`.

## 13. Database Requirements

Normalized MySQL 8 schema (`issue_tracker_db`) using InnoDB:
- `users`: Account identity, hashed passwords, roles.
- `issues`: Issue details, enums, `created_by` and nullable `assigned_to` foreign keys.
- `comments`: Issue discussions linked to `issues` and `users`.
- `issue_history`: Immutable audit trail linked to `issues` and `users`.

See `database/schema.sql` and the ER diagram in `README.md`.

## 14. Technical Architecture

- **Presentation Tier:** React 18 SPA bundled with Vite and served statically via Vercel.
- **Application Tier:** Stateless Express.js REST API hosted on Render.
- **Data Tier:** Managed MySQL 8 database accessed via `mysql2/promise` connection pooling with TLS (`DB_SSL=true`).

## 15. Security Requirements

- HTTP-only JWT cookies (`Secure` and `SameSite=None` in cross-origin production).
- bcrypt password hashing with zero plaintext password storage or exposure.
- `express-validator` validation on every write endpoint.
- Auth rate limiting (`30 requests / 15 min`) and global API rate limiting (`300 requests / 15 min`).
- Centralized error handler suppresses stack traces when `NODE_ENV=production`.

## 16. Constraints & Assumptions

- Requires Node.js 18+ and MySQL 8+.
- Modern browsers with cookies and JavaScript enabled.
- Production deployments use HTTPS on both frontend and backend origins.

## 17. Acceptance Criteria

- All 13 frontend pages render cleanly and connect to real REST endpoints.
- All CRUD, assignment, comment, history, and dashboard operations persist in MySQL.
- Role-based access control prevents unauthorized reads, edits, assignments, and deletions.
- Automated backend tests pass and production frontend builds with zero errors.

---

## 18. Deployment

### 18.1 Hosting Topology
- **Frontend Hosting:** **Vercel** (static React/Vite build served via CDN with SPA rewrites in `frontend/vercel.json`).
- **Backend Hosting:** **Render** (Node.js web service configured via `render.yaml`, health check at `/api/health`).
- **Database Hosting:** **Managed MySQL** (e.g., Aiven for MySQL, TiDB Cloud Serverless, or Railway MySQL) with TLS enabled.

### 18.2 External Services
- Git hosting (GitHub) connected to Vercel and Render for automatic deployments.
- Managed MySQL 8 instance with remote TLS connectivity.

### 18.3 Environment Variables
- **Backend (Render):** `NODE_ENV=production`, `PORT=5000`, `CLIENT_URL=<https://your-app.vercel.app>`, `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME=issue_tracker_db`, `DB_SSL=true`, `JWT_SECRET`, `JWT_EXPIRES_IN=7d`, `COOKIE_SECURE=true`, `COOKIE_SAME_SITE=none`.
- **Frontend (Vercel):** `VITE_API_URL=<https://your-api.onrender.com/api>`.

### 18.4 Database Initialization
1. Connect to the managed MySQL database using a SQL client (MySQL Workbench / CLI / provider console).
2. Execute `database/schema.sql` to create `issue_tracker_db` and all four tables with indexes and foreign keys.
3. From the deployed backend shell, set `ADMIN_NAME`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD` temporarily and execute `npm run seed:admin`.

### 18.5 Initial Deployment Steps
1. Push the repository to GitHub (confirming `.env` files are excluded by `.gitignore`).
2. Provision the managed MySQL database and run `database/schema.sql`.
3. Create the Render Web Service using `render.yaml` (`rootDir: backend`, `buildCommand: npm install`, `startCommand: npm start`). Populate all environment variables.
4. Create the Vercel project with root directory `frontend`, set `VITE_API_URL`, and deploy.
5. Update Render's `CLIENT_URL` environment variable to the final Vercel URL and redeploy the backend if needed.
6. Run `npm run seed:admin` once in the Render shell to create the initial administrator.

### 18.6 Updating & Redeployment Procedure
1. Commit and push changes to the main branch on GitHub.
2. Render automatically rebuilds and restarts the backend; Vercel automatically rebuilds and publishes the frontend.
3. If database schema changes are introduced, apply the SQL migration script carefully on the managed MySQL database before verifying the new release.

### 18.7 Production Verification Checklist
- `GET https://<backend>/api/health` returns `200 OK`.
- Register a new user account and confirm login persists across page refresh.
- Log in as Administrator and verify Admin Dashboard KPIs match database counts.
- Create, edit, assign, update status, comment on, and delete a test issue.
- Confirm activity history logs every change and remove any test records before final handover.
