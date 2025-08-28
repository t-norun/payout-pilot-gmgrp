// src/lib/firebase.ts
import { initializeApp, getApps, getApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

// firebaseConfigを直接定義するのではなく、関数で取得する
function getFirebaseConfig() {
  const config = {
    apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
    authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
    projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
    storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
    messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
    appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID
  };

  // ビルドプロセス中にAPIキーがない場合にエラーを回避
  if (!config.apiKey) {
    console.warn("Firebase API key is not defined during build. This is expected.");
  }

  return config;
}

// Initialize Firebase
let app;
if (!getApps().length) {
  try {
    app = initializeApp(getFirebaseConfig());
  } catch (e) {
    console.error("Firebase initialization error: ", e);
  }
} else {
  app = getApp();
}

const auth = app ? getAuth(app) : null;
const db = app ? getFirestore(app) : null;

export { app, auth, db };
