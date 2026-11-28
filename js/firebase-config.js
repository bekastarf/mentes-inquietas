
import { initializeApp, getApps, getApp } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";

const firebaseConfig = {
    apiKey: "AIzaSyCsVhmL-ra81-SEnaNcdSq-a3FYWTUilMw",
    authDomain: "mentes-inquietas-6de1a.firebaseapp.com",
    projectId: "mentes-inquietas-6de1a",
    storageBucket: "mentes-inquietas-6de1a.firebasestorage.app",
    messagingSenderId: "62195041532",
    appId: "1:62195041532:web:e7d0964478445a85834379"
};

const app = getApps().length ? getApp() : initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);
