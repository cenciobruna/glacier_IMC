import { initializeApp } from "firebase/app";
import { 
  getAuth, 
  GoogleAuthProvider,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  sendEmailVerification,
  updateProfile,
  signInWithPopup,
  sendPasswordResetEmail
} from "firebase/auth";
import { getFirestore } from "firebase/firestore";

// ============================================================================
// CREDENCIAIS DO FIREBASE
// Substitua os valores abaixo com as credenciais do seu projeto do Firebase.
// Você pode obter essas informações no console do Firebase:
// Configurações do Projeto > Geral > Seus aplicativos > Aplicativo Web
// ============================================================================
const firebaseConfig = {
  apiKey: "AIzaSyBiRxXgz8tCsmdhTxTWZlq-x9ARCgx1RUk",
  authDomain: "glacier-imc.firebaseapp.com",
  projectId: "glacier-imc",
  storageBucket: "glacier-imc.firebasestorage.app",
  messagingSenderId: "741713095372",
  appId: "1:741713095372:web:a32f0537fbc07d15997069"
};

// Inicializa o Firebase
const app = initializeApp(firebaseConfig);

// Inicializa e exporta o Firebase Auth e Firestore
export const auth = getAuth(app);
export const db = getFirestore(app);

// Provedor do Google para Sign-In
export const googleProvider = new GoogleAuthProvider();

// Exporta utilitários adicionais úteis
export {
  app,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  sendEmailVerification,
  updateProfile,
  signInWithPopup,
  sendPasswordResetEmail
};
