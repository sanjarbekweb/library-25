import { Router } from "express";
import { StatsController } from "../controllers/StatsController";
import { StatsService } from "../services/StatsService";

const router = Router();
const statsController = new StatsController(new StatsService());

// Public, aggregate-only counts for the landing page. No personal data.
router.get("/public", statsController.getPublicStats);

export default router;
