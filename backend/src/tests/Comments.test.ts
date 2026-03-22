import { createComment, getComments, updateComment, deleteComment } from '../comments/comment.service';
import * as commentController from '../comments/comment.controller';
import prisma from '../config/prisma';
import { Request, Response, NextFunction } from 'express';

// ── Mocks ─────────────────────────────────────────────────────────────────────

jest.mock('../config/prisma', () => ({
  __esModule: true,
  default: {
    issue:        { findUnique: jest.fn() },
    comment:      { create: jest.fn(), findMany: jest.fn(), findUnique: jest.fn(), update: jest.fn(), delete: jest.fn() },
    auditLog:     { create: jest.fn() },
    projectMember:{ findMany: jest.fn() },
    user:         { findMany: jest.fn(), findFirst: jest.fn() },
    notification: { create: jest.fn(), findFirst: jest.fn() },
  },
}));

jest.mock('../notifications/notification.service', () => ({
  createNotification: jest.fn(),
}));

const db = prisma as any;

// ── Fixtures ──────────────────────────────────────────────────────────────────

const fakeIssue = {
  id: 'issue-1', title: 'Fix bug', reporterId: 'user-1', assigneeId: null,
  column: { board: { projectId: 'proj-1' } },
};

const fakeComment = {
  id: 'comment-1', content: 'Hello world', issueId: 'issue-1',
  userId: 'user-1', user: { id: 'user-1', name: 'Alice', email: 'alice@test.com' },
  createdAt: new Date(),
};

// ── Controller helpers ────────────────────────────────────────────────────────

const next = jest.fn() as unknown as NextFunction;

function makeReq(overrides = {}): Request {
  return { body: {}, params: {}, query: {}, user: { userId: 'user-1', email: 'a@b.com', role: 'USER' }, ...overrides } as unknown as Request;
}

function makeRes() {
  const json   = jest.fn().mockReturnThis();
  const status = jest.fn().mockReturnValue({ json });
  return { r: { json, status } as unknown as Response, json, status };
}

beforeEach(() => jest.clearAllMocks());

// ─────────────────────────────────────────────────────────────────────────────
// SERVICE TESTS
// ─────────────────────────────────────────────────────────────────────────────

describe('Comment Service — createComment', () => {
  it('throws when issue not found', async () => {
    db.issue.findUnique.mockResolvedValue(null);
    await expect(createComment('hello', 'bad-issue', 'user-1'))
      .rejects.toThrow('Issue not found');
  });

  it('creates comment and audit log', async () => {
    db.issue.findUnique.mockResolvedValue(fakeIssue);
    db.comment.create.mockResolvedValue(fakeComment);
    db.auditLog.create.mockResolvedValue({});
    db.user.findFirst.mockResolvedValue(null);
    db.projectMember.findMany.mockResolvedValue([]);
    db.user.findMany.mockResolvedValue([]);
    db.notification.findFirst.mockResolvedValue(null);
    db.notification.create.mockResolvedValue({});
    const result = await createComment('Hello world', 'issue-1', 'user-1');
    expect(db.comment.create).toHaveBeenCalled();
    expect(db.auditLog.create).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ action: 'COMMENT_ADDED' }) })
    );
    expect(result.content).toBe('Hello world');
  });

  it('notifies reporter when comment is added by someone else', async () => {
    const { createNotification } = require('../notifications/notification.service');
    db.issue.findUnique.mockResolvedValue({ ...fakeIssue, reporterId: 'reporter-1', assigneeId: null });
    db.comment.create.mockResolvedValue(fakeComment);
    db.auditLog.create.mockResolvedValue({});
    db.user.findFirst.mockResolvedValue(null);
    db.projectMember.findMany.mockResolvedValue([]);
    db.user.findMany.mockResolvedValue([]);
    await createComment('Hello', 'issue-1', 'commenter-2');
    expect(createNotification).toHaveBeenCalledWith(
      'reporter-1', expect.stringContaining('Fix bug')
    );
  });

  it('notifies assignee when comment is added', async () => {
    const { createNotification } = require('../notifications/notification.service');
    db.issue.findUnique.mockResolvedValue({ ...fakeIssue, reporterId: 'user-1', assigneeId: 'assignee-1' });
    db.comment.create.mockResolvedValue(fakeComment);
    db.auditLog.create.mockResolvedValue({});
    db.user.findFirst.mockResolvedValue(null);
    db.projectMember.findMany.mockResolvedValue([]);
    db.user.findMany.mockResolvedValue([]);
    await createComment('Hello', 'issue-1', 'commenter-2');
    expect(createNotification).toHaveBeenCalledWith(
      'assignee-1', expect.stringContaining('Fix bug')
    );
  });

  it('notifies mentioned user with special message', async () => {
    const { createNotification } = require('../notifications/notification.service');
    db.issue.findUnique.mockResolvedValue(fakeIssue);
    db.comment.create.mockResolvedValue({ ...fakeComment, content: 'Hey @Bob check this' });
    db.auditLog.create.mockResolvedValue({});
    db.user.findFirst.mockResolvedValue({ id: 'bob-id', name: 'Bob' });
    db.projectMember.findMany.mockResolvedValue([]);
    db.user.findMany.mockResolvedValue([]);
    await createComment('Hey @Bob check this', 'issue-1', 'user-1');
    expect(createNotification).toHaveBeenCalledWith(
      'bob-id', expect.stringContaining('mentioned')
    );
  });
});

