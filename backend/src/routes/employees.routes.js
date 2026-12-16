import { Router } from "express";
import {
  listEmployees,
  createEmployee,
  updateEmployee,
  deactivateEmployee,
  updateEmployeeStatus,
} from "../controllers/employees.controller.js";
import { admin } from "../middleware/auth.js";
const router = Router();

router.get("/", admin, listEmployees);
router.post("/", admin, createEmployee);
router.put("/:id", admin, updateEmployee);
router.patch("/:id/status", admin, updateEmployeeStatus);
router.delete("/:id", admin, deactivateEmployee);
export default router;
