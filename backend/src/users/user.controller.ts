import { Request, Response } from "express";
import * as userService from "./user.service";

export async function getMe(req: Request, res: Response) {

  const userId = req.user!.userId;

  const user = await userService.getUserById(userId);

  res.json(user);
}

export async function updateMe(req: Request, res: Response) {

  const userId = req.user!.userId;

  const { name, avatarUrl } = req.body;

  const user = await userService.updateUser(userId, {
    name,
    avatarUrl
  });

  res.json(user);
}