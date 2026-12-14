// DELETES ALL DATA in your database (orders, products, categories, customers, payments...).
// A full backup is saved to a JSON file first.
//
//   node resetDB.js --yes          → delete everything, but KEEP admin accounts (so you can still log in)
//   node resetDB.js --yes --all    → delete everything INCLUDING admin accounts
//
// Without --yes it only shows what would be deleted.
import "dotenv/config";
import fs from "fs";
import mongoose from "mongoose";

const confirmed = process.argv.includes("--yes");
const deleteAdmins = process.argv.includes("--all");

if (!process.env.MONGO_URI) {
  console.log("❌ MONGO_URI missing. Run this inside the backend folder (where .env is).");
  process.exit(1);
}
await mongoose.connect(process.env.MONGO_URI);
const db = mongoose.connection.db;
console.log(`✅ Connected to database "${db.databaseName}"`);

const collections = (await db.listCollections().toArray())
  .map((c) => c.name)
  .filter((n) => !n.startsWith("system."));

if (collections.length === 0) {
  console.log("Database is already empty.");
  await mongoose.disconnect();
  process.exit(0);
}

// Show what is in the database
console.log("\nData found:");
for (const name of collections) {
  console.log(`  ${name.padEnd(20)} ${await db.collection(name).countDocuments()} records`);
}

if (!confirmed) {
  console.log("\n⚠️  Nothing deleted. To really delete, run:  node resetDB.js --yes");
  await mongoose.disconnect();
  process.exit(0);
}

// 1) Backup everything
const backup = {};
for (const name of collections) backup[name] = await db.collection(name).find().toArray();
const file = `backup-full-${new Date().toISOString().slice(0, 19).replace(/[:T]/g, "-")}.json`;
fs.writeFileSync(file, JSON.stringify(backup, null, 2));
console.log(`\n💾 Full backup saved to backend/${file}`);

// 2) Delete
for (const name of collections) {
  const filter = name === "users" && !deleteAdmins ? { role: { $ne: "admin" } } : {};
  const { deletedCount } = await db.collection(name).deleteMany(filter);
  console.log(`🗑️  ${name.padEnd(20)} deleted ${deletedCount}`);
}

// 3) Remove the old "sku" index that blocks adding products
const productIndexes = collections.includes("products") ? await db.collection("products").indexes() : [];
if (productIndexes.some((ix) => ix.name === "sku_1")) {
  await db.collection("products").dropIndex("sku_1");
  console.log("🧹 Removed old 'sku' index from products");
}

const admins = deleteAdmins ? 0 : await db.collection("users").countDocuments({ role: "admin" }).catch(() => 0);
console.log(`\n✅ Database is fresh. ${admins ? `${admins} admin account(s) kept.` : "No accounts left."}`);
if (!admins) console.log("   Create an admin again: node createAdmin.js <email> <password>");
console.log("   Add test products:      node seed.js");
await mongoose.disconnect();