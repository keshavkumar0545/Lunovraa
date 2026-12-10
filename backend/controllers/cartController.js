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
  const { productId, qty = 1 } = req.body;
  const product = await Product.findById(productId);
  if (!product) return res.status(404).json({ message: "Product not found" });
  if (product.stock < qty) return res.status(400).json({ message: "Not enough stock" });

  let cart = await Cart.findOne({ user: req.user._id });
  if (!cart) cart = new Cart({ user: req.user._id, items: [] });

  const item = cart.items.find((i) => i.product.toString() === productId);
  if (item) item.qty += Number(qty);
  else cart.items.push({ product: productId, qty });

  await cart.save();
  res.json(await getPopulatedCart(req.user._id));
};

// PUT /api/cart/:productId   { qty }
export const updateCartItem = async (req, res) => {
  const cart = await Cart.findOne({ user: req.user._id });
  const item = cart?.items.find((i) => i.product.toString() === req.params.productId);
  if (!item) return res.status(404).json({ message: "Item not in cart" });

  item.qty = Math.max(1, Number(req.body.qty));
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