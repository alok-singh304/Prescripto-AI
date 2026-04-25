"use strict";

const express = require("express");
const router  = express.Router();
const {
  multerMiddleware,
  handleUpload,
  handleProcess,
} = require("../controllers/uploadController");

/**
 * POST /api/upload
 * Upload a prescription image and save it to disk.
 * Returns: { filename, path, size, mimetype }
 */
router.post("/upload", multerMiddleware, handleUpload);

/**
 * POST /api/process
 * Upload OR reference a previously uploaded image, run OCR + LLM pipeline.
 * Returns: { ocr_text, ocr_confidence, data: { patient_name, doctor_name, ... } }
 */
router.post("/process", multerMiddleware, handleProcess);

module.exports = router;
