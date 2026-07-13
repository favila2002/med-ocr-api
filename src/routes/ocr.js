const express = require("express");
const multer = require("multer");
const { extractTextFromImage } = require("../services/ocr");

const router = express.Router();

const SUPPORTED_MIME_TYPES = new Set(["image/png", "image/jpeg", "image/webp"]);
const SUPPORTED_EXTENSIONS = [".png", ".jpg", ".jpeg", ".webp"];

function hasSupportedExtension(filename = "") {
  const lower = filename.toLowerCase();
  return SUPPORTED_EXTENSIONS.some((extension) => lower.endsWith(extension));
}

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024,
  },
  fileFilter: (req, file, cb) => {
    if (SUPPORTED_MIME_TYPES.has(file.mimetype) || hasSupportedExtension(file.originalname)) {
      cb(null, true);
      return;
    }

    cb(new Error("Only PNG, JPEG, and WebP images are supported."));
  },
});

router.post("/", upload.single("image"), async (req, res, next) => {
  try {
    if (!req.file) {
      res.status(400).json({
        error: 'Missing image file. Upload a PNG, JPEG, or WebP file using form field "image".',
      });
      return;
    }

    if (!req.file.buffer || req.file.buffer.length === 0) {
      res.status(400).json({ error: "Image file is empty." });
      return;
    }

    const result = await extractTextFromImage(req.file.buffer);
    res.json(result);
  } catch (error) {
    next(error);
  }
});

module.exports = router;
