import { Request, Response, NextFunction } from "express"
import * as memberService from "./member.service"
import { AppError } from "../utils/errors"
import { ProjectRole } from "@prisma/client"

// ── Helper ─────────────────────────────────────────────────────────────────
// requireProjectRole middleware sets req.projectRole for non-global-admins.
// For GLOBAL_ADMIN the middleware returns early (bypass), so req.projectRole
// is undefined — we fall back to the string "GLOBAL_ADMIN" in that case.

function getActorRole(req: Request): string {
  if (req.user?.role === "GLOBAL_ADMIN") return "GLOBAL_ADMIN"
  return req.projectRole ?? "MEMBER"
}

// ── Controllers ────────────────────────────────────────────────────────────

export async function addMember(req: Request, res: Response, next: NextFunction) {
  try {
    const { projectId } = req.params as { projectId: string }
    const { email, role } = req.body

    if (!email) throw new AppError(400, "Email is required")

    const validRoles: ProjectRole[] = [ProjectRole.PROJECT_ADMIN, ProjectRole.MEMBER, ProjectRole.VIEWER]
    const assignedRole: ProjectRole = validRoles.includes(role) ? role : ProjectRole.MEMBER

    const actorRole = getActorRole(req)  // FIX: extract actor role

    const newMember = await memberService.addMember(
      projectId,
      email,
      assignedRole,
      actorRole   // FIX: pass actor role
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
    const { projectId, userId } = req.params as { projectId: string; userId: string }
    const actorId   = req.user!.userId   // FIX: extract actor id
    const actorRole = getActorRole(req)  // FIX: extract actor role

    await memberService.removeMember(
      projectId,
      userId,
      actorId,    // FIX: pass actor id
      actorRole   // FIX: pass actor role
    )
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
    const actorRole = getActorRole(req)  // FIX: extract actor role

    const validRoles: ProjectRole[] = [ProjectRole.PROJECT_ADMIN, ProjectRole.MEMBER, ProjectRole.VIEWER]
    if (!role || !validRoles.includes(role)) {
      throw new AppError(400, "Valid role is required (PROJECT_ADMIN, MEMBER, VIEWER)")
    }

    const updated = await memberService.updateMemberRole(
      projectId,
      userId,
      role,
      actorRole   // FIX: pass actor role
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