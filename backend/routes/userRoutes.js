import { Router } from "express";
import { getUsers, getUser, updateUser, deleteUser } from "../controllers/userController.js";
import { protect, adminOnly } from "../middleware/auth.js";

// All routes here are for the admin panel only
const router = Router();
router.use(protect, adminOnly);
router.get("/", getUsers);
router.get("/:id", getUser);
router.put("/:id", updateUser);
router.delete("/:id", deleteUser);
export default router;