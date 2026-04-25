"use strict";

require("dotenv").config();
const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const morgan = require("morgan");
const path = require("path");
const { testConnection } = require("./db/connection");
const fs = require("fs");

// ── Route Imports (stubs — filled in future steps) ────────────────────────────
const uploadRoutes = require("./routes/upload");
const prescriptionRoutes = require("./routes/prescriptions");
const healthRoutes = require("./routes/health");

const app = express();
const PORT = process.env.PORT || 5000;
const NODE_ENV = process.env.NODE_ENV || "development";

// ── Ensure upload directory exists ────────────────────────────────────────────
const UPLOAD_DIR = path.join(__dirname, process.env.UPLOAD_DIR || "uploads");
if (!fs.existsSync(UPLOAD_DIR)) {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
  console.log(`📁  Upload directory created: ${UPLOAD_DIR}`);
}

// ── Security Middleware ────────────────────────────────────────────────────────
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: "cross-origin" }, // Allow image previews from frontend
  })
);

// ── CORS ──────────────────────────────────────────────────────────────────────
const allowedOrigins = (process.env.CORS_ORIGIN || "http://localhost:5173")
  .split(",")
  .map((o) => o.trim());

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow requests with no origin (e.g. Postman, curl)
      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true);
      } else {
        callback(new Error(`CORS: Origin '${origin}' not allowed`));
      }
    },
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
    credentials: true,
  })
);

// ── Request Logging ───────────────────────────────────────────────────────────
app.use(morgan(NODE_ENV === "production" ? "combined" : "dev"));

// ── Body Parsers ──────────────────────────────────────────────────────────────
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true, limit: "1mb" }));

// ── API Routes ────────────────────────────────────────────────────────────────
const chatRoutes = require("./routes/chat");

app.use("/api/health", healthRoutes);
app.use("/api", uploadRoutes);         // POST /api/upload, POST /api/process
app.use("/api/prescriptions", prescriptionRoutes); // GET /api/prescriptions, POST /api/save
app.use("/api/chat", chatRoutes); // POST /api/chat

// ── 404 Handler ──────────────────────────────────────────────────────────────
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Route '${req.method} ${req.originalUrl}' not found`,
  });
});

// ── Global Error Handler ──────────────────────────────────────────────────────
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  const status = err.status || err.statusCode || 500;
  const message =
    NODE_ENV === "production" && status === 500
      ? "Internal server error"
      : err.message || "Something went wrong";

  console.error(`[ERROR] ${status} — ${err.message}`);
  if (err.stack && NODE_ENV !== "production") {
    console.error(err.stack);
  }

  res.status(status).json({
    success: false,
    message,
    ...(NODE_ENV !== "production" && { stack: err.stack }),
  });
});

// ── Start Server ──────────────────────────────────────────────────────────────
app.listen(PORT, async () => {
  console.log("");
  console.log("╔══════════════════════════════════════════════╗");
  console.log("║   🏥  Prescription API Server Started        ║");
  console.log(`║   🌐  http://localhost:${PORT}                  ║`);
  console.log(`║   ⚙️   Environment: ${NODE_ENV.padEnd(25)}║`);
  console.log("╚══════════════════════════════════════════════╝");
  console.log("");
  // Test DB connection (non-fatal)
  await testConnection();
});

module.exports = app; // Useful for testing
