import Category from "../models/Category.js";
import Product from "../models/Product.js";
import { uploadToCloudinary, deleteFromCloudinary } from "../utils/cloudinaryUpload.js";

const makeSlug = (text) => text.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

// GET /api/categories   (each category also has productCount)
export const getCategories = async (req, res) => {
  const [categories, counts] = await Promise.all([
    Category.find().sort({ name: 1 }).lean(),
    Product.aggregate([{ $group: { _id: "$category", count: { $sum: 1 } } }]),
  ]);
  const byId = new Map(counts.map((c) => [String(c._id), c.count]));
  res.json(categories.map((c) => ({ ...c, productCount: byId.get(String(c._id)) || 0 })));
};

// POST /api/categories  (admin)
export const createCategory = async (req, res) => {
  const { name, icon } = req.body;
  if (!name?.trim()) return res.status(400).json({ message: "Name is required" });
  if (await Category.exists({ slug: makeSlug(name) })) return res.status(400).json({ message: "This category already exists" });

  const data = { name, icon, slug: makeSlug(name) };
  if (req.file) data.image = await uploadToCloudinary(req.file.buffer, "decornest/categories");

  const category = await Category.create(data);
  res.status(201).json(category);
};

// DELETE /api/categories/:id  (admin)
export const deleteCategory = async (req, res) => {
  const category = await Category.findById(req.params.id);
  if (!category) return res.status(404).json({ message: "Category not found" });
  const used = await Product.countDocuments({ category: category._id });
  if (used > 0) {
    return res.status(400).json({ message: `${used} product(s) are in "${category.name}". Move or delete them first.` });
  }
  if (category.image?.public_id) await deleteFromCloudinary(category.image.public_id);
  await category.deleteOne();
  res.json({ message: "Category deleted" });
};
// PUT /api/categories/:id/image  (admin)
// With a photo: it becomes the category's photo on the website.
// Without one: the photo is removed and the website's default photo is used again.
export const updateCategoryImage = async (req, res) => {
  const category = await Category.findById(req.params.id);
  if (!category) return res.status(404).json({ message: "Category not found" });

  const oldImage = category.image?.public_id;
  category.image = req.file ? await uploadToCloudinary(req.file.buffer, "decornest/categories") : undefined;
  await category.save();
  // Remove the old photo from Cloudinary only after the new one is saved
  if (oldImage) await deleteFromCloudinary(oldImage).catch(() => {});
  res.json(category);
};
