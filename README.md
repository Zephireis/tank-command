# Tank Command

Ever wanted to play both **Tankpit** and **uTanks** at the same time and stay in Discord chat? Now you can!

**Tank Command** is a lightweight desktop client that puts Tankpit and uTanks side-by-side in always-alive tabs alongside a resizable Discord relay chat, quick tactical macros, and a unified live in-game message feed.
<img width="1916" height="1010" alt="image" src="https://github.com/user-attachments/assets/b502d8d6-f101-4ec8-87c7-cdd274ee0c29" />
<img width="1919" height="1009" alt="Screenshot 2026-12-22 205316" src="https://github.com/user-attachments/assets/31d46fef-e2be-4f27-b307-33f2719790ac" />




---

## Features

- **Dual Always-Alive Game Tabs:** Switch instantaneously between **Tankpit** and **uTanks** without losing your session or reloading the page. Background throttling is disabled so both games stay live.
- **Tab Hit Alerts:** Background hit detection watches both games for incoming hits, shots, or deactivation messages and flashes a red `HIT!` badge on the inactive game's tab.
- **Integrated Discord Chat Relay:** Built-in Socket.IO sidebar that syncs live messages, avatars, timestamps, and Markdown formatting with your community's Discord channel.
- **Quick Macros & Coordinate Pings:**
  - Ping coordinates directly to Discord (e.g., `210,217`) with one click.
  - Built-in quick-call buttons: **Team up**, **Make base**, **Backup**, and **Enemy!**.
- **Unified In-Game Messages Feed:**
  - Captures and logs live events from both Tankpit and uTanks in a single color-coded panel.
  - Highlights incoming hit alerts in red.
  - Includes a built-in **OCR** button (`tesseract.js`) to scan and pull text directly from the active game window.
- **Resizable & Hideable Split Sidebar:** Drag the splitter bar to resize Discord chat vs. In-Game Messages, double-click to reset 50/50, or hide either pane completely.
- **Handy Game Toolbar:**
  - Live session timer (`00:00:00`)
  - Per-view zoom controls (`-`, `100%`, `+`)
  - Mute toggle
  - One-click **Shot** button to copy a screenshot of the active game directly to your clipboard
  - Optional **DOM Chat Relay** toggle to forward visible in-game chat to Discord
  - **Pin** button (Always on Top)
  - Reload active game & collapse Sidebar

---

## Installation & Updates

1. Download the latest release from the **[Releases page](https://github.com/Zephireis/tank-command/releases/latest)**.
2. Extract the `.zip` archive (or run the setup file if provided).
3. Launch **Tank Command**.
4. Use the **Download** button in the top toolbar to check for new versions—it automatically highlights when a newer GitHub release tag is available and opens the releases page in your browser.

---

## Running From Source

```bash
git clone [https://github.com/Zephireis/tank-command.git](https://github.com/Zephireis/tank-command.git)
cd tank-command
npm install
npm start
