import { describe, it, expect, vi, afterEach } from 'vitest';
import express from 'express';
import request from 'supertest';

vi.mock('../../src/authz/authorizeRole.js', () => ({
  authorizeRole: () => (_req, _res, next) => next()
}));

import { REQUIRED_CANVAS_SCOPES } from '../../src/constants/canvasScopes.js';
import { resolveLtiPublicJwk } from '../../src/services/server/tlsSetup.js';
import SubmissionFacade from '../../src/adapters/canvas/SubmissionFacade.js';
import { createGlobalVariablesRoutes } from '../../src/routes/api/global_variables.routes.js';

const ORIGINAL_ENV = { ...process.env };
afterEach(() => {
  process.env = { ...ORIGINAL_ENV };
  vi.resetModules();
});

describe('Canvas OAuth scopes match the API developer key', () => {
  it('requests exactly the 18 scopes listed for IST', () => {
    expect(REQUIRED_CANVAS_SCOPES).toHaveLength(18);
    expect(new Set(REQUIRED_CANVAS_SCOPES).size).toBe(18);
  });

  it('includes the scopes the code uses and none of the removed ones', () => {
    expect(REQUIRED_CANVAS_SCOPES).toContain('url:GET|/api/v1/courses/:course_id/assignments/:assignment_id/submissions');
    expect(REQUIRED_CANVAS_SCOPES).toContain('url:GET|/api/v1/courses/:course_id/quizzes/:quiz_id/submissions');
    expect(REQUIRED_CANVAS_SCOPES).toContain('url:GET|/api/v1/quiz_submissions/:quiz_submission_id/questions');
    expect(REQUIRED_CANVAS_SCOPES).toContain('url:GET|/api/v1/courses/:course_id/quizzes/:quiz_id/reports');
    expect(REQUIRED_CANVAS_SCOPES).toContain('url:GET|/files/:file_id/download');
    for (const removed of [
      'url:GET|/api/v1/users/:user_id/profile',
      'url:GET|/api/v1/courses',
      'url:GET|/api/v1/courses/:id',
      'url:PUT|/api/v1/courses/:course_id/assignments/:id',
      'url:POST|/api/v1/courses/:course_id/assignments'
    ]) {
      expect(REQUIRED_CANVAS_SCOPES).not.toContain(removed);
    }
  });
});

describe('LTI public key', () => {
  const configured = { kty: 'RSA', n: 'abc', e: 'AQAB', kid: 'afb-uofa-2027-01', alg: 'RS256', use: 'sig' };

  it('uses LTI_PUBLIC_JWK when it is configured', async () => {
    const jwk = await resolveLtiPublicJwk(JSON.stringify(configured));
    expect(jwk.kid).toBe('afb-uofa-2027-01');
    expect(jwk.n).toBe('abc');
  });

  it('generates a temporary key only when none is configured', async () => {
    const jwk = await resolveLtiPublicJwk('');
    expect(jwk.kid).toMatch(/^lti-key-/);
    expect(jwk.kty).toBe('RSA');
  });

  it('rejects invalid JSON, incomplete keys and private keys', async () => {
    await expect(resolveLtiPublicJwk('{not json')).rejects.toThrow(/not valid JSON/);
    await expect(resolveLtiPublicJwk(JSON.stringify({ kty: 'RSA', n: 'abc' }))).rejects.toThrow(/RSA public JWK/);
    await expect(resolveLtiPublicJwk(JSON.stringify({ ...configured, d: 'secret' }))).rejects.toThrow(/private key/);
  });
});

describe('Canvas platform keys (JWKS) URL', () => {
  it('prefers CANVAS_JWKS_URL over the address built from CANVAS_BASE_URL', async () => {
    process.env.CANVAS_BASE_URL = 'https://canvas.ualberta.ca';
    process.env.CANVAS_JWKS_URL = 'https://sso.canvaslms.com/api/lti/security/jwks';
    const { getJwksClient } = await import('../../src/services/auth/CanvasJwksClient.js');
    expect(getJwksClient().jwksUri).toBe('https://sso.canvaslms.com/api/lti/security/jwks');
  });
});

describe('Student enrollments', () => {
  it('uses the documented course enrollments endpoint filtered by user', async () => {
    const adapter = { _fetchWithToken: vi.fn().mockResolvedValue([]) };
    await new SubmissionFacade(adapter).getStudentGrades('77600', '42', 'teacher-1');
    expect(adapter._fetchWithToken).toHaveBeenCalledWith('/courses/77600/enrollments?user_id=42', 'teacher-1');
  });
});

describe('Runtime variable creation (RF06)', () => {
  it('is refused in production', async () => {
    process.env.NODE_ENV = 'production';
    const app = express();
    app.use(express.json());
    app.use('/api/variables', createGlobalVariablesRoutes());
    const res = await request(app).post('/api/variables').send({ name: 'new_var', desc: 'test' });
    expect(res.status).toBe(403);
  });
});
