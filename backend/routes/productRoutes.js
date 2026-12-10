import { Router } from "express";
import { getProducts, getProduct, createProduct, updateProduct, deleteProduct, getAdminProducts } from "../controllers/productController.js";
import { protect, adminOnly } from "../middleware/auth.js";
import upload from "../middleware/upload.js";

const router = Router();
router.get("/", getProducts);
router.get("/admin/list", protect, adminOnly, getAdminProducts); // must be above "/:idOrSlug"
router.get("/:idOrSlug", getProduct);
router.post("/", protect, adminOnly, upload.array("images", 5), createProduct);
router.put("/:id", protect, adminOnly, upload.array("images", 5), updateProduct);
router.delete("/:id", protect, adminOnly, deleteProduct);
export default router;