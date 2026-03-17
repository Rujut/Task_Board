import prisma  from "../config/prisma"

export async function createProject(name: string, description: string | null, userId: string) {
  const project = await prisma.project.create({
    data: {
      name,
      description,
      ownerId: userId
    }
  });
  await prisma.projectMember.create({
    data:{
      projectId: project.id,
      userId,
      role:"PROJECT_ADMIN"
    }
  });
  return project;

}

export async function getProjects(userId: string) {
  return prisma.project.findMany({
    where: {
      members:{
        some:{
          userId
        }
      }
    }
  })
}

export async function updateProject(id: string, name?: string, description?: string) {
  return prisma.project.update({
    where: { id },
    data: {
      name,
      description
    }
  })
}

export async function archiveProject(id: string) {

  const project = await prisma.project.findUnique({
    where: { id }
  })

  if (!project) {
    throw new Error("Project not found")
  }

  if (project.archived) {
    throw new Error("Project already archived")
  }

  return prisma.project.update({
    where: { id },
    data: {
      archived: true
    }
  })
}