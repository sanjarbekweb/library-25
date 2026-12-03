import { Router } from "express";
import { UserRole } from "@prisma/client";
import { SuggestionController } from "../controllers/SuggestionController";
import { authenticateUser, requireRole } from "../middlewares/auth";

const router = Router();
const controller = new SuggestionController();

router.use(authenticateUser);

router.post("/", (req, res, next) => controller.create(req, res, next));
router.get("/my", (req, res, next) => controller.listMine(req, res, next));
router.get("/", requireRole([UserRole.ASSISTANT, UserRole.ADMIN]), (req, res, next) => controller.listForStaff(req, res, next));
router.patch("/:id", requireRole([UserRole.ASSISTANT, UserRole.ADMIN]), (req, res, next) => controller.review(req, res, next));

export default router;
