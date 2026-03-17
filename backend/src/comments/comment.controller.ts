import { Request, Response, NextFunction } from "express"
import * as commentService from "./comment.service"

export async function createComment(
  req: Request,
  res: Response,
  next: NextFunction
) {

  try {

    const { content, issueId } = req.body
    const userId = req.user!.userId

    const comment = await commentService.createComment(
      content,
      issueId,
      userId
    )

    res.status(201).json(comment)

  } catch (err) {
    next(err)
  }

}

export async function getComments(
  req: Request,
  res: Response,
  next: NextFunction
) {

  try {

    const { issueId } = req.query as { issueId: string }

    const comments = await commentService.getComments(issueId)

    res.json(comments)

  } catch (err) {
    next(err)
  }

}

export async function updateComment(
  req: Request,
  res: Response,
  next: NextFunction
) {

  try {

    const { id } = req.params as { id: string }
    const { content } = req.body
    const userId = req.user!.userId

    const comment = await commentService.updateComment(
      id,
      content,
      userId
    )

    res.json(comment)

  } catch (err) {
    next(err)
  }

}

export async function deleteComment(
  req: Request,
  res: Response,
  next: NextFunction
) {

  try {

    const { id } = req.params as { id: string }
    const userId = req.user!.userId

    await commentService.deleteComment(id, userId)

    res.json({ message: "Comment deleted" })

  } catch (err) {
    next(err)
  }

}