import { Router } from "express";
import { getCategories, createCategory, deleteCategory, updateCategoryImage } from "../controllers/categoryController.js";
import { protect, adminOnly } from "../middleware/auth.js";
import upload from "../middleware/upload.js";

const router = Router();
router.get("/", getCategories);
router.post("/", protect, adminOnly, upload.single("image"), createCategory);
router.put("/:id/image", protect, adminOnly, upload.single("image"), updateCategoryImage);
router.delete("/:id", protect, adminOnly, deleteCategory);
export default router;