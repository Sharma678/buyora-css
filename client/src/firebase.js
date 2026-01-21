// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";
import { getAnalytics } from "firebase/analytics";

// Your web app's Firebase configuration
const firebaseConfig = {
    apiKey: "AIzaSyCGoKTd1yf7WMiiyG2X6u31wMY1Sdh7-i4",
    authDomain: "buyora-ecom.firebaseapp.com",
    projectId: "buyora-ecom",
    storageBucket: "buyora-ecom.firebasestorage.app",
    messagingSenderId: "1088134147806",
    appId: "1:1088134147806:web:43b67658953635902cdc4f",
    measurementId: "G-91QXDZ1LXC"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const storage = getStorage(app);
const analytics = getAnalytics(app);

export { auth, db, storage, analytics };
