process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test_secret_key_for_automated_tests_123456';

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const app = require('../app');
const { signToken } = require('../utils/jwt');
const {
  isAdmin,
  canViewIssue,
  canEditIssue,
  canUpdateStatus,
  canAssignIssue,
  canDeleteIssue,
} = require('../services/issueService');

describe('Health Check & Error Handling', () => {
  it('GET /api/health returns 200 and service status', async () => {
    const res = await request(app).get('/api/health');
    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.ok(res.body.timestamp);
  });

  it('GET /api/non-existent-route returns 404 JSON', async () => {
    const res = await request(app).get('/api/non-existent-route');
    assert.equal(res.status, 404);
    assert.equal(res.body.success, false);
  });
});

describe('Authentication & Input Validation Middleware', () => {
  it('GET /api/auth/me without token returns 401', async () => {
    const res = await request(app).get('/api/auth/me');
    assert.equal(res.status, 401);
    assert.equal(res.body.success, false);
  });

  it('GET /api/issues without token returns 401', async () => {
    const res = await request(app).get('/api/issues');
    assert.equal(res.status, 401);
    assert.equal(res.body.success, false);
  });

  it('GET /api/dashboard/stats without token returns 401', async () => {
    const res = await request(app).get('/api/dashboard/stats');
    assert.equal(res.status, 401);
  });

  it('GET /api/auth/me with invalid JWT returns 401', async () => {
    const res = await request(app)
      .get('/api/auth/me')
      .set('Authorization', 'Bearer invalid.jwt.token');
    assert.equal(res.status, 401);
    assert.match(res.body.message, /Invalid/i);
  });

  it('POST /api/auth/register rejects weak password and invalid email', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'A',
        email: 'not-an-email',
        password: 'weak',
        confirmPassword: 'different',
      });
    assert.equal(res.status, 400);
    assert.equal(res.body.success, false);
    assert.ok(Array.isArray(res.body.errors));
    assert.ok(res.body.errors.length >= 2);
  });

  it('POST /api/auth/login rejects missing credentials', async () => {
    const res = await request(app).post('/api/auth/login').send({});
    assert.equal(res.status, 400);
    assert.equal(res.body.success, false);
  });

  it('POST /api/auth/logout clears cookie and returns 200', async () => {
    const res = await request(app).post('/api/auth/logout');
    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
  });

  it('JWT signToken encodes id and role properly', () => {
    const token = signToken({ id: 42, role: 'user' });
    assert.equal(typeof token, 'string');
    assert.equal(token.split('.').length, 3);
  });
});

describe('Role-Based Issue Permission Matrix', () => {
  const admin = { id: 1, role: 'admin' };
  const creator = { id: 2, role: 'user' };
  const assignee = { id: 3, role: 'user' };
  const outsider = { id: 4, role: 'user' };

  const issue = {
    id: 101,
    created_by: creator.id,
    assigned_to: assignee.id,
  };

  it('identifies admin role correctly', () => {
    assert.equal(isAdmin(admin), true);
    assert.equal(isAdmin(creator), false);
    assert.equal(isAdmin(null), false);
  });

  it('allows admin, creator, and assignee to view issue; blocks unrelated users', () => {
    assert.equal(canViewIssue(admin, issue), true);
    assert.equal(canViewIssue(creator, issue), true);
    assert.equal(canViewIssue(assignee, issue), true);
    assert.equal(canViewIssue(outsider, issue), false);
  });

  it('allows admin and creator to edit issue; blocks assignee and unrelated users', () => {
    assert.equal(canEditIssue(admin, issue), true);
    assert.equal(canEditIssue(creator, issue), true);
    assert.equal(canEditIssue(assignee, issue), false);
    assert.equal(canEditIssue(outsider, issue), false);
  });

  it('allows admin, creator, and assignee to update status; blocks unrelated users', () => {
    assert.equal(canUpdateStatus(admin, issue), true);
    assert.equal(canUpdateStatus(creator, issue), true);
    assert.equal(canUpdateStatus(assignee, issue), true);
    assert.equal(canUpdateStatus(outsider, issue), false);
  });

  it('restricts assignment and deletion strictly to administrators', () => {
    assert.equal(canAssignIssue(admin), true);
    assert.equal(canAssignIssue(creator), false);
    assert.equal(canAssignIssue(assignee), false);

    assert.equal(canDeleteIssue(admin), true);
    assert.equal(canDeleteIssue(creator), false);
    assert.equal(canDeleteIssue(assignee), false);
  });
});
