// js/vista_cancion_script.js

import { initializeApp } from "https://www.gstatic.com/firebasejs/9.22.2/firebase-app.js";
import { getFirestore, doc, getDoc } from "https://www.gstatic.com/firebasejs/9.22.2/firebase-firestore.js";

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

// --- VARIABLES GLOBALES Y REFERENCIAS DEL DOM (Actualizadas) ---
const songTitleElem = document.getElementById('songTitle'); // Para el <title> de la página
const songNameElem = document.getElementById('songName');
const songArtistElem = document.getElementById('songArtist');
const songKeyElem = document.getElementById('songKey'); // Para el "Tono Original" display
const songContentElem = document.getElementById('songContent'); // Contenedor principal de letra y acordes.
                                                              // Asegúrate de que tu HTML tenga este ID para el contenido principal.
                                                              // Si tu contenido está en `cancionCompletaGrid`,
                                                              // cambia `songContentElem` para que apunte allí.
                                                              // O bien, puedes hacer que `cancionCompletaGrid` se
                                                              // renderice dentro de `songContentElem` si quieres.

// Nuevas referencias para los controles de presentación
const scrollSpeedInput = document.getElementById('scrollSpeed');
const toggleScrollBtn = document.getElementById('toggleScrollBtn');
const transposeKeySelect = document.getElementById('transposeKey'); // NUEVO: Selector de transposición
const resetTransposeBtn = document.getElementById('resetTransposeBtn'); // NUEVO: Botón de reset de transposición
const fullscreenBtn = document.getElementById('fullscreenBtn');

const downloadPdfBtn = document.getElementById('downloadPdfBtn');
const printPdfBtn = document.getElementById('printPdfBtn');
const mapaCancionContainer = document.getElementById("mapaCancionContainer");

let scrollInterval = null; // Para controlar el autoscroll
let currentSongData = null; // Para almacenar todos los datos de la canción cargada
let originalGlobalTransposeSteps = 0; // Guardaremos aquí los steps calculados si se transpone desde el select

// **VARIABLES GLOBALES PARA LA TRANSPOSICIÓN (EXISTENTES)**
let currentSteps = 0; // Número de semitonos a transponer
const chords = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B']; // Notas base
// Ojo: Si quieres usar JZZ.js para una transposición más robusta, el array de notas podría ser diferente
// y la lógica de transposeChord cambiaría para usar JZZ.MIDI.noteValue y JZZ.MIDI.noteName.
// Por ahora, mantenemos tu lógica existente.

let allSectionsData = []; // Para almacenar los datos originales de las secciones de la canción
let globalSongFullData = null; // Para almacenar todos los datos de la canción (nombre, artista, secciones, etc.)

// **FUNCIONES DE TRANSPOSICIÓN (EXISTENTES)**
function normalizeChord(chord) {
  return chord.replace(/♯/g, '#').replace(/♭/g, 'b');
}

