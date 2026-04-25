"use strict";

const express = require("express");
const router  = express.Router();
const {
  list,
  getById,
  getByPatient,
  save,
  update,
} = require("../controllers/prescriptionController");

/**
 * GET    /api/prescriptions        → list all
 * GET    /api/prescriptions/patient/:name → get by patient name
 * POST   /api/prescriptions/save   → create new
 * GET    /api/prescriptions/:id    → single record
 * PATCH  /api/prescriptions/:id    → partial update (manual correction)
 */
router.get("/",         list);
router.get("/patient/:name", getByPatient);
router.post("/save",    save);
router.get("/:id",      getById);
router.patch("/:id",    update);

module.exports = router;
