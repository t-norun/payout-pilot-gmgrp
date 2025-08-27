
import * as admin from 'firebase-admin';

// This function attempts to initialize Firebase Admin SDK.
// It's structured to prevent build/deployment failures if the service account key is missing.
const initializeAdmin = () => {
  // Prevent re-initialization
  if (admin.apps.length) {
    return;
  }

  // The service account key is expected to be in environment variables.
  const serviceAccountKey = process.env.FIREBASE_SERVICE_ACCOUNT_KEY;

  if (serviceAccountKey) {
    try {
      const serviceAccount = JSON.parse(serviceAccountKey);
      admin.initializeApp({
        credential: admin.credential.cert(serviceAccount),
      });
    } catch (error) {
      console.error("Failed to parse FIREBASE_SERVICE_ACCOUNT_KEY. Make sure it's a valid JSON string.", error);
    }
  } else {
    // This will be the case on Firebase App Hosting if the secret is not set.
    // It allows the app to build and deploy, but admin features will not be available.
    console.warn("FIREBASE_SERVICE_ACCOUNT_KEY not found. Firebase Admin features will be unavailable.");
  }
};

// Initialize on load.
initializeAdmin();

// Export the initialized app, auth, and db, even if initialization failed.
// The consumer of these exports should handle cases where they are not fully functional.
export const adminApp = admin.apps[0] || null;
export const adminAuth = adminApp ? admin.auth(adminApp) : null;
export const adminDb = adminApp ? admin.firestore(adminApp) : null;
