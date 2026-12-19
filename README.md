# WA Privacy Blur

A production-grade, zero-build-step, cross-browser WebExtension (Manifest V3) for **WhatsApp Web** that blurs conversations and reveals them on mouse hover with configurable timing.

---

## Features

- **Universal Browser Compatibility**: Runs on Chrome, Edge, Brave, Opera, Firefox (109+), and Safari (via WebExtension converter).
- **Configurable Hover-to-Reveal Timing**: Control the exact hover-gone delay (`0 ms` – `3000 ms`) and blur intensity (`2 px` – `24 px`).
- **Active Chat Screen Blur**: Blurs the entire active conversation pane (`#main`) as one unified area.
- **Per-Chat Sidebar Blur**:
  - **Combined Mode**: Each chat row blurs and unblurs as a single area.
  - **Separate Mode**: Username + profile picture blur/unblur independently from the message preview underneath.
- **Live Updates**: Changes in the popup apply immediately to all open WhatsApp Web tabs without reloading.

---

## Project Structure

```text
.
├── manifest.json                     # Manifest V3 cross-browser configuration
├── README.md                         # Documentation & installation guide
└── src
    ├── background
    │   └── service-worker.js         # API Gateway (routes endpoints & broadcasts events)
    ├── content
    │   ├── blur-engine.js            # Content-script client applying policy & CSS variables
    │   ├── dom-observer.js           # Resilient MutationObserver for WhatsApp Web's DOM
    │   └── styles
    │       └── blur.css              # Scoped GPU-accelerated blur & hover-delay rules
    ├── popup
    │   ├── popup.html                # Extension control panel markup
    │   ├── popup.css                 # Light/dark theme styles
    │   └── popup.js                  # Popup controller communicating with API Gateway
    ├── services
    │   ├── blur-policy-service.js    # Microservice computing blur policies & CSS vars
    │   └── storage-service.js        # Microservice managing persistence & validation
    └── shared
        ├── browser-adapter.js        # Unified Promise-based browser.*/chrome.* adapter
        └── contracts.js              # API endpoints, defaults, and schema limits
```

---

## Architecture & Microservices

The extension follows an **in-extension API Gateway + Microservices** pattern over `runtime.sendMessage`:

```text
Popup UI / Content Script
        │  (runtime.sendMessage)
        ▼
Background API Gateway (src/background/service-worker.js)
   ├── api/v1/settings/get        ──► StorageService (src/services/storage-service.js)
   ├── api/v1/settings/update     ──► StorageService + Broadcasts events/v1/settings-changed
   ├── api/v1/blur-policy/compute ──► BlurPolicyService (src/services/blur-policy-service.js)
   └── api/v1/health              ──► Gateway Health Check
```

### Design Principles
- **Single Responsibility Principle (SRP)**: Storage, policy computation, DOM observation, blur rendering, and UI are isolated into dedicated modules.
- **Adapter Pattern & Dependency Inversion**: All browser APIs are accessed through `browser-adapter.js`, keeping services decoupled from browser-specific globals.
- **Contract-First Design**: Endpoints, defaults, and validation bounds are centralized in `contracts.js`.
- **Observer / Pub-Sub**: Settings updates are broadcast from the API Gateway to all active WhatsApp Web tabs in real time.

---

## Installation Guide (All Browsers)

Because this extension uses native ES2022+ JavaScript with **zero build step**, you can attach it directly to any browser in seconds.

### 1. Google Chrome
1. Open `chrome://extensions` in your address bar.
2. Enable **Developer mode** (toggle in the top-right corner).
3. Click **Load unpacked**.
4. Select the project root folder (the folder containing `manifest.json`).

### 2. Microsoft Edge
1. Open `edge://extensions` in your address bar.
2. Enable **Developer mode** (toggle in the left sidebar).
3. Click **Load unpacked**.
4. Select the project root folder.

### 3. Brave
1. Open `brave://extensions` in your address bar.
2. Enable **Developer mode** (toggle in the top-right corner).
3. Click **Load unpacked**.
4. Select the project root folder.

### 4. Opera
1. Open `opera://extensions` in your address bar.
2. Enable **Developer mode** (toggle in the top-right corner).
3. Click **Load unpacked**.
4. Select the project root folder.

### 5. Mozilla Firefox (v109+)
1. Open `about:debugging#/runtime/this-firefox` in your address bar.
2. Click **Load Temporary Add-on...**.
3. Select the `manifest.json` file inside the project root folder.

### 6. Apple Safari (macOS)
1. Ensure Xcode is installed on macOS.
2. Convert the WebExtension into a Safari App Extension using Apple's converter:
   ```bash
   xcrun safari-web-extension-converter /path/to/this/folder
   ```
3. Build and run the generated Xcode project, then enable **WA Privacy Blur** in **Safari → Settings → Extensions**.

---

## Usage

1. Open [WhatsApp Web](https://web.whatsapp.com).
2. Click the **WA Privacy Blur** icon in your browser toolbar.
3. Toggle:
   - **Blur active chat screen** (single blur area over the open conversation).
   - **Blur chat list** (per-chat blur in the sidebar).
   - **Separate username/photo & message** (unblur name/avatar independently from the message preview).
4. Adjust **Hover reveal delay** (`0–3000 ms`) and **Blur intensity** (`2–24 px`).
