import "dotenv/config";
import mongoose from "mongoose";
import User from "./models/User.js";

const [email, password, name = "Admin"] = process.argv.slice(2);

if (!email || !password) {
  console.log("Usage: node createAdmin.js <email> <password> [name]");
  process.exit(1);
}
if (password.length < 6) {
  console.log("❌ Password must be at least 6 characters");
  process.exit(1);
}

await mongoose.connect(process.env.MONGO_URI);

let user = await User.findOne({ email: email.toLowerCase() });
if (user) {
  // Account already exists → make it admin and set the new password
  user.role = "admin";
  user.password = password;
} else {
  user = new User({ name, email, password, role: "admin" });
}
await user.save();

console.log(`✅ Admin account ready: ${user.email}`);
await mongoose.disconnect();