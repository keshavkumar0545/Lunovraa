import jwt from "jsonwebtoken";
import User from "../models/User.js";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_RE = /^[6-9]\d{9}$/; // Indian 10-digit mobile number

const createToken = (id) =>
  jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || "7d" });

const userResponse = (user) => ({
  _id: user._id,
  name: user.name,
  email: user.email,
  phone: user.phone,
  role: user.role,
  token: createToken(user._id),
});

// POST /api/auth/register
export const register = async (req, res) => {
  const name = String(req.body.name || "").trim().slice(0, 80);
  const email = String(req.body.email || "").trim().toLowerCase();
  const phone = String(req.body.phone || "").trim();
  const password = String(req.body.password || "");

  // Check every field before saving
  const errors = {};
  if (name.length < 2) errors.name = "Please enter your full name";
  if (!EMAIL_RE.test(email)) errors.email = "Please enter a valid email address";
  if (!PHONE_RE.test(phone)) errors.phone = "Please enter a valid 10-digit mobile number";
  if (password.length < 6) errors.password = "Password must be at least 6 characters";
  else if (!/[A-Za-z]/.test(password) || !/\d/.test(password))
    errors.password = "Password must contain letters and numbers";

  if (Object.keys(errors).length) {
    return res.status(400).json({ message: Object.values(errors)[0], errors });
  }

  if (await User.findOne({ email })) {
    return res.status(400).json({ message: "This email is already registered", errors: { email: "Already registered" } });
  }
  if (await User.findOne({ phone })) {
    return res.status(400).json({ message: "This mobile number is already registered", errors: { phone: "Already registered" } });
  }

  const user = await User.create({ name, email, phone, password });
  res.status(201).json(userResponse(user));
};

// POST /api/auth/login
export const login = async (req, res) => {
  const email = String(req.body.email || "").trim().toLowerCase();
  const password = typeof req.body.password === "string" ? req.body.password : "";
  if (!email || !password) {
    return res.status(400).json({ message: "Email and password are required" });
  }
  const user = await User.findOne({ email });
  if (!user || !(await user.matchPassword(password))) {
    return res.status(401).json({ message: "Invalid email or password" });
  }
  res.json(userResponse(user));
};

// GET /api/auth/me
export const getMe = async (req, res) => {
  res.json(req.user);
};

// PUT /api/auth/me
export const updateMe = async (req, res) => {
  const user = await User.findById(req.user._id);
  const { name, phone, password, addresses } = req.body;
  if (name) user.name = String(name).trim().slice(0, 80);
  if (phone) {
    if (!PHONE_RE.test(phone)) return res.status(400).json({ message: "Invalid mobile number" });
    user.phone = phone;
  }
  if (addresses) {
    if (!Array.isArray(addresses) || addresses.length > 10) return res.status(400).json({ message: "Invalid addresses" });
    user.addresses = addresses;
  }
  if (password) {
    // Someone using a stolen login can't lock the owner out without knowing the current password
    if (!req.body.currentPassword || !(await user.matchPassword(String(req.body.currentPassword)))) {
      return res.status(400).json({ message: "Current password is wrong" });
    }
    const pw = String(password);
    if (pw.length < 6 || !/[A-Za-z]/.test(pw) || !/\d/.test(pw)) {
      return res.status(400).json({ message: "Password must be at least 6 characters with letters and numbers" });
    }
    user.password = pw;
  }
  await user.save();
  res.json(userResponse(user));
};