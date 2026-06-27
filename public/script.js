// ============================================================
// script.js — Browser-Side Logic for the CHR Document Portal
// ============================================================
// This file runs in the user's browser (not on the server).
// Its only job is to:
//   1. Read the password the user typed.
//   2. Send it to the server for validation.
//   3. If the server says "yes", open the PDF in a new tab.
//   4. If the server says "no", show an error message.
//
// The real password checking happens in server.js.
// This file never knows which passwords are valid — it just
// passes the user's input to the server and reacts to the answer.
// ============================================================


// ============================================================
// HELPER — Get references to the HTML elements we'll interact with
// ============================================================
// document.getElementById() finds an element by its id="" attribute.
// We store them in variables so we don't have to look them up repeatedly.

const passwordInput = document.getElementById("passwordInput");
const openBtn       = document.getElementById("openBtn");
const errorMessage  = document.getElementById("errorMessage");
const loadingText   = document.getElementById("loadingText");


// ============================================================
// HELPER — clearError()
// Removes any visible error styling and messages so the UI
// looks clean before the next attempt.
// ============================================================
function clearError() {
  errorMessage.textContent = "";                    // Erase error text
  passwordInput.classList.remove("input-error");   // Remove red border
}


// ============================================================
// HELPER — showError(message)
// Displays an error message below the input box and adds a
// red border around it to draw the user's attention.
// ============================================================
function showError(message) {
  errorMessage.textContent = message;
  passwordInput.classList.add("input-error");
  passwordInput.focus();    // Put the cursor back in the input box
}


// ============================================================
// MAIN FUNCTION — openPDF()
// Called when the user clicks the "Open PDF" button.
// ============================================================
async function openPDF() {

  // --- Step 1: Read the password ---
  // .value gives us the text currently in the input box.
  // .trim() removes any accidental spaces at the start or end.
  const password = passwordInput.value.trim();

  // Clear any leftover error from a previous attempt.
  clearError();

  // --- Step 2: Basic front-end check (not a security measure) ---
  // We just make sure the user didn't leave the field empty before
  // bothering the server with an obviously incomplete request.
  if (password === "") {
    showError("Please enter your access code.");
    return;   // Stop here — don't contact the server yet.
  }

  // --- Step 3: Disable the button and show a loading message ---
  // This prevents the user from clicking multiple times while
  // the browser is waiting for the server to respond.
  openBtn.disabled   = true;
  loadingText.textContent = "Checking your access code…";

  // --- Step 4: Send the password to the server ---
  // fetch() is the modern way to make network requests from the browser.
  // We use a try/catch block to gracefully handle network errors
  // (e.g. if the server is not running).
  try {

    // POST request to /verify-password on our Express server.
    // We send the password as a JSON body: { "password": "25CHR007" }
    const response = await fetch("/verify-password", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"  // Tell server we're sending JSON
      },
      body: JSON.stringify({ password })    // Convert JS object → JSON string
    });

    // Parse the JSON response from the server back into a JS object.
    // Expected shape: { success: true, token: "abc123" }
    //             or: { success: false, message: "Password is Incorrect!" }
    const data = await response.json();

    // --- Step 5: React to the server's answer ---
    if (data.success) {

      // ✅ Password was correct!
      // The server gave us a short-lived token.
      // We append it to the PDF URL so the server knows we're authorised.
      loadingText.textContent = "Access granted! Opening PDF…";

      // Build the URL: /get-pdf?token=abc123
      const pdfURL = `/get-pdf?token=${data.token}`;

      // Open the PDF in a new browser tab.
      // The server will verify the token before sending the file.
      window.open(pdfURL, "_blank");

      // Clear the loading message after a moment.
      setTimeout(() => {
        loadingText.textContent = "";
      }, 3000);

    } else {

      // ❌ Password was wrong.
      // Show the error message that the server sent back.
      showError(data.message || "Password is Incorrect!");
      loadingText.textContent = "";

    }

  } catch (networkError) {

    // If fetch() itself failed (e.g. server not running), show a helpful message.
    console.error("Network error:", networkError);
    showError("Could not reach the server. Is it running? Try: node server.js");
    loadingText.textContent = "";

  } finally {

    // Re-enable the button regardless of success or failure,
    // so the user can try again if needed.
    openBtn.disabled = false;

  }
}


// ============================================================
// BONUS — Allow pressing Enter to submit the form
// ============================================================
// Listening for the "keydown" event on the input means the user
// can press Enter instead of clicking the button — a small but
// important usability improvement.
passwordInput.addEventListener("keydown", function (event) {
  if (event.key === "Enter") {
    openPDF();
  }
});


// ============================================================
// BONUS — Clear the error state as soon as the user starts typing again
// ============================================================
// This gives instant visual feedback that their new input is being
// accepted, rather than leaving the red border visible while they type.
passwordInput.addEventListener("input", function () {
  clearError();
});