"use strict";
const fs = require("fs");

/**
 * llmService.js
 * Sends OCR text to Ollama (Gemma model) and returns structured prescription JSON.
 */

const OLLAMA_HOST = (process.env.OLLAMA_HOST || "http://localhost").replace(/\/$/, "");
const OLLAMA_PORT = process.env.OLLAMA_PORT || "11434";
const OLLAMA_MODEL = process.env.OLLAMA_MODEL || "gemma4:31b-cloud";
const OLLAMA_URL = `${OLLAMA_HOST}:${OLLAMA_PORT}/api/generate`;

/**
 * Build the exact prompt specified in the project requirements.
 */
function buildPrompt() {
  return `You are a medical AI assistant specialized in interpreting handwritten prescriptions directly from an image.

Carefully extract the following information from the image and return ONLY a valid JSON object. 
Do NOT include any markdown formatting, explanations, or extra text.

Here is the EXACT JSON format you MUST use:

{ "patient_name": "Mr. Aman", "doctor_name": "Dr. Sachin Patil", "doctor_registration_number": "MMC-12345", "date": "22/05/25", "medicines": [ { "name": "T. Opox-W 200mg", "dosage": "200mg", "frequency": "1-0-0", "duration": "10 days" }, { "name": "T. Allnose-SP", "dosage": "", "frequency": "1-1-1", "duration": "10 days" }, { "name": "T. Breezy oral", "dosage": "", "frequency": "", "duration": "" }, { "name": "T. Sipen-D 4mg", "dosage": "4mg", "frequency": "1-0-1", "duration": "" } ], "notes": "Chief complaints: common cold, throat infection, fever. Vitals: BP 120/70, HR 116/min, SPO2 98%, Temp 102.2 F.", "confidence": "medium", "insights": { "inferred_diagnosis": "Upper respiratory tract infection / Common cold", "advice": "Rest, stay hydrated, monitor fever.", "warnings": "Opox-W is an antibiotic, complete the full course. Sipen-D may cause drowsiness.", "diet": ["Warm fluids", "Soup"], "lifestyle": ["Rest for 2 days"], "avoid": ["Cold beverages", "Dusty environments"] } }

Your job:
- Reconstruct correct medical meaning from the image.
- Infer missing details carefully.
- Avoid hallucinating unknown medicines.
- Extract any visible doctor registration/license number into 'doctor_registration_number'.
- Based on the medicines and notes, generate a plausible 'inferred_diagnosis', some general 'advice', and any relevant 'warnings'.
- Also generate short arrays of strings for 'diet', 'lifestyle', and 'avoid' recommendations.
- Ensure the output strictly follows the JSON structure above.`;
}

/**
 * interpretPrescription(imagePath)
 * Calls Ollama /api/generate passing the image as base64.
 *
 * @param {string} imagePath - Path to the image file
 * @returns {Promise<Object>} Parsed prescription JSON
 */
async function interpretPrescription(imagePath) {
  if (!fs.existsSync(imagePath)) {
    throw new Error("LLM: Image not found at path");
  }

  const prompt = buildPrompt();
  const imageBase64 = fs.readFileSync(imagePath).toString("base64");

  let response;
  try {
    // node-fetch v3 is ESM; use dynamic import for compatibility
    const { default: fetch } = await import("node-fetch");

    response = await fetch(OLLAMA_URL, {
      method: "POST",
      headers: { 
        "Content-Type": "application/json",
        ...(process.env.OLLAMA_API_KEY ? { "Authorization": `Bearer ${process.env.OLLAMA_API_KEY}` } : {})
      },
      body: JSON.stringify({
        model: OLLAMA_MODEL,
        prompt,
        images: [imageBase64],
        stream: false,          // Get the full response at once
        options: {
          temperature: 0.1,     // Low temp = more deterministic medical output
          top_p: 0.9,
          num_predict: 1024,
        },
      }),
      // 3-minute timeout for large models
      signal: AbortSignal.timeout(180_000),
    });
  } catch (err) {
    if (err.name === "TimeoutError") {
      throw new Error(`LLM: Ollama request timed out (180s). Is Ollama running at ${OLLAMA_HOST}:${OLLAMA_PORT}?`);
    }
    throw new Error(`LLM: Cannot connect to Ollama at ${OLLAMA_HOST}:${OLLAMA_PORT} — ${err.message}`);
  }

  if (!response.ok) {
    const body = await response.text().catch(() => "");
    throw new Error(`LLM: Ollama returned HTTP ${response.status} — ${body}`);
  }

  const ollamaData = await response.json();
  const rawOutput = (ollamaData.response || "").trim();

  // ── Parse JSON from LLM output ──────────────────────────────────────────
  // Gemma sometimes wraps JSON in ```json ... ``` fences — strip them
  const cleaned = rawOutput
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();

  let parsed;
  try {
    parsed = JSON.parse(cleaned);
  } catch {
    // Fallback: try to extract first {...} block
    const match = cleaned.match(/\{[\s\S]*\}/);
    if (match) {
      try {
        parsed = JSON.parse(match[0]);
      } catch {
        throw new Error(`LLM: Could not parse JSON from model output.\n\nRaw output:\n${rawOutput}`);
      }
    } else {
      throw new Error(`LLM: Model did not return JSON.\n\nRaw output:\n${rawOutput}`);
    }
  }

  return normalise(parsed);
}

/**
 * normalise(raw)
 * Ensures the returned object always has the required fields with safe defaults.
 */
function normalise(raw) {
  const confidence = ["low", "medium", "high"].includes(raw.confidence)
    ? raw.confidence
    : "low";

  const medicines = Array.isArray(raw.medicines)
    ? raw.medicines.map((m) => ({
      name: m.name || "",
      dosage: m.dosage || "",
      frequency: m.frequency || "",
      duration: m.duration || "",
    }))
    : [];

  const insights = raw.insights || {
    inferred_diagnosis: "",
    advice: "",
    warnings: "",
    diet: [],
    lifestyle: [],
    avoid: []
  };

  return {
    patient_name: raw.patient_name || "",
    doctor_name: raw.doctor_name || "",
    doctor_registration_number: raw.doctor_registration_number || "",
    date: raw.date || "",
    medicines,
    notes: raw.notes || "",
    confidence,
    insights,
  };
}

module.exports = { interpretPrescription };
