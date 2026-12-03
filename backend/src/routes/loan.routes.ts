import { Router } from "express";
import { LoanController } from "../controllers/LoanController";
import { authenticateUser } from "../middlewares/auth";

const router = Router();
const controller = new LoanController();

router.use(authenticateUser);

// Students renew their own loans; librarians and admins may renew any loan (checked in the service).
router.post("/:id/renew", (req, res, next) => controller.renew(req, res, next));

export default router;
