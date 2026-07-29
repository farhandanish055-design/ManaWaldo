import { Router } from "express";
import { listImages, getImage, startSession, getLeaderboard } from "../controllers/imagesController.js";

const router = Router();

router.get("/", listImages);
router.get("/:id", getImage);
router.post("/:id/start", startSession);
router.get("/:id/leaderboard", getLeaderboard);

export default router;
