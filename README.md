# GREENGILLINK Art Portfolio

A lightweight art portfolio website designed for GitHub Pages / Netlify / Vercel hosting.

## Folder Structure

```text
greengillink-portfolio/
├── index.html                  # Main HTML entry point
├── README.md                   # Setup & GitHub Pages deployment guide
└── assets/
    ├── css/
    │   └── styles.css          # Layout, dithered pixel header, gallery & modals
    ├── js/
    │   ├── app.js              # Gallery filtering, lightbox, upload/delete logic
    │   └── firebase-config.js  # Firebase credentials & artist password ("Snail.shell")
    └── images/
        └── .gitkeep            # Optional folder for static assets
```

## Features

- **Visitor Access:** Visitors can browse all works (**Portfolio**), filter by **Digital** or **Traditional** via the top-left hamburger menu, open artworks in a fullscreen lightbox, and visit `@greengillink` on Instagram.
- **Artist Upload Mode:** Clicking **Artist Login** in the footer prompts for the password (`Snail.shell`) to unlock the upload dashboard and delete buttons.

## Deploying to GitHub Pages

1. Create a new repository on GitHub (e.g., `greengillink-portfolio`) and upload all files from this folder.
2. Go to **Settings > Pages**, select the `main` branch and `/ (root)` folder, and click **Save**.
3. **Connecting Cloud Storage (Required so uploaded art is visible to all visitors):**
   - Create a free project at [Firebase Console](https://console.firebase.google.com/).
   - Enable **Firestore Database** and **Storage**.
   - Paste your Firebase config object into `assets/js/firebase-config.js`.
