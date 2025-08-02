// Firebase config
const firebaseConfig = {
  apiKey: "AIzaSyASdLyPmUTZJBp_5xRf_fl3ebvAWqIeCHQ",
  authDomain: "visor-canciones.firebaseapp.com",
  projectId: "visor-canciones",
  storageBucket: "visor-canciones.firebasestorage.app",
  messagingSenderId: "435698010758",
  appId: "1:435698010758:web:5a95a3a181fb47d009df07"
};

const app = firebase.initializeApp(firebaseConfig);
const db = firebase.firestore();

const buttons = document.querySelectorAll(".tone-buttons button");
let selectedNote = "";

buttons.forEach(btn => {
  btn.addEventListener("click", () => {
    buttons.forEach(b => b.classList.remove("selected"));
    btn.classList.add("selected");
    selectedNote = btn.textContent;
  });
});

["bemol", "sostenido", "mayor", "menor"].forEach(id => {
  const el = document.getElementById(id);
  el.addEventListener("click", () => {
    el.classList.toggle("selected");
  });
});

function guardarCancion() {
  const nombre = document.getElementById("nombre").value;
  const artista = document.getElementById("artista").value;
  const youtube = document.getElementById("youtube").value;
  const tono = selectedNote;
  const bemol = document.getElementById("bemol").classList.contains("selected");
  const sostenido = document.getElementById("sostenido").classList.contains("selected");
  const mayor = document.getElementById("mayor").classList.contains("selected");
  const menor = document.getElementById("menor").classList.contains("selected");
  const tempo = document.getElementById("tempo").value;
  const figura = document.getElementById("figura").value;

  const cancion = {
    nombre,
    artista,
    youtube,
    tono,
    bemol,
    sostenido,
    modo: mayor ? "Mayor" : menor ? "Menor" : "",
    tempo,
    figura,
    timestamp: new Date()
  };

  db.collection("canciones")
    .add(cancion)
    .then(() => {
      alert("Canción guardada. Redirigiendo...");
      window.location.href = "agregar-acordes.html";
    })
    .catch((error) => {
      console.error("Error al guardar:", error);
      alert("Hubo un error al guardar la canción.");
    });
}
