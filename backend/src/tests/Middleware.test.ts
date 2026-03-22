import { Request, Response, NextFunction } from 'express';
import { requireAuth, requireRole } from '../middleware/requireAuth';
import { requireProjectRole } from '../middleware/requireProjectRole';
import { checkNotArchived } from '../middleware/checkNotArchived';
import prisma from '../config/prisma';
import * as jwtUtils from '../utils/jwt.utils';

// ── Mocks ─────────────────────────────────────────────────────────────────────

jest.mock('../config/prisma', () => ({
  __esModule: true,
  default: {
    projectMember: { findFirst: jest.fn() },
    project:       { findUnique: jest.fn() },
  },
}));

jest.mock('../utils/jwt.utils');

const db         = prisma as any;
const verifyAcc  = jwtUtils.verifyAccessToken as jest.Mock;

// ── Helpers ───────────────────────────────────────────────────────────────────

const next = jest.fn() as unknown as NextFunction;

function makeReq(overrides = {}): Request {
  return { body: {}, params: {}, query: {}, headers: {}, cookies: {}, ...overrides } as unknown as Request;
}

function makeRes(): Response {
  return {} as Response;
}

beforeEach(() => jest.clearAllMocks());

// ─────────────────────────────────────────────────────────────────────────────
// requireAuth
// ─────────────────────────────────────────────────────────────────────────────

