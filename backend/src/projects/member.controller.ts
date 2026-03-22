import {Request, Response, NextFunction } from "express"
import * as memberService from "./member.service"
import {AppError } from "../utils/errors"
import {ProjectRole } from "@prisma/client"

function getActorRole(req: Request): string {
  if (req.user?.role === "GLOBAL_ADMIN") return "GLOBAL_ADMIN"
  return req.projectRole ?? "MEMBER"
}

export async function addMember(req: Request, res: Response, next: NextFunction) {
  try {
    const { projectId } = req.params as { projectId: string }
    const { email, role } = req.body
    if (!email) throw new AppError(400, "Email is required")
    const validRoles: ProjectRole[] = [ProjectRole.PROJECT_ADMIN, ProjectRole.MEMBER, ProjectRole.VIEWER]
    const assignedRole: ProjectRole = validRoles.includes(role) ? role : ProjectRole.MEMBER
    const actorRole = getActorRole(req)
    const newMember = await memberService.addMember(
      projectId,
      email,
      assignedRole,
      actorRole
    )
    res.status(201).json(newMember)
  } catch (err: any) {
    if (
      err.message === "User with this email not found" ||
      err.message === "User is already a member of this project" ||
      err.message === "Only a Global Admin can assign the Project Admin role"
    ) {
      return res.status(400).json({ message: err.message })
    }
    next(err)
  }
}

export async function removeMember(req: Request, res: Response, next: NextFunction) {
  try {
    const {projectId, userId} = req.params as { projectId: string; userId: string }
    const actorId   = req.user!.userId
    const actorRole = getActorRole(req)

    //fetch target user's global role ,Global Admins cannot be removed from any project
    const targetUser = await (await import("../config/prisma")).default.user.findUnique({
      where: { id: userId },
      select: { role: true }
    })
    if (targetUser?.role === "GLOBAL_ADMIN") {
      return res.status(403).json({ message: "Global Admins cannot be removed from a project" })
    }
    await memberService.removeMember(projectId, userId, actorId, actorRole)
    res.status(200).json({ message: "Member removed successfully" })
  } catch (err: any) {
    if (err.message === "Member not found in this project") {
      return res.status(404).json({ message: err.message })
    }
    if (
      err.message === "Only a Global Admin can remove a Project Admin" ||
      err.message === "You cannot remove yourself from a project"
    ) {
      return res.status(403).json({ message: err.message })
    }
    next(err)
  }
}

export async function getMembers(req: Request, res: Response, next: NextFunction) {
  try {
    const { projectId } = req.params as { projectId: string }
    const members = await memberService.getMembers(projectId)
    res.status(200).json(members)
  } catch (err) {
    next(err)
  }
}

export async function updateMemberRole(req: Request, res: Response, next: NextFunction) {
  try {
    const { projectId, userId } = req.params as { projectId: string; userId: string }
    const { role } = req.body
    const actorRole = getActorRole(req)

    const validRoles: ProjectRole[] = [ProjectRole.PROJECT_ADMIN, ProjectRole.MEMBER, ProjectRole.VIEWER]
    if (!role || !validRoles.includes(role)) {
      throw new AppError(400, "Valid role is required (PROJECT_ADMIN, MEMBER, VIEWER)")
    }
    const updated = await memberService.updateMemberRole(
      projectId,
      userId,
      role,
      actorRole
    )
    res.status(200).json(updated)
  } catch (err: any) {
    if (err.message === "Member not found in this project") {
      return res.status(404).json({ message: err.message })
    }
    if (
      err.message === "Only a Global Admin can change a Project Admin's role" ||
      err.message === "Only a Global Admin can assign the Project Admin role"
    ) {
      return res.status(403).json({ message: err.message })
    }
    next(err)
  }
}