# 🔐 Private Chat

A real-time private chat app built with React + Firebase Realtime Database.

## ✨ Features
- 🔐 Password protected (`Ruthi@123`)
- 💬 Real-time messages via Firebase (both users see messages instantly)
- 🗑️ Messages auto-deleted when either user exits/closes the tab
- 📷 Image sharing
- 😊 Emoji picker
- 🌙 Beautiful dark UI

---

## 🚀 Setup (5 minutes)

### Step 1 — Create a Firebase project (FREE)

1. Go to https://console.firebase.google.com
2. Click **"Add project"** → name it anything → Create
3. Click **"Add app"** → choose **Web (</>)** → Register app
4. Copy the `firebaseConfig` object shown

### Step 2 — Enable Realtime Database

1. In Firebase Console → **Build** → **Realtime Database** → **Create database**
2. Choose a location → Start in **test mode**
3. Click **Rules** tab → set to:
```json
{
  "rules": {
    ".read": true,
    ".write": true
  }
}
```
4. Click **Publish**

### Step 3 — Paste your config

Open `src/firebaseConfig.js` and replace the placeholder values:

```js
const firebaseConfig = {
  apiKey:            "AIzaSy...",
  authDomain:        "your-project.firebaseapp.com",
  databaseURL:       "https://your-project-default-rtdb.firebaseio.com",
  projectId:         "your-project",
  storageBucket:     "your-project.appspot.com",
  messagingSenderId: "123456789",
  appId:             "1:123456789:web:abc123",
};
```

### Step 4 — Deploy

**Netlify (easiest — drag & drop):**
1. Run `npm install && npm run build`
2. Drag the `dist/` folder to https://netlify.com/drop

**Netlify (via Git):**
1. Push to GitHub
2. Import at netlify.com — build command is `npm run build`, publish dir is `dist`

**Vercel:**
1. Push to GitHub
2. Import at vercel.com — auto-detected, just deploy

---

## 🔑 Change Password

Open `src/App.jsx`, line 4:
```js
const PASSWORD = "Ruthi@123";
```

---

## 💻 Local Development

```bash
npm install
npm run dev
```

Open http://localhost:5173
