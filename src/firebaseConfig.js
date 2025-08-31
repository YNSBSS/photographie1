// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getAnalytics } from "firebase/analytics";
import { getFirestore } from "firebase/firestore"; // Import Firestore
import { getAuth } from "firebase/auth"; // Import Firebase Authentication (if needed)
// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyBFq6gzACbMYmGJUIaU8n7FQXeXEX2tfCI",
  authDomain: "photographie1-2bda2.firebaseapp.com",
  projectId: "photographie1-2bda2",
  storageBucket: "photographie1-2bda2.firebasestorage.app",
  messagingSenderId: "508066506633",
  appId: "1:508066506633:web:6362a0662d421268806358",
  measurementId: "G-4RYW2JBLD2"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const analytics = getAnalytics(app);
const db = getFirestore(app); // Initialize Firestore
const auth = getAuth(app); // Initialize Firebase Authentication (if needed)

export { app, analytics, db , auth };

