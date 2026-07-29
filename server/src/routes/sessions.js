import { Router } from "express";
import { getSession, checkCharacter, postLeaderboard } from "../controllers/imagesController.js";

const router = Router();

router.get("/:sessionId", getSession);
router.post("/:sessionId/check", checkCharacter);
router.post("/:sessionId/leaderboard", postLeaderboard);

export default router;
