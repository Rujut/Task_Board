import { Request, Response, NextFunction } from 'express';
import { registerUser, loginUser, refreshSession, logoutUser, getUserById } from '../auth/auth.service';
import * as authController from '../auth/auth.controller';
import * as authService from '../auth/auth.service';
import prisma from '../config/prisma';
import * as passwordUtils from '../utils/password.utils';
import * as jwtUtils from '../utils/jwt.utils';
import { AppError } from '../utils/errors';

jest.mock('../config/prisma', () => ({
  __esModule: true,
  default: {
    user:         { findUnique: jest.fn(), findUniqueOrThrow: jest.fn(), create: jest.fn() },
    refreshToken: { create: jest.fn(), findMany: jest.fn(), delete: jest.fn(), deleteMany: jest.fn() },
  },
}));
jest.mock('../utils/password.utils');
jest.mock('../utils/jwt.utils');
jest.mock('bcrypt', () => ({ compare: jest.fn(), hash: jest.fn() }));

const db      = prisma as any;
const bcrypt  = require('bcrypt');
const hashPw  = passwordUtils.hashPassword    as jest.Mock;
const cmpPw   = passwordUtils.comparePassword as jest.Mock;
const signAcc = jwtUtils.signAccessToken      as jest.Mock;
const signRef = jwtUtils.signRefreshToken     as jest.Mock;
const verRef  = jwtUtils.verifyRefreshToken   as jest.Mock;

const fakeUser = {
  id: 'u1', name: 'Alice', email: 'alice@test.com',
  passwordHash: 'hashed', role: 'USER' as const,
  avatarUrl: null, createdAt: new Date('2024-01-01'),
};

const next = jest.fn() as unknown as NextFunction;

function makeReq(overrides = {}): Request {
  return { body: {}, cookies: {}, ...overrides } as unknown as Request;
}

function makeRes() {
  const json        = jest.fn().mockReturnThis();
  const status      = jest.fn().mockReturnValue({ json });
  const cookie      = jest.fn().mockReturnThis();
  const clearCookie = jest.fn().mockReturnThis();
  return { r: { json, status, cookie, clearCookie } as unknown as Response, json, status, cookie, clearCookie };
}

beforeEach(() => jest.clearAllMocks());

//service tests

describe('Auth Service — registerUser', () => {
  it('creates user and strips passwordHash', async () => {
    db.user.findUnique.mockResolvedValue(null);
    hashPw.mockResolvedValue('hashed');
    db.user.create.mockResolvedValue(fakeUser);
    const result = await registerUser({ name: 'Alice', email: 'alice@test.com', password: 'secret123' });
    expect(result).not.toHaveProperty('passwordHash');
    expect(result.email).toBe('alice@test.com');
  });
  it('throws 409 when email already taken', async () => {
    db.user.findUnique.mockResolvedValue(fakeUser);
    await expect(registerUser({ name: 'Alice', email: 'alice@test.com', password: 'secret123' }))
      .rejects.toMatchObject({ statusCode: 409, message: 'Email already in use' });
  });
});

describe('Auth Service — loginUser', () => {
  it('returns tokens + safe user on valid credentials', async () => {
    db.user.findUnique.mockResolvedValue(fakeUser);
    cmpPw.mockResolvedValue(true);
    signAcc.mockReturnValue('acc');
    signRef.mockReturnValue('ref');
    hashPw.mockResolvedValue('hashed-ref');
    db.refreshToken.create.mockResolvedValue({});
    const result = await loginUser('alice@test.com', 'secret123');
    expect(result).toMatchObject({ accessToken: 'acc', refreshToken: 'ref' });
    expect(result.user).not.toHaveProperty('passwordHash');
  });
  it('throws 401 when user not found', async () => {
    db.user.findUnique.mockResolvedValue(null);
    await expect(loginUser('x@x.com', 'pw')).rejects.toMatchObject({ statusCode: 401 });
  });
  it('throws 401 on wrong password', async () => {
    db.user.findUnique.mockResolvedValue(fakeUser);
    cmpPw.mockResolvedValue(false);
    await expect(loginUser('alice@test.com', 'wrong')).rejects.toMatchObject({ statusCode: 401 });
  });
});

