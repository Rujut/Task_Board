import { Router } from "express";
import { getMe, updateMe } from "./user.controller";
import { requireAuth } from "../middleware/requireAuth";

const router = Router();

router.get("/me", requireAuth, getMe);

router.patch("/me", requireAuth, updateMe);

export default router;