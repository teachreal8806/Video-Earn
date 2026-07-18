import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { initializeFirestore } from 'firebase/firestore';

export const firebaseConfig = {
  apiKey: "AIzaSyDtdL6NM1vthqRVEoUOk01qvUDzxg6zHNM",
  authDomain: "gen-lang-client-0592565341.firebaseapp.com",
  projectId: "gen-lang-client-0592565341",
  storageBucket: "gen-lang-client-0592565341.firebasestorage.app",
  messagingSenderId: "692526177459",
  appId: "1:692526177459:web:5ec73d64305720866964c6"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Firestore with custom databaseId as third parameter
const db = initializeFirestore(app, {}, "ai-studio-9b8c40f3-707d-481d-9009-b7a7359775af");

const auth = getAuth(app);

export { app, db, auth };