describe('Auth Service — refreshSession', () => {
  it('throws 401 on invalid JWT', async () => {
    verRef.mockImplementation(() => { throw new Error(); });
    await expect(refreshSession('bad')).rejects.toMatchObject({ statusCode: 401 });
  });
  it('deletes all tokens and throws 401 on reuse', async () => {
    verRef.mockReturnValue({ userId: 'u1', email: 'alice@test.com', role: 'USER' });
    db.refreshToken.findMany.mockResolvedValue([{ id: 'rt1', tokenHash: 'h' }]);
    bcrypt.compare.mockResolvedValue(false);
    await expect(refreshSession('reused')).rejects.toMatchObject({ statusCode: 401 });
    expect(db.refreshToken.deleteMany).toHaveBeenCalled();
  });
  it('rotates both tokens on valid refresh', async () => {
    verRef.mockReturnValue({ userId: 'u1', email: 'alice@test.com', role: 'USER' });
    db.refreshToken.findMany.mockResolvedValue([{ id: 'rt1', tokenHash: 'h' }]);
    bcrypt.compare.mockResolvedValue(true);
    db.refreshToken.delete.mockResolvedValue({});
    db.user.findUniqueOrThrow.mockResolvedValue(fakeUser);
    signAcc.mockReturnValue('new-acc');
    signRef.mockReturnValue('new-ref');
    bcrypt.hash.mockResolvedValue('new-h');
    db.refreshToken.create.mockResolvedValue({});
    const result = await refreshSession('valid');
    expect(result).toMatchObject({ accessToken: 'new-acc', refreshToken: 'new-ref' });
    expect(db.refreshToken.delete).toHaveBeenCalledWith({ where: { id: 'rt1' } });
  });
});

describe('Auth Service — logoutUser', () => {
  it('is silent when no token given', async () => {
    await logoutUser(undefined);
    expect(db.refreshToken.findMany).not.toHaveBeenCalled();
  });
  it('is silent on invalid JWT', async () => {
    verRef.mockImplementation(() => { throw new Error(); });
    await expect(logoutUser('bad')).resolves.toBeUndefined();
  });
  it('deletes matched token from DB', async () => {
    verRef.mockReturnValue({ userId: 'u1' });
    db.refreshToken.findMany.mockResolvedValue([{ id: 'rt1', tokenHash: 'h' }]);
    bcrypt.compare.mockResolvedValue(true);
    db.refreshToken.delete.mockResolvedValue({});
    await logoutUser('valid');
    expect(db.refreshToken.delete).toHaveBeenCalledWith({ where: { id: 'rt1' } });
  });
});

describe('Auth Service — getUserById', () => {
  it('returns safe user', async () => {
    db.user.findUnique.mockResolvedValue(fakeUser);
    const r = await getUserById('u1');
    expect(r.id).toBe('u1');
    expect(r).not.toHaveProperty('passwordHash');
  });
  it('throws 404 when not found', async () => {
    db.user.findUnique.mockResolvedValue(null);
    await expect(getUserById('ghost')).rejects.toMatchObject({ statusCode: 404 });
  });
});

