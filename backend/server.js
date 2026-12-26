import "dotenv/config"; // must be the first import
import express from "express";
import cors from "cors";
import connectDB from "./config/db.js";
import authRoutes from "./routes/authRoutes.js";
import categoryRoutes from "./routes/categoryRoutes.js";
import productRoutes from "./routes/productRoutes.js";
import cartRoutes from "./routes/cartRoutes.js";
import orderRoutes from "./routes/orderRoutes.js";
import paymentRoutes from "./routes/paymentRoutes.js";
import userRoutes from "./routes/userRoutes.js";
import settingsRoutes from "./routes/settingsRoutes.js";
import { notFound, errorHandler } from "./middleware/error.js";

const app = express();
app.disable("x-powered-by"); // don't tell visitors which server software we use
app.set("trust proxy", 1); // Render sits in front of us: use the visitor's real IP (needed for the login limit)
app.use((req, res, next) => {
  res.set({ "X-Content-Type-Options": "nosniff", "X-Frame-Options": "DENY", "Referrer-Policy": "no-referrer" });
  next();
});

// Websites allowed to call this API: the shop, the admin panel, and local development
const allowedOrigins = [
  process.env.CLIENT_URL,
  process.env.ADMIN_URL,
  "http://localhost:3000",
  "http://localhost:3001",
  "https://lunovraa-n8d4.vercel.app",
].filter(Boolean);

app.use(cors({ origin: allowedOrigins, credentials: true }));
// Razorpay webhook needs the raw body to check its signature, so it must come before express.json()
app.use("/api/payments/razorpay/webhook", express.raw({ type: "application/json" }));
app.use(express.json({ limit: "200kb" }));

app.get("/", (req, res) => res.json({ message: "DecorNest API is running 🚀" }));

app.use("/api/auth", authRoutes);
app.use("/api/categories", categoryRoutes);
app.use("/api/products", productRoutes);
app.use("/api/cart", cartRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/payments", paymentRoutes);
app.use("/api/users", userRoutes);
app.use("/api/settings", settingsRoutes);

app.use(notFound);
app.use(errorHandler);

const PORT = process.env.PORT || 5000;
if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
  console.warn("⚠️  JWT_SECRET is missing or short. Use a long random value (64+ characters) in the server settings.");
}

connectDB().then(() => {
  app.listen(PORT, () => console.log(`🚀 Server running on http://localhost:${PORT}`));
});