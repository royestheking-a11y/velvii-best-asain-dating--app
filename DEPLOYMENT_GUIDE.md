# 🚀 Deployment Guide: Velvii Premium Dating App

This guide walks you through deploying your **Frontend to Vercel** and **Backend to Render**, while keeping everything connected (MongoDB, Cloudinary, Socket.io, WebRTC).

---

## ✅ Prerequisites

Ensure you have the following ready:
1.  **GitHub Repository**: Your code must be pushed to GitHub (make sure the repo is public or you grant access).
2.  **MongoDB Atlas URI**: Your database connection string.
3.  **Cloudinary Keys**: Cloud Name, API Key, API Secret.
4.  **Google AI Keys**: (Optional if hardcoded, but recommended)

---

## 1️⃣ Backend Deployment (Render)

We deploy the server first so we can get the API URL.

1.  **Sign in to [Render](https://render.com/)**.
2.  Click **New +** -> **Web Service**.
3.  Connect your **GitHub Repository**.
4.  **Configure the Service**:
    *   **Name**: `velvii-backend` (or similar)
    *   **Region**: Choose one close to your users (e.g., Singapore/Ohio).
    *   **Branch**: `main` (or master)
    *   **Root Directory**: `.` (Leave empty or dot)
    *   **Runtime**: `Node`
    *   **Build Command**: `npm install`
    *   **Start Command**: `node server/index.js`
5.  **Environment Variables** (Scroll down to "Advanced" or "Environment Variables"):
    Add the following keys:
    *   `MONGO_URI`: `mongodb+srv://...` (Your full connection string)
    *   `FRONTEND_URL`: `https://your-vercel-app.vercel.app` (You don't have this yet, so put `*` for now, or come back and update it later. **Recommendation: Put `*` initially to test**).
    *   `PORT`: `3000` (Render sets this automatically, but good to know).
6.  **Click "Create Web Service"**.
7.  **Wait for Deployment**: valid logs should show "SERVER RUNNING on port..." and "MongoDB Connected".
8.  **Copy the Backend URL**: It will look like `https://velvii-backend.onrender.com`.

---

## 2️⃣ Frontend Deployment (Vercel)

Now we deploy the React/Vite frontend.

1.  **Sign in to [Vercel](https://vercel.com/)**.
2.  Click **"Add New..."** -> **Project**.
3.  Import your **GitHub Repository**.
4.  **Configure Project**:
    *   **Framework Preset**: Vite (should detect auto).
    *   **Root Directory**: `.` (Leave default).
5.  **Environment Variables**:
    *   **Name**: `VITE_API_URL`
    *   **Value**: `https://velvii-backend.onrender.com/api` (Paste your Render URL and add `/api` at the end).
    *   *Note: logic in app creates Socket URL by removing `/api`, so it connects to `https://velvii-backend.onrender.com` automatically.*
6.  **Click "Deploy"**.
7.  **Wait**: Vercel will build and assign a domain (e.g., `velvii-dating-app.vercel.app`).

---

## 3️⃣ Final Connections

1.  **Update Backend CORS** (Important for Security):
    *   Go back to **Render Dashboard** -> Environment Variables.
    *   Update `FRONTEND_URL` to your actual Vercel domain (e.g., `https://velvii-dating-app.vercel.app`).
    *   **Redeploy** Render (Manual Deploy -> Clear Cache & Deploy usually safest).

2.  **Verify Connections**:
    *   Open Vercel App URL.
    *   **Smart Cache**: First load might show Splash. Reload -> Should be instant/skip splash.
    *   **Login**: Try logging in. It should talk to Render -> MongoDB.
    *   **Images**: Upload a photo. Should go to Cloudinary.
    *   **Realtime**: Open app in two different browsers (Incognito). Send a message. It should appear instantly via Socket.io.

---

## 🛑 Troubleshooting

*   **"Network Error" / CORS Error**:
    *   Check if `FRONTEND_URL` in Render matches your Vercel URL exactly (no trailing slash usually).
    *   Check browser console (F12).
*   **Socket not connecting**:
    *   Ensure `VITE_API_URL` in Vercel is https (not http).
*   **Render "Build Failed"**:
    *   Check "Logs". If it says "module not found", I might have missed adding it to `package.json` (I added `@google/generative-ai` and `dotenv` for you already).

---

## ⚡ Performance Note
Render supplies `RENDER_EXTERNAL_URL` to the backend. While the process is running, it checks its public `/api/health` endpoint every 10 minutes. Set `RENDER_SELF_PING=false` to disable it. A stopped process cannot send a heartbeat. Use an always-on Render instance when uninterrupted availability is required. The health endpoint returns HTTP 503 while MongoDB is disconnected.

## Mobile projects

The web app uses bottom navigation on phones and a sidebar on desktop. The production web build includes a service worker and manifest for browser installation over HTTPS.

The `ios` and `android` directories are Capacitor projects. Set `VITE_API_URL` in `.env.production` to the externally reachable HTTPS API endpoint, including the `/api` path. Configure the backend's `NATIVE_APP_ORIGINS` with `capacitor://localhost,https://localhost` to accept requests from the default iOS and Android WebViews.

Run `npm run native:sync` to build the web app and copy it into both projects. Open the synced projects with `npx cap open ios` or `npx cap open android`. Build and sign in Xcode or Android Studio using your own signing credentials and bundle identifier if required. The bundled app uses the same backend as the browser, so account and chat data stay shared.

Before a store release, configure and test email verification, image uploads, OAuth, notifications, camera, microphone, and location on physical devices. The current browser OAuth and Web Push integrations need native equivalents for in-app Google sign-in and native push delivery.

### Account settings sessions

Set a long random `ACCOUNT_SESSION_SECRET` on the backend and share it across instances. If it is unset, the app persists a randomly generated signing key in MongoDB and reuses it across restarts. The app renews valid sessions when they have seven days or less remaining, up to 30 days from renewal. Changing the signing key invalidates existing sessions. Users signed in with the old process-only key may need to sign in once after the update.

### Local integrations

Point `VITE_API_URL` to `http://localhost:3001/api` and `VITE_SOCKET_URL` to `http://localhost:3001` when testing the local stack. Use a disposable database for write tests. Check the Atlas connection separately before changing `MONGO_URI` to a shared database.

Set Cloudinary, Gemini, VAPID, and session secrets on the backend only. The frontend receives the public Google OAuth client ID, the EmailJS public settings, and `VITE_PUBLIC_VAPID_KEY`. Keep private credentials out of every `VITE_` variable. Configure Google OAuth with the frontend origin for each environment. Use newly rotated credentials for deployment.

### Google sign-in

Use the same Google web OAuth client ID for `VITE_GOOGLE_CLIENT_ID` on the frontend and `GOOGLE_CLIENT_ID` on the backend. Add each browser origin to the OAuth client's authorized JavaScript origins, including the local development origin if you test a real local sign-in. The browser sends an ID token to Velvii, and the backend checks its audience and verified email before creating a session. Native Capacitor builds need a native Google sign-in integration.
