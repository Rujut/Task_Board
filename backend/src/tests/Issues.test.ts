import { createIssue, updateIssue, deleteIssue, moveIssue, createSubtask } from '../issues/issue.service';
import * as issueController from '../issues/issue.controller';
import prisma from '../config/prisma';
import { AppError } from '../utils/errors';
import { Request, Response, NextFunction } from 'express';

jest.mock('../config/prisma', () => ({
  __esModule: true,
  default: {
    column:  { findUnique: jest.fn(), findMany: jest.fn() },
    issue:   { create: jest.fn(), findUnique: jest.fn(), findMany: jest.fn(), update: jest.fn(), count: jest.fn(), deleteMany: jest.fn() },
    auditLog:     { create: jest.fn(), deleteMany: jest.fn() },
    comment:      { deleteMany: jest.fn() },
    projectMember:{ findMany: jest.fn() },
    user:         { findUnique: jest.fn(), findMany: jest.fn(), findFirst: jest.fn() },
    notification: { create: jest.fn(), findFirst: jest.fn() },
    $transaction: jest.fn(),
  },
}));

jest.mock('../notifications/notification.service', () => ({
  createNotification: jest.fn(),
}));

const db = prisma as any;

const fakeColumn = { id: 'col-1', name: 'To Do', boardId: 'board-1', wipLimit: null, position: 1 };
const fakeBoard  = { id: 'board-1', projectId: 'proj-1' };
const fakeIssue  = {
  id: 'issue-1', title: 'Fix bug', description: '', type: 'TASK',
  status: 'TO_DO', priority: 'MEDIUM', columnId: 'col-1',
  reporterId: 'user-1', assigneeId: null, parentId: null,
  column: { ...fakeColumn, board: fakeBoard },
  children: [],
};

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

//service tests

describe('Issue Service — createIssue', () => {
  it('creates issue when column exists and no WIP limit', async () => {
    db.column.findUnique.mockResolvedValue(fakeColumn);
    db.issue.create.mockResolvedValue(fakeIssue);
    db.auditLog.create.mockResolvedValue({});
    const result = await createIssue('Fix bug', '', 'col-1', 'user-1', 'TASK');
    expect(db.issue.create).toHaveBeenCalled();
    expect(result.title).toBe('Fix bug');
  });

  it('throws 404 when column not found', async () => {
    db.column.findUnique.mockResolvedValue(null);
    await expect(createIssue('Fix bug', '', 'bad-col', 'user-1', 'TASK'))
      .rejects.toMatchObject({ statusCode: 404 });
  });

  it('throws 400 when WIP limit is reached', async () => {
    db.column.findUnique.mockResolvedValue({ ...fakeColumn, wipLimit: 2 });
    db.issue.count.mockResolvedValue(2);
    await expect(createIssue('Fix bug', '', 'col-1', 'user-1', 'TASK'))
      .rejects.toMatchObject({ statusCode: 400, message: expect.stringContaining('WIP limit') });
  });

  it('allows creation when WIP limit not yet reached', async () => {
    db.column.findUnique.mockResolvedValue({ ...fakeColumn, wipLimit: 3 });
    db.issue.count.mockResolvedValue(2);
    db.issue.create.mockResolvedValue(fakeIssue);
    db.auditLog.create.mockResolvedValue({});
    await expect(createIssue('Fix bug', '', 'col-1', 'user-1', 'TASK')).resolves.toBeDefined();
  });
});

describe('Issue Service — moveIssue', () => {
  const colA = { id: 'col-1', name: 'To Do',      boardId: 'board-1', wipLimit: null, position: 1 };
  const colB = { id: 'col-2', name: 'In Progress', boardId: 'board-1', wipLimit: null, position: 2 };
  const colC = { id: 'col-3', name: 'Done',        boardId: 'board-1', wipLimit: null, position: 3 };

  it('throws 404 when issue not found', async () => {
    db.issue.findUnique.mockResolvedValue(null);
    await expect(moveIssue('bad-id', 'col-2', 'user-1')).rejects.toMatchObject({ statusCode: 404 });
  });

  it('throws 400 when trying to move a STORY', async () => {
    db.issue.findUnique.mockResolvedValue({ ...fakeIssue, type: 'STORY', column: { ...fakeColumn, board: fakeBoard } });
    await expect(moveIssue('issue-1', 'col-2', 'user-1')).rejects.toMatchObject({ statusCode: 400, message: expect.stringContaining('Stories cannot be moved') });
  });

  it('throws 404 when target column not found', async () => {
    db.issue.findUnique.mockResolvedValue({ ...fakeIssue, column: { ...colA, board: fakeBoard } });
    db.column.findUnique.mockResolvedValue(null);
    await expect(moveIssue('issue-1', 'bad-col', 'user-1')).rejects.toMatchObject({ statusCode: 404 });
  });

  it('throws 400 when skipping a column (non-adjacent move)', async () => {
    db.issue.findUnique.mockResolvedValue({ ...fakeIssue, columnId: 'col-1', column: { ...colA, board: fakeBoard } });
    db.column.findUnique.mockResolvedValue(colC);
    db.column.findMany.mockResolvedValue([colA, colB, colC]);
    await expect(moveIssue('issue-1', 'col-3', 'user-1'))
      .rejects.toMatchObject({ statusCode: 400, message: expect.stringContaining('next or previous') });
  });

  it('throws 400 when target column WIP limit is reached', async () => {
    db.issue.findUnique.mockResolvedValue({ ...fakeIssue, columnId: 'col-1', column: { ...colA, board: fakeBoard } });
    db.column.findUnique.mockResolvedValue({ ...colB, wipLimit: 1 });
    db.issue.count.mockResolvedValue(1);
    db.column.findMany.mockResolvedValue([colA, colB]);
    await expect(moveIssue('issue-1', 'col-2', 'user-1'))
      .rejects.toMatchObject({ statusCode: 400, message: expect.stringContaining('WIP limit') });
  });

  it('moves issue to adjacent column successfully', async () => {
    db.issue.findUnique.mockResolvedValue({ ...fakeIssue, columnId: 'col-1', column: { ...colA, board: fakeBoard } });
    db.column.findUnique.mockResolvedValue(colB);
    db.column.findMany.mockResolvedValue([colA, colB]);
    db.issue.update.mockResolvedValue({ ...fakeIssue, columnId: 'col-2', status: 'IN_PROGRESS' });
    db.auditLog.create.mockResolvedValue({});
    db.projectMember.findMany.mockResolvedValue([]);
    db.user.findMany.mockResolvedValue([]);
    const result = await moveIssue('issue-1', 'col-2', 'user-1');
    expect(result.columnId).toBe('col-2');
  });
});

