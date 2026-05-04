import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyBpVnMusF1l5UIDM3zNTvG_AnVWvVri5u4",
  authDomain: "calculador-acd64.firebaseapp.com",
  projectId: "calculador-acd64",
  storageBucket: "calculador-acd64.firebasestorage.app",
  messagingSenderId: "1018676583742",
  appId: "1:1018676583742:web:a5a9bda1839243749ae06f"
};

// Inicializar Firebase
const app = initializeApp(firebaseConfig);

// Inicializar y exportar Firestore
export const db = getFirestore(app);