function transposeChord(chord, steps) {
  const match = chord.match(/^([A-G][#b]?)(.*)/i);
  if (!match) return chord;

  let root = match[1];
  let suffix = match[2];

  let normalizedRoot = normalizeChord(root);
  let index = chords.indexOf(normalizedRoot);

  if (index === -1) {
    if (normalizedRoot === 'Bb') index = chords.indexOf('A#');
    else if (normalizedRoot === 'Db') index = chords.indexOf('C#');
    else if (normalizedRoot === 'Eb') index = chords.indexOf('D#');
    else if (normalizedRoot === 'Gb') index = chords.indexOf('F#');
    else if (normalizedRoot === 'Ab') index = chords.indexOf('G#');
    else if (normalizedRoot === 'Fb') index = chords.indexOf('E');
    else if (normalizedRoot === 'E#') index = chords.indexOf('F');
    else if (normalizedRoot === 'Cb') index = chords.indexOf('B');
    else if (normalizedRoot === 'B#') index = chords.indexOf('C');
  }

  if (index === -1) return chord;

  let newIndex = (index + steps + chords.length) % chords.length;
  let newRoot = chords[newIndex];

  return newRoot + suffix;
}

function transposeLine(line, steps) {
  return line.split(/(\s+)/g).map(part => {
    if (part.trim() === '') {
      return part;
    }
    return transposeChord(part, steps);
  }).join('');
}

// **FUNCIONES EXISTENTES PARA MAPA Y RENDERIZADO**
function getIconByParte(parte, index = 1) {
  const map = {
    'intro': 'I',
    'estrofa': 'Es' + index,
    'precoro': 'Pre',
    'pre-coro': 'Pre',
    'coro': 'C',
    'puente': 'Pnt',
    'solo': 'S',
    'instrumental': 'Inst',
    'final': 'Fin'
  };
  return map[parte.toLowerCase()] || '?';
}

function renderMapaCancion(sectionsData) {
  const mapaCancionContainer = document.getElementById('mapaCancionContainer');
  if (!mapaCancionContainer) {
      console.error("Error: Elemento 'mapaCancionContainer' no encontrado en el HTML.");
      return;
  }
  mapaCancionContainer.innerHTML = '';

  sectionsData.forEach((seccion, index) => {
      const parte = seccion.parte || "";
      const orden = seccion.orden || index + 1;
      const iconoText = parte === 'estrofa' ? getIconByParte(parte, orden) : getIconByParte(parte);

      const iconoDiv = document.createElement('div');
      iconoDiv.className = 'mapa-icono-item';
      iconoDiv.textContent = iconoText;
      iconoDiv.title = `${parte.charAt(0).toUpperCase() + parte.slice(1)}${parte === 'estrofa' ? ' ' + orden : ''}`;

      const sectionId = `section-${index}`;
      iconoDiv.dataset.targetId = sectionId;

      iconoDiv.addEventListener('click', () => {
          const targetSection = document.getElementById(iconoDiv.dataset.targetId);
          if (targetSection) {
              targetSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }
      });

      mapaCancionContainer.appendChild(iconoDiv);
  });
}

function renderSectionHtmlForScreen(seccionData, index, transposeSteps) {
  const parte = seccionData.parte || "";
  const orden = seccionData.orden || index + 1;
  const letra = seccionData.letra || "";
  const comentarios = seccionData.comentarios || "";

  const icono = parte === 'estrofa' ? getIconByParte(parte, orden) : getIconByParte(parte);
  const tituloParte = parte || 'Sección';
  const notasDirectorHtml = comentarios.replace(/\n/g, '<br>') || '<em>Sin notas de director.</em>';

  const sectionId = `section-${index}`;

  let contentHtml = '';
  if (!letra.trim()) {
      contentHtml = '<em>No hay letra ni acordes para esta sección.</em>';
  } else {
      const lines = letra.split('\n');
      for (let i = 0; i < lines.length; i += 2) {
          let originalChordLine = (lines[i] || '');
          let lyricLine = (lines[i + 1] || '');

          const transposedChordLine = transposeLine(originalChordLine, transposeSteps);

          if (!transposedChordLine.trim() && !lyricLine.trim()) {
              continue;
          }

          contentHtml += `
              <div class="song-line-pair">
                  <pre class="chord-display">${transposedChordLine}</pre>
                  <pre class="lyric-display">${lyricLine}</pre>
              </div>
          `;
      }
  }

  return `
      <div class="seccionVP" id="${sectionId}">
          <div class="cabecera">
              <div class="icono-seccion">${icono}</div>
              <div class="titulo-seccion">${tituloParte.charAt(0).toUpperCase() + tituloParte.slice(1)}${parte === 'estrofa' ? ' ' + orden : ''}</div>
          </div>
          <div class="notas-director">${notasDirectorHtml}</div>
          <div class="preview-content">
              ${contentHtml}
          </div>
      </div>
  `;
}


function renderAllSectionsForScreen(sectionsToRender, steps) {
  const cancionCompletaGrid = document.getElementById("cancionCompletaGrid");
  if (!cancionCompletaGrid) {
      console.error("Error: Elemento 'cancionCompletaGrid' no encontrado en el HTML.");
      return;
  }
  cancionCompletaGrid.innerHTML = ''; // Limpia el contenido antes de renderizar

  sectionsToRender.forEach((seccion, index) => {
      cancionCompletaGrid.innerHTML += renderSectionHtmlForScreen(seccion, index, steps);
  });
}

// **FUNCIÓN PARA GENERAR HTML IMPRIMIBLE (EXISTENTE)**
function generatePrintableHtml(songData, currentTransposeSteps) {
  let htmlContent = `
    <!DOCTYPE html>
    <html lang="es">
    <head>
        <meta charset="UTF-8">
        <title>${songData.nombre || 'Canción'}</title>
        <style>
            /* ESTILOS CSS ESPECÍFICOS PARA LA VERSIÓN IMPRESA (A4) */
            body {
                font-family: Arial, sans-serif;
                margin: 15mm 20mm 15mm 20mm;
                font-size: 10pt;
                line-height: 1.4;
                color: #000;
            }
            h1 {
                font-size: 20pt;
                text-align: center;
                margin-top: 0;
                margin-bottom: 5px;
            }
            .header-print {
                text-align: center;
                margin-bottom: 20px;
                padding-bottom: 10px;
                border-bottom: 1px solid #ccc;
            }
            .header-print p {
                margin: 2px 0;
                font-size: 9pt;
            }
            .song-map-print {
                margin-bottom: 20px;
                padding-bottom: 10px;
                border-bottom: 1px dashed #ccc;
            }
            .song-map-print h3 {
                font-size: 13pt;
                margin-bottom: 5px;
                text-align: center;
            }
            .song-map-print p {
                font-size: 10pt;
                text-align: center;
                margin: 0;
            }
            .song-sections-print {
                margin-top: 15px;
            }
            .section-print {
                margin-bottom: 15px;
                page-break-inside: avoid;
            }
            .section-title-print {
                font-weight: bold;
                font-size: 12pt;
                margin-bottom: 3px;
                color: #333;
            }
            .section-title-print span {
                font-weight: normal;
                font-style: italic;
                font-size: 9pt;
                color: #666;
                margin-left: 5px;
            }
            .chord-line-print, .lyric-line-print {
                font-family: 'Courier New', Courier, monospace;
                line-height: 1.3;
                margin: 0;
                padding: 0;
                white-space: pre;
            }
            .chord-line-print {
                font-weight: bold;
                color: #555;
            }
            .lyric-line-print {
                color: #000;
                margin-bottom: 8px;
            }
        </style>
    </head>
    <body>
        <div class="header-print">
            <h1>${songData.nombre || 'Nombre de la Canción'} - ${songData.artista || 'Desconocido'}</h1>
            <p>
                Tono: ${songData.tono || 'N/A'}${songData.bemol ? '♭' : ''}${songData.sostenido ? '♯' : ''} ${songData.modo || ''}
                &nbsp; | &nbsp; BPM: ${songData.tempo || 'N/A'}
                &nbsp; | &nbsp; Tiempo: ${songData.figura || 'N/A'}
            </p>
        </div>

        <div class="song-map-print">
            <h3>Mapa de la Canción</h3>
            <p>`;

  if (songData.secciones && songData.secciones.length > 0) {
      const mapParts = songData.secciones.map(sec => {
          if (sec.parte === 'estrofa') {
              return getIconByParte(sec.parte, sec.orden);
          }
          return getIconByParte(sec.parte);
      });
      htmlContent += mapParts.join(' - ');
  } else {
      htmlContent += 'No hay mapa disponible.';
  }
  htmlContent += `</p>
        </div>

        <div class="song-sections-print">`;

  if (songData.secciones && songData.secciones.length > 0) {
      songData.secciones.forEach((seccion, index) => {
          const parte = seccion.parte || "";
          const orden = seccion.orden || index + 1;
          const letra = seccion.letra || "";
          const comentarios = seccion.comentarios || "";

          htmlContent += `
              <div class="section-print">
                  <h3 class="section-title-print">
                      ${parte.charAt(0).toUpperCase() + parte.slice(1)}${parte === 'estrofa' ? ' ' + orden : ''}
                      ${comentarios ? ` <span>(${comentarios})</span>` : ''}
                  </h3>`;

          const lines = letra.split('\n');
          let hasContent = false;

          for (let i = 0; i < lines.length; i += 2) {
              let originalChordLine = (lines[i] || '');
              let lyricLine = (lines[i + 1] || '');

              const transposedChordLine = originalChordLine ? transposeLine(originalChordLine, currentTransposeSteps) : '';

              if (transposedChordLine !== '' || lyricLine !== '') {
                  htmlContent += `<pre class="chord-line-print">${transposedChordLine}</pre>`;
                  htmlContent += `<pre class="lyric-line-print">${lyricLine}</pre>`;
                  hasContent = true;
              }
          }

          if (!hasContent) {
              htmlContent += '<p><em>No hay contenido para esta sección.</em></p>';
          }

          htmlContent += `</div>`;
      });
  } else {
      htmlContent += '<p>No hay secciones de canción disponibles.</p>';
  }

  htmlContent += `
        </div>
    </body>
    </html>`;

  return htmlContent;
}

// --- NUEVA FUNCIÓN: Llenar las opciones de transposición ---
function populateTransposeOptions() {
    transposeKeySelect.innerHTML = ''; // Limpiar opciones existentes
    chords.forEach(note => { // Usamos tu array `chords` para las opciones
        const option = document.createElement('option');
        option.value = note;
        option.textContent = note;
        transposeKeySelect.appendChild(option);
    });
}

// --- FUNCIÓN PRINCIPAL DE CARGA Y EVENT LISTENERS (Modificada) ---
document.addEventListener("DOMContentLoaded", async () => {
  const params = new URLSearchParams(window.location.search);
  const id = params.get("id");

  // Tus botones de transposición antiguos (se mantendrán pero con un rol secundario)
  const transposeUpBtn = document.getElementById('transposeUp');
  const transposeDownBtn = document.getElementById('transposeDown');
  const transposeValueSpan = document.getElementById('transposeValue'); // El span para mostrar steps

  // Tus elementos de información de canción existentes
  const currentKeySpan = document.getElementById('current-key');

  if (!id) {
    songNameElem.textContent = "Canción no encontrada"; // Usamos el nuevo ID
    songArtistElem.textContent = "ID de canción no especificado en la URL."; // Usamos el nuevo ID
    return;
  }

  try {
    const docRef = doc(db, "canciones", id);
    const docSnap = await getDoc(docRef);

    if (docSnap.exists()) {
      currentSongData = docSnap.data(); // Asignamos a la nueva variable global
      globalSongFullData = currentSongData; // Mantener por compatibilidad con PDF

      // Actualizar los elementos del encabezado usando los nuevos IDs
      songTitleElem.textContent = currentSongData.nombre || "Sin título";
      songNameElem.textContent = currentSongData.nombre || "Sin título";
      songArtistElem.textContent = currentSongData.artista || "Sin artista";
      songKeyElem.textContent = `${currentSongData.tono || ""}${currentSongData.bemol ? "♭" : ""}${currentSongData.sostenido ? "♯" : ""} ${currentSongData.modo || ""}`;
      document.getElementById("bpm").textContent = currentSongData.tempo || "";
      document.getElementById("tiempo").textContent = currentSongData.figura || "";

      currentKeySpan.textContent = `${currentSongData.tono || "N/A"}${currentSongData.bemol ? "♭" : ""}${currentSongData.sostenido ? "♯" : ""} ${currentSongData.modo || ""}`;

      allSectionsData = currentSongData.secciones || [];

      // --- Inicializar controles de transposición por SELECT ---
      populateTransposeOptions();
      if (currentSongData.tono) {
          // Asegurarse de que el tono original esté seleccionado en el dropdown
          transposeKeySelect.value = currentSongData.tono;
          // Calcular los steps iniciales si el tono original no es 'C' o el primero en `chords`
          const originalIndex = chords.indexOf(normalizeChord(currentSongData.tono));
          if (originalIndex !== -1) {
              currentSteps = originalIndex; // Esto asume que el índice 0 es la referencia
              // Mejor: currentSteps debe ser 0 al cargar, y se recalcula al cambiar el select
              currentSteps = 0; // Reset para que la transposición por select sea relativa al tono original
          }
      }

      renderMapaCancion(allSectionsData);
      renderAllSectionsForScreen(allSectionsData, currentSteps); // Renderiza la canción inicialmente sin transposición

      // --- EVENT LISTENERS PARA CONTROLES DE PRESENTACIÓN ---

      // Autoscroll
      if (toggleScrollBtn) {
          toggleScrollBtn.addEventListener('click', () => {
              if (scrollInterval) {
                  clearInterval(scrollInterval);
                  scrollInterval = null;
                  toggleScrollBtn.textContent = 'Iniciar Scroll';
                  toggleScrollBtn.classList.remove('active');
              } else {
                  startScroll();
                  toggleScrollBtn.textContent = 'Pausar Scroll';
                  toggleScrollBtn.classList.add('active');
              }
          });
      }

      function startScroll() {
          const speed = parseInt(scrollSpeedInput.value);
          const scrollAmount = 1;
          const intervalTime = 1000 / (speed * 2);

          scrollInterval = setInterval(() => {
              window.scrollBy(0, scrollAmount);
              // Detener scroll si llega al final
              if ((window.innerHeight + window.scrollY) >= document.body.offsetHeight) {
                  clearInterval(scrollInterval);
                  scrollInterval = null;
                  toggleScrollBtn.textContent = 'Iniciar Scroll';
                  toggleScrollBtn.classList.remove('active');
              }
          }, intervalTime);
      }

      // Transposición por Select
      if (transposeKeySelect) {
          transposeKeySelect.addEventListener('change', () => {
              const targetKey = transposeKeySelect.value;
              const originalKey = currentSongData.tono;

              if (originalKey && targetKey) {
                  const originalIndex = chords.indexOf(normalizeChord(originalKey));
                  const targetIndex = chords.indexOf(normalizeChord(targetKey));

                  if (originalIndex !== -1 && targetIndex !== -1) {
                      currentSteps = targetIndex - originalIndex; // Calcula los steps basados en la selección
                  } else {
                      currentSteps = 0; // Si no se puede calcular, no transponer
                      console.warn("No se pudo calcular la transposición entre los tonos.");
                  }
              } else {
                  currentSteps = 0; // Si no hay tono original o objetivo, no transponer
              }
              renderAllSectionsForScreen(allSectionsData, currentSteps); // Renderiza con los nuevos steps
          });
      }

      // Restablecer Transposición
      if (resetTransposeBtn) {
          resetTransposeBtn.addEventListener('click', () => {
              if (currentSongData && currentSongData.tono) {
                  transposeKeySelect.value = currentSongData.tono; // Vuelve al tono original
                  currentSteps = 0; // Resetea los steps
                  renderAllSectionsForScreen(allSectionsData, currentSteps);
              }
          });
      }

      // Pantalla Completa
      if (fullscreenBtn) {
          fullscreenBtn.addEventListener('click', () => {
              if (document.documentElement.requestFullscreen) {
                  document.documentElement.requestFullscreen();
              } else if (document.documentElement.mozRequestFullScreen) {
                  document.documentElement.mozRequestFullScreen();
              } else if (document.documentElement.webkitRequestFullscreen) {
                  document.documentElement.webkitRequestFullscreen();
              } else if (document.documentElement.msRequestFullscreen) {
                  document.documentElement.msRequestFullscreen();
              }
          });
      }

      // NOTA: Tus botones de transposición +/- (transposeUpBtn, transposeDownBtn)
      // ahora trabajarán sobre `currentSteps`. Si el usuario usa el `select`,
      // `currentSteps` se ajustará. Si luego usa `+/-`, cambiará `currentSteps`
      // desde ese punto. Esto puede ser un comportamiento aceptable o no.
      // Si quieres que el `select` sea la única forma de cambiar el tono base,
      // deberías deshabilitar o eliminar los botones `+/-` del HTML.
      // Por ahora, los mantengo y el `select` sobrescribe `currentSteps` al cambiar.

      // Tus event listeners existentes para transposición con +/-
      if (transposeUpBtn) {
        transposeUpBtn.addEventListener('click', () => {
          currentSteps++;
          if (transposeValueSpan) transposeValueSpan.textContent = currentSteps;
          renderAllSectionsForScreen(allSectionsData, currentSteps);
        });
      }
      if (transposeDownBtn) {
        transposeDownBtn.addEventListener('click', () => {
          currentSteps--;
          if (transposeValueSpan) transposeValueSpan.textContent = currentSteps;
          renderAllSectionsForScreen(allSectionsData, currentSteps);
        });
      }

      // Tus event listeners existentes para descarga de PDF
      if (downloadPdfBtn) {
        downloadPdfBtn.addEventListener('click', () => {
          if (globalSongFullData) {
            const printHtml = generatePrintableHtml(globalSongFullData, currentSteps);
            const element = document.createElement('div');
            element.innerHTML = printHtml;

            const opt = {
              margin:       [10, 10, 10, 10],
              filename:     `${globalSongFullData.nombre || 'cancion'}-${globalSongFullData.artista || 'desconocido'}_trans_${currentSteps}.pdf`,
              image:        { type: 'jpeg', quality: 0.98 },
              html2canvas:  { scale: 3, logging: false, dpi: 300, letterRendering: true, useCORS: true },
              jsPDF:        { unit: 'mm', format: 'a4', orientation: 'portrait' }
            };

            html2pdf().set(opt).from(element).save();
          } else {
            console.error("No hay datos de canción cargados para generar el PDF.");
            alert("Por favor, espera a que la canción se cargue completamente.");
          }
        });
      }

      // Tus event listeners existentes para imprimir
      if (printPdfBtn) {
        printPdfBtn.addEventListener('click', () => {
          if (globalSongFullData) {
            const printHtml = generatePrintableHtml(globalSongFullData, currentSteps);
            const printWindow = window.open('', '_blank');
            printWindow.document.write(printHtml);
            printWindow.document.close();
            printWindow.focus();
            printWindow.print();
            printWindow.close();
          } else {
            console.error("No hay datos de canción cargados para imprimir.");
            alert("Por favor, espera a que la canción se cargue completamente.");
          }
        });
      }

    } else {
      songNameElem.textContent = "Canción no encontrada";
      songArtistElem.textContent = "La canción con este ID no existe en la base de datos.";
    }
  } catch (error) {
    console.error("Error al obtener la canción:", error);
    songNameElem.textContent = "Error al cargar la canción";
    songArtistElem.textContent = "Ocurrió un error al cargar los datos. Intenta de nuevo más tarde.";
  }
});