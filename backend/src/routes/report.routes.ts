import { Router } from "express";
import { UserRole } from "@prisma/client";
import { ReportController } from "../controllers/ReportController";
import { authenticateUser, requireRole } from "../middlewares/auth";

const router = Router();
const reportController = new ReportController();

// Reports name readers and their loans: librarians and administrators only.
router.use(authenticateUser);
router.use(requireRole([UserRole.ASSISTANT, UserRole.ADMIN]));
router.get("/circulation", reportController.circulation);
router.get("/today", reportController.today);

export default router;
