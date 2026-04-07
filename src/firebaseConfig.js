// ============================================================
//  STEP 1 — Create a FREE Firebase project:
//  https://console.firebase.google.com
//
//  STEP 2 — In your project:
//    • Click "Add app" → Web
//    • Enable Realtime Database (Build → Realtime Database → Create)
//    • Set Rules to:
//        { "rules": { ".read": true, ".write": true } }
//      (for private use only — both users know the password)
//
//  STEP 3 — Paste YOUR config values below (Project Settings → Your apps)
// ============================================================

const firebaseConfig = {
  apiKey:            "YOUR_API_KEY",
  authDomain:        "YOUR_PROJECT_ID.firebaseapp.com",
  databaseURL:       "https://YOUR_PROJECT_ID-default-rtdb.firebaseio.com",
  projectId:         "YOUR_PROJECT_ID",
  storageBucket:     "YOUR_PROJECT_ID.appspot.com",
  messagingSenderId: "YOUR_SENDER_ID",
  appId:             "YOUR_APP_ID",
};

export default firebaseConfig;
