import Category from "../models/Category.js";
import { uploadToCloudinary, deleteFromCloudinary } from "../utils/cloudinaryUpload.js";

const makeSlug = (text) => text.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

// GET /api/categories
export const getCategories = async (req, res) => {
  const categories = await Category.find().sort({ name: 1 });
  res.json(categories);
};

// POST /api/categories  (admin)
export const createCategory = async (req, res) => {
  const { name, icon } = req.body;
  if (!name) return res.status(400).json({ message: "Name is required" });

  const data = { name, icon, slug: makeSlug(name) };
  if (req.file) data.image = await uploadToCloudinary(req.file.buffer, "decornest/categories");

  const category = await Category.create(data);
  res.status(201).json(category);
};

// DELETE /api/categories/:id  (admin)
export const deleteCategory = async (req, res) => {
  const category = await Category.findById(req.params.id);
  if (!category) return res.status(404).json({ message: "Category not found" });
  if (category.image?.public_id) await deleteFromCloudinary(category.image.public_id);
  await category.deleteOne();
  res.json({ message: "Category deleted" });
};