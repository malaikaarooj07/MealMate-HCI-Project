# Running MealMate on Windows using VS Code

MealMate includes three connected parts in one clean repository:
1. **Express + SQLite Backend (`server.ts`, `server/`)** — REST API with real persistent SQLite storage (`data/mealmate.db`).
2. **React Website (`src/`)** — All 10 responsive website pages plus an interactive in-browser 10-screen Mobile App Preview.
3. **React Native + Expo Mobile App (`mobile/`)** — All 10 native mobile screens connecting to the exact same backend.

---

## Prerequisites

Install on Windows:
1. **Node.js 22 LTS or newer** (required for built-in `node:sqlite`): https://nodejs.org/
2. **Visual Studio Code**: https://code.visualstudio.com/
3. **Expo Go app** on your Android or iPhone (optional, for physical device testing).

Verify Node in VS Code Terminal (`Ctrl + ~`):
```powershell
node -v
npm -v
```

---

## Part 1: Run the Backend + Website (10 Pages)

1. Open the `MealMate` folder in VS Code (`File > Open Folder`).
2. Open the integrated terminal (`Terminal > New Terminal`).
3. Install dependencies:
   ```powershell
   npm install
   ```
4. Start the Express + SQLite API server and React web frontend together:
   ```powershell
   npm run dev
   ```
5. Open your browser at:
   ```
   http://localhost:3000
   ```
   The first launch automatically creates `data/mealmate.db` and seeds 12 realistic recipes, 3 sample home cooks, reviews, favorites, a weekly meal plan, and a starter grocery checklist.

   **Demo account:** Click **"Continue as Claire Bennett (Demo Account)"** on the Sign In page, or register a brand-new account.

---

## Part 2: Run the React Native Expo Mobile App (10 Screens)

Keep the backend terminal running from Part 1, then open a **second** terminal in VS Code:

1. Move into the `mobile` folder and install dependencies:
   ```powershell
   cd mobile
   npm install
   ```
2. Find your computer's Wi-Fi IPv4 address (for testing on a physical phone):
   ```powershell
   ipconfig
   ```
   Copy your **IPv4 Address** (for example `192.168.1.15`).
3. Open `mobile/src/api.ts` and update `API_BASE_URL`:
   - **Physical phone (Expo Go):** `http://192.168.1.15:3000`
   - **Android Emulator:** `http://10.0.2.2:3000`
   - **iOS Simulator:** `http://localhost:3000`
4. Start Expo:
   ```powershell
   npx expo start
   ```
5. Scan the QR code with **Expo Go** (Android/iOS), or press `a` for Android Emulator.

---

## Useful Commands

| Purpose | Command |
| :--- | :--- |
| Start Website + Express/SQLite API | `npm run dev` |
| Type-check Website + Server | `npm run lint` |
| Production build of Website | `npm run build` |
| Start Expo Mobile App | `cd mobile && npx expo start` |
| Check API health | Open `http://localhost:3000/api/health` |

## Troubleshooting on Windows

- **SQLite warning in terminal:** Node 22 prints a harmless experimental warning for `node:sqlite`. No extra native compiler or Visual Studio Build Tools are required.
- **Phone cannot reach API:** Make sure both your phone and Windows PC are on the same Wi-Fi network and allow Node.js / port `3000` through Windows Defender Firewall.
- **Reset sample database:** Stop the server, delete `data/mealmate.db`, and run `npm run dev` again to regenerate fresh seed data.
