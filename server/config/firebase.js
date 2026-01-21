const admin = require('firebase-admin');
const dotenv = require('dotenv');

dotenv.config();

// Initialize Firebase Admin SDK
// Expects:
// 1. GOOGLE_APPLICATION_CREDENTIALS path in env pointing to serviceAccountKey.json
// OR
// 2. Individual FIREBASE_ env vars if we manually construct the cert object.
// For simplicity, we'll try to load serviceAccountKey.json if it exists, otherwise warn.

let serviceAccount;
try {
    serviceAccount = require('../serviceAccountKey.json');
} catch (error) {
    if (process.env.FIREBASE_SERVICE_ACCOUNT) {
        serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT);
    } else {
        console.warn('WARNING: serviceAccountKey.json not found and FIREBASE_SERVICE_ACCOUNT not set. Firebase Admin may fail to authenticate.');
    }
}

if (!admin.apps.length) {
    if (serviceAccount) {
        admin.initializeApp({
            credential: admin.credential.cert(serviceAccount),
            // storageBucket: process.env.FIREBASE_STORAGE_BUCKET // Optional: 'your-project-id.appspot.com'
        });
        console.log('Firebase Admin Initialized with Service Account');
    } else {
        // Fallback for default google env or error
        admin.initializeApp();
        console.log('Firebase Admin Initialized with default credentials');
    }
}

const db = admin.firestore();
const auth = admin.auth();
const storage = admin.storage();

module.exports = { db, auth, storage, admin };
