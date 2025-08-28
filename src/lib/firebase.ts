// src/lib/firebase.ts
import { initializeApp, getApps, getApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

// Firebase App Hosting が提供する環境変数を直接使用
let firebaseConfig = {};
try {
  // 環境変数が JSON 文字列として提供されることを想定
  if (process.env.FIREBASE_WEBAPP_CONFIG) {
    firebaseConfig = JSON.parse(process.env.FIREBASE_WEBAPP_CONFIG);
  } else {
     console.warn("FIREBASE_WEBAPP_CONFIG is not defined. Firebase might not initialize correctly on the server.");
     // Fallback for local development if you use a different method (e.g., individual .env.local keys)
     firebaseConfig = {
        apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
        authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
        projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
        storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
        messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
        appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID
      };
  }
} catch (e) {
  console.error("Failed to parse FIREBASE_WEBAPP_CONFIG:", e);
}

// Initialize Firebase
let app;
if (Object.keys(firebaseConfig).length > 0 && (firebaseConfig as any).apiKey) {
  if (!getApps().length) {
    app = initializeApp(firebaseConfig);
  } else {
    app = getApp();
  }
} else {
  console.error("Firebase web app config is missing or invalid. The app will not be initialized.");
}

const auth = app ? getAuth(app) : null;
const db = app ? getFirestore(app) : null;

export { app, auth, db };
