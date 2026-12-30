# REST API Documentation — Issue Tracker System

Base URL (local development): `http://localhost:5000/api`  
Base URL (production): `https://<your-backend-service>.onrender.com/api`

All responses return JSON with a consistent envelope:

```json
{
  "success": true,
  "message": "Optional human-readable message",
  "data": { ... }
}
```

Error responses:

```json
{
  "success": false,
  "message": "Clear error description",
  "errors": [{ "field": "email", "message": "Please provide a valid email address." }]
}
```

## Authentication Strategy

The API issues a signed JWT upon login or registration:
- **Browser clients (primary):** Sent as an `HttpOnly`, `SameSite`, `Secure` (in production) cookie named `token`. This prevents JavaScript XSS from stealing the session token.
- **API clients / automated tests:** Also accepts `Authorization: Bearer <token>`.

Protected endpoints return `401 Unauthorized` when missing/invalid/expired, and `403 Forbidden` when the authenticated user lacks permission.

---

## 1. Health Check

### `GET /api/health`
Public. Verifies the API server is online.

**Response `200 OK`:**
```json
{
  "success": true,
  "message": "Issue Tracker API is running.",
  "timestamp": "2026-12-30T07:00:00.000Z"
}
```

---

## 2. Authentication Endpoints

### `POST /api/auth/register`
Public. Always creates a regular user (`role: "user"`). Any `role` field in the request body is ignored.

**Request Body:**
```json
{
  "name": "Alice Johnson",
  "email": "alice@example.com",
  "password": "Password123",
  "confirmPassword": "Password123"
}
```
**Response `201 Created`:** Returns `{ user, token }` and sets the HTTP-only auth cookie.  
**Errors:** `400` validation error, `409` duplicate email.

### `POST /api/auth/login`
Public.

**Request Body:**
```json
{
  "email": "alice@example.com",
  "password": "Password123"
}
```
**Response `200 OK`:** Returns `{ user, token }` and sets the HTTP-only auth cookie.  
**Errors:** `400` validation error, `401` invalid credentials.

### `POST /api/auth/logout`
Public / Authenticated. Clears the HTTP-only authentication cookie.

**Response `200 OK`:** `{ "success": true, "message": "Logged out successfully." }`

### `GET /api/auth/me`
Authenticated (Admin or User). Returns the currently signed-in user.

### `PATCH /api/auth/profile`
Authenticated (Admin or User). Updates only the caller's own `name` and `email`.

**Request Body:**
```json
{
  "name": "Alice M. Johnson",
  "email": "alice.m@example.com"
}
```

### `PATCH /api/auth/password`
Authenticated (Admin or User). Verifies `currentPassword` before saving the hashed `newPassword`.

**Request Body:**
```json
{
  "currentPassword": "Password123",
  "newPassword": "NewPassword456",
  "confirmPassword": "NewPassword456"
}
```

---

## 3. User Management Endpoints

### `GET /api/users/assignable`
Authenticated (Admin or User). Returns a safe minimal list (`id`, `name`, `email`, `role`) for assignee dropdowns and filters.

### `GET /api/users`
**Admin only.** Query parameters: `search`, `role` (`admin` | `user`), `sortBy` (`id` | `name` | `email` | `role` | `created_at`), `sortOrder` (`asc` | `desc`), `page`, `limit`.

### `GET /api/users/:id`
**Admin only.** Returns detailed user metadata and record counts.

### `PUT /api/users/:id`
**Admin only.** Updates `name`, `email`, and/or `role`. Protects against demoting the last remaining administrator.

### `DELETE /api/users/:id`
**Admin only.** Safely deletes a user account:
- Blocks self-deletion.
- Blocks deleting the last remaining administrator.
- If the user owns issues, comments, or history records, requires `?reassignTo=<targetUserId>` to atomically transfer ownership inside a transaction before deletion.

---

## 4. Issue Endpoints

### `POST /api/issues`
Authenticated (Admin or User). Creates a new issue with default status `"Open"` and logs history inside a transaction.

**Request Body:**
```json
{
  "title": "Login button unresponsive on Safari",
  "description": "Clicking Sign In on Safari 17 does not trigger the form submit event.",
  "category": "Bug",
  "priority": "High",
  "assigned_to": 2
}
```

### `GET /api/issues`
Authenticated (Admin or User).
- Admins see all issues when `scope=all`.
- Regular users ONLY see issues where `created_by = me OR assigned_to = me`.

**Query Parameters:**
- `scope`: `all` | `mine` | `assigned`
- `search`: Matches title, description, or ID
- `status`: `Open` | `In Progress` | `Closed`
- `priority`: `Low` | `Medium` | `High` | `Critical`
- `category`: `Bug` | `Feature Request` | `Improvement` | `Other`
- `assignee`: User ID or `unassigned`
- `dateFrom` / `dateTo`: ISO date (`YYYY-MM-DD`)
- `sortBy`: `id` | `title` | `category` | `priority` | `status` | `created_at` | `updated_at`
- `sortOrder`: `asc` | `desc`
- `page` (default `1`), `limit` (default `10`, max `100`)

### `GET /api/issues/:id`
Authenticated. Accessible to Admins, issue creator, and assignee (`403` otherwise). Returns `{ issue, history, permissions }`.

### `PUT /api/issues/:id`
Authenticated. Accessible to Admins and issue creator (`403` otherwise). Only Admins may modify `assigned_to`. Logs field diffs to `issue_history` transactionally.

### `DELETE /api/issues/:id`
**Admin only.** Deletes the issue and cascades to its comments and history.

### `PATCH /api/issues/:id/status`
Authenticated. Accessible to Admins, creator, and assignee. Logs `STATUS_CHANGED` in `issue_history`.

**Request Body:**
```json
{ "status": "In Progress" }
```

### `PATCH /api/issues/:id/assign`
**Admin only.** Assigns or unassigns (`assigned_to: null`) an issue and logs `ASSIGNED` / `REASSIGNED` in `issue_history`.

**Request Body:**
```json
{ "assigned_to": 3 }
```

---

## 5. Comment Endpoints

### `GET /api/issues/:id/comments`
Authenticated (requires view permission on the issue). Returns comments ordered chronologically (oldest first).

### `POST /api/issues/:id/comments`
Authenticated (requires view permission on the issue). Creates a comment and logs `COMMENT_ADDED` in `issue_history` inside a single transaction.

**Request Body:**
```json
{ "comment_text": "I reproduced this issue and am preparing a fix." }
```

---

## 6. Dashboard Endpoints

### `GET /api/dashboard/stats`
Authenticated. All metrics are computed dynamically with SQL:
- **Admin:** `totalUsers`, `totalIssues`, `openIssues`, `inProgressIssues`, `closedIssues`, `highPriorityIssues`, `statusDistribution`, `priorityDistribution`, `recentActivity`.
- **User:** `createdByMe`, `assignedToMe`, `totalIssues`, `openIssues`, `inProgressIssues`, `closedIssues`, `highPriorityIssues`, `statusDistribution`, `priorityDistribution`, `recentActivity`.

### `GET /api/dashboard/recent-issues`
Authenticated. Query parameter: `limit` (default `5`, max `20`). Returns `{ recentCreated, recentUpdated, assignedTasks }`.
