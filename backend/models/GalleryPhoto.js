const mongoose = require("mongoose");

const galleryPhotoSchema = new mongoose.Schema({
  image: { type: String, required: true, select: false },
  thumbnail: { type: String, required: true, select: false },
  caption: { type: String, default: "", trim: true, maxlength: 200 },
  order: { type: Number, default: 1, min: 0, max: 999999 },
  positionX: { type: Number, default: 50, min: 0, max: 100 },
  positionY: { type: Number, default: 50, min: 0, max: 100 },
}, { timestamps: true });

galleryPhotoSchema.index({ order: 1, _id: 1 });

module.exports = mongoose.model("GalleryPhoto", galleryPhotoSchema);
