"use strict";

const express = require("express");
const router = express.Router();

/**
 * GET /api/health
 * Quick liveness probe — useful for Docker health checks and monitoring.
 */
router.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    status: "ok",
    service: "prescription-api",
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV || "development",
  });
});

module.exports = router;
