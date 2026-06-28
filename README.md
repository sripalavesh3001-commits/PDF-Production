# 📚 CHR PDF Study Portal

A secure, password-protected PDF study portal for Chemical & Reaction Engineering students.
Built with **Node.js**, **Express.js**, HTML, CSS, and JavaScript — no database, no framework.

---

## Features

- 🔐 Server-side password validation (25CHR001 – 25CHR057)
- 📁 5 unit folders on the dashboard
- 📄 PDF files listed per unit, opened in new tab
- 🛡️ Session-based login (PDFs inaccessible without login)
- 📱 Mobile responsive
- ☁️ Ready for Render deployment

---

## Project Structure

```
PDF-Study-Portal/
├── package.json          ← Dependencies (express, express-session)
├── server.js             ← Express backend
├── README.md
├── public/
│   ├── index.html        ← Login page
│   ├── dashboard.html    ← Unit folder grid
│   ├── unit.html         ← PDF list for a unit
│   ├── style.css         ← All styles
│   └── script.js         ← All browser logic
└── pdf/
    ├── Unit1/
    │   ├── Notes.pdf
    │   └── Assignment.pdf
    ├── Unit2/
    ├── Unit3/
    ├── Unit4/
    └── Unit5/
```

---

## Local Setup

### Step 1 — Install Node.js
Download from https://nodejs.org (LTS version)

### Step 2 — Install dependencies
```bash
cd PDF-Study-Portal
npm install
```

### Step 3 — Add your PDF files
Place PDFs inside the correct unit folder:
```
pdf/Unit1/Notes.pdf
pdf/Unit1/Assignment.pdf
pdf/Unit2/Lecture.pdf
...
```

### Step 4 — Start the server
```bash
node server.js
```

### Step 5 — Open in browser
```
http://localhost:3000
```

Enter any code from **25CHR001** to **25CHR057** to log in.

---

## Render Deployment

1. Push this project to a **GitHub repository**
2. Go to https://render.com and create a **New Web Service**
3. Connect your GitHub repo
4. Set the following:

| Setting | Value |
|---|---|
| **Build Command** | `npm install` |
| **Start Command** | `node server.js` |
| **Environment** | Node |

5. Add an **Environment Variable** in Render:

| Key | Value |
|---|---|
| `SESSION_SECRET` | any long random string, e.g. `myCHR2025superSecret!` |

6. Click **Deploy** — your site will be live in ~2 minutes!

---

## Adding or Renaming PDF Files

Simply add/remove `.pdf` files from the unit folders.
The server reads the folder dynamically — no code change needed.

## Adding More Units

In `server.js`, find this line:
```js
const UNITS = ["Unit1", "Unit2", "Unit3", "Unit4", "Unit5"];
```
Add more names, e.g. `"Unit6"`, and create the matching folder in `/pdf/`.

## Changing the Password Range

In `server.js`:
```js
const PASSWORD_PREFIX = "25CHR";
const PASSWORD_MIN    = 1;
const PASSWORD_MAX    = 57;
```

---

## Troubleshooting

| Problem | Fix |
|---|---|
| `EADDRINUSE` error | Port already in use. Run `taskkill /F /IM node.exe` (Windows) then restart |
| PDFs not showing | Make sure files are in `pdf/Unit1/` etc. and end in `.pdf` |
| Can't login | Make sure `node server.js` is running and you're at `http://localhost:3000` |
| Render deploy fails | Check the Build/Start commands are exactly `npm install` and `node server.js` |