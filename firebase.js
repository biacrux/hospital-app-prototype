import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyAZFtDh6Oq7QfAjAaWxXVGOEV6Lsdfc_tk",
  authDomain: "hospital-5b17b.firebaseapp.com",
  projectId: "hospital-5b17b",
  storageBucket: "hospital-5b17b.firebasestorage.app",
  messagingSenderId: "320270920954",
  appId: "1:320270920954:web:f97e0a77abeb1dd633ed43",
  measurementId: "G-ZS70331S2X"
};

// Inicializar a app Firebase
const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);


export default app;

