# NotAuthorised — Face Privacy Lock

A Manifest V3 browser extension for **Chrome**, **Brave**, and **Edge** that locks sensitive websites behind a blank screen until your face is authenticated locally via webcam.

All face detection and matching run **100% locally in your browser** using bundled models—no images, video, or biometric data ever leave your device.

## Features

- **Instant Network-Level Blocking**: Uses `declarativeNetRequest` dynamic rules to intercept protected domains before any page content loads.
- **First-Time Face Enrollment**: Automatically opens `setup.html` on install to capture 3 face samples and store 128-dimensional numerical descriptors locally in `chrome.storage.local`.
- **Blank-Screen Webcam Gate**: Redirects locked sites to a blank dark screen (`lock.html`), activates your webcam, verifies your face against the stored descriptors, and opens the site on match.
- **Default Protected Sites**:
  - `chatgpt.com` / `chat.openai.com`
  - `gemini.google.com`
  - `instagram.com`
  - `mail.google.com`
- **Customizable Controls**: Click the extension icon (`popup.html`) to toggle protection, add/remove domains, set the unlock duration (`5 minutes`, `15 minutes`, `1 hour`, or `Until browser closes`), lock all sites immediately, or re-enroll your face.

## Installation (Developer Mode — Free)

No Chrome Web Store account is required. You can load this extension directly in Chrome, Brave, or Edge:

1. **Download or clone this repository** to a local folder (e.g. `NotAuthorised`).
2. **Open the Extensions page** in your browser:
   - **Chrome**: `chrome://extensions`
   - **Brave**: `brave://extensions`
   - **Edge**: `edge://extensions`
3. **Enable Developer mode** (toggle in the top-right corner on Chrome/Brave, or left sidebar/top-right on Edge).
4. Click **Load unpacked** and select the `NotAuthorised` project folder.
5. **Enroll your face**:
   - The setup page (`setup.html`) opens automatically after installation.
   - Allow **webcam access** when prompted.
   - Look directly at the camera in good lighting and click **Enroll Face**.

## Usage

1. Open any protected site (e.g., `https://chatgpt.com` or `https://mail.google.com`).
2. A blank dark screen appears while your webcam turns on and verifies your face.
3. Once matched, the site unlocks for your configured duration and opens automatically.
4. Use the extension popup anytime to:
   - Add or remove protected domains
   - Change the unlock timeout
   - Click **Lock All Now** to immediately re-lock all sites
   - Click **Re-enroll Face** to update your stored face descriptors

## Project Structure

- `manifest.json` — Extension manifest (Manifest V3)
- `background.js` — Manages `declarativeNetRequest` redirect rules, alarms, and unlock state
- `config.js` — Default domains, settings, and storage helpers
- `face-helper.js` — Local `@vladmandic/face-api` model loader, camera controls, and descriptor matching
- `setup.html` / `setup.js` — First-time face enrollment page
- `lock.html` / `lock.js` — Blank privacy screen and webcam verification gate
- `popup.html` / `popup.js` — Extension popup settings UI
- `lib/` & `models/` — Bundled `face-api.js` and local neural network weights
- `icons/` — Extension icons (`16x16`, `48x48`, `128x128`)
