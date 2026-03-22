import prisma from "../config/prisma"

export async function createProject(name: string, description: string | null, userId: string) {
  const project = await prisma.project.create({
    data: { name, description, ownerId: userId }
  });
  //auto add creator as PROJECT_ADMIN
  await prisma.projectMember.create({
    data: { projectId: project.id, userId, role: "PROJECT_ADMIN" }
  });
  //auto-add all other Global Admins as PROJECT_ADMIN
  const globalAdmins = await prisma.user.findMany({
    where: { role: "GLOBAL_ADMIN", id: { not: userId } },
    select: { id: true }
  });
  if (globalAdmins.length > 0) {
    await prisma.projectMember.createMany({
      data: globalAdmins.map((admin) => ({
        projectId: project.id,
        userId:    admin.id,
        role:      "PROJECT_ADMIN" as const,
      })),
      skipDuplicates: true,
    });
  }
  return project;
}

export async function getProjects(userId: string, userRole: string) {
  const isGlobalAdmin = userRole === "GLOBAL_ADMIN";
  if (isGlobalAdmin) {
    // Global admins see every project
    return prisma.project.findMany({
      select: {
        id: true, name: true, description: true,
        ownerId: true, archived: true, createdAt: true, updatedAt: true,
      },
      orderBy: { createdAt: "desc" },
    });
  }
  //for everyone else — fetch only projects they are members of
  const memberships = await prisma.projectMember.findMany({
    where: { userId },
    select: { projectId: true, role: true },
  });
  const projectIds     = memberships.map((m) => m.projectId);
  const adminProjectIds = memberships
    .filter((m) => m.role === "PROJECT_ADMIN")
    .map((m) => m.projectId);
  return prisma.project.findMany({
    where: {
      id: { in: projectIds },
      // Project Admins see archived too; Members/Viewers only see active
      OR: [
        { archived: false },
        { archived: true, id: { in: adminProjectIds } },
      ],
    },
    select: {
      id: true, name: true, description: true,
      ownerId: true, archived: true, createdAt: true, updatedAt: true,
    },
    orderBy: { createdAt: "desc" },
  });
}

export async function getProjectById(id: string) {
  return prisma.project.findUnique({
    where: { id },
    select: {
      id: true, name: true, description: true,
      ownerId: true, archived: true, createdAt: true, updatedAt: true,
    }
  });
}

export async function updateProject(id: string, name?: string, description?: string) {
  const project = await prisma.project.findUnique({ where: { id } });
  if (!project) throw new Error("Project not found");
  if (project.archived) throw new Error("Cannot edit an archived project — unarchive it first");
  const data: { name?: string; description?: string } = {};
  if (name !== undefined) data.name = name;
  if (description !== undefined) data.description = description;
  return prisma.project.update({ where: { id }, data });
}
export async function archiveProject(id: string) {
  const project = await prisma.project.findUnique({ where: { id } });
  if (!project) throw new Error("Project not found");
  if (project.archived) throw new Error("Project already archived");
  return prisma.project.update({ where: { id }, data: { archived: true } });
}

export async function unarchiveProject(id: string) {
  const project = await prisma.project.findUnique({ where: { id } });
  if (!project) throw new Error("Project not found");
  if (!project.archived) throw new Error("Project is not archived");
  return prisma.project.update({ where: { id }, data: { archived: false } });
}