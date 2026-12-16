import { Router } from "express";
import { getDashboard } from "../controllers/dashboard.controller.js";
import { admin } from "../middleware/auth.js";
const router = Router();
router.use(admin);
router.get("/", admin, getDashboard);
export default router;
