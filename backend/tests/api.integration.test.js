/**
 * Full End-to-End Integration Tests against a real MySQL database.
 *
 * Run with (from backend/ directory, after creating issue_tracker_db & .env):
 *   RUN_DB_TESTS=true node --test tests/api.integration.test.js
 *
 * On Windows PowerShell:
 *   $env:RUN_DB_TESTS="true"; node --test tests/api.integration.test.js
 */
require('dotenv').config();
process.env.NODE_ENV = 'test';
if (!process.env.JWT_SECRET) {
  process.env.JWT_SECRET = 'integration_test_secret_key_123456789';
}

const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const bcrypt = require('bcryptjs');
const app = require('../app');
const { pool } = require('../config/db');

const shouldRun = process.env.RUN_DB_TESTS === 'true';

describe('Full API Integration Tests (MySQL)', { skip: !shouldRun }, () => {
  const uniqueSuffix = Date.now();
  const userEmail = `testuser_${uniqueSuffix}@example.com`;
  const otherUserEmail = `otheruser_${uniqueSuffix}@example.com`;
  const adminEmail = `testadmin_${uniqueSuffix}@example.com`;
  const password = 'Password123';

  let userToken;
  let userId;
  let otherUserToken;
  let otherUserId;
  let adminToken;
  let adminId;
  let createdIssueId;

  before(async () => {
    // Seed a dedicated admin for this test run
    const hash = await bcrypt.hash(password, 10);
    const [result] = await pool.execute(
      "INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, 'admin')",
      ['Test Admin', adminEmail, hash]
    );
    adminId = result.insertId;

    const adminLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: adminEmail, password });
    adminToken = adminLogin.body.data.token;
  });

  after(async () => {
    try {
      if (createdIssueId) {
        await pool.execute('DELETE FROM issues WHERE id = ?', [createdIssueId]);
      }
      const ids = [userId, otherUserId, adminId].filter(Boolean);
      if (ids.length) {
        await pool.query('DELETE FROM issues WHERE created_by IN (?)', [ids]);
        await pool.query('DELETE FROM comments WHERE user_id IN (?)', [ids]);
        await pool.query('DELETE FROM issue_history WHERE changed_by IN (?)', [ids]);
        await pool.query('DELETE FROM users WHERE id IN (?)', [ids]);
      }
    } finally {
      await pool.end();
    }
  });

  it('registers a regular user and ignores role injection attempts', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Test User',
        email: userEmail,
        password,
        confirmPassword: password,
        role: 'admin', // Must be ignored
      });

    assert.equal(res.status, 201);
    assert.equal(res.body.data.user.role, 'user');
    userToken = res.body.data.token;
    userId = res.body.data.user.id;
  });

  it('rejects duplicate email registration with 409', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Dup User', email: userEmail, password, confirmPassword: password });
    assert.equal(res.status, 409);
  });

  it('registers a second user for isolation testing', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Other User', email: otherUserEmail, password, confirmPassword: password });
    assert.equal(res.status, 201);
    otherUserToken = res.body.data.token;
    otherUserId = res.body.data.user.id;
  });

  it('rejects invalid login credentials with 401', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: userEmail, password: 'WrongPassword1' });
    assert.equal(res.status, 401);
  });

  it('blocks regular users from admin user management endpoint', async () => {
    const res = await request(app)
      .get('/api/users')
      .set('Authorization', `Bearer ${userToken}`);
    assert.equal(res.status, 403);
  });

  it('allows regular user to create an issue', async () => {
    const res = await request(app)
      .post('/api/issues')
      .set('Authorization', `Bearer ${userToken}`)
      .send({
        title: 'Integration test bug report',
        description: 'Detailed description for automated integration testing.',
        category: 'Bug',
        priority: 'High',
      });
    assert.equal(res.status, 201);
    assert.equal(res.body.data.issue.status, 'Open');
    createdIssueId = res.body.data.issue.id;
  });

  it('prevents unrelated user from viewing another user private issue', async () => {
    const res = await request(app)
      .get(`/api/issues/${createdIssueId}`)
      .set('Authorization', `Bearer ${otherUserToken}`);
    assert.equal(res.status, 403);
  });

  it('allows creator to edit their issue', async () => {
    const res = await request(app)
      .put(`/api/issues/${createdIssueId}`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ title: 'Updated integration test bug report', priority: 'Critical' });
    assert.equal(res.status, 200);
    assert.equal(res.body.data.issue.priority, 'Critical');
  });

  it('allows admin to assign the issue to otherUser', async () => {
    const res = await request(app)
      .patch(`/api/issues/${createdIssueId}/assign`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ assigned_to: otherUserId });
    assert.equal(res.status, 200);
    assert.equal(res.body.data.issue.assigned_to, otherUserId);
  });

  it('allows assigned user to update issue status', async () => {
    const res = await request(app)
      .patch(`/api/issues/${createdIssueId}/status`)
      .set('Authorization', `Bearer ${otherUserToken}`)
      .send({ status: 'In Progress' });
    assert.equal(res.status, 200);
    assert.equal(res.body.data.issue.status, 'In Progress');
  });

  it('allows adding and retrieving comments', async () => {
    const addRes = await request(app)
      .post(`/api/issues/${createdIssueId}/comments`)
      .set('Authorization', `Bearer ${otherUserToken}`)
      .send({ comment_text: 'Working on this issue now.' });
    assert.equal(addRes.status, 201);

    const listRes = await request(app)
      .get(`/api/issues/${createdIssueId}/comments`)
      .set('Authorization', `Bearer ${userToken}`);
    assert.equal(listRes.status, 200);
    assert.equal(listRes.body.data.comments.length, 1);
  });

  it('returns dynamic dashboard statistics for admin', async () => {
    const res = await request(app)
      .get('/api/dashboard/stats')
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(res.status, 200);
    assert.equal(res.body.data.role, 'admin');
    assert.ok(res.body.data.totalIssues >= 1);
    assert.ok(res.body.data.totalUsers >= 3);
  });

  it('blocks regular user from deleting an issue', async () => {
    const res = await request(app)
      .delete(`/api/issues/${createdIssueId}`)
      .set('Authorization', `Bearer ${userToken}`);
    assert.equal(res.status, 403);
  });

  it('allows admin to delete an issue', async () => {
    const res = await request(app)
      .delete(`/api/issues/${createdIssueId}`)
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(res.status, 200);
    createdIssueId = null;
  });
});
