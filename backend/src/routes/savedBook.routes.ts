import { Router } from "express";
import { SavedBookController } from "../controllers/SavedBookController";
import { authenticateUser } from "../middlewares/auth";

const router = Router();
const controller = new SavedBookController();

router.use(authenticateUser);

router.get("/", (req, res, next) => controller.list(req, res, next));
router.get("/:bookId", (req, res, next) => controller.status(req, res, next));
router.put("/:bookId", (req, res, next) => controller.save(req, res, next));
router.delete("/:bookId", (req, res, next) => controller.remove(req, res, next));

export default router;