describe('Comment Service — getComments', () => {
  it('returns comments ordered by createdAt asc', async () => {
    db.comment.findMany.mockResolvedValue([fakeComment]);
    const result = await getComments('issue-1');
    expect(db.comment.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { issueId: 'issue-1' }, orderBy: { createdAt: 'asc' } })
    );
    expect(result).toHaveLength(1);
  });
});

describe('Comment Service — updateComment', () => {
  it('throws when comment not found', async () => {
    db.comment.findUnique.mockResolvedValue(null);
    await expect(updateComment('bad-id', 'new content', 'user-1'))
      .rejects.toThrow('Comment not found');
  });

  it('throws when user does not own the comment', async () => {
    db.comment.findUnique.mockResolvedValue({ ...fakeComment, userId: 'other-user' });
    await expect(updateComment('comment-1', 'new content', 'user-1'))
      .rejects.toThrow('You can only edit your own comments');
  });

  it('updates comment and creates audit log', async () => {
    db.comment.findUnique.mockResolvedValue(fakeComment);
    db.comment.update.mockResolvedValue({ ...fakeComment, content: 'updated' });
    db.auditLog.create.mockResolvedValue({});
    const result = await updateComment('comment-1', 'updated', 'user-1');
    expect(result.content).toBe('updated');
    expect(db.auditLog.create).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ action: 'COMMENT_EDITED' }) })
    );
  });
});

describe('Comment Service — deleteComment', () => {
  it('throws when comment not found', async () => {
    db.comment.findUnique.mockResolvedValue(null);
    await expect(deleteComment('bad-id', 'user-1')).rejects.toThrow('Comment not found');
  });

  it('throws when user does not own the comment', async () => {
    db.comment.findUnique.mockResolvedValue({ ...fakeComment, userId: 'other-user' });
    await expect(deleteComment('comment-1', 'user-1'))
      .rejects.toThrow('You can only delete your own comments');
  });

  it('deletes comment and creates audit log', async () => {
    db.comment.findUnique.mockResolvedValue(fakeComment);
    db.comment.delete.mockResolvedValue({});
    db.auditLog.create.mockResolvedValue({});
    await deleteComment('comment-1', 'user-1');
    expect(db.comment.delete).toHaveBeenCalledWith({ where: { id: 'comment-1' } });
    expect(db.auditLog.create).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ action: 'COMMENT_DELETED' }) })
    );
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// CONTROLLER TESTS
// ─────────────────────────────────────────────────────────────────────────────

describe('Comment Controller — createComment', () => {
  it('creates comment and returns 201', async () => {
    jest.spyOn(require('../comments/comment.service'), 'createComment').mockResolvedValue(fakeComment);
    const { r, status, json } = makeRes();
    await commentController.createComment(makeReq({ body: { content: 'Hello', issueId: 'issue-1' } }) as any, r, next);
    expect(status).toHaveBeenCalledWith(201);
    expect(json).toHaveBeenCalledWith(fakeComment);
  });

  it('passes error to next', async () => {
    jest.spyOn(require('../comments/comment.service'), 'createComment').mockRejectedValue(new Error('Issue not found'));
    const { r } = makeRes();
    await commentController.createComment(makeReq({ body: { content: 'Hello', issueId: 'bad' } }) as any, r, next);
    expect(next).toHaveBeenCalledWith(expect.any(Error));
  });
});

describe('Comment Controller — updateComment', () => {
  it('returns updated comment', async () => {
    jest.spyOn(require('../comments/comment.service'), 'updateComment').mockResolvedValue({ ...fakeComment, content: 'updated' });
    const { r, json } = makeRes();
    await commentController.updateComment(makeReq({ params: { id: 'comment-1' }, body: { content: 'updated' } }) as any, r, next);
    expect(json).toHaveBeenCalledWith(expect.objectContaining({ content: 'updated' }));
  });

  it('passes ownership error to next', async () => {
    jest.spyOn(require('../comments/comment.service'), 'updateComment').mockRejectedValue(new Error('You can only edit your own comments'));
    const { r } = makeRes();
    await commentController.updateComment(makeReq({ params: { id: 'comment-1' }, body: { content: 'x' } }) as any, r, next);
    expect(next).toHaveBeenCalledWith(expect.any(Error));
  });
});

describe('Comment Controller — deleteComment', () => {
  it('returns success message', async () => {
    jest.spyOn(require('../comments/comment.service'), 'deleteComment').mockResolvedValue(undefined);
    const { r, json } = makeRes();
    await commentController.deleteComment(makeReq({ params: { id: 'comment-1' } }) as any, r, next);
    expect(json).toHaveBeenCalledWith({ message: 'Comment deleted' });
  });

  it('passes ownership error to next', async () => {
    jest.spyOn(require('../comments/comment.service'), 'deleteComment').mockRejectedValue(new Error('You can only delete your own comments'));
    const { r } = makeRes();
    await commentController.deleteComment(makeReq({ params: { id: 'comment-1' } }) as any, r, next);
    expect(next).toHaveBeenCalledWith(expect.any(Error));
  });
});