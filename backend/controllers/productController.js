import Product from "../models/Product.js";
import Category from "../models/Category.js";
import { uploadToCloudinary, deleteFromCloudinary } from "../utils/cloudinaryUpload.js";

const makeSlug = (text) =>
  text.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "") +
  "-" + Date.now().toString(36);

// GET /api/products?category=lighting&search=lamp&featured=true&sort=price_asc&page=1&limit=12
export const getProducts = async (req, res) => {
  const { category, search, featured, minPrice, maxPrice, sort } = req.query;
  // Keep page and limit in a safe range (a huge limit would make the server dump everything at once)
  const page = Math.max(1, Math.floor(Number(req.query.page)) || 1);
  const limit = Math.min(100, Math.max(1, Math.floor(Number(req.query.limit)) || 12));

  const filter = { isActive: true };

  if (category) {
    const cat = await Category.findOne({ slug: String(category) });
    if (!cat) return res.json({ products: [], page, pages: 0, total: 0 });
    filter.category = cat._id;
  }
  // Search text is matched literally (special characters can't be used to slow the database down)
  if (search) filter.name = { $regex: String(search).slice(0, 100).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), $options: "i" };
  if (featured === "true") filter.isFeatured = true;
  if (minPrice || maxPrice) {
    filter.price = {};
    if (minPrice && Number.isFinite(Number(minPrice))) filter.price.$gte = Number(minPrice);
    if (maxPrice && Number.isFinite(Number(maxPrice))) filter.price.$lte = Number(maxPrice);
  }

  const sortOptions = {
    price_asc: { price: 1 },
    price_desc: { price: -1 },
    rating: { rating: -1 },
    newest: { createdAt: -1 },
  };

  const total = await Product.countDocuments(filter);
  const products = await Product.find(filter)
    .populate("category", "name slug")
    .sort(sortOptions[sort] || { createdAt: -1 })
    .skip((page - 1) * limit)
    .limit(limit);

  res.json({ products, page, pages: Math.ceil(total / limit), total });
};

// GET /api/products/:idOrSlug
export const getProduct = async (req, res) => {
  const { idOrSlug } = req.params;
  const query = idOrSlug.match(/^[0-9a-fA-F]{24}$/) ? { _id: idOrSlug } : { slug: idOrSlug };
  const product = await Product.findOne(query).populate("category", "name slug");
  // A hidden product is not shown to customers
  if (!product || product.isActive === false) return res.status(404).json({ message: "Product not found" });
  res.json(product);
};

// POST /api/products  (admin, multipart/form-data with "images")
export const createProduct = async (req, res) => {
  const { name, description, price, oldPrice, category, stock, material, dimensions, color, isFeatured } = req.body;

  if (!name || !price || !category) {
    return res.status(400).json({ message: "Name, price and category are required" });
  }

  const images = await Promise.all((req.files || []).map((file) => uploadToCloudinary(file.buffer)));

  const product = await Product.create({
    name,
    slug: makeSlug(name),
    description,
    price,
    oldPrice,
    category,
    stock,
    material,
    dimensions,
    color,
    isFeatured: isFeatured === "true" || isFeatured === true,
    images,
  });

  res.status(201).json(product);
};

// PUT /api/products/:id  (admin) – new images are added to existing ones
export const updateProduct = async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) return res.status(404).json({ message: "Product not found" });

  const fields = ["name", "description", "price", "oldPrice", "category", "stock",
                  "material", "dimensions", "color", "isFeatured", "isActive"];
  fields.forEach((f) => {
    if (req.body[f] !== undefined) product[f] = req.body[f];
  });

  // Remove selected images: removeImages = ["public_id1", "public_id2"]
  if (req.body.removeImages) {
    const toRemove = [].concat(req.body.removeImages);
    await Promise.all(toRemove.map((id) => deleteFromCloudinary(id)));
    product.images = product.images.filter((img) => !toRemove.includes(img.public_id));
  }

  if (req.files?.length) {
    const newImages = await Promise.all(req.files.map((f) => uploadToCloudinary(f.buffer)));
    product.images.push(...newImages);
  }

  await product.save();
  res.json(product);
};

// DELETE /api/products/:id  (admin)
export const deleteProduct = async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) return res.status(404).json({ message: "Product not found" });

  await Promise.all(product.images.map((img) => deleteFromCloudinary(img.public_id)));
  await product.deleteOne();
  res.json({ message: "Product deleted" });
};

// GET /api/products/admin/list?search=&category=<id>&stock=low|out&page=1&limit=20   (admin)
// Like getProducts, but also shows hidden products
export const getAdminProducts = async (req, res) => {
  const { search, category, stock } = req.query;
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(100, Number(req.query.limit) || 20);

  const filter = {};
  if (search) filter.name = { $regex: String(search).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), $options: "i" };
  if (category && /^[0-9a-fA-F]{24}$/.test(category)) filter.category = category;
  if (stock === "low") filter.stock = { $gt: 0, $lte: 5 };
  if (stock === "out") filter.stock = 0;

  const total = await Product.countDocuments(filter);
  const products = await Product.find(filter)
    .populate("category", "name slug")
    .sort({ createdAt: -1 })
    .skip((page - 1) * limit)
    .limit(limit);

  res.json({ products, page, pages: Math.ceil(total / limit), total });
};