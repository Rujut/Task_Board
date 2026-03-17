import prisma from "../config/prisma";

export async function addMember(projectId: string, userId: string, role: any) {

  return prisma.projectMember.create({
    data: {
      projectId,
      userId,
      role
    }
  });

}

export async function removeMember(projectId: string, userId: string) {

  return prisma.projectMember.deleteMany({
    where: {
      projectId,
      userId
    }
  });

}