describe('Issue Service — deleteIssue', () => {
  it('throws 404 when issue not found', async () => {
    db.issue.findUnique.mockResolvedValue(null);
    await expect(deleteIssue('bad-id')).rejects.toMatchObject({ statusCode: 404 });
  });

  it('deletes issue and its children recursively', async () => {
    const child = { id: 'child-1', children: [] };
    db.issue.findUnique
      .mockResolvedValueOnce({ ...fakeIssue, children: [child] })
      .mockResolvedValueOnce({ ...child, children: [] });
    db.$transaction.mockResolvedValue([]);
    await deleteIssue('issue-1');
    expect(db.$transaction).toHaveBeenCalledTimes(2);
  });
});

describe('Issue Service — createSubtask', () => {
  it('throws 404 when parent not found', async () => {
    db.issue.findUnique.mockResolvedValue(null);
    await expect(createSubtask('bad-id', 'subtask', 'user-1', 'col-1'))
      .rejects.toMatchObject({ statusCode: 404 });
  });

  it('throws 400 when parent is not a STORY', async () => {
    db.issue.findUnique.mockResolvedValue({ ...fakeIssue, type: 'TASK' });
    await expect(createSubtask('issue-1', 'subtask', 'user-1', 'col-1'))
      .rejects.toMatchObject({ statusCode: 400, message: expect.stringContaining('Story') });
  });

  it('creates subtask under a STORY', async () => {
    const story = { ...fakeIssue, type: 'STORY', children: [] };
    db.issue.findUnique
      .mockResolvedValueOnce(story)   // parent lookup
      .mockResolvedValueOnce(story);  // syncStoryStatus
    db.column.findUnique.mockResolvedValue(fakeColumn);
    db.issue.create.mockResolvedValue({ id: 'sub-1', title: 'subtask', type: 'TASK', parentId: 'issue-1' });
    db.auditLog.create.mockResolvedValue({});
    const result = await createSubtask('issue-1', 'subtask', 'user-1', 'col-1');
    expect(result.parentId).toBe('issue-1');
  });
});

//controller tests
describe('Issue Controller — createIssue', () => {
  it('returns 400 when title is missing', async () => {
    const { r } = makeRes();
    await issueController.createIssue(makeReq({ body: { columnId: 'col-1' } }) as any, r, next);
    expect(next).not.toHaveBeenCalled();
  });

  it('returns 201 on valid issue creation', async () => {
    jest.spyOn(require('../issues/issue.service'), 'createIssue').mockResolvedValue(fakeIssue);
    const { r, status, json } = makeRes();
    await issueController.createIssue(makeReq({ body: { title: 'Fix bug', columnId: 'col-1' } }) as any, r, next);
    expect(status).toHaveBeenCalledWith(201);
    expect(json).toHaveBeenCalledWith(fakeIssue);
  });
});

describe('Issue Controller — moveIssue', () => {
  it('calls service and returns moved issue', async () => {
    const moved = { ...fakeIssue, columnId: 'col-2' };
    jest.spyOn(require('../issues/issue.service'), 'moveIssue').mockResolvedValue(moved);
    const { r, json } = makeRes();
    await issueController.moveIssue(makeReq({ params: { id: 'issue-1' }, body: { columnId: 'col-2' } }) as any, r, next);
    expect(json).toHaveBeenCalledWith(moved);
  });

  it('passes error to next when service throws', async () => {
    jest.spyOn(require('../issues/issue.service'), 'moveIssue').mockRejectedValue(new AppError(400, 'WIP limit reached'));
    const { r } = makeRes();
    await issueController.moveIssue(makeReq({ params: { id: 'issue-1' }, body: { columnId: 'col-2' } }) as any, r, next);
    expect(next).toHaveBeenCalledWith(expect.objectContaining({ statusCode: 400 }));
  });
});

describe('Issue Controller — deleteIssue', () => {
  it('returns success message on delete', async () => {
    jest.spyOn(require('../issues/issue.service'), 'deleteIssue').mockResolvedValue(undefined);
    const { r, json } = makeRes();
    await issueController.deleteIssue(makeReq({ params: { id: 'issue-1' } }) as any, r, next);
    expect(json).toHaveBeenCalledWith({ message: 'Issue deleted' });
  });
});

describe('Issue Controller — getMyTasks', () => {
  it('returns 400 when projectId is missing', async () => {
    const { r, status } = makeRes();
    await issueController.getMyTasks(makeReq({ query: {} }) as any, r, next);
    expect(status).toHaveBeenCalledWith(400);
  });
});