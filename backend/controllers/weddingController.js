const Wedding = require("../models/Wedding");
const { isValidInvitationImage } = require("../utils/invitationImage");

const MAX_PORTRAIT_BYTES = 256 * 1024;

const isValidPortrait = (value) => {
  if (value === "") return true;
  if (typeof value !== "string" || value.length > 350_000) return false;

  const match = /^data:image\/jpeg;base64,([A-Za-z0-9+/]+={0,2})$/.exec(value);
  if (!match) return false;

  const image = Buffer.from(match[1], "base64");
  return (
    image.length >= 5 && image.length <= MAX_PORTRAIT_BYTES &&
    image.toString("base64") === match[1] &&
    image[0] === 0xff && image[1] === 0xd8 && image[2] === 0xff &&
    image.at(-2) === 0xff && image.at(-1) === 0xd9
  );
};

// Helper to validate latitude
const isValidLatitude = (lat) => {
  const num = Number(lat);
  return !isNaN(num) && num >= -90 && num <= 90;
};

// Helper to validate longitude
const isValidLongitude = (lng) => {
  const num = Number(lng);
  return !isNaN(num) && num >= -180 && num <= 180;
};

// Helper to validate URL
const isValidUrl = (urlStr) => {
  if (!urlStr || typeof urlStr !== "string") return true;
  const trimmed = urlStr.trim();
  if (!trimmed) return true;
  try {
    const url = new URL(trimmed);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
};

// Helper to validate Google Maps URL
const isValidGoogleMapsUrl = (urlStr) => {
  if (!urlStr || typeof urlStr !== "string") return true;
  const trimmed = urlStr.trim();
  if (!trimmed) return true;
  // Disallow dangerous pseudo-protocols
  if (/^(javascript|data|vbscript):/i.test(trimmed)) {
    return false;
  }
  try {
    const url = new URL(trimmed);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
};

// Helper to check if coordinate has a non-empty value
const hasCoordinateValue = (val) => {
  return val !== undefined && val !== null && String(val).trim() !== "";
};

// Helper to validate Music URL or path
const isValidMusicUrl = (urlStr) => {
  if (!urlStr || typeof urlStr !== "string") return true;
  const trimmed = urlStr.trim();
  if (!trimmed) return true;
  // Disallow javascript: or data: or other dangerous pseudo-protocols
  if (/^(javascript|data|vbscript):/i.test(trimmed)) {
    return false;
  }
  // Allow root-relative paths like /music/wedding-theme.wav or /music/song.mp3
  if (trimmed.startsWith("/")) {
    return true;
  }
  try {
    const url = new URL(trimmed);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
};

// Helper to validate CSS Hex Color
const isValidHexColor = (color) => {
  if (!color || typeof color !== "string") return false;
  return /^#([0-9A-Fa-f]{3}|[0-9A-Fa-f]{6})$/.test(color.trim());
};

const ALLOWED_THEME_STYLES = ["classic", "modern", "minimal", "luxury"];

const ALLOWED_HEADING_FONTS = [
  "Playfair Display",
  "Cormorant Garamond",
  "Libre Baskerville",
  "DM Serif Display",
];

const ALLOWED_BODY_FONTS = [
  "Inter",
  "Poppins",
  "Lato",
  "Montserrat",
  "Open Sans",
];

// @desc    Get wedding details (single document)
// @route   GET /api/wedding
// @access  Public
const getWeddingDetails = async (req, res) => {
  try {
    let wedding = await Wedding.findOne();

    // If no document exists yet, create one with default values
    if (!wedding) {
      wedding = await Wedding.create({
        weddingTitle: "Our Wedding",
        websiteStatus: "draft",
      });
    }

    res.json({
      success: true,
      data: wedding,
    });
  } catch (error) {
    console.error("Error retrieving wedding details:", error);
    res.status(500).json({
      success: false,
      message: "Server error retrieving wedding details",
    });
  }
};

// @desc    Update wedding details
// @route   PUT /api/wedding
// @access  Private (Admin only)
const updateWeddingDetails = async (req, res) => {
  try {
    const allowedFields = [
      "weddingTitle",
      "brideName",
      "brideDescription",
      "bridePhoto",
      "groomName",
      "groomDescription",
      "groomPhoto",
      "weddingDate",
      "startTime",
      "endTime",
      "dressCode",
      "contactBride",
      "contactGroom",
      "contactCoordinator",
      "invitationHeading",
      "personalGuestGreeting",
      "invitationMessage",
      "invitationImage",
      "footerMessage",
      "websiteStatus",
      // Ceremony fields
      "ceremonyVenueName",
      "ceremonyHallName",
      "ceremonyAddress",
      "ceremonyDate",
      "ceremonyTime",
      "ceremonyGoogleMapsUrl",
      "ceremonyLatitude",
      "ceremonyLongitude",
      "ceremonyDescription",
      // Reception fields
      "receptionEnabled",
      "receptionVenueName",
      "receptionHallName",
      "receptionAddress",
      "receptionDate",
      "receptionTime",
      "receptionGoogleMapsUrl",
      "receptionLatitude",
      "receptionLongitude",
      "receptionDescription",
      // Theme & Appearance fields
      "primaryColor",
      "secondaryColor",
      "backgroundColor",
      "textColor",
      "headingFont",
      "bodyFont",
      "themeStyle",
      // Background Music fields
      "musicEnabled",
      "backgroundMusicUrl",
      "musicTitle",
      // Website Settings fields
      "rsvpEnabled",
      "personalInvitationEnabled",
    ];

    for (const [field, role] of [["bridePhoto", "Bride"], ["groomPhoto", "Groom"]]) {
      if (req.body[field] !== undefined && !isValidPortrait(req.body[field])) {
        return res.status(400).json({
          success: false,
          message: `${role} photo must be a JPEG of 256 KB or less.`,
        });
      }
    }

    if (req.body.invitationImage !== undefined && !isValidInvitationImage(req.body.invitationImage)) {
      return res.status(400).json({
        success: false,
        message: "Invitation photo must be a JPEG of 512 KB or less, or empty to use the default photo.",
      });
    }

    // Core validation
    if (req.body.weddingTitle && req.body.weddingTitle.length > 120) {
      return res.status(400).json({
        success: false,
        message: "Wedding title cannot exceed 120 characters.",
      });
    }

    if (req.body.brideName && req.body.brideName.length > 100) {
      return res.status(400).json({
        success: false,
        message: "Bride name cannot exceed 100 characters.",
      });
    }

    if (req.body.groomName && req.body.groomName.length > 100) {
      return res.status(400).json({
        success: false,
        message: "Groom name cannot exceed 100 characters.",
      });
    }

    if (req.body.brideDescription && req.body.brideDescription.length > 2000) {
      return res.status(400).json({
        success: false,
        message: "Bride description cannot exceed 2000 characters.",
      });
    }

    if (req.body.groomDescription && req.body.groomDescription.length > 2000) {
      return res.status(400).json({
        success: false,
        message: "Groom description cannot exceed 2000 characters.",
      });
    }

    // Invitation message validation
    if (req.body.invitationHeading && req.body.invitationHeading.length > 150) {
      return res.status(400).json({
        success: false,
        message: "Invitation heading cannot exceed 150 characters.",
      });
    }

    if (
      req.body.personalGuestGreeting &&
      req.body.personalGuestGreeting.length > 200
    ) {
      return res.status(400).json({
        success: false,
        message: "Personal guest greeting cannot exceed 200 characters.",
      });
    }

    if (
      req.body.invitationMessage &&
      req.body.invitationMessage.length > 3000
    ) {
      return res.status(400).json({
        success: false,
        message: "Invitation message cannot exceed 3000 characters.",
      });
    }

    if (req.body.footerMessage && req.body.footerMessage.length > 500) {
      return res.status(400).json({
        success: false,
        message: "Footer message cannot exceed 500 characters.",
      });
    }

    // Website Settings validation
    if (
      req.body.websiteStatus !== undefined &&
      req.body.websiteStatus !== null &&
      req.body.websiteStatus !== ""
    ) {
      const status = String(req.body.websiteStatus).toLowerCase().trim();
      if (!["draft", "published"].includes(status)) {
        return res.status(400).json({
          success: false,
          message: "Website status must be either 'draft' or 'published'.",
        });
      }
    }

    if (
      req.body.rsvpEnabled !== undefined &&
      req.body.rsvpEnabled !== null &&
      req.body.rsvpEnabled !== ""
    ) {
      if (
        typeof req.body.rsvpEnabled !== "boolean" &&
        req.body.rsvpEnabled !== "true" &&
        req.body.rsvpEnabled !== "false"
      ) {
        return res.status(400).json({
          success: false,
          message: "rsvpEnabled must be a boolean value.",
        });
      }
    }

    if (
      req.body.personalInvitationEnabled !== undefined &&
      req.body.personalInvitationEnabled !== null &&
      req.body.personalInvitationEnabled !== ""
    ) {
      if (
        typeof req.body.personalInvitationEnabled !== "boolean" &&
        req.body.personalInvitationEnabled !== "true" &&
        req.body.personalInvitationEnabled !== "false"
      ) {
        return res.status(400).json({
          success: false,
          message: "personalInvitationEnabled must be a boolean value.",
        });
      }
    }

    // Theme & Appearance validation
    const colorFields = [
      { key: "primaryColor", label: "Primary color" },
      { key: "secondaryColor", label: "Secondary color" },
      { key: "backgroundColor", label: "Background color" },
      { key: "textColor", label: "Text color" },
    ];

    for (const colorField of colorFields) {
      if (req.body[colorField.key] !== undefined && req.body[colorField.key] !== null && req.body[colorField.key] !== "") {
        if (!isValidHexColor(req.body[colorField.key])) {
          return res.status(400).json({
            success: false,
            message: `${colorField.label} must be a valid hex color code (e.g. #FFFFFF or #FFF).`,
          });
        }
      }
    }

    if (req.body.themeStyle !== undefined && req.body.themeStyle !== null && req.body.themeStyle !== "") {
      if (!ALLOWED_THEME_STYLES.includes(String(req.body.themeStyle).toLowerCase().trim())) {
        return res.status(400).json({
          success: false,
          message: `Theme style must be one of: ${ALLOWED_THEME_STYLES.join(", ")}.`,
        });
      }
    }

    if (req.body.headingFont !== undefined && req.body.headingFont !== null && req.body.headingFont !== "") {
      if (!ALLOWED_HEADING_FONTS.includes(String(req.body.headingFont).trim())) {
        return res.status(400).json({
          success: false,
          message: `Heading font must be one of: ${ALLOWED_HEADING_FONTS.join(", ")}.`,
        });
      }
    }

    if (req.body.bodyFont !== undefined && req.body.bodyFont !== null && req.body.bodyFont !== "") {
      if (!ALLOWED_BODY_FONTS.includes(String(req.body.bodyFont).trim())) {
        return res.status(400).json({
          success: false,
          message: `Body font must be one of: ${ALLOWED_BODY_FONTS.join(", ")}.`,
        });
      }
    }

    // Background Music validation
    if (
      req.body.musicEnabled !== undefined &&
      req.body.musicEnabled !== null &&
      req.body.musicEnabled !== ""
    ) {
      if (
        typeof req.body.musicEnabled !== "boolean" &&
        req.body.musicEnabled !== "true" &&
        req.body.musicEnabled !== "false"
      ) {
        return res.status(400).json({
          success: false,
          message: "musicEnabled must be a boolean value.",
        });
      }
    }

    if (req.body.musicTitle && req.body.musicTitle.length > 150) {
      return res.status(400).json({
        success: false,
        message: "Music title cannot exceed 150 characters.",
      });
    }

    if (
      req.body.backgroundMusicUrl &&
      req.body.backgroundMusicUrl.length > 2000
    ) {
      return res.status(400).json({
        success: false,
        message: "Music URL cannot exceed 2000 characters.",
      });
    }

    if (
      req.body.backgroundMusicUrl &&
      !isValidMusicUrl(req.body.backgroundMusicUrl)
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Please provide a valid music URL (http://, https://) or local path (e.g. /music/track.mp3).",
      });
    }

    // Venue validation: Ceremony
    if (req.body.ceremonyVenueName && req.body.ceremonyVenueName.length > 150) {
      return res.status(400).json({
        success: false,
        message: "Ceremony venue name cannot exceed 150 characters.",
      });
    }

    if (req.body.ceremonyHallName && req.body.ceremonyHallName.length > 150) {
      return res.status(400).json({
        success: false,
        message: "Ceremony hall name cannot exceed 150 characters.",
      });
    }

    if (req.body.ceremonyAddress && req.body.ceremonyAddress.length > 300) {
      return res.status(400).json({
        success: false,
        message: "Ceremony address cannot exceed 300 characters.",
      });
    }

    if (
      req.body.ceremonyDescription &&
      req.body.ceremonyDescription.length > 2000
    ) {
      return res.status(400).json({
        success: false,
        message: "Ceremony description cannot exceed 2000 characters.",
      });
    }

    if (
      req.body.ceremonyGoogleMapsUrl &&
      !isValidGoogleMapsUrl(req.body.ceremonyGoogleMapsUrl)
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid Ceremony Google Maps URL.",
      });
    }

    // Ceremony Coordinates Validation
    if (hasCoordinateValue(req.body.ceremonyLatitude)) {
      if (!isValidLatitude(req.body.ceremonyLatitude)) {
        return res.status(400).json({
          success: false,
          message: "Ceremony latitude must be a valid number between -90 and 90.",
        });
      }
    }

    if (hasCoordinateValue(req.body.ceremonyLongitude)) {
      if (!isValidLongitude(req.body.ceremonyLongitude)) {
        return res.status(400).json({
          success: false,
          message: "Ceremony longitude must be a valid number between -180 and 180.",
        });
      }
    }

    if (
      req.body.ceremonyLatitude !== undefined ||
      req.body.ceremonyLongitude !== undefined
    ) {
      const hasLat = hasCoordinateValue(req.body.ceremonyLatitude);
      const hasLng = hasCoordinateValue(req.body.ceremonyLongitude);
      if (hasLat !== hasLng) {
        return res.status(400).json({
          success: false,
          message: "Ceremony coordinates must either both be provided or both be empty.",
        });
      }
    }

    // Venue validation: Reception
    if (
      req.body.receptionEnabled !== undefined &&
      req.body.receptionEnabled !== null &&
      req.body.receptionEnabled !== ""
    ) {
      if (
        typeof req.body.receptionEnabled !== "boolean" &&
        req.body.receptionEnabled !== "true" &&
        req.body.receptionEnabled !== "false"
      ) {
        return res.status(400).json({
          success: false,
          message: "receptionEnabled must be a boolean value.",
        });
      }
    }

    if (req.body.receptionVenueName && req.body.receptionVenueName.length > 150) {
      return res.status(400).json({
        success: false,
        message: "Reception venue name cannot exceed 150 characters.",
      });
    }

    if (req.body.receptionHallName && req.body.receptionHallName.length > 150) {
      return res.status(400).json({
        success: false,
        message: "Reception hall name cannot exceed 150 characters.",
      });
    }

    if (req.body.receptionAddress && req.body.receptionAddress.length > 300) {
      return res.status(400).json({
        success: false,
        message: "Reception address cannot exceed 300 characters.",
      });
    }

    if (
      req.body.receptionDescription &&
      req.body.receptionDescription.length > 2000
    ) {
      return res.status(400).json({
        success: false,
        message: "Reception description cannot exceed 2000 characters.",
      });
    }

    if (
      req.body.receptionGoogleMapsUrl &&
      !isValidGoogleMapsUrl(req.body.receptionGoogleMapsUrl)
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid Reception Google Maps URL.",
      });
    }

    // Reception Coordinates Validation
    if (hasCoordinateValue(req.body.receptionLatitude)) {
      if (!isValidLatitude(req.body.receptionLatitude)) {
        return res.status(400).json({
          success: false,
          message: "Reception latitude must be a valid number between -90 and 90.",
        });
      }
    }

    if (hasCoordinateValue(req.body.receptionLongitude)) {
      if (!isValidLongitude(req.body.receptionLongitude)) {
        return res.status(400).json({
          success: false,
          message: "Reception longitude must be a valid number between -180 and 180.",
        });
      }
    }

    if (
      req.body.receptionLatitude !== undefined ||
      req.body.receptionLongitude !== undefined
    ) {
      const hasLat = hasCoordinateValue(req.body.receptionLatitude);
      const hasLng = hasCoordinateValue(req.body.receptionLongitude);
      if (hasLat !== hasLng) {
        return res.status(400).json({
          success: false,
          message: "Reception coordinates must either both be provided or both be empty.",
        });
      }
    }

    let wedding = await Wedding.findOne();

    if (!wedding) {
      wedding = new Wedding();
    }

    // Only update keys explicitly provided in req.body to preserve non-displayed fields
    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        // Normalize empty string coordinates to null
        if (
          (field === "ceremonyLatitude" ||
            field === "ceremonyLongitude" ||
            field === "receptionLatitude" ||
            field === "receptionLongitude") &&
          (req.body[field] === "" || req.body[field] === null)
        ) {
          wedding[field] = null;
        } else if (
          field === "ceremonyLatitude" ||
          field === "ceremonyLongitude" ||
          field === "receptionLatitude" ||
          field === "receptionLongitude"
        ) {
          wedding[field] = Number(req.body[field]);
        } else if (field === "themeStyle") {
          wedding[field] = String(req.body[field]).toLowerCase().trim();
        } else if (
          field === "primaryColor" ||
          field === "secondaryColor" ||
          field === "backgroundColor" ||
          field === "textColor"
        ) {
          wedding[field] = String(req.body[field]).trim();
        } else if (field === "websiteStatus") {
          wedding[field] = String(req.body[field]).toLowerCase().trim();
        } else if (
          field === "musicEnabled" ||
          field === "rsvpEnabled" ||
          field === "personalInvitationEnabled" ||
          field === "receptionEnabled"
        ) {
          wedding[field] = req.body[field] === true || req.body[field] === "true";
        } else if (field === "musicTitle" || field === "backgroundMusicUrl") {
          wedding[field] = String(req.body[field] || "").trim();
        } else if (
          field === "ceremonyVenueName" ||
          field === "ceremonyHallName" ||
          field === "ceremonyAddress" ||
          field === "ceremonyGoogleMapsUrl" ||
          field === "ceremonyDescription" ||
          field === "receptionVenueName" ||
          field === "receptionHallName" ||
          field === "receptionAddress" ||
          field === "receptionGoogleMapsUrl" ||
          field === "receptionDescription"
        ) {
          wedding[field] = String(req.body[field] || "").trim();
        } else {
          wedding[field] = req.body[field];
        }
      }
    });

    const updatedWedding = await wedding.save();

    res.json({
      success: true,
      message: "Wedding details updated successfully.",
      data: updatedWedding,
    });
  } catch (error) {
    console.error("Error updating wedding details:", error);
    res.status(500).json({
      success: false,
      message: "Server error updating wedding details",
    });
  }
};

module.exports = {
  getWeddingDetails,
  updateWeddingDetails,
};
