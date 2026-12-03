import { Router } from "express";
import { AccountController } from "../controllers/AccountController";
import { authenticateUser } from "../middlewares/auth";

const router = Router();
const controller = new AccountController();

router.get("/summary", authenticateUser, (req, res, next) => controller.summary(req, res, next));

export default router;
