"use strict";

const path    = require("path");
const fs      = require("fs");
const multer  = require("multer");
const { extractText }          = require("../services/ocrService");
const { interpretPrescription } = require("../services/llmService");
const { checkAuthenticity } = require("../services/validationService");

// ── Multer configuration ──────────────────────────────────────────────────────
const UPLOAD_DIR      = path.join(__dirname, "..", process.env.UPLOAD_DIR || "uploads");
const MAX_SIZE_BYTES  = parseInt(process.env.MAX_FILE_SIZE_MB || "10", 10) * 1024 * 1024;
const ALLOWED_TYPES   = (process.env.ALLOWED_MIME_TYPES || "image/jpeg,image/png,image/webp,image/bmp,image/tiff")
  .split(",").map((t) => t.trim());

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, UPLOAD_DIR),
  filename:    (_req, file, cb) => {
    const ext  = path.extname(file.originalname).toLowerCase();
    const name = `rx_${Date.now()}_${Math.random().toString(36).slice(2, 8)}${ext}`;
    cb(null, name);
  },
});

const fileFilter = (_req, file, cb) => {
  if (ALLOWED_TYPES.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(Object.assign(new Error(`File type '${file.mimetype}' is not allowed. Accepted: ${ALLOWED_TYPES.join(", ")}`), { status: 415 }));
  }
};

const upload = multer({
  storage,
  limits: { fileSize: MAX_SIZE_BYTES },
  fileFilter,
}).single("image");          // field name expected from frontend

// ── Wrap multer so we can handle its errors in Express 5+ style ──────────────
function multerMiddleware(req, res, next) {
  upload(req, res, (err) => {
    if (!err) return next();
    if (err.code === "LIMIT_FILE_SIZE") {
      return next(Object.assign(new Error(`File too large. Max size: ${process.env.MAX_FILE_SIZE_MB || 10} MB`), { status: 413 }));
    }
    return next(err);
  });
}

// ── POST /api/upload ──────────────────────────────────────────────────────────
async function handleUpload(req, res, next) {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: "No image file provided. Use field name 'image'." });
    }

    return res.status(200).json({
      success:  true,
      message:  "Image uploaded successfully",
      filename: req.file.filename,
      path:     req.file.path,
      size:     req.file.size,
      mimetype: req.file.mimetype,
    });
  } catch (err) {
    next(err);
  }
}

// ── POST /api/process ─────────────────────────────────────────────────────────
// Accepts either a filename from a previous /upload call, or a fresh image upload
async function handleProcess(req, res, next) {
  try {
    let imagePath;

    if (req.file) {
      // Fresh upload + process in one step
      imagePath = req.file.path;
    } else if (req.body && req.body.filename) {
      // Process a previously uploaded file
      imagePath = path.join(UPLOAD_DIR, path.basename(req.body.filename));
    } else {
      return res.status(400).json({
        success: false,
        message: "Provide either an image file (multipart) or a 'filename' in the body.",
      });
    }

    if (!fs.existsSync(imagePath)) {
      return res.status(404).json({ success: false, message: `Image not found: ${path.basename(imagePath)}` });
    }

    // ── Step 1: LLM (VLM mode) ────────────────────────────────────────────────────────
    console.log(`🤖  Sending Image directly to Ollama (${process.env.OLLAMA_MODEL || "gemma4:31b-cloud"})…`);
    const structured = await interpretPrescription(imagePath);
    console.log(`✅  LLM done — confidence: ${structured.confidence}`);

    // ── Step 2: Validation ────────────────────────────────────────────────────────
    const authenticity = checkAuthenticity(structured);
    structured.authenticity = authenticity;

    return res.status(200).json({
      success: true,
      filename: path.basename(imagePath),
      ocr_text: "Direct Vision-Language Model processing used. No raw OCR text available.",
      ocr_confidence: 100,
      data: structured,
    });
  } catch (err) {
    next(err);
  }
}

module.exports = { multerMiddleware, handleUpload, handleProcess };
