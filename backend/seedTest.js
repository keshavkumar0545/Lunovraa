// LUNOVRA Catalog Seeder (replaces test data with all 155 products & images from LUNOVRA_Master_Catalog.pdf).
// Run from your backend folder (alongside catalogData.js & pdfImageExtractor.js):
//   node seedTest.js                 -> extracts PDF images, uploads to Cloudinary, backs up & replaces products + categories
//   node seedTest.js --extract-only  -> saves all 155 extracted product images to ./extracted-images (no DB/Cloudinary needed)
//   node seedTest.js --fresh-upload  -> ignores cached Cloudinary URLs and re-uploads all images
//   node seedTest.js --remove        -> deletes seeded catalog/test products (leaves users & orders untouched)
//
// Optional flags / env:
//   --pdf "C:\path\to\LUNOVRA_Master_Catalog.pdf"  (or set CATALOG_PDF_PATH in .env)

import fs from "fs";
import path from "path";
import { CATALOG_ITEMS } from "./catalogData.js";
import { extractPdfImagesByPage } from "./pdfImageExtractor.js";

const DEFAULT_PDF_CANDIDATES = [
  process.env.CATALOG_PDF_PATH,
  path.resolve("LUNOVRA_Master_Catalog.pdf"),
  "c:\\Users\\DELL\\Downloads\\LUNOVRA_Master_Catalog.pdf",
].filter(Boolean);

function getArgValue(flag) {
  const idx = process.argv.indexOf(flag);
  return idx !== -1 && process.argv[idx + 1] ? process.argv[idx + 1] : null;
}

function resolvePdfPath() {
  const fromArg = getArgValue("--pdf");
  const candidates = fromArg ? [path.resolve(fromArg)] : DEFAULT_PDF_CANDIDATES;
  const found = candidates.find((p) => fs.existsSync(p));
  if (!found) {
    console.log("❌ Catalog PDF not found. Checked:\n   " + candidates.join("\n   "));
    console.log('   Pass --pdf "C:\\path\\to\\LUNOVRA_Master_Catalog.pdf" or set CATALOG_PDF_PATH in .env.');
    process.exit(1);
  }
  return found;
}

const makeSlug = (t) =>
  t
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");

const extractOnly = process.argv.includes("--extract-only");
const freshUpload = process.argv.includes("--fresh-upload");
const removeOnly = process.argv.includes("--remove");

// --- Mode 1: Extract images locally without DB or Cloudinary ---
if (extractOnly) {
  const pdfPath = resolvePdfPath();
  console.log(`📄 Reading PDF: ${pdfPath}`);
  const { totalPages, imagesByPage } = extractPdfImagesByPage(
    pdfPath,
    Array.from(new Set(CATALOG_ITEMS.map((item) => item.imagePage)))
  );
  const outDir = path.resolve("extracted-images");
  fs.mkdirSync(outDir, { recursive: true });

  for (const item of CATALOG_ITEMS) {
    const imgs = imagesByPage.get(item.imagePage);
    imgs.forEach((img, idx) => {
      const suffix = imgs.length > 1 ? `-${idx + 1}` : "";
      const filename = `${item.sku}${suffix}.${img.ext}`;
      fs.writeFileSync(path.join(outDir, filename), img.buffer);
    });
  }
  console.log(`✅ Extracted ${CATALOG_ITEMS.length} product image(s) from ${totalPages} PDF pages into: ${outDir}`);
  process.exit(0);
}

// --- Load backend dependencies dynamically for Cloudinary + MongoDB ---
await import("dotenv/config");
const mongoose = (await import("mongoose")).default;
const { v2: cloudinary } = await import("cloudinary");
const Category = (await import("./models/Category.js")).default;
const Product = (await import("./models/Product.js")).default;

const mongoUri = process.env.MONGO_URI || process.env.MONGODB_URI;
if (!mongoUri) {
  console.log("❌ MONGO_URI missing. Run this inside the backend folder (where .env is).");
  process.exit(1);
}

// --- Mode 2: Remove seeded products only ---
if (removeOnly) {
  await mongoose.connect(mongoUri);
  console.log("✅ Connected to MongoDB");
  const catalogSlugs = CATALOG_ITEMS.map((p) => p.slug);
  const { deletedCount } = await Product.deleteMany({
    $or: [{ slug: { $in: catalogSlugs } }, { slug: /^test-/ }],
  });
  console.log(`🗑️  Removed ${deletedCount} seeded products`);
  await mongoose.disconnect();
  process.exit(0);
}

// --- Configure & verify Cloudinary BEFORE modifying MongoDB ---
if (!process.env.CLOUDINARY_URL) {
  const cloud_name = process.env.CLOUDINARY_CLOUD_NAME || process.env.CLOUDINARY_NAME || process.env.CLOUD_NAME;
  const api_key = process.env.CLOUDINARY_API_KEY || process.env.CLOUDINARY_KEY;
  const api_secret = process.env.CLOUDINARY_API_SECRET || process.env.CLOUDINARY_SECRET;

  if (!cloud_name || !api_key || !api_secret) {
    console.log(
      "❌ Cloudinary credentials missing in .env.\n" +
        "   Expected CLOUDINARY_URL or CLOUDINARY_CLOUD_NAME + CLOUDINARY_API_KEY + CLOUDINARY_API_SECRET."
    );
    process.exit(1);
  }
  cloudinary.config({ cloud_name, api_key, api_secret });
}

// 1) Extract PDF images first (fail safely before touching existing DB data)
const pdfPath = resolvePdfPath();
console.log(`📄 Extracting ${CATALOG_ITEMS.length} product images from: ${pdfPath}`);
const { imagesByPage } = extractPdfImagesByPage(
  pdfPath,
  Array.from(new Set(CATALOG_ITEMS.map((item) => item.imagePage)))
);
console.log(`🖼️  Extracted images for all ${imagesByPage.size} product pages`);

