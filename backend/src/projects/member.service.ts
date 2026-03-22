import prisma from "../config/prisma";
import {ProjectRole} from "@prisma/client"

export async function addMember(
  projectId: string,
  email: string,
  role: ProjectRole,
  actorRole: string
) {
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) throw new Error("User with this email not found");
  const existingMember = await prisma.projectMember.findFirst({
    where: { projectId, userId: user.id }
  });
  if (existingMember) throw new Error("User is already a member of this project");
  //only GLOBAL_ADMIN can add a PROJECT_ADMIN
  if (role === ProjectRole.PROJECT_ADMIN && actorRole !== "GLOBAL_ADMIN") {
    throw new Error("Only a Global Admin can assign the Project Admin role");
  }
  return prisma.projectMember.create({
    data: { projectId, userId: user.id, role },
    include: { user: { select: { id: true, name: true, email: true, role: true } } }
  });
}

export async function removeMember(
  projectId: string,
  userId: string,
  actorId: string,    
  actorRole: string
) {
  const memberRecord = await prisma.projectMember.findFirst({
    where: { projectId, userId }
  });
  if (!memberRecord) throw new Error("Member not found in this project");

  //PROJECT_ADMIN cannot remove another PROJECT_ADMIN ,only GLOBAL_ADMIN can
  if (
    memberRecord.role === ProjectRole.PROJECT_ADMIN &&
    actorRole !== "GLOBAL_ADMIN"
  ) {
    throw new Error("Only a Global Admin can remove a Project Admin");
  }

  //prevent self-removal
  if (userId === actorId) {
    throw new Error("You cannot remove yourself from a project");
  }
  return prisma.projectMember.delete({ where: { id: memberRecord.id } });
}

export async function getMembers(projectId: string) {
  return prisma.projectMember.findMany({
    where: { projectId },
    include: { user: { select: { id: true, name: true, email: true, role: true } } }
  });
}

export async function updateMemberRole(
  projectId: string,
  userId: string,
  role: ProjectRole,
  actorRole: string
) {
  const memberRecord = await prisma.projectMember.findFirst({
    where: { projectId, userId }
  });
  if (!memberRecord) throw new Error("Member not found in this project");

  //PROJECT_ADMIN cannot change another PROJECT_ADMIN's role
  if (
    memberRecord.role === ProjectRole.PROJECT_ADMIN &&
    actorRole !== "GLOBAL_ADMIN"
  ) {
    throw new Error("Only a Global Admin can change a Project Admin's role");
  }

  //PROJECT_ADMIN cannot promote someone TO PROJECT_ADMIN
  if (role === ProjectRole.PROJECT_ADMIN && actorRole !== "GLOBAL_ADMIN") {
    throw new Error("Only a Global Admin can assign the Project Admin role");
  }
  return prisma.projectMember.update({
    where: { id: memberRecord.id },
    data: { role },
    include: { user: { select: { id: true, name: true, email: true, role: true } } }
  });
}