import Settings from "../models/Settings.js";

// Fields the admin may change (everything except key and timestamps)
const EDITABLE = Object.keys(Settings.schema.paths).filter((p) => !["_id", "__v", "key", "createdAt", "updatedAt"].includes(p));

const clean = (doc) => {
  const { _id, __v, key, createdAt, ...rest } = doc;
  return rest;
};

// GET /api/settings  (public: the website reads it)
export const getSettings = async (req, res) => {
  const doc = await Settings.findOne({ key: "store" }).lean();
  // Nothing saved yet: send the defaults
  res.json(clean(doc || new Settings().toObject()));
};

// PUT /api/settings  (admin)
export const updateSettings = async (req, res) => {
  const changes = {};
  for (const field of EDITABLE) {
    if (!(field in req.body)) continue;
    let value = req.body[field];
    if (field === "paymentMethods") {
      if (!Array.isArray(value)) return res.status(400).json({ message: "paymentMethods must be a list" });
      value = value.map((v) => String(v).trim()).filter(Boolean).slice(0, 12);
    } else if (field === "returnDays") {
      value = Number(value);
      if (!Number.isInteger(value) || value < 0 || value > 60) return res.status(400).json({ message: "Return days must be a whole number from 0 to 60" });
    } else {
      value = String(value ?? "").trim().slice(0, 500);
    }
    changes[field] = value;
  }
  if (changes.email !== undefined && changes.email && !/^\S+@\S+\.\S+$/.test(changes.email)) {
    return res.status(400).json({ message: "Please enter a valid email" });
  }
  if (changes.instagram !== undefined) {
    // Accept "@name" or a full instagram.com link; store just the name
    changes.instagram = changes.instagram.replace(/^@/, "").replace(/^https?:\/\/(www\.)?instagram\.com\//, "").replace(/\/$/, "");
  }

  const doc = await Settings.findOneAndUpdate({ key: "store" }, { $set: changes }, { new: true, upsert: true, setDefaultsOnInsert: true, runValidators: true }).lean();
  res.json(clean(doc));
};
