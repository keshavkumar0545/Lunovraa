import Cart from "../models/Cart.js";
import Product from "../models/Product.js";

const getPopulatedCart = async (userId) => {
  let cart = await Cart.findOne({ user: userId }).populate("items.product", "name price oldPrice images stock slug");
  if (!cart) cart = await Cart.create({ user: userId, items: [] });
  return cart;
};

// GET /api/cart
export const getCart = async (req, res) => {
  res.json(await getPopulatedCart(req.user._id));
};

// POST /api/cart   { productId, qty }
export const addToCart = async (req, res) => {
  const productId = String(req.body.productId || "");
  const qty = Math.floor(Number(req.body.qty ?? 1));
  if (!(qty >= 1 && qty <= 20)) return res.status(400).json({ message: "Invalid quantity" });
  const product = await Product.findById(productId).catch(() => null);
  if (!product || product.isActive === false) return res.status(404).json({ message: "Product not found" });
  if (product.stock < qty) return res.status(400).json({ message: "Not enough stock" });

  let cart = await Cart.findOne({ user: req.user._id });
  if (!cart) cart = new Cart({ user: req.user._id, items: [] });

  const item = cart.items.find((i) => i.product.toString() === productId);
  if (item) item.qty = Math.min(20, item.qty + qty);
  else cart.items.push({ product: productId, qty });

  await cart.save();
  res.json(await getPopulatedCart(req.user._id));
};

// PUT /api/cart/:productId   { qty }
export const updateCartItem = async (req, res) => {
  const cart = await Cart.findOne({ user: req.user._id });
  const item = cart?.items.find((i) => i.product.toString() === req.params.productId);
  if (!item) return res.status(404).json({ message: "Item not in cart" });

  const qty = Math.floor(Number(req.body.qty));
  if (!(qty >= 1 && qty <= 20)) return res.status(400).json({ message: "Invalid quantity" });
  item.qty = qty;
  await cart.save();
  res.json(await getPopulatedCart(req.user._id));
};

// DELETE /api/cart/:productId
export const removeFromCart = async (req, res) => {
  await Cart.updateOne({ user: req.user._id }, { $pull: { items: { product: req.params.productId } } });
  res.json(await getPopulatedCart(req.user._id));
};

// DELETE /api/cart
export const clearCart = async (req, res) => {
  await Cart.updateOne({ user: req.user._id }, { items: [] });
  res.json({ message: "Cart cleared" });
};