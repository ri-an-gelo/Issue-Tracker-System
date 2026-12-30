# Issue Tracker System

A full-stack, SaaS-style Issue Tracker System built with **React (Vite)**, **Node.js / Express**, and **MySQL**. Designed for clean team workflows with secure authentication, role-based access control, dynamic dashboards, issue assignment, comments, and full audit history.

---

## 1. Project Overview

The Issue Tracker System replaces scattered spreadsheets, emails, and chat threads with a single structured platform for reporting, assigning, prioritizing, discussing, and resolving bugs, feature requests, and improvements.

### Problem Statement
Small teams and academic project groups often struggle to track who owns an issue, what priority it holds, and whether it is still open or resolved. Without centralized tracking and history, duplicate work and missed bugs occur frequently.

### Objectives
- Provide a modern, responsive web application inspired by Linear, Jira, and GitHub Issues.
- Enforce real backend authentication and role-based access control (RBAC).
- Persist all issues, comments, users, and audit history in a normalized MySQL database.
- Deliver dynamic SQL-driven dashboards and server-side search, filtering, sorting, and pagination.

---

## 2. Key Features

- **Authentication & Security:** Registration, login, logout, session restoration via HTTP-only JWT cookies, bcrypt password hashing, Helmet headers, CORS allowlisting, rate limiting, and request validation.
- **Role-Based Access Control:** Administrator and Regular User roles enforced on every backend route and record.
- **Issue Management (CRUD):** Create, view, edit, delete, assign/reassign, and update statuses with transactional activity logging.
- **Comments & Activity Timeline:** Chronological issue comments plus an automatic audit trail for creations, edits, status changes, assignments, and comments.
- **Dynamic Dashboards:** Separate Admin and User dashboards powered by live SQL aggregations and Recharts visualizations.
- **Search, Filter, Sort & Pagination:** Server-side search, status/priority/category/assignee/date filters, allowlisted sorting, and pagination.
- **Safe User Management (Admin):** Search/filter users, view profiles, edit roles, prevent deleting the last admin, and safely reassign owned records before deletion.
- **Profile Management:** Update name/email and securely change passwords.

---

## 3. Technology Stack

| Layer | Technology |
| --- | --- |
| Frontend | React 18, Vite, Bootstrap 5, React Router DOM, Axios, Lucide React, Recharts |
| Backend | Node.js, Express.js, RESTful APIs |
| Database | MySQL (`mysql2/promise` connection pool) |
| Auth & Security | JWT (`jsonwebtoken`), `bcryptjs`, `helmet`, `cors`, `express-rate-limit`, `express-validator`, `cookie-parser` |
| Testing | Node.js Test Runner (`node:test`) + Supertest |
| Deployment | Vercel (frontend), Render (backend), Managed MySQL |

---

## 4. Architecture

```text
React (Vite) Frontend  <-- HTTPS / JSON + HTTP-only Cookie -->  Express REST API  <-- Parameterized SQL -->  MySQL (issue_tracker_db)
```

---

## 5. Folder Structure

```text
Issue Tracker System/
├── backend/
│   ├── config/db.js
│   ├── controllers/
│   │   ├── authController.js
│   │   ├── commentController.js
│   │   ├── dashboardController.js
│   │   ├── issueController.js
│   │   └── userController.js
│   ├── middleware/
│   │   ├── authMiddleware.js
│   │   ├── errorMiddleware.js
│   │   ├── roleMiddleware.js
│   │   └── validationMiddleware.js
│   ├── routes/
│   │   ├── authRoutes.js
│   │   ├── commentRoutes.js
│   │   ├── dashboardRoutes.js
│   │   ├── issueRoutes.js
│   │   └── userRoutes.js
│   ├── scripts/seedAdmin.js
│   ├── services/issueService.js
│   ├── tests/
│   │   ├── api.integration.test.js
│   │   └── auth-and-permissions.test.js
│   ├── utils/
│   │   ├── apiError.js
│   │   ├── constants.js
│   │   └── jwt.js
│   ├── app.js
│   ├── server.js
│   ├── .env.example
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── context/
│   │   ├── layouts/
│   │   ├── pages/
│   │   ├── services/
│   │   ├── styles/app.css
│   │   ├── utils/
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── index.html
│   ├── vite.config.js
│   ├── vercel.json
│   ├── .env.example
│   └── package.json
├── database/
│   ├── schema.sql
│   └── seed.sql
├── docs/API.md
├── BRD.md
├── render.yaml
├── .gitignore
└── README.md
```

