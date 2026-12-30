import { initializeApp, getApps, getApp, FirebaseApp } from 'firebase/app';
import { getAuth, Auth } from 'firebase/auth';
import { getFirestore, Firestore } from 'firebase/firestore';
import { getStorage, FirebaseStorage } from 'firebase/storage';

// Firebase configuration from environment variables
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || 'AIzaSy_demo_placeholder_key_vartenora',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || 'vartenora-news.firebaseapp.com',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || 'vartenora-news',
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || 'vartenora-news.appspot.com',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '100000000000',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || '1:100000000000:web:abcdef123456',
};

// Check if actual credentials have been supplied by the user
export const isFirebaseConfigured = Boolean(
  import.meta.env.VITE_FIREBASE_API_KEY &&
  import.meta.env.VITE_FIREBASE_PROJECT_ID &&
  !import.meta.env.VITE_FIREBASE_API_KEY.includes('placeholder')
);

// Initialize Firebase App safely (singleton pattern)
const app: FirebaseApp = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();

// Initialize Firebase Authentication instance
export const auth: Auth = getAuth(app);

// Initialize Firebase Firestore instance
export const db: Firestore = getFirestore(app);

// Initialize Firebase Storage instance
export const storage: FirebaseStorage = getStorage(app);

export default app;
