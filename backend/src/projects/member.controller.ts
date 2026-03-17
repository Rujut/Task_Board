import { Request, Response } from "express";
import * as memberService from "./member.service";

export async function addMember(req: Request, res: Response) {

  const projectId = Array.isArray(req.params.projectId) ? req.params.projectId[0] : req.params.projectId;
  const { userId, role } = req.body;

  const member = await memberService.addMember(projectId, userId, role);

  res.json(member);
}

export async function removeMember(req: Request, res: Response) {

  const projectId = Array.isArray(req.params.projectId) ? req.params.projectId[0] : req.params.projectId;
  const userId = Array.isArray(req.params.userId) ? req.params.userId[0] : req.params.userId;

  await memberService.removeMember(projectId, userId);

  res.json({ message: "Member removed" });
}