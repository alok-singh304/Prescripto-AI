"use strict";

const { createWorker } = require("tesseract.js");
const path = require("path");
const fs = require("fs");

/**
 * extractText(imagePath)
 * Runs Tesseract OCR on the given image file and returns the raw text.
 *
 * @param {string} imagePath - Absolute path to the image file
 * @returns {Promise<{ text: string, confidence: number }>}
 */
async function extractText(imagePath) {
  if (!fs.existsSync(imagePath)) {
    throw new Error(`OCR: image not found at path '${imagePath}'`);
  }

  const worker = await createWorker("eng", 1, {
    // Suppress verbose Tesseract logs in production
    logger: process.env.NODE_ENV === "development"
      ? (m) => { if (m.status === "recognizing text") process.stdout.write(`\r🔍  OCR progress: ${Math.round(m.progress * 100)}%`); }
      : undefined,
  });

  try {
    const { data } = await worker.recognize(imagePath);
    if (process.env.NODE_ENV === "development") process.stdout.write("\n");

    return {
      text: (data.text || "").trim(),
      confidence: data.confidence ?? 0, // 0–100
    };
  } finally {
    await worker.terminate();
  }
}

module.exports = { extractText };
