// firebase-config.js
import { initializeApp } from "https://www.gstatic.com/firebasejs/9.6.1/firebase-app.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/9.6.1/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyASdLyPmUTZJBp_5xRf_fl3ebvAWqIeCHQ",
  authDomain: "visor-canciones.firebaseapp.com",
  projectId: "visor-canciones",
  storageBucket: "visor-canciones.appspot.com",
  messagingSenderId: "435698010758",
  appId: "1:435698010758:web:5a95a3a181fb47d009df07"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

export { db };
export { firebaseConfig };

