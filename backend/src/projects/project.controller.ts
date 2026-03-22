import {Request, Response, NextFunction} from "express"
import * as projectService from "./project.service"
import {AppError} from "../utils/errors"

export async function createProject(req: Request, res: Response, next: NextFunction) {
  try {
    const { name, description } = req.body
    if (!name) throw new AppError(400, "Project name required")
    const userId = req.user!.userId
    const project = await projectService.createProject(name, description ?? null, userId)
    res.status(201).json(project)
  } catch (err) { next(err) }
}

export async function getProjects(req: Request, res: Response, next: NextFunction) {
  try {
    const userId   = req.user!.userId
    const userRole = req.user!.role  // pass role for visibility rules
    const projects = await projectService.getProjects(userId, userRole)
    res.json(projects)
  } catch (err) { next(err) }
}

export async function getProjectById(req: Request, res: Response, next: NextFunction) {
  try {
    const id = req.params.id as string
    const project = await projectService.getProjectById(id)
    if (!project) throw new AppError(404, "Project not found")
    res.json(project)
  } catch (err) { next(err) }
}

export async function updateProject(req: Request, res: Response, next: NextFunction) {
  try {
    const id = req.params.id as string
    if (!id) throw new AppError(400, "Project id required")
    const { name, description } = req.body
    const project = await projectService.updateProject(id, name, description)
    res.json(project)
  } catch (err: any) {
    if (err.message === "Cannot edit an archived project — unarchive it first") {
      return res.status(403).json({ message: err.message })
    }
    next(err)
  }
}

export async function archiveProject(req: Request, res: Response, next: NextFunction) {
  try {
    const id = req.params.id as string
    const project = await projectService.archiveProject(id)
    res.json({ message: "Project archived", project })
  } catch (err) { next(err) }
}

//only Global Admins can unarchive
export async function unarchiveProject(req: Request, res: Response, next: NextFunction) {
  try {
    const id = req.params.id as string
    const project = await projectService.unarchiveProject(id)
    res.json({ message: "Project reactivated", project })
  } catch (err) { next(err) }
}