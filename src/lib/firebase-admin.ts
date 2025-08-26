
import * as admin from 'firebase-admin';

const serviceAccount = process.env.FIREBASE_SERVICE_ACCOUNT_KEY
  ? JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_KEY)
  : null;

if (!admin.apps.length) {
    if (serviceAccount) {
        admin.initializeApp({
            credential: admin.credential.cert(serviceAccount),
        });
    } else {
        console.warn("Firebase Admin SDK service account key not found. Some server-side Firebase features may not work.");
        // Initialize without credentials for local dev if needed, 
        // but some features like auth verification will fail.
        admin.initializeApp();
    }
}

export const adminApp = admin.apps[0]!;
export const adminAuth = admin.auth(adminApp);
export const adminDb = admin.firestore(adminApp);
