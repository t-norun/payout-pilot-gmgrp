// src/lib/firebase.ts
import { initializeApp, getApps, getApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

// Firebase コンソールからコピーした設定情報を直接貼り付ける
const firebaseConfig = {
  apiKey: "AIzaSyD_ij_0I5hkPN-WM4AMalfvVvsOGj7829Q",
  authDomain: "payout-pilot-gmgrp.firebaseapp.com",
  projectId: "payout-pilot-gmgrp",
  storageBucket: "payout-pilot-gmgrp.appspot.com",
  messagingSenderId: "52270430711",
  appId: "1:52270430711:web:dce90fbca0da3fb89956f2"
};

// Initialize Firebase
let app;
if (!getApps().length) {
  try {
    app = initializeApp(firebaseConfig);
  } catch (e) {
    console.error("Firebase initialization error: ", e);
  }
} else {
  app = getApp();
}

const auth = app ? getAuth(app) : null;
const db = app ? getFirestore(app) : null;

export { app, auth, db };
