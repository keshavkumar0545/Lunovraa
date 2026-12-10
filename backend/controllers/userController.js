import User from "../models/User.js";
import Order from "../models/Order.js";
import Cart from "../models/Cart.js";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_RE = /^[6-9]\d{9}$/;
const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// GET /api/users?search=&role=user|admin   (admin)
// Every registered user with their order count and money spent
export const getUsers = async (req, res) => {
  const search = String(req.query.search || "").trim();
  const filter = {};
  if (["user", "admin"].includes(req.query.role)) filter.role = req.query.role;
  if (search) {
    const re = new RegExp(escapeRegex(search), "i");
    filter.$or = [{ name: re }, { email: re }, { phone: re }];
  }

  const users = await User.find(filter).select("-password").sort({ createdAt: -1 }).lean();

  const stats = await Order.aggregate([
    { $match: { user: { $in: users.map((u) => u._id) } } },
    {
      $group: {
        _id: "$user",
        orderCount: { $sum: 1 },
        totalSpent: { $sum: { $cond: [{ $eq: ["$paymentStatus", "Paid"] }, "$totalPrice", 0] } },
        lastOrderAt: { $max: "$createdAt" },
      },
    },
  ]);
  const byUser = new Map(stats.map((s) => [s._id.toString(), s]));

  res.json(
    users.map((u) => {
      const s = byUser.get(u._id.toString());
      return { ...u, orderCount: s?.orderCount || 0, totalSpent: s?.totalSpent || 0, lastOrderAt: s?.lastOrderAt || null };
    })
  );
};

// GET /api/users/:id   (admin)   user + all their orders
export const getUser = async (req, res) => {
  const user = await User.findById(req.params.id).select("-password");
  if (!user) return res.status(404).json({ message: "User not found" });
  const orders = await Order.find({ user: user._id }).sort({ createdAt: -1 });
  res.json({ user, orders });
};

// PUT /api/users/:id   (admin)   { name?, email?, phone?, role? }
export const updateUser = async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) return res.status(404).json({ message: "User not found" });
  const { name, email, phone, role } = req.body;

  if (name !== undefined) {
    if (String(name).trim().length < 2) return res.status(400).json({ message: "Name is too short" });
    user.name = String(name).trim();
  }

  if (email !== undefined) {
    const clean = String(email).trim().toLowerCase();
    if (!EMAIL_RE.test(clean)) return res.status(400).json({ message: "Invalid email address" });
    if (await User.exists({ email: clean, _id: { $ne: user._id } })) {
      return res.status(400).json({ message: "Another account already uses this email" });
    }
    user.email = clean;
  }

  if (phone !== undefined) {
    const clean = String(phone).trim();
    if (clean && !PHONE_RE.test(clean)) return res.status(400).json({ message: "Invalid mobile number" });
    if (clean && (await User.exists({ phone: clean, _id: { $ne: user._id } }))) {
      return res.status(400).json({ message: "Another account already uses this mobile number" });
    }
    user.phone = clean || undefined;
  }

  if (role !== undefined) {
    if (!["user", "admin"].includes(role)) return res.status(400).json({ message: "Invalid role" });
    if (user._id.equals(req.user._id) && role !== "admin") {
      return res.status(400).json({ message: "You can't remove your own admin access" });
    }
    user.role = role;
  }

  await user.save();
  const { password, ...safe } = user.toObject();
  res.json(safe);
};

// DELETE /api/users/:id   (admin)
// Removes the account and its cart. Their old orders stay for your records.
export const deleteUser = async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) return res.status(404).json({ message: "User not found" });
  if (user._id.equals(req.user._id)) return res.status(400).json({ message: "You can't delete your own account" });

  await Cart.deleteOne({ user: user._id });
  await user.deleteOne();
  res.json({ message: `${user.name} deleted` });
};