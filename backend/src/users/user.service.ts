import prisma from "../config/prisma";

export async function getUserById(userId: string) {
  return prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      avatarUrl: true,
      createdAt: true
    }
  });
}

export async function updateUser(userId: string, data: any) {
  return prisma.user.update({
    where: { id: userId },
    data
  });
}