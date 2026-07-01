import { initializeApp, getApps, getApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

// Fill these in from your Firebase project (Project settings → General → Your apps → SDK setup).
// See SETUP_FIREBASE.md for step-by-step instructions to create a free project.
// You can either paste values directly here, or (recommended) set them as
// environment variables in Vercel / a local .env file — see .env.example.
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || "PASTE_API_KEY_HERE",
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || "PASTE_AUTH_DOMAIN_HERE",
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || "PASTE_PROJECT_ID_HERE",
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || "PASTE_STORAGE_BUCKET_HERE",
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || "PASTE_SENDER_ID_HERE",
  appId: import.meta.env.VITE_FIREBASE_APP_ID || "PASTE_APP_ID_HERE",
};

// Set by you before deploying (also see SETUP_FIREBASE.md). Anyone who knows this
// code can sign up as an admin, so keep this repo private if that's a concern, and
// change the code each term. This is a lightweight gate suitable for a trusted
// classroom setting, not a high-security access control system.
export const ADMIN_INVITE_CODE = import.meta.env.VITE_ADMIN_INVITE_CODE || "change-this-admin-code";

const primaryApp = getApps().find((a) => a.name === "[DEFAULT]") || initializeApp(firebaseConfig);
const secondaryApp = getApps().find((a) => a.name === "secondary") || initializeApp(firebaseConfig, "secondary");

export const auth = getAuth(primaryApp);
export const secondaryAuth = getAuth(secondaryApp);
export const db = getFirestore(primaryApp);
