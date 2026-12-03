const express = require("express");
const { protect } = require("../middleware/authMiddleware");
const { getPhotos, createPhoto, updatePhoto, deletePhoto, getImage, validatePhotoId } = require("../controllers/galleryController");
const router = express.Router();

router.param("id", validatePhotoId);
router.get("/", getPhotos);
// Parse uploads only after admin authentication, independently of other API limits.
router.post("/", protect, express.json({ limit: "1mb" }), createPhoto);
router.get("/:id/image", getImage);
router.put("/:id", protect, express.json({ limit: "4kb" }), updatePhoto);
router.delete("/:id", protect, deletePhoto);
router.use((error, req, res, next) => {
  if (error.type === "entity.too.large" || error.type === "entity.parse.failed") {
    return res.status(400).json({ success: false, message: error.type === "entity.too.large" ? "Photo upload is too large. Choose a smaller image." : "Invalid photo data." });
  }
  next(error);
});

module.exports = router;
