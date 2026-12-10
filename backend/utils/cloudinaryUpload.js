import cloudinary from "../config/cloudinary.js";

// Upload an image buffer (from multer) to Cloudinary
export const uploadToCloudinary = (buffer, folder = "decornest/products") =>
  new Promise((resolve, reject) => {
    cloudinary.uploader
      .upload_stream({ folder }, (err, result) => {
        if (err) return reject(err);
        resolve({ url: result.secure_url, public_id: result.public_id });
      })
      .end(buffer);
  });

export const deleteFromCloudinary = (public_id) => cloudinary.uploader.destroy(public_id);