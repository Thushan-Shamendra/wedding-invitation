const mongoose = require("mongoose");
const GalleryPhoto = require("../models/GalleryPhoto");
const { isValidInvitationImage } = require("../utils/invitationImage");

function metadata(body) {
  const values = {};
  if (body.caption !== undefined) {
    if (typeof body.caption !== "string" || body.caption.length > 200) {
      throw new Error("Caption must be text of 200 characters or less.");
    }
    values.caption = body.caption.trim();
  }
  for (const [field, max] of [["order", 999999], ["positionX", 100], ["positionY", 100]]) {
    if (body[field] === undefined) continue;
    if (typeof body[field] !== "number" || !Number.isFinite(body[field]) || body[field] < 0 || body[field] > max || (field === "order" && !Number.isInteger(body[field]))) {
      throw new Error(`${field === "order" ? "Display order" : "Photo position"} must be ${field === "order" ? "a whole number" : "a number"} between 0 and ${max}.`);
    }
    values[field] = body[field];
  }
  return values;
}

const publicPhoto = (photo) => {
  const { image, thumbnail, ...details } = photo.toObject();
  return details;
};

const getPhotos = async (req, res) => {
  try {
    const photos = await GalleryPhoto.find().sort({ order: 1, _id: 1 });
    res.json({ success: true, data: photos.map(publicPhoto) });
  } catch {
    res.status(500).json({ success: false, message: "Could not load gallery photos." });
  }
};

const PHOTO_LIMIT = 20;
// Serialize the count and insert when uploads overlap on this server.
let pendingUpload = Promise.resolve();

const createPhoto = async (req, res) => {
  let values;
  try {
    values = metadata(req.body);
    if (!req.body.image || !isValidInvitationImage(req.body.image)) throw new Error("Photo must be a JPEG of 512 KB or less.");
    if (!req.body.thumbnail || !isValidInvitationImage(req.body.thumbnail) || Buffer.from(req.body.thumbnail.split(",")[1], "base64").length > 48 * 1024) {
      throw new Error("Photo preview must be a JPEG of 48 KB or less.");
    }
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message });
  }
  try {
    const upload = pendingUpload.then(async () => {
      if (await GalleryPhoto.countDocuments() >= PHOTO_LIMIT) return null;
      return GalleryPhoto.create({ ...values, image: req.body.image, thumbnail: req.body.thumbnail });
    });
    pendingUpload = upload.then(() => {}, () => {});
    const photo = await upload;
    if (!photo) return res.status(409).json({ success: false, message: "Gallery full. Remove a photo before adding another." });
    res.status(201).json({ success: true, data: publicPhoto(photo) });
  } catch {
    res.status(500).json({ success: false, message: "Could not upload this photo. Please try again." });
  }
};

const updatePhoto = async (req, res) => {
  let values;
  try { values = metadata(req.body); }
  catch (error) { return res.status(400).json({ success: false, message: error.message }); }
  try {
    const photo = await GalleryPhoto.findByIdAndUpdate(req.params.id, { $set: values }, { new: true, runValidators: true });
    if (!photo) return res.status(404).json({ success: false, message: "Photo not found." });
    res.json({ success: true, data: publicPhoto(photo) });
  } catch {
    res.status(500).json({ success: false, message: "Could not save photo details." });
  }
};

const deletePhoto = async (req, res) => {
  try {
    const photo = await GalleryPhoto.findByIdAndDelete(req.params.id);
    if (!photo) return res.status(404).json({ success: false, message: "Photo not found." });
    res.json({ success: true, message: "Photo removed." });
  } catch {
    res.status(500).json({ success: false, message: "Could not remove this photo." });
  }
};

const getImage = async (req, res) => {
  try {
    const field = req.query.size === "thumbnail" ? "thumbnail" : "image";
    const photo = await GalleryPhoto.findById(req.params.id).select(`+${field}`);
    if (!photo) return res.status(404).json({ success: false, message: "Photo not found." });
    res.set("Cache-Control", "public, max-age=3600");
    res.set("X-Content-Type-Options", "nosniff");
    res.type("image/jpeg").send(Buffer.from(photo[field].split(",")[1], "base64"));
  } catch {
    res.status(500).json({ success: false, message: "Could not load this photo." });
  }
};

const validatePhotoId = (req, res, next, id) => {
  if (!mongoose.isObjectIdOrHexString(id)) return res.status(400).json({ success: false, message: "Invalid photo ID." });
  next();
};

module.exports = { getPhotos, createPhoto, updatePhoto, deletePhoto, getImage, validatePhotoId };