---

## 6. Database Design & ER Diagram

Database name: `issue_tracker_db`

```mermaid
erDiagram
    USERS ||--o{ ISSUES : "creates (created_by)"
    USERS ||--o{ ISSUES : "assigned to (assigned_to)"
    USERS ||--o{ COMMENTS : "writes (user_id)"
    USERS ||--o{ ISSUE_HISTORY : "performs (changed_by)"
    ISSUES ||--o{ COMMENTS : "has"
    ISSUES ||--o{ ISSUE_HISTORY : "tracks"

    USERS {
        int id PK
        varchar name
        varchar email UK
        varchar password
        enum role
        timestamp created_at
        timestamp updated_at
    }

    ISSUES {
        int id PK
        varchar title
        text description
        enum category
        enum priority
        enum status
        int created_by FK
        int assigned_to FK
        timestamp created_at
        timestamp updated_at
    }

    COMMENTS {
        int id PK
        int issue_id FK
        int user_id FK
        text comment_text
        timestamp created_at
    }

    ISSUE_HISTORY {
        int id PK
        int issue_id FK
        int changed_by FK
        varchar action_type
        text old_value
        text new_value
        timestamp changed_at
    }
```

### Foreign Key Deletion Rules
- `issues.created_by` → `ON DELETE RESTRICT`: Prevents orphaned issues; the backend requires safe reassignment before deleting a user who created issues.
- `issues.assigned_to` → `ON DELETE SET NULL`: Unassigns issues if an assignee is deleted.
- `comments.issue_id` / `issue_history.issue_id` → `ON DELETE CASCADE`: Cleans up child records when an issue is deleted.
- `comments.user_id` / `issue_history.changed_by` → `ON DELETE RESTRICT`: Preserves audit trail integrity.

---

## 7. Prerequisites

- **Node.js** `>= 18.0.0` (verified on `v24.17.0`)
- **npm** `>= 9.0.0`
- **MySQL** `>= 8.0` (local installation or managed MySQL provider)

---

## 8. Local Setup & Installation

### Step 1: Initialize the MySQL Database
Run `database/schema.sql` using MySQL Workbench, phpMyAdmin, or the MySQL CLI:

```bash
mysql -u root -p < database/schema.sql
```

*(Optional)* Load sample demo data after initializing your admin account:

```bash
mysql -u root -p < database/seed.sql
```

### Step 2: Configure & Start the Backend
Open a terminal in the `backend/` folder:

```bash
cd backend
npm install
```

Copy `.env.example` to `.env` and fill in your real MySQL credentials and a strong `JWT_SECRET`:

```powershell
# Windows PowerShell
Copy-Item .env.example .env
```

Generate a secure JWT secret:

```bash
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
```

Create the initial administrator account:

```bash
npm run seed:admin
```

Start the backend server:

```bash
npm run dev
```

The API will run at `http://localhost:5000` (health check: `http://localhost:5000/api/health`).

### Step 3: Configure & Start the Frontend
Open a second terminal in the `frontend/` folder:

```bash
cd frontend
npm install
Copy-Item .env.example .env
npm run dev
```

Open `http://localhost:5173` in your browser. Vite automatically proxies `/api` requests to `http://localhost:5000`.

---

## 9. Environment Variables

