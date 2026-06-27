// ============================================================
// server.js — Express.js Backend for PDF Protection App
// ============================================================

const express = require("express");
const path    = require("path");
const fs      = require("fs");

// ============================================================
// CONFIGURATION — Edit this section to customise the app
// ============================================================

// ✏️  To change the PDF file, edit ONLY this one line.
const PDF_FILENAME = "sample.pdf";

const PASSWORD_PREFIX = "25CHR";
const PASSWORD_MIN    = 1;
const PASSWORD_MAX    = 57;
const PORT            = 3000;

// ============================================================

const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

// In-memory store for one-time tokens
const validTokens = new Set();

// ============================================================
// HELPER — Password Validation
// ============================================================
function isValidPassword(password) {
  if (!password || typeof password !== "string") return false;

  const cleaned = password.trim().toUpperCase();
  if (!cleaned.startsWith(PASSWORD_PREFIX)) return false;

  const numberPart = cleaned.slice(PASSWORD_PREFIX.length);
  const number     = parseInt(numberPart, 10);

  if (isNaN(number)) return false;
  return number >= PASSWORD_MIN && number <= PASSWORD_MAX;
}

// ============================================================
// ROUTE 1 — POST /verify-password
// ============================================================
app.post("/verify-password", (req, res) => {
  const { password } = req.body;

  if (isValidPassword(password)) {
    // Create a one-time token and store it
    const token = Math.random().toString(36).substring(2) +
                  Math.random().toString(36).substring(2);

    validTokens.add(token);

    // Token expires after 60 seconds
    setTimeout(() => validTokens.delete(token), 60 * 1000);

    console.log(`✅  Successful login at ${new Date().toLocaleTimeString()}`);
    return res.json({ success: true, token });
  }

  console.log(`❌  Failed login attempt at ${new Date().toLocaleTimeString()}`);
  return res.status(401).json({ success: false, message: "Password is Incorrect!" });
});

// ============================================================
// ROUTE 2 — GET /get-pdf
// ============================================================
app.get("/get-pdf", (req, res) => {
  const { token } = req.query;

  if (!token || !validTokens.has(token)) {
    return res.status(403).send("Access Denied. Please enter the correct password first.");
  }

  // Delete token immediately — single use only
  validTokens.delete(token);

  const pdfPath = path.join(__dirname, "pdf", PDF_FILENAME);

  if (!fs.existsSync(pdfPath)) {
    console.error(`⚠️  PDF not found at: ${pdfPath}`);
    return res.status(404).send(`PDF file "${PDF_FILENAME}" not found in /pdf/ folder.`);
  }

  console.log(`📄  Serving PDF at ${new Date().toLocaleTimeString()}`);
  res.setHeader("Content-Disposition", `inline; filename="${PDF_FILENAME}"`);
  res.setHeader("Content-Type", "application/pdf");
  res.sendFile(pdfPath);
});

// ============================================================
// START THE SERVER
// ============================================================
app.listen(PORT, () => {
  console.log("============================================");
  console.log(`  PDF Protection Server is running!`);
  console.log(`  Open your browser and go to:`);
  console.log(`  http://localhost:${PORT}`);
  console.log("============================================");
});