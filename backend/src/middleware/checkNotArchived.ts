import {Request, Response, NextFunction} from "express"
import prisma from "../config/prisma"


//middleware that resolves the projectId from the request and throws 403
//if the project is archived must be placed after requireAuth. 
export async function checkNotArchived(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const projectId: string | undefined =
      req.params.projectId ||
      req.body.projectId ||
      (req.query.projectId as string | undefined)
    if (!projectId) {
      //no projectId resolvable, let the route handler deal with it
      return next()
    }
    const project = await prisma.project.findUnique({
      where: { id: projectId },
      select: { archived: true }
    })
    if (!project) return next()   // let route handler return 404
    if (project.archived) {
      return res.status(403).json({
        message: "This project is archived. Reactivate it before making changes."
      })
    }
    next()
  } catch (err) {
    next(err)
  }
}