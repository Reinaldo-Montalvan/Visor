// Importaciones de Firebase
import { initializeApp } from "https://www.gstatic.com/firebasejs/9.6.1/firebase-app.js";
import { getFirestore, collection, addDoc, doc, getDoc, updateDoc } from "https://www.gstatic.com/firebasejs/9.6.1/firebase-firestore.js";

// Configuración de Firebase
const firebaseConfig = {
  apiKey: "AIzaSyASdLyPmUTZJBp_5xRf_fl3ebvAWqIeCHQ",
  authDomain: "visor-canciones.firebaseapp.com",
  projectId: "visor-canciones",
  storageBucket: "visor-canciones.appspot.com",
  messagingSenderId: "435698010758",
  appId: "1:435698010758:web:5a95a3a181fb47d009df07"
};

// Inicializar Firebase
const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

// Variables y funciones de transposición
let currentSteps = 0; // Podrías tener botones para cambiar esto

const chords = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

function normalizeChord(chord) {
  return chord.replace(/♯/, '#').replace(/♭/, 'b');
}

function transposeChord(chord, steps) {
  let root = chord.match(/^[A-G][#b]?/);
  if (!root) return chord;
  let suffix = chord.slice(root[0].length);
  let index = chords.indexOf(normalizeChord(root[0]));
  if (index === -1) return chord;
  let newIndex = (index + steps + chords.length) % chords.length;
  return chords[newIndex] + suffix;
}

function getIconByParte(parte, index = 1) {
  const map = {
    'intro': 'I',
    'estrofa': 'Es' + index,
    'precoro': 'Pre',
    'pre-coro': 'Pre',
    'coro': 'C',
    'puente': 'Pnt',
    'solo': 'S',
    'instrumental': 'Ins',
    'final': 'Fin'
  };
  return map[parte.toLowerCase()] || '?';
}

// ... (código anterior de imports, firebaseConfig, app, db, etc.)

// ... (código anterior de imports, firebaseConfig, app, db, etc.)

function renderPreviewFromFields(sectionElement) {
  const parte = sectionElement.querySelector('select[name="parte[]"]').value;
  const orden = sectionElement.querySelector('input[name="orden[]"]').value;
  const letra = sectionElement.querySelector('textarea[name="letra[]"]').value;
  const comentario = sectionElement.querySelector('input[name="comentarios[]"]').value;
  const previewContentDiv = sectionElement.querySelector('.preview-content');
  const notasDirectorDiv = sectionElement.querySelector('.notas-director');
  const tituloSeccionDiv = sectionElement.querySelector('.titulo-seccion');
  const iconoSeccionDiv = sectionElement.querySelector('.icono-seccion');

  if (notasDirectorDiv) {
    notasDirectorDiv.innerHTML = comentario.replace(/\n/g, '<br>') || 'Notas del director';
  }
  if (tituloSeccionDiv) {
    tituloSeccionDiv.textContent = parte || 'Sección';
  }
  if (iconoSeccionDiv) {
    let icono = parte === 'estrofa' ? getIconByParte(parte, orden) : getIconByParte(parte);
    iconoSeccionDiv.textContent = icono;
  }

  if (!letra.trim()) {
    previewContentDiv.innerHTML = '<em>Escribe la letra y los acordes aquí (línea de acordes, luego línea de letra).</em>';
    return;
  }

  let htmlContent = '';
  const lines = letra.split('\n');

  for (let i = 0; i < lines.length; i += 2) {
    // Aplica .trim() para eliminar espacios en blanco (incluyendo saltos de línea) al inicio y final
    let chordLine = (lines[i] || '').trim();
    let lyricLine = (lines[i + 1] || '').trim();

    // Solo renderiza si hay contenido en al menos una de las líneas del par
    if (chordLine || lyricLine) {
      htmlContent += `
        <div class="song-line-pair">
          <div class="chord-display">${chordLine}</div>
          <div class="lyric-display">${lyricLine}</div>
        </div>
      `;
    }
  }
  previewContentDiv.innerHTML = htmlContent;
}







// Código principal que se ejecuta al cargar el DOM
document.addEventListener("DOMContentLoaded", async () => {
  const params = new URLSearchParams(window.location.search);
  const id = params.get("id");

  if (id) {
    try {
      const docRef = doc(db, "canciones", id);
      const docSnap = await getDoc(docRef);
      if (docSnap.exists()) {
        const cancion = docSnap.data();
        document.querySelector("h1").textContent = cancion.nombre || "Sin título";
        document.querySelector(".encabezado-cancion p strong").textContent = cancion.artista || "Sin artista";
        document.getElementById("tono").textContent = `${cancion.tono || ""}${cancion.bemol ? "♭" : ""}${cancion.sostenido ? "♯" : ""} ${cancion.modo || ""}`;
        document.getElementById("bpm").textContent = cancion.tempo || "";
        document.getElementById("tiempo").textContent = cancion.figura || "";
        const secciones = cancion.secciones || [];

        const seccionModelo = document.getElementById("seccionModelo");
        const contenedor = document.getElementById("contenedorSecciones");

        secciones.forEach((seccion, index) => {
          const nuevaSeccion = seccionModelo.cloneNode(true);
          nuevaSeccion.removeAttribute("id");
          nuevaSeccion.style.display = "block";

          const label = nuevaSeccion.querySelector("label");
          if (label) label.textContent = `Sección ${index + 1}`;

          nuevaSeccion.querySelector('select[name="parte[]"]').value = seccion.parte || "";
          nuevaSeccion.querySelector('input[name="orden[]"]').value = seccion.orden || index + 1;
          nuevaSeccion.querySelector('textarea[name="letra[]"]').value = seccion.letra || "";
          nuevaSeccion.querySelector('input[name="comentarios[]"]').value = seccion.comentarios || "";

          contenedor.appendChild(nuevaSeccion);

          // Renderizar la vista previa inicial para la sección cargada
          renderPreviewFromFields(nuevaSeccion);

          // Adjuntar listeners de input para la sección recién creada/cargada
          nuevaSeccion.querySelectorAll('select, textarea, input[type="text"], input[type="number"]').forEach(inputElement => {
            inputElement.addEventListener('input', () => {
              renderPreviewFromFields(nuevaSeccion);
            });
          });
        });

      }
    } catch (error) {
      console.error("Error al obtener la canción:", error);
    }
  }

  // Lógica para agregar nueva sección
  const agregarSeccionBtn = document.getElementById('agregarSeccionBtn');
  const contenedorSecciones = document.getElementById('contenedorSecciones');
  const seccionModelo = document.getElementById('seccionModelo');

  if (agregarSeccionBtn) {
    agregarSeccionBtn.addEventListener('click', function () {
      const nuevaSeccion = seccionModelo.cloneNode(true);
      nuevaSeccion.removeAttribute("id");
      nuevaSeccion.style.display = "block";

      const numSeccion = contenedorSecciones.children.length;
      const label = nuevaSeccion.querySelector('label');
      if (label) label.textContent = `Sección ${numSeccion}`;

      nuevaSeccion.querySelector('select[name="parte[]"]').value = '';
      nuevaSeccion.querySelector('input[name="orden[]"]').value = numSeccion;
      nuevaSeccion.querySelector('textarea[name="letra[]"]').value = '';
      nuevaSeccion.querySelector('input[name="comentarios[]"]').value = '';

      contenedorSecciones.appendChild(nuevaSeccion);

      // Adjuntar listeners y renderizar la vista previa para la nueva sección
      nuevaSeccion.querySelectorAll('select, textarea, input[type="text"], input[type="number"]').forEach(inputElement => {
        inputElement.addEventListener('input', () => {
          renderPreviewFromFields(nuevaSeccion);
        });
      });

      renderPreviewFromFields(nuevaSeccion); // Renderizar la vista previa inicial para la nueva sección (vacía)
    });
  }

  // Lógica para guardar secciones
  const guardarBtn = document.querySelector(".guardar");
  if (guardarBtn) {
    guardarBtn.addEventListener("click", async () => {
      const id = params.get("id");
      if (!id) {
        alert("No se encontró el ID de la canción.");
        return;
      }

      const seccionesDOM = document.querySelectorAll("#contenedorSecciones section:not(#seccionModelo)");
      const secciones = [];

      seccionesDOM.forEach(seccion => {
        const parte = seccion.querySelector('select[name="parte[]"]').value;
        const orden = parseInt(seccion.querySelector('input[name="orden[]"]').value);
        const letra = seccion.querySelector('textarea[name="letra[]"]').value;
        const comentarios = seccion.querySelector('input[name="comentarios[]"]').value;

        secciones.push({ parte, orden, letra, comentarios });
      });

      try {
        const docRef = doc(db, "canciones", id);
        await updateDoc(docRef, {
          secciones: secciones
        });
        alert("Secciones guardadas exitosamente.");
      } catch (error) {
        console.error("Error al guardar secciones:", error);
        alert("Ocurrió un error al guardar.");
      }
    });
  }
});