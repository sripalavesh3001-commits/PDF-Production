// ================================================================
// server.js — PDF Study Portal Backend
// ================================================================
// This file runs on the SERVER (your computer / Render cloud).
// The browser never sees this code — that is what makes it secure.
//
// What this file does:
//   1. Validates login passwords
//   2. Manages login sessions (remembers who is logged in)
//   3. Lists PDF files from the /pdf/ folders
//   4. Serves PDF files ONLY to logged-in users
//   5. Serves the HTML/CSS/JS files to the browser
// ================================================================


// ----------------------------------------------------------------
// 1. Load required packages
// ----------------------------------------------------------------

const express = require("express");       // Web framework
const session = require("express-session"); // Login sessions
const path = require("path");           // File path helper
const fs = require("fs");             // File system (read folders)


// ----------------------------------------------------------------
// 2. CONFIGURATION — change settings here
// ----------------------------------------------------------------

const PORT = process.env.PORT || 3000; // Render sets PORT automatically
const PASSWORD_PREFIX = "25CHR";
const PASSWORD_MIN = 1;
const PASSWORD_MAX = 57;

// Secret key used to sign the session cookie.
// On Render, set this as an environment variable called SESSION_SECRET.
// For local dev, the fallback string below is fine.
const SESSION_SECRET = process.env.SESSION_SECRET || "chr-study-portal-secret-2025";

// The 5 unit folder names inside /pdf/
const UNITS = ["Unit1", "Unit2", "Unit3", "Unit4", "Unit5"];


// ----------------------------------------------------------------
// 3. Create the Express app
// ----------------------------------------------------------------

const app = express();

// Parse JSON bodies (for the login POST request)
app.use(express.json());

// Parse form bodies (just in case)
app.use(express.urlencoded({ extended: false }));

// Set up sessions — this is how we remember that a user is logged in.
// A session is like a temporary locker: the server gives the browser
// a key (cookie), and uses it to find the user's data next time.
app.use(session({
  secret: SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  cookie: {
    maxAge: 2 * 60 * 60 * 1000, // Session lasts 2 hours
    httpOnly: true               // JavaScript in the browser cannot read this cookie
  }
}));

// Serve all files in /public (HTML, CSS, JS) to the browser
app.use(express.static(path.join(__dirname, "public")));


// ----------------------------------------------------------------
// 4. Helper Functions
// ----------------------------------------------------------------

// Checks if a password like "25CHR007" is within the valid range.
function isValidPassword(password) {
  if (!password || typeof password !== "string") return false;

  const cleaned = password.trim().toUpperCase();
  if (!cleaned.startsWith(PASSWORD_PREFIX)) return false;

  const number = parseInt(cleaned.slice(PASSWORD_PREFIX.length), 10);
  if (isNaN(number)) return false;

  return number >= PASSWORD_MIN && number <= PASSWORD_MAX;
}

// Middleware that checks if the user is logged in.
// Attach this to any route that needs login protection.
// If not logged in, sends 401 so the browser can redirect to login.
function requireLogin(req, res, next) {
  if (req.session && req.session.loggedIn) {
    return next(); // ✅ Logged in — continue to the route
  }
  // ❌ Not logged in — send an error the browser's JS will handle
  return res.status(401).json({ error: "Not logged in" });
}


// ----------------------------------------------------------------
// 5. ROUTES
// ----------------------------------------------------------------

// --- POST /api/login ---
// Called when the user clicks "Login".
// Receives: { "password": "25CHR007" }
// Returns : { "success": true } or { "success": false, "message": "..." }
app.post("/api/login", (req, res) => {
  const { password } = req.body;

  if (isValidPassword(password)) {
    // Mark this session as logged in
    req.session.loggedIn = true;
    console.log(`✅ Login OK at ${new Date().toLocaleTimeString()}`);
    return res.json({ success: true });
  }

  console.log(`❌ Login FAIL at ${new Date().toLocaleTimeString()}`);
  return res.status(401).json({ success: false, message: "Password is Incorrect!" });
});


// --- POST /api/logout ---
// Destroys the session so the user is logged out.
app.post("/api/logout", (req, res) => {
  req.session.destroy(() => {
    res.json({ success: true });
  });
});


// --- GET /api/check-login ---
// The browser calls this on page load to check if the user is
// already logged in (e.g. they refreshed the page).
app.get("/api/check-login", (req, res) => {
  if (req.session && req.session.loggedIn) {
    return res.json({ loggedIn: true });
  }
  return res.json({ loggedIn: false });
});


// --- GET /api/units ---
// Returns the list of unit names for the dashboard.
// Protected — only logged-in users can call this.
app.get("/api/units", requireLogin, (req, res) => {
  res.json({ units: UNITS });
});


// --- GET /api/unit/:unitName ---
// Returns the list of PDF filenames inside a unit folder.
// Protected — only logged-in users can call this.
//
// Example: GET /api/unit/Unit1
// Returns: { "unit": "Unit1", "files": ["Notes.pdf", "Assignment.pdf"] }
app.get("/api/unit/:unitName", requireLogin, (req, res) => {
  const { unitName } = req.params;

  // Security: make sure the unit name is one of our known units.
  // This prevents tricks like "../../etc/passwd" (path traversal attack).
  if (!UNITS.includes(unitName)) {
    return res.status(404).json({ error: "Unit not found" });
  }

  const unitPath = path.join(__dirname, "pdf", unitName);

  // If the folder doesn't exist yet, return an empty list gracefully.
  if (!fs.existsSync(unitPath)) {
    return res.json({ unit: unitName, files: [] });
  }

  // Read the folder and keep only .pdf files
  const allFiles = fs.readdirSync(unitPath);
  const pdfFiles = allFiles.filter(f => f.toLowerCase().endsWith(".pdf"));

  res.json({ unit: unitName, files: pdfFiles });
});


// --- GET /api/pdf/:unitName/:fileName ---
// Streams a PDF file to the browser.
// Protected — only logged-in users can download PDFs.
//
// Example: GET /api/pdf/Unit1/Notes.pdf
app.get("/api/pdf/:unitName/:fileName", requireLogin, (req, res) => {
  const { unitName, fileName } = req.params;

  // Security check 1: unit must be valid
  if (!UNITS.includes(unitName)) {
    return res.status(404).send("Unit not found.");
  }

  // Security check 2: filename must end in .pdf and contain no slashes
  // This stops path traversal like "../../server.js"
  if (!fileName.toLowerCase().endsWith(".pdf") || fileName.includes("/") || fileName.includes("\\")) {
    return res.status(400).send("Invalid file name.");
  }

  const filePath = path.join(__dirname, "pdf", unitName, fileName);

  // Check the file actually exists
  if (!fs.existsSync(filePath)) {
    return res.status(404).send(`File "${fileName}" not found in ${unitName}.`);
  }

  // Send the PDF inline (opens in browser tab, not download)
  console.log(`📄 Serving ${unitName}/${fileName}`);
  res.setHeader("Content-Disposition", `inline; filename="${fileName}"`);
  res.setHeader("Content-Type", "application/pdf");
  res.sendFile(filePath);
});


// ----------------------------------------------------------------
// 6. Catch-all: send index.html for any unknown route
//    This makes sure refreshing dashboard.html etc. still works.
// ----------------------------------------------------------------
app.get("*", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});


// ----------------------------------------------------------------
// 7. Start the server
// ----------------------------------------------------------------
app.listen(PORT, () => {
  console.log("================================================");
  console.log(`  📚 PDF Study Portal is running!`);
  console.log(`  👉 Open: http://localhost:${PORT}`);
  console.log("================================================");
});