describe('requireAuth', () => {
  it('calls next with 401 when no token in header or cookie', () => {
    requireAuth(makeReq() as any, makeRes(), next);
    expect(next).toHaveBeenCalledWith(expect.objectContaining({ statusCode: 401 }));
  });

  it('reads token from Authorization Bearer header', () => {
    verifyAcc.mockReturnValue({ userId: 'u1', email: 'a@b.com', role: 'USER' });
    const req = makeReq({ headers: { authorization: 'Bearer valid-token' } }) as any;
    requireAuth(req, makeRes(), next);
    expect(next).toHaveBeenCalledWith();
    expect(req.user).toMatchObject({ userId: 'u1' });
  });

  it('reads token from access_token cookie as fallback', () => {
    verifyAcc.mockReturnValue({ userId: 'u1', email: 'a@b.com', role: 'USER' });
    const req = makeReq({ cookies: { access_token: 'cookie-token' } }) as any;
    requireAuth(req, makeRes(), next);
    expect(next).toHaveBeenCalledWith();
    expect(req.user.userId).toBe('u1');
  });

  it('calls next with 401 when token is invalid', () => {
    verifyAcc.mockImplementation(() => { throw new Error('bad'); });
    const req = makeReq({ headers: { authorization: 'Bearer bad-token' } }) as any;
    requireAuth(req, makeRes(), next);
    expect(next).toHaveBeenCalledWith(expect.objectContaining({ statusCode: 401 }));
  });

  it('attaches decoded payload to req.user', () => {
    const payload = { userId: 'u1', email: 'a@b.com', role: 'USER' as const };
    verifyAcc.mockReturnValue(payload);
    const req = makeReq({ headers: { authorization: 'Bearer token' } }) as any;
    requireAuth(req, makeRes(), next);
    expect(req.user).toEqual(payload);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// requireRole
// ─────────────────────────────────────────────────────────────────────────────

describe('requireRole', () => {
  it('calls next with 403 when user role does not match', () => {
    const req = makeReq({ user: { userId: 'u1', role: 'USER' } }) as any;
    requireRole('GLOBAL_ADMIN')(req, makeRes(), next);
    expect(next).toHaveBeenCalledWith(expect.objectContaining({ statusCode: 403 }));
  });

  it('calls next() when user has required role', () => {
    const req = makeReq({ user: { userId: 'u1', role: 'GLOBAL_ADMIN' } }) as any;
    requireRole('GLOBAL_ADMIN')(req, makeRes(), next);
    expect(next).toHaveBeenCalledWith();
  });

  it('calls next with 403 when req.user is undefined', () => {
    const req = makeReq() as any;
    requireRole('GLOBAL_ADMIN')(req, makeRes(), next);
    expect(next).toHaveBeenCalledWith(expect.objectContaining({ statusCode: 403 }));
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// requireProjectRole
// ─────────────────────────────────────────────────────────────────────────────

describe('requireProjectRole', () => {
  it('calls next with 400 when projectId is missing', async () => {
    const req = makeReq({ user: { userId: 'u1', role: 'USER' }, params: {}, body: {} }) as any;
    await requireProjectRole('MEMBER')(req, makeRes(), next);
    expect(next).toHaveBeenCalledWith(expect.objectContaining({ statusCode: 400 }));
  });

  it('bypasses check for GLOBAL_ADMIN', async () => {
    const req = makeReq({
      user: { userId: 'u1', role: 'GLOBAL_ADMIN' },
      params: { projectId: 'proj-1' },
    }) as any;
    await requireProjectRole('PROJECT_ADMIN')(req, makeRes(), next);
    expect(next).toHaveBeenCalledWith();
    expect(db.projectMember.findFirst).not.toHaveBeenCalled();
  });

  it('calls next with 403 when user is not a project member', async () => {
    db.projectMember.findFirst.mockResolvedValue(null);
    const req = makeReq({
      user: { userId: 'u1', role: 'USER' },
      params: { projectId: 'proj-1' },
    }) as any;
    await requireProjectRole('MEMBER')(req, makeRes(), next);
    expect(next).toHaveBeenCalledWith(expect.objectContaining({ statusCode: 403 }));
  });

  it('calls next with 403 when member role is below required', async () => {
    db.projectMember.findFirst.mockResolvedValue({ role: 'VIEWER' });
    const req = makeReq({
      user: { userId: 'u1', role: 'USER' },
      params: { projectId: 'proj-1' },
    }) as any;
    await requireProjectRole('MEMBER')(req, makeRes(), next);
    expect(next).toHaveBeenCalledWith(expect.objectContaining({ statusCode: 403 }));
  });

  it('calls next() when member has sufficient role', async () => {
    db.projectMember.findFirst.mockResolvedValue({ role: 'PROJECT_ADMIN' });
    const req = makeReq({
      user: { userId: 'u1', role: 'USER' },
      params: { projectId: 'proj-1' },
    }) as any;
    await requireProjectRole('MEMBER')(req, makeRes(), next);
    expect(next).toHaveBeenCalledWith();
  });

  it('attaches projectRole to req', async () => {
    db.projectMember.findFirst.mockResolvedValue({ role: 'MEMBER' });
    const req = makeReq({
      user: { userId: 'u1', role: 'USER' },
      params: { projectId: 'proj-1' },
    }) as any;
    await requireProjectRole('MEMBER')(req, makeRes(), next);
    expect(req.projectRole).toBe('MEMBER');
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// checkNotArchived
// ─────────────────────────────────────────────────────────────────────────────

describe('checkNotArchived', () => {
  it('calls next() when no projectId resolvable', async () => {
    const req = makeReq({ params: {}, body: {}, query: {} }) as any;
    await checkNotArchived(req, makeRes(), next);
    expect(next).toHaveBeenCalledWith();
  });

  it('calls next() when project not found (let route handle 404)', async () => {
    db.project.findUnique.mockResolvedValue(null);
    const req = makeReq({ params: { projectId: 'proj-1' } }) as any;
    await checkNotArchived(req, makeRes(), next);
    expect(next).toHaveBeenCalledWith();
  });

  it('returns 403 when project is archived', async () => {
    db.project.findUnique.mockResolvedValue({ archived: true });
    const json   = jest.fn();
    const status = jest.fn().mockReturnValue({ json });
    const req    = makeReq({ params: { projectId: 'proj-1' } }) as any;
    await checkNotArchived(req, { status } as any, next);
    expect(status).toHaveBeenCalledWith(403);
    expect(json).toHaveBeenCalledWith(expect.objectContaining({ message: expect.stringContaining('archived') }));
  });

  it('calls next() when project is active', async () => {
    db.project.findUnique.mockResolvedValue({ archived: false });
    const req = makeReq({ params: { projectId: 'proj-1' } }) as any;
    await checkNotArchived(req, makeRes(), next);
    expect(next).toHaveBeenCalledWith();
  });

  it('resolves projectId from req.body when not in params', async () => {
    db.project.findUnique.mockResolvedValue({ archived: false });
    const req = makeReq({ params: {}, body: { projectId: 'proj-1' } }) as any;
    await checkNotArchived(req, makeRes(), next);
    expect(db.project.findUnique).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: 'proj-1' } })
    );
  });
});