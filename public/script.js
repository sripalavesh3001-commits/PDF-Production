// ================================================================
// script.js — Browser-side logic for CHR Study Portal
// ================================================================
// This single file handles ALL three pages:
//   • index.html    → Login
//   • dashboard.html → Show unit folders
//   • unit.html      → Show PDF files in a unit
//
// HOW IT WORKS:
//   Each page runs a different "init" function when it loads.
//   We detect which page we're on by checking for a unique element.
// ================================================================


// ----------------------------------------------------------------
// Run the right code for the current page
// ----------------------------------------------------------------
document.addEventListener("DOMContentLoaded", () => {

  // Login page — has a #passwordInput element
  if (document.getElementById("passwordInput")) {
    initLoginPage();
  }

  // Dashboard page — has a #unitGrid element
  if (document.getElementById("unitGrid")) {
    initDashboardPage();
  }

  // Unit page — has a #fileList element
  if (document.getElementById("fileList")) {
    initUnitPage();
  }
});


// ================================================================
// PAGE 1: LOGIN PAGE
// ================================================================

function initLoginPage() {

  // If the user is already logged in (e.g. pressed Back), go to dashboard
  fetch("/api/check-login")
    .then(r => r.json())
    .then(data => {
      if (data.loggedIn) window.location.href = "dashboard.html";
    })
    .catch(() => { }); // Ignore network error on this check

  // Allow pressing Enter to login (better user experience)
  const input = document.getElementById("passwordInput");
  if (input) {
    input.addEventListener("keydown", e => {
      if (e.key === "Enter") handleLogin();
    });

    // Clear error as soon as user starts typing again
    input.addEventListener("input", () => {
      clearError();
    });
  }
}


// Called when Login button is clicked (also by Enter key above)
async function handleLogin() {
  const input = document.getElementById("passwordInput");
  const loginBtn = document.getElementById("loginBtn");
  const loadMsg = document.getElementById("loadingMsg");

  clearError();

  const password = input.value.trim();

  // Quick check: don't send empty password to server
  if (!password) {
    showError("Please enter your access code.");
    return;
  }

  // Disable button and show loading text while waiting for server
  loginBtn.disabled = true;
  loadMsg.textContent = "Checking your access code…";

  try {
    // Send password to server for validation
    const response = await fetch("/api/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password })
    });

    const data = await response.json();

    if (data.success) {
      // ✅ Correct password — go to dashboard
      loadMsg.textContent = "Access granted! Redirecting…";
      window.location.href = "dashboard.html";

    } else {
      // ❌ Wrong password — show error from server
      showError(data.message || "Password is Incorrect!");
      loadMsg.textContent = "";
    }

  } catch (err) {
    // Network error (server not running, etc.)
    showError("Could not reach the server. Is it running?");
    loadMsg.textContent = "";
    console.error(err);

  } finally {
    loginBtn.disabled = false;
  }
}

// Show red error under the input
function showError(message) {
  const errEl = document.getElementById("errorMsg");
  const input = document.getElementById("passwordInput");
  if (errEl) errEl.textContent = message;
  if (input) input.classList.add("input-error");
  if (input) input.focus();
}

// Clear the error state
function clearError() {
  const errEl = document.getElementById("errorMsg");
  const input = document.getElementById("passwordInput");
  if (errEl) errEl.textContent = "";
  if (input) input.classList.remove("input-error");
}


// ================================================================
// PAGE 2: DASHBOARD PAGE
// ================================================================

async function initDashboardPage() {

  // Verify the user is logged in before showing anything
  const loggedIn = await checkLoginOrRedirect();
  if (!loggedIn) return;

  const grid = document.getElementById("unitGrid");
  const loading = document.getElementById("dashLoading");

  try {
    // Ask the server for the list of units
    const response = await fetch("/api/units");

    // If server says "not logged in", go back to login page
    if (response.status === 401) {
      window.location.href = "index.html";
      return;
    }

    const data = await response.json();

    // Remove loading text
    if (loading) loading.remove();

    // Build one card per unit
    data.units.forEach((unitName, index) => {
      const card = document.createElement("a");
      card.className = "unit-card";

      // Clicking the card goes to unit.html?unit=Unit1 etc.
      card.href = `unit.html?unit=${encodeURIComponent(unitName)}`;

      card.innerHTML = `
        <span class="folder-icon">📁</span>
        <div class="unit-name">${unitName}</div>
        <div class="unit-meta">Click to view files</div>
      `;

      grid.appendChild(card);
    });

  } catch (err) {
    if (loading) loading.textContent = "Failed to load units. Please refresh.";
    console.error(err);
  }
}


// ================================================================
// PAGE 3: UNIT PAGE
// ================================================================

async function initUnitPage() {

  // Verify login
  const loggedIn = await checkLoginOrRedirect();
  if (!loggedIn) return;

  // Read which unit was clicked from the URL query string
  // e.g. unit.html?unit=Unit1  →  unitName = "Unit1"
  const params = new URLSearchParams(window.location.search);
  const unitName = params.get("unit");

  // If no unit in URL, go back to dashboard
  if (!unitName) {
    window.location.href = "dashboard.html";
    return;
  }

  // Update the page heading
  const titleEl = document.getElementById("unitTitle");
  if (titleEl) titleEl.textContent = `📁 ${unitName}`;

  // Also update browser tab title
  document.title = `${unitName} — CHR Study Portal`;

  const fileList = document.getElementById("fileList");
  const loading = document.getElementById("unitLoading");

  try {
    // Ask server for the PDF files in this unit
    const response = await fetch(`/api/unit/${encodeURIComponent(unitName)}`);

    if (response.status === 401) {
      window.location.href = "index.html";
      return;
    }

    const data = await response.json();

    // Remove loading text
    if (loading) loading.remove();

    if (!data.files || data.files.length === 0) {
      // No PDFs found in this unit yet
      fileList.innerHTML = `
        <div class="empty-state">
          <div class="empty-icon">📭</div>
          <p>No PDF files found in <strong>${unitName}</strong>.<br/>
          Add PDF files to the <code>pdf/${unitName}/</code> folder.</p>
        </div>
      `;
      return;
    }

    // Build one row per PDF file
    data.files.forEach(fileName => {

      const item = document.createElement("a");
      item.className = "file-item";

      // Open the PDF in a new browser tab via the secure /api/pdf/ route
      item.href = `/api/pdf/${encodeURIComponent(unitName)}/${encodeURIComponent(fileName)}`;
      item.target = "_blank"; // Opens in new tab
      item.rel = "noopener noreferrer";

      // Remove .pdf extension for display
      const displayName = fileName.replace(/\.pdf$/i, "");

      item.innerHTML = `
        <div class="file-icon">📄</div>
        <div class="file-info">
          <div class="file-name">${displayName}</div>
          <div class="file-hint">PDF · Opens in new tab</div>
        </div>
        <div class="file-arrow">→</div>
      `;

      fileList.appendChild(item);
    });

  } catch (err) {
    if (loading) loading.textContent = "Failed to load files. Please refresh.";
    console.error(err);
  }
}


// ================================================================
// SHARED HELPERS
// ================================================================

// Checks login status; if not logged in, redirects to login page.
// Returns true if logged in, false if not.
async function checkLoginOrRedirect() {
  try {
    const res = await fetch("/api/check-login");
    const data = await res.json();
    if (!data.loggedIn) {
      window.location.href = "index.html";
      return false;
    }
    return true;
  } catch {
    window.location.href = "index.html";
    return false;
  }
}

// Logs the user out and redirects to login page.
// Called by the Logout button on dashboard and unit pages.
async function handleLogout() {
  try {
    await fetch("/api/logout", { method: "POST" });
  } catch (err) {
    console.error(err);
  }
  window.location.href = "index.html";
}