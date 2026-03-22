import {
  createProject, getProjects, getProjectById, updateProject, archiveProject, unarchiveProject
} from '../projects/project.service';
import { addMember, removeMember, getMembers, updateMemberRole } from '../projects/member.service';
import * as projectController from '../projects/project.controller';
import * as memberController from '../projects/member.controller';
import prisma from '../config/prisma';
import { Request, Response, NextFunction } from 'express';

// ── Mocks ─────────────────────────────────────────────────────────────────────

jest.mock('../config/prisma', () => ({
  __esModule: true,
  default: {
    project:       { create: jest.fn(), findMany: jest.fn(), findUnique: jest.fn(), update: jest.fn() },
    projectMember: { create: jest.fn(), createMany: jest.fn(), findMany: jest.fn(), findFirst: jest.fn(), delete: jest.fn(), update: jest.fn() },
    user:          { findMany: jest.fn(), findUnique: jest.fn() },
  },
}));

const db = prisma as any;

// ── Fixtures ──────────────────────────────────────────────────────────────────

const fakeProject = {
  id: 'proj-1', name: 'Alpha', description: 'desc',
  ownerId: 'user-1', archived: false,
  createdAt: new Date(), updatedAt: new Date(),
};

const fakeMember = {
  id: 'mem-1', projectId: 'proj-1', userId: 'user-2', role: 'MEMBER',
  user: { id: 'user-2', name: 'Bob', email: 'bob@test.com', role: 'USER' },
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
// PROJECT SERVICE
// ─────────────────────────────────────────────────────────────────────────────

describe('Project Service — createProject', () => {
  it('creates project and adds creator as PROJECT_ADMIN', async () => {
    db.project.create.mockResolvedValue(fakeProject);
    db.projectMember.create.mockResolvedValue({});
    db.user.findMany.mockResolvedValue([]);
    const result = await createProject('Alpha', 'desc', 'user-1');
    expect(db.project.create).toHaveBeenCalled();
    expect(db.projectMember.create).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ role: 'PROJECT_ADMIN', userId: 'user-1' }) })
    );
    expect(result).toEqual(fakeProject);
  });

  it('also adds existing global admins as PROJECT_ADMIN', async () => {
    db.project.create.mockResolvedValue(fakeProject);
    db.projectMember.create.mockResolvedValue({});
    db.user.findMany.mockResolvedValue([{ id: 'admin-1' }]);
    db.projectMember.createMany.mockResolvedValue({});
    await createProject('Alpha', 'desc', 'user-1');
    expect(db.projectMember.createMany).toHaveBeenCalled();
  });

  it('does not call createMany when no global admins exist', async () => {
    db.project.create.mockResolvedValue(fakeProject);
    db.projectMember.create.mockResolvedValue({});
    db.user.findMany.mockResolvedValue([]);
    await createProject('Alpha', null, 'user-1');
    expect(db.projectMember.createMany).not.toHaveBeenCalled();
  });
});

describe('Project Service — getProjects', () => {
  it('returns all projects for GLOBAL_ADMIN', async () => {
    db.project.findMany.mockResolvedValue([fakeProject]);
    const result = await getProjects('user-1', 'GLOBAL_ADMIN');
    expect(result).toHaveLength(1);
    expect(db.projectMember.findMany).not.toHaveBeenCalled();
  });

  it('returns only member projects for regular user', async () => {
    db.projectMember.findMany.mockResolvedValue([{ projectId: 'proj-1', role: 'MEMBER' }]);
    db.project.findMany.mockResolvedValue([fakeProject]);
    const result = await getProjects('user-1', 'USER');
    expect(db.projectMember.findMany).toHaveBeenCalled();
    expect(result).toHaveLength(1);
  });
});

describe('Project Service — updateProject', () => {
  it('throws when project not found', async () => {
    db.project.findUnique.mockResolvedValue(null);
    await expect(updateProject('bad-id', 'New Name')).rejects.toThrow('Project not found');
  });

  it('throws when project is archived', async () => {
    db.project.findUnique.mockResolvedValue({ ...fakeProject, archived: true });
    await expect(updateProject('proj-1', 'New Name')).rejects.toThrow('Cannot edit an archived project');
  });

  it('updates project successfully', async () => {
    db.project.findUnique.mockResolvedValue(fakeProject);
    db.project.update.mockResolvedValue({ ...fakeProject, name: 'New Name' });
    const result = await updateProject('proj-1', 'New Name');
    expect(result.name).toBe('New Name');
  });
});

describe('Project Service — archiveProject', () => {
  it('throws when project not found',     async () => { db.project.findUnique.mockResolvedValue(null); await expect(archiveProject('bad-id')).rejects.toThrow('Project not found'); });
  it('throws when already archived',      async () => { db.project.findUnique.mockResolvedValue({ ...fakeProject, archived: true }); await expect(archiveProject('proj-1')).rejects.toThrow('already archived'); });
  it('archives active project',           async () => { db.project.findUnique.mockResolvedValue(fakeProject); db.project.update.mockResolvedValue({ ...fakeProject, archived: true }); const r = await archiveProject('proj-1'); expect(r.archived).toBe(true); });
});

describe('Project Service — unarchiveProject', () => {
  it('throws when project not found',     async () => { db.project.findUnique.mockResolvedValue(null); await expect(unarchiveProject('bad-id')).rejects.toThrow('Project not found'); });
  it('throws when project is not archived', async () => { db.project.findUnique.mockResolvedValue(fakeProject); await expect(unarchiveProject('proj-1')).rejects.toThrow('not archived'); });
  it('unarchives project',                async () => { db.project.findUnique.mockResolvedValue({ ...fakeProject, archived: true }); db.project.update.mockResolvedValue({ ...fakeProject, archived: false }); const r = await unarchiveProject('proj-1'); expect(r.archived).toBe(false); });
});

// ─────────────────────────────────────────────────────────────────────────────
// MEMBER SERVICE
// ─────────────────────────────────────────────────────────────────────────────

describe('Member Service — addMember', () => {
  it('throws when user email not found', async () => {
    db.user.findUnique.mockResolvedValue(null);
    await expect(addMember('proj-1', 'ghost@test.com', 'MEMBER', 'USER')).rejects.toThrow('User with this email not found');
  });

  it('throws when user is already a member', async () => {
    db.user.findUnique.mockResolvedValue({ id: 'user-2' });
    db.projectMember.findFirst.mockResolvedValue(fakeMember);
    await expect(addMember('proj-1', 'bob@test.com', 'MEMBER', 'USER')).rejects.toThrow('already a member');
  });

  it('throws when non-global-admin tries to assign PROJECT_ADMIN', async () => {
    db.user.findUnique.mockResolvedValue({ id: 'user-2' });
    db.projectMember.findFirst.mockResolvedValue(null);
    await expect(addMember('proj-1', 'bob@test.com', 'PROJECT_ADMIN', 'MEMBER')).rejects.toThrow('Only a Global Admin');
  });

  it('adds member successfully', async () => {
    db.user.findUnique.mockResolvedValue({ id: 'user-2' });
    db.projectMember.findFirst.mockResolvedValue(null);
    db.projectMember.create.mockResolvedValue(fakeMember);
    const result = await addMember('proj-1', 'bob@test.com', 'MEMBER', 'USER');
    expect(result.role).toBe('MEMBER');
  });

  it('allows GLOBAL_ADMIN to assign PROJECT_ADMIN role', async () => {
    db.user.findUnique.mockResolvedValue({ id: 'user-2' });
    db.projectMember.findFirst.mockResolvedValue(null);
    db.projectMember.create.mockResolvedValue({ ...fakeMember, role: 'PROJECT_ADMIN' });
    const result = await addMember('proj-1', 'bob@test.com', 'PROJECT_ADMIN', 'GLOBAL_ADMIN');
    expect(result.role).toBe('PROJECT_ADMIN');
  });
});

describe('Member Service — removeMember', () => {
  it('throws when member not found',                  async () => { db.projectMember.findFirst.mockResolvedValue(null); await expect(removeMember('proj-1', 'user-2', 'user-1', 'MEMBER')).rejects.toThrow('Member not found'); });
  it('throws when non-admin tries to remove PROJECT_ADMIN', async () => { db.projectMember.findFirst.mockResolvedValue({ ...fakeMember, role: 'PROJECT_ADMIN' }); await expect(removeMember('proj-1', 'user-2', 'user-1', 'MEMBER')).rejects.toThrow('Only a Global Admin'); });
  it('throws when user tries to remove themselves',   async () => { db.projectMember.findFirst.mockResolvedValue(fakeMember); await expect(removeMember('proj-1', 'user-1', 'user-1', 'PROJECT_ADMIN')).rejects.toThrow('cannot remove yourself'); });
  it('removes member successfully', async () => {
    db.projectMember.findFirst.mockResolvedValue(fakeMember);
    db.projectMember.delete.mockResolvedValue({});
    await expect(removeMember('proj-1', 'user-2', 'user-1', 'PROJECT_ADMIN')).resolves.toBeDefined();
  });
});