//controller tests
describe('Auth Controller — register', () => {
  it('400 when name missing', async () => {
    const { r } = makeRes();
    await authController.register(makeReq({ body: { email: 'a@b.com', password: 'secret123' } }) as any, r, next);
    expect(next).toHaveBeenCalledWith(expect.objectContaining({ statusCode: 400 }));
  });
  it('400 on invalid email', async () => {
    const { r } = makeRes();
    await authController.register(makeReq({ body: { name: 'A', email: 'bad', password: 'secret123' } }) as any, r, next);
    expect(next).toHaveBeenCalledWith(expect.objectContaining({ statusCode: 400 }));
  });
  it('400 when password too short', async () => {
    const { r } = makeRes();
    await authController.register(makeReq({ body: { name: 'A', email: 'a@b.com', password: 'short' } }) as any, r, next);
    expect(next).toHaveBeenCalledWith(expect.objectContaining({ statusCode: 400 }));
  });
  it('201 on valid registration', async () => {
    jest.spyOn(authService, 'registerUser').mockResolvedValue(fakeUser);
    const { r, status, json } = makeRes();
    await authController.register(makeReq({ body: { name: 'Alice', email: 'alice@test.com', password: 'secret123' } }) as any, r, next);
    expect(status).toHaveBeenCalledWith(201);
    expect(json).toHaveBeenCalledWith(expect.objectContaining({ user: fakeUser }));
  });
  it('passes 409 to next on duplicate email', async () => {
    jest.spyOn(authService, 'registerUser').mockRejectedValue(new AppError(409, 'Email already in use'));
    const { r } = makeRes();
    await authController.register(makeReq({ body: { name: 'Alice', email: 'alice@test.com', password: 'secret123' } }) as any, r, next);
    expect(next).toHaveBeenCalledWith(expect.objectContaining({ statusCode: 409 }));
  });
});

describe('Auth Controller — login', () => {
  it('400 on empty body', async () => {
    const { r } = makeRes();
    await authController.login(makeReq() as any, r, next);
    expect(next).toHaveBeenCalledWith(expect.objectContaining({ statusCode: 400 }));
  });
  it('sets 2 cookies and returns 200', async () => {
    jest.spyOn(authService, 'loginUser').mockResolvedValue({ accessToken: 'acc', refreshToken: 'ref', user: fakeUser });
    const { r, cookie, status } = makeRes();
    await authController.login(makeReq({ body: { email: 'alice@test.com', password: 'secret123' } }) as any, r, next);
    expect(cookie).toHaveBeenCalledTimes(2);
    expect(status).toHaveBeenCalledWith(200);
  });
});

describe('Auth Controller — refresh', () => {
  it('401 when no refresh cookie', async () => {
    const { r } = makeRes();
    await authController.refresh(makeReq() as any, r, next);
    expect(next).toHaveBeenCalledWith(expect.objectContaining({ statusCode: 401 }));
  });
  it('rotates 2 cookies and returns 200', async () => {
    jest.spyOn(authService, 'refreshSession').mockResolvedValue({ accessToken: 'new-acc', refreshToken: 'new-ref' });
    const { r, cookie, status } = makeRes();
    await authController.refresh(makeReq({ cookies: { refresh_token: 'old' } }) as any, r, next);
    expect(cookie).toHaveBeenCalledTimes(2);
    expect(status).toHaveBeenCalledWith(200);
  });
});

describe('Auth Controller — logout', () => {
  it('clears 2 cookies and returns 200', async () => {
    jest.spyOn(authService, 'logoutUser').mockResolvedValue(undefined);
    const { r, clearCookie, status } = makeRes();
    await authController.logout(makeReq({ cookies: { refresh_token: 'ref' } }) as any, r, next);
    expect(clearCookie).toHaveBeenCalledTimes(2);
    expect(status).toHaveBeenCalledWith(200);
  });
});

describe('Auth Controller — getMe', () => {
  it('returns current user', async () => {
    jest.spyOn(authService, 'getUserById').mockResolvedValue(fakeUser);
    const { r, json } = makeRes();
    await authController.getMe(makeReq({ user: { userId: 'u1', email: 'alice@test.com', role: 'USER' } }) as any, r, next);
    expect(json).toHaveBeenCalledWith(fakeUser);
  });
  it('passes 404 to next when user missing', async () => {
    jest.spyOn(authService, 'getUserById').mockRejectedValue(new AppError(404, 'User not found'));
    const { r } = makeRes();
    await authController.getMe(makeReq({ user: { userId: 'ghost', email: '', role: 'USER' } }) as any, r, next);
    expect(next).toHaveBeenCalledWith(expect.objectContaining({ statusCode: 404 }));
  });
});