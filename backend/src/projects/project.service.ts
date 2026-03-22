import prisma from "../config/prisma"

export async function createProject(name: string, description: string | null, userId: string) {
  const project = await prisma.project.create({
    data: {
      name,
      description,
      ownerId: userId
    }
  });

  // Auto-add creator as PROJECT_ADMIN
  await prisma.projectMember.create({
    data: {
      projectId: project.id,
      userId,
      role: "PROJECT_ADMIN"
    }
  });

  return project;
}

export async function getProjects(userId: string) {
  return prisma.project.findMany({
    where: {
      archived: false,          // Never show archived projects in dashboard
      members: {
        some: { userId }
      }
    },
    select: {
      id: true,
      name: true,
      description: true,
      ownerId: true,
      archived: true,
      createdAt: true,          // Spec requires timestamps
      updatedAt: true
    }
  });
}

export async function getProjectById(id: string) {
  return prisma.project.findUnique({
    where: { id },
    select: {
      id: true,
      name: true,
      description: true,
      ownerId: true,
      archived: true,
      createdAt: true,
      updatedAt: true
    }
  });
}

export async function updateProject(id: string, name?: string, description?: string) {
  // Only include fields that were actually sent — avoids overwriting with undefined
  const data: { name?: string; description?: string } = {};
  if (name !== undefined) data.name = name;
  if (description !== undefined) data.description = description;

  return prisma.project.update({
    where: { id },
    data
  });
}

export async function archiveProject(id: string) {
  const project = await prisma.project.findUnique({ where: { id } });

  if (!project) throw new Error("Project not found");
  if (project.archived) throw new Error("Project already archived");

  return prisma.project.update({
    where: { id },
    data: { archived: true }
  });
}