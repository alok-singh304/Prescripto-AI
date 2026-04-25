"use strict";

const Prescription = require("../models/Prescription");

// ── GET /api/prescriptions ────────────────────────────────────────────────────
async function list(req, res, next) {
  try {
    const prescriptions = await Prescription.findAll();
    res.json({ success: true, count: prescriptions.length, data: prescriptions });
  } catch (err) {
    next(err);
  }
}

// ── GET /api/prescriptions/:id ────────────────────────────────────────────────
async function getById(req, res, next) {
  try {
    const record = await Prescription.findById(req.params.id);
    if (!record) {
      return res.status(404).json({ success: false, message: `Prescription '${req.params.id}' not found` });
    }
    res.json({ success: true, data: record });
  } catch (err) {
    next(err);
  }
}

// ── GET /api/prescriptions/patient/:name ────────────────────────────────────
async function getByPatient(req, res, next) {
  try {
    const records = await Prescription.findByPatientName(req.params.name);
    res.json({ success: true, count: records.length, data: records });
  } catch (err) {
    next(err);
  }
}

// ── POST /api/prescriptions/save ─────────────────────────────────────────────
async function save(req, res, next) {
  try {
    const body = req.body;

    // Basic validation
    if (!body.patient_name || String(body.patient_name).trim() === "") {
      return res.status(400).json({ success: false, message: "patient_name is required" });
    }
    if (!Array.isArray(body.medicines)) {
      return res.status(400).json({ success: false, message: "medicines must be an array" });
    }

    const id = await Prescription.create({
      patient_name:  String(body.patient_name).trim(),
      doctor_name:   body.doctor_name  ? String(body.doctor_name).trim()  : null,
      date:          body.date         || null,
      medicines:     body.medicines,
      notes:         body.notes        ? String(body.notes).trim()         : null,
      confidence:    body.confidence   || "low",
      raw_ocr_text:  body.raw_ocr_text || null,
      image_path:    body.filename     || null,
    });

    res.status(201).json({ success: true, message: "Prescription saved", id });
  } catch (err) {
    next(err);
  }
}

// ── PATCH /api/prescriptions/:id ─────────────────────────────────────────────
async function update(req, res, next) {
  try {
    const updated = await Prescription.update(req.params.id, req.body);
    if (!updated) {
      return res.status(404).json({ success: false, message: `Prescription '${req.params.id}' not found` });
    }
    res.json({ success: true, message: "Prescription updated" });
  } catch (err) {
    next(err);
  }
}

module.exports = { list, getById, getByPatient, save, update };