### Backend (`backend/.env`)
| Variable | Description | Example |
| --- | --- | --- |
| `NODE_ENV` | Runtime environment | `development` / `production` |
| `PORT` | HTTP server port | `5000` |
| `CLIENT_URL` | Allowed CORS origin(s), comma-separated | `http://localhost:5173` |
| `DB_HOST` | MySQL host | `127.0.0.1` |
| `DB_PORT` | MySQL port | `3306` |
| `DB_USER` | MySQL username | `root` |
| `DB_PASSWORD` | MySQL password | `(secret)` |
| `DB_NAME` | Database name | `issue_tracker_db` |
| `DB_SSL` | Enable TLS for managed MySQL | `false` (local) / `true` (prod) |
| `JWT_SECRET` | Strong random signing secret | `(64-byte hex string)` |
| `JWT_EXPIRES_IN` | Token expiration | `7d` |
| `COOKIE_SECURE` | HTTPS-only cookie flag | `false` (local) / `true` (prod) |
| `COOKIE_SAME_SITE` | Cookie SameSite policy | `lax` (local) / `none` (cross-domain prod) |
| `ADMIN_NAME` / `ADMIN_EMAIL` / `ADMIN_PASSWORD` | Used only by `npm run seed:admin` | — |

### Frontend (`frontend/.env`)
| Variable | Description | Example |
| --- | --- | --- |
| `VITE_API_URL` | Base API URL | `/api` (dev) or `https://your-api.onrender.com/api` (prod) |

---

## 10. API Documentation

Complete endpoint documentation with sample requests, responses, and authorization rules is located in [docs/API.md](./docs/API.md).

---

## 11. Automated Testing

From the `backend/` directory:

```bash
# Run unit & middleware tests (no live database required)
npm test

# Run full MySQL integration tests (requires running MySQL + configured .env)
# Windows PowerShell:
$env:RUN_DB_TESTS="true"; node --test tests/api.integration.test.js
```

To verify the production frontend build from `frontend/`:

```bash
npm run build
```

---

## 12. Deployment Overview

1. **Managed MySQL (TiDB Cloud Starter):** Provision a free MySQL-compatible Starter instance at [tidbcloud.com](https://tidbcloud.com/) and run `database/schema.sql` in its SQL Editor.
2. **Backend (Render):** Create a Free Web Service (`rootDir: backend`, `npm install` / `npm start`, or use `render.yaml`), set the production environment variables (`CLIENT_URL`, `DB_*`, `DB_PORT=4000`, `DB_SSL=true`, `COOKIE_SECURE=true`, `COOKIE_SAME_SITE=none`), and deploy. Seed the initial administrator by running `npm run seed:admin` from a local `backend/` terminal pointing to your production `DB_*` credentials.
3. **Frontend (Vercel):** Set root directory to `frontend`, add `VITE_API_URL=https://<your-backend>.onrender.com/api`, and deploy. `frontend/vercel.json` handles SPA route rewrites automatically.

For full deployment, redeployment, and verification procedures, see [BRD.md Section 18](./BRD.md#18-deployment).

### Live Application URL
- **Frontend (Vercel):** https://issue-tracker-system-nine.vercel.app
- **Backend API (Render):** https://issue-tracker-system-fn9w.onrender.com/api/health

---

## 13. Troubleshooting

- **`Could not connect to MySQL database`:** Ensure MySQL is running and verify `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, and `DB_NAME` in `backend/.env`.
- **CORS error in browser:** Ensure `CLIENT_URL` in `backend/.env` matches the exact frontend URL without a trailing slash.
- **Session not persisting after refresh in production:** Confirm HTTPS is enabled, `COOKIE_SECURE=true`, `COOKIE_SAME_SITE=none`, and `withCredentials: true` is active.
- **404 on refreshing a frontend route on Vercel:** Ensure `frontend/vercel.json` is committed in the `frontend/` directory.

---

## 14. Future Improvements

- File/screenshot attachments on issues and comments.
- Email notifications for assignments and status changes.
- Due dates and sprint/milestone grouping.
- Export filtered issue lists to CSV/PDF.
- Account activation/deactivation toggle.