// 2) Upload images to Cloudinary (with local resume cache & retries)
const CACHE_FILE = path.resolve("cloudinary-catalog-cache.json");
let uploadCache = {};
if (!freshUpload && fs.existsSync(CACHE_FILE)) {
  try {
    uploadCache = JSON.parse(fs.readFileSync(CACHE_FILE, "utf8"));
  } catch {
    uploadCache = {};
  }
}

function uploadBufferToCloudinary(buffer, publicId, mime, attempts = 3) {
  const dataUri = `data:${mime};base64,${buffer.toString("base64")}`;
  return new Promise((resolve, reject) => {
    const attemptUpload = (remaining) => {
      cloudinary.uploader.upload(
        dataUri,
        {
          public_id: publicId,
          folder: "lunovra/catalog",
          overwrite: true,
          resource_type: "image",
        },
        (err, result) => {
          if (!err && result?.secure_url) {
            return resolve({ url: result.secure_url, public_id: result.public_id });
          }
          if (remaining > 1) {
            return setTimeout(() => attemptUpload(remaining - 1), 1000);
          }
          reject(err || new Error(`Upload failed for ${publicId}`));
        }
      );
    };
    attemptUpload(attempts);
  });
}

const CONCURRENCY = 4;
const uploadedImagesBySku = new Map();
let nextIndex = 0;
let completedUploads = 0;

async function uploadWorker() {
  while (nextIndex < CATALOG_ITEMS.length) {
    const item = CATALOG_ITEMS[nextIndex++];
    if (uploadCache[item.sku]?.length) {
      uploadedImagesBySku.set(item.sku, uploadCache[item.sku]);
      completedUploads++;
      continue;
    }

    const pageImgs = imagesByPage.get(item.imagePage);
    const uploaded = [];
    for (let idx = 0; idx < pageImgs.length; idx++) {
      const img = pageImgs[idx];
      const publicId = pageImgs.length > 1 ? `${item.sku}-${idx + 1}` : item.sku;
      const res = await uploadBufferToCloudinary(img.buffer, publicId, img.mime);
      uploaded.push(res);
    }

    uploadedImagesBySku.set(item.sku, uploaded);
    uploadCache[item.sku] = uploaded;
    completedUploads++;

    if (completedUploads % 10 === 0 || completedUploads === CATALOG_ITEMS.length) {
      fs.writeFileSync(CACHE_FILE, JSON.stringify(uploadCache, null, 2));
      console.log(`☁️  Cloudinary progress: ${completedUploads}/${CATALOG_ITEMS.length}`);
    }
  }
}

await Promise.all(Array.from({ length: CONCURRENCY }, () => uploadWorker()));
fs.writeFileSync(CACHE_FILE, JSON.stringify(uploadCache, null, 2));
console.log("✅ All catalog images ready on Cloudinary");

// 3) Connect to MongoDB, back up old products & categories, delete existing data, insert catalog
await mongoose.connect(mongoUri);
console.log("✅ Connected to MongoDB");

// Your database may have an old "sku" index from an earlier version of the shop.
// The current Product model has no sku, so that index blocks every new product. Remove it.
const indexes = await Product.collection.indexes();
if (indexes.some((ix) => ix.name === "sku_1")) {
  await Product.collection.dropIndex("sku_1");
  console.log("🧹 Removed old 'sku' index from products");
}

// Back up and delete existing products & categories (users and orders are never touched)
const oldProducts = await Product.collection.find().toArray();
const oldCategories = await Category.collection.find().toArray();
if (oldProducts.length || oldCategories.length) {
  const file = `backup-${new Date().toISOString().slice(0, 19).replace(/[:T]/g, "-")}.json`;
  fs.writeFileSync(file, JSON.stringify({ products: oldProducts, categories: oldCategories }, null, 2));
  console.log(`💾 Backup of old data saved to ${path.resolve(file)}`);
}

const delP = await Product.collection.deleteMany({});
const delC = await Category.collection.deleteMany({});
console.log(`🗑️  Deleted ${delP.deletedCount} old products and ${delC.deletedCount} old categories`);

// Upsert categories and insert all 155 products
const categoryMap = new Map();
let inserted = 0;

for (const item of CATALOG_ITEMS) {
  const catSlug = makeSlug(item.category);
  let cat = categoryMap.get(catSlug);
  if (!cat) {
    cat = (await Category.findOne({ slug: catSlug })) || (await Category.create({ name: item.category, slug: catSlug }));
    categoryMap.set(catSlug, cat);
  }

  await Product.updateOne(
    { slug: item.slug },
    {
      $set: {
        name: item.name,
        slug: item.slug,
        description: item.description,
        price: item.price,
        oldPrice: item.oldPrice || undefined,
        stock: item.stock,
        category: cat._id,
        material: item.material,
        dimensions: item.dimensions,
        color: item.color,
        isFeatured: item.isFeatured,
        isActive: true,
        rating: Number((4.5 + (inserted % 5) / 10).toFixed(1)),
        images: uploadedImagesBySku.get(item.sku),
      },
    },
    { upsert: true }
  );

  inserted++;
  if (inserted % 25 === 0 || inserted === CATALOG_ITEMS.length) {
    console.log(`📦 Seeded ${inserted}/${CATALOG_ITEMS.length} products`);
  }
}

console.log(`✅ Done! Seeded ${categoryMap.size} categories and ${inserted} products from LUNOVRA_Master_Catalog.pdf.`);
console.log("   To remove them later: node seedTest.js --remove");
await mongoose.disconnect();