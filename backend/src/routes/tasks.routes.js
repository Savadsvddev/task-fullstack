import { Router } from "express";
import {
  listTasks,
  getTask,
  createTask,
  updateTask,
  updateTaskStatus,
  addTaskComment,
  deleteTask,
} from "../controllers/tasks.controller.js";
import { admin } from "../middleware/auth.js";
const router = Router();

router.get("/", listTasks);
router.get("/:id", getTask);
router.post("/", admin, createTask);
router.put("/:id", admin, updateTask);
router.patch("/:id/status", updateTaskStatus);
router.post("/:id/comments", addTaskComment);
router.delete("/:id", admin, deleteTask);
export default router;
