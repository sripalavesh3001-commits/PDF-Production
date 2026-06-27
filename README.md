# 🔒 PDF Protection App — CHR Document Portal

A beginner-friendly password-protected PDF server built with **Node.js** and **Express.js**.  
Designed for Chemical & Reaction Engineering students who want to share documents securely.

---

## How It Works

1. The user visits the website and enters an access code (password).
2. The browser sends the password to the **server** (not checked in the browser!).
3. The server validates it. Accepted codes: **25CHR001 to 25CHR057**.
4. If correct → the server issues a one-time token and the PDF opens in a new tab.
5. If incorrect → "Password is Incorrect!" is shown.

The PDF is never directly accessible by URL — it only loads after the server confirms a valid token.

---

## Project Structure

```
PDF-Protection/
├── package.json        ← Project info & dependencies list
├── server.js           ← Express backend (password logic lives here)
├── README.md           ← This file
├── public/
│   ├── index.html      ← The webpage structure
│   ├── style.css       ← All visual styling
│   └── script.js       ← Browser-side button / fetch logic
└── pdf/
    └── sample.pdf      ← ⬅ Place your PDF file here
```

---

## Setup Guide (Step by Step)

### Step 1 — Install Node.js

If you don't have Node.js yet, download and install it from:  
👉 https://nodejs.org  (choose the **LTS** version)

After installing, open a terminal (Command Prompt on Windows, Terminal on Mac/Linux) and confirm it works:

```bash
node --version
# Should print something like: v18.17.0
```

### Step 2 — Download or Clone This Project

Place the `PDF-Protection` folder somewhere convenient (e.g. your Desktop).

### Step 3 — Add Your PDF

Copy your PDF file into the `pdf/` folder and rename it `sample.pdf`.  
_(Or see "Changing the PDF filename" below to use a different name.)_

### Step 4 — Install Dependencies

Open your terminal, navigate into the project folder, and run:

```bash
cd path/to/PDF-Protection
npm install
```

This reads `package.json` and downloads Express.js into a new `node_modules/` folder.  
You only need to do this once.

### Step 5 — Start the Server

```bash
node server.js
```

You should see:
```
============================================
  PDF Protection Server is running!
  Open your browser and go to:
  http://localhost:3000
============================================
```

### Step 6 — Open the App

Open your browser and go to: **http://localhost:3000**

Enter any code from `25CHR001` to `25CHR057` to open the PDF.

---

## Changing the PDF Filename

Open `server.js` and find this line near the top:

```js
const PDF_FILENAME = "sample.pdf";
```

Change `"sample.pdf"` to whatever your file is called, e.g.:

```js
const PDF_FILENAME = "lab-report-unit-3.pdf";
```

Then make sure that file is inside the `pdf/` folder, and restart the server.

---

## Changing the Password Range

In `server.js`, find these lines:

```js
const PASSWORD_PREFIX = "25CHR";
const PASSWORD_MIN    = 1;
const PASSWORD_MAX    = 57;
```

- Change `PASSWORD_PREFIX` to change the fixed part of all passwords.
- Change `PASSWORD_MIN` / `PASSWORD_MAX` to shrink or grow the accepted range.

---

## Stopping the Server

In the terminal, press **Ctrl + C**.

---

## Troubleshooting

| Problem | Solution |
|---|---|
| `node: command not found` | Install Node.js from https://nodejs.org |
| `Cannot find module 'express'` | Run `npm install` inside the project folder |
| Page loads but PDF shows 404 | Make sure your PDF is in the `/pdf/` folder and the filename matches `PDF_FILENAME` in server.js |
| "Could not reach the server" in browser | Make sure `node server.js` is running in your terminal |
| Port 3000 already in use | Change `const PORT = 3000` in server.js to another number, e.g. `3001` |

---

## Security Notes (For the Curious!)

- Passwords are validated **server-side** in `server.js`. Someone reading the browser JavaScript (`script.js`) cannot discover which passwords are valid.
- The PDF is served only after the server issues a **short-lived token** (valid for 60 seconds, single-use). Guessing the `/get-pdf` URL without a valid token returns a 403 error.
- This is suitable for internal/classroom use. For a public-facing production system, you would add HTTPS, proper session management, and rate limiting.