# n8n-quick-tray 🎛️

> **A beautiful, lightning-fast global hotkey & command palette tray companion for n8n Desktop and self-hosted instances.**

`n8n-quick-tray` is a native, ultra-lightweight desktop utility built with Electron. It sits quietly in your system tray and pops up a premium, glassmorphic search bar (similar to Raycast, Alfred, or Spotlight) whenever you press a global hotkey (default: `Alt + Space`). 

Use it to trigger local or cloud n8n workflows, run automation scripts, or capture inputs dynamically from anywhere in your operating system.

---

## ✨ Features

- **🎹 Global Hotkey (`Alt + Space`)** — Summon or hide the command palette instantly from any application.
- **🔮 Premium Glassmorphic UI** — Fully styled in dark mode with native backdrop filters (24px blur), soft borders, glowing neon accents, and modern typography (Outfit & Inter).
- **🔌 Automatic n8n Sync** — Connects to n8n's REST API to automatically import all active workflows that use HTTP/Webhook triggers.
- **⚡ Custom Manual Webhooks** — Register custom commands (e.g., `/note`, `/alert`) mapped to any webhook URL.
- **🧠 Dynamic Parameter Passing** — Type `/note Buy milk` in the search bar. The app parses the argument and sends it in the JSON body:
  ```json
  {
    "command": "/note",
    "text": "Buy milk",
    "timestamp": "2026-05-21T02:22:00.000Z"
  }
  ```
- **📏 Adaptive Height** — The palette resizes smoothly depending on the number of results, keeping your desktop clean.
- **🍇 Tray Control** — Right-click the purple glowing icon in the system tray to open settings or exit safely.

---

## 🚀 Getting Started

### Prerequisites
- Node.js installed (v16 or higher).

### Installation
```bash
# 1. Clone the repository
git clone https://github.com/dsc2q/n8n-quick-tray.git
cd n8n-quick-tray

# 2. Install dependencies
npm install

# 3. Start the application
npm start
```

---

## ⚙️ Configuration

Press `Ctrl + ,` or click the gear icon ⚙️ on the right side of the search bar to open the Settings Panel:

1. **n8n Base URL:** Set your local or remote n8n URL (e.g., `http://localhost:5678`).
2. **API Key (Optional):** Enter your n8n API Key (generate one under *Personal Settings -> API Keys* in n8n) to sync active workflows automatically.
3. **Global Shortcut:** Change the hotkey combination (e.g., `Alt+Space`, `Ctrl+Shift+P`).
4. **Custom Commands:** Map triggers (like `/todo` or `/log`) to specific webhook URLs.

Click **Save Settings** and the app will reload instantly!

---

## ⌨️ Controls & Shortcuts

- **`Alt + Space`**: Open / Close the palette.
- **`Arrow Up` / `Arrow Down`**: Navigate through the command list.
- **`Enter`**: Execute selected command.
- **`Escape`**: Hide the window.
- **`Ctrl + ,`**: Open settings panel.
- **`Ctrl + R`**: Refresh workflows from n8n API.

---

## 📂 Project Structure

- `main.js` — Main Electron process managing tray, global shortcuts, and frameless window boundaries.
- `preload.js` — Secure bridge isolating context and exposing IPC APIs to the renderer.
- `src/index.html` — Clean semantic structure for the palette and settings panels.
- `src/style.css` — High-fidelity styles (Glassmorphic blur, Outfit & Inter fonts, glowing borders, active state scales).
- `src/renderer.js` — Logical engine handling keyboard scrolling, live fuzzy filtering, axios HTTP triggers, and settings saving.
- `assets/tray-icon.png` — Purple tray icon indicator.

---

## 📄 License
MIT
