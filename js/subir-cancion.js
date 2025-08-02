// subir-cancion.js
import { db } from "./firebase-config.js";
import { collection, addDoc } from "https://www.gstatic.com/firebasejs/9.6.1/firebase-firestore.js";

let selectedNote = "";

window.addEventListener("DOMContentLoaded", () => {
  const buttons = document.querySelectorAll(".tone-buttons button");
  buttons.forEach(btn => {
    btn.addEventListener("click", () => {
      buttons.forEach(b => b.classList.remove("selected"));
      btn.classList.add("selected");
      selectedNote = btn.textContent;
    });
  });

  ["bemol", "sostenido", "mayor", "menor"].forEach(id => {
    const el = document.getElementById(id);
    if (el) {
      el.addEventListener("click", () => {
        el.classList.toggle("selected");
      });
    }
  });

  const guardarBtn = document.getElementById("guardarBtn");
  if (guardarBtn) {
    guardarBtn.addEventListener("click", guardarCancionYRedirigir);
  }
});

async function guardarCancionYRedirigir() {
  const nombre = document.getElementById("nombre").value;
  const artista = document.getElementById("artista").value;
  const youtube = document.getElementById("youtube").value;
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
    tono: selectedNote || "C",
    bemol,
    sostenido,
    modo: mayor ? "Mayor" : menor ? "Menor" : "",
    tempo,
    figura,
    timestamp: new Date()
  };

  try {
    const docRef = await addDoc(collection(db, "canciones"), cancion);
    alert("Canción guardada. Redirigiendo...");
    window.location.href = `agregar-acordes.html?id=${docRef.id}`;
  } catch (error) {
    console.error("Error al guardar:", error);
    alert("Hubo un error al guardar la canción.");
  }
}