describe('Member Service — updateMemberRole', () => {
  it('throws when member not found', async () => {
    db.projectMember.findFirst.mockResolvedValue(null);
    await expect(updateMemberRole('proj-1', 'user-2', 'MEMBER', 'PROJECT_ADMIN')).rejects.toThrow('Member not found');
  });

  it('throws when non-admin tries to change PROJECT_ADMIN role', async () => {
    db.projectMember.findFirst.mockResolvedValue({ ...fakeMember, role: 'PROJECT_ADMIN' });
    await expect(updateMemberRole('proj-1', 'user-2', 'MEMBER', 'MEMBER')).rejects.toThrow('Only a Global Admin');
  });

  it('throws when non-admin tries to promote to PROJECT_ADMIN', async () => {
    db.projectMember.findFirst.mockResolvedValue(fakeMember);
    await expect(updateMemberRole('proj-1', 'user-2', 'PROJECT_ADMIN', 'MEMBER')).rejects.toThrow('Only a Global Admin');
  });

  it('updates role successfully', async () => {
    db.projectMember.findFirst.mockResolvedValue(fakeMember);
    db.projectMember.update.mockResolvedValue({ ...fakeMember, role: 'VIEWER' });
    const result = await updateMemberRole('proj-1', 'user-2', 'VIEWER', 'PROJECT_ADMIN');
    expect(result.role).toBe('VIEWER');
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// CONTROLLER TESTS
// ─────────────────────────────────────────────────────────────────────────────

describe('Project Controller — createProject', () => {
  it('returns 400 when name is missing', async () => {
    const { r } = makeRes();
    await projectController.createProject(makeReq({ body: {} }) as any, r, next);
    expect(next).toHaveBeenCalledWith(expect.objectContaining({ statusCode: 400 }));
  });

  it('returns 201 on valid creation', async () => {
    jest.spyOn(require('../projects/project.service'), 'createProject').mockResolvedValue(fakeProject);
    const { r, status, json } = makeRes();
    await projectController.createProject(makeReq({ body: { name: 'Alpha', description: 'desc' } }) as any, r, next);
    expect(status).toHaveBeenCalledWith(201);
    expect(json).toHaveBeenCalledWith(fakeProject);
  });
});

describe('Project Controller — updateProject', () => {
  it('returns 403 when project is archived', async () => {
    jest.spyOn(require('../projects/project.service'), 'updateProject')
      .mockRejectedValue(new Error('Cannot edit an archived project — unarchive it first'));
    const { r, status, json } = makeRes();
    await projectController.updateProject(makeReq({ params: { id: 'proj-1' }, body: { name: 'X' } }) as any, r, next);
    expect(status).toHaveBeenCalledWith(403);
  });
});

describe('Project Controller — archiveProject', () => {
  it('returns archived project', async () => {
    jest.spyOn(require('../projects/project.service'), 'archiveProject')
      .mockResolvedValue({ ...fakeProject, archived: true });
    const { r, json } = makeRes();
    await projectController.archiveProject(makeReq({ params: { id: 'proj-1' } }) as any, r, next);
    expect(json).toHaveBeenCalledWith(expect.objectContaining({ message: 'Project archived' }));
  });
});

describe('Member Controller — addMember', () => {
  it('returns 400 when email is missing', async () => {
    const { r, status, json } = makeRes();
    await memberController.addMember(makeReq({ params: { projectId: 'proj-1' }, body: {} }) as any, r, next);
    expect(next).toHaveBeenCalledWith(expect.objectContaining({ statusCode: 400 }));
  });

  it('returns 201 on valid member add', async () => {
    jest.spyOn(require('../projects/member.service'), 'addMember').mockResolvedValue(fakeMember);
    const { r, status, json } = makeRes();
    await memberController.addMember(makeReq({ params: { projectId: 'proj-1' }, body: { email: 'bob@test.com', role: 'MEMBER' } }) as any, r, next);
    expect(status).toHaveBeenCalledWith(201);
  });
});

describe('Member Controller — removeMember', () => {
  it('returns 200 on successful removal', async () => {
    jest.spyOn(require('../projects/member.service'), 'removeMember').mockResolvedValue({});
    db.user.findUnique.mockResolvedValue({ role: 'USER' });
    const { r, status, json } = makeRes();
    await memberController.removeMember(makeReq({ params: { projectId: 'proj-1', userId: 'user-2' } }) as any, r, next);
    expect(status).toHaveBeenCalledWith(200);
  });

  it('returns 403 when trying to remove a GLOBAL_ADMIN', async () => {
    db.user.findUnique.mockResolvedValue({ role: 'GLOBAL_ADMIN' });
    const { r, status, json } = makeRes();
    await memberController.removeMember(makeReq({ params: { projectId: 'proj-1', userId: 'admin-1' } }) as any, r, next);
    expect(status).toHaveBeenCalledWith(403);
  });
});