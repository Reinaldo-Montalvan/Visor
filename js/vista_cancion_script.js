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
const params = new URLSearchParams(window.location.search);
const cancionId = params.get('id');
// **VARIABLES GLOBALES PARA LA TRANSPOSICIÓN**
let currentSteps = 0; // Número de semitonos a transponer
const chords = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B']; // Notas base
let allSectionsData = []; // Para almacenar los datos originales de las secciones de la canción
let globalSongFullData = null; // Para almacenar todos los datos de la canción (nombre, artista, secciones, etc.)

// **FUNCIONES DE TRANSPOSICIÓN**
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
  // Modificación crucial: Mantener los espacios al principio y al final de la línea.
  // Solo dividimos y transponemos los acordes, luego reconstruimos con los espacios originales.
  return line.split(/(\s+)/g).map(part => { // Divide por espacios, manteniendo los espacios como elementos
    if (part.trim() === '') { // Si es solo espacio, lo devuelve tal cual
      return part;
    }
    // Asume que si no es un espacio, puede ser un acorde.
    // Esto es una simplificación; un parser de acordes más sofisticado sería mejor.
    return transposeChord(part, steps);
  }).join('');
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

// **FUNCIONES DE RENDERIZADO PARA LA VISTA EN PANTALLA**
function renderSectionHtmlForScreen(seccionData, index, transposeSteps) {
  const parte = seccionData.parte || "";
  const orden = seccionData.orden || index + 1;
  const letra = seccionData.letra || ""; // La letra original, con acordes y letras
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
          // No .trim() aquí para preservar los espacios de alineación
          let originalChordLine = (lines[i] || '');
          let lyricLine = (lines[i + 1] || '');

          const transposedChordLine = transposeLine(originalChordLine, transposeSteps);

          // Si ambas líneas están vacías, no agregar nada (ej. si hay saltos de línea extra)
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
  cancionCompletaGrid.innerHTML = '';

  // Divide las secciones en dos mitades
  const mitad = Math.ceil(sectionsToRender.length / 2);
  const primeraMitad = sectionsToRender.slice(0, mitad);
  const segundaMitad = sectionsToRender.slice(mitad);

  // Crea dos contenedores de columna
  const columnaIzquierda = document.createElement('div');
  columnaIzquierda.classList.add('columna-cancion');

  const columnaDerecha = document.createElement('div');
  columnaDerecha.classList.add('columna-cancion');

  // Renderiza cada mitad en su columna
  primeraMitad.forEach((seccion, index) => {
    columnaIzquierda.innerHTML += renderSectionHtmlForScreen(seccion, index, steps);
  });

  segundaMitad.forEach((seccion, index) => {
    // Ajusta el index para que siga la numeración correcta
    columnaDerecha.innerHTML += renderSectionHtmlForScreen(seccion, index + mitad, steps);
  });

  // Agrega las columnas al grid principal
  cancionCompletaGrid.appendChild(columnaIzquierda);
  cancionCompletaGrid.appendChild(columnaDerecha);
}


/*
### Nueva Función: generatePrintableHtml

Esta función construye el HTML para el PDF/impresión.
*/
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
                margin: 15mm 20mm 15mm 20mm; /* Ajustado: 15mm top/bottom, 20mm left/right */
                font-size: 10pt; /* Fuente más pequeña para impresión */
                line-height: 1.4;
                color: #000;
            }
            h1 {
                font-size: 20pt;
                text-align: center;
                margin-top: 0; /* Asegurarse de que el h1 no agregue margen superior extra */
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
                margin-bottom: 15px; /* Espacio entre secciones */
                page-break-inside: avoid; /* Intenta evitar cortes de sección en dos páginas */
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
            /* Clases para las líneas de acordes y letras */
            .chord-line-print, .lyric-line-print {
                font-family: 'Courier New', Courier, monospace; /* Asegura alineación monoespaciada */
                line-height: 1.3;
                margin: 0;
                padding: 0;
                white-space: pre; /* Esto es crucial: Preserva todos los espacios y saltos de línea */
            }
            .chord-line-print {
                font-weight: bold;
                color: #555;
            }
            .lyric-line-print {
                color: #000;
                margin-bottom: 8px; /* Ligeramente más espacio después de la línea de letra */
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
          const letra = seccion.letra || ""; // Usamos la letra original, sin trim
          const comentarios = seccion.comentarios || "";

          htmlContent += `
              <div class="section-print">
                  <h3 class="section-title-print">
                      ${parte.charAt(0).toUpperCase() + parte.slice(1)}${parte === 'estrofa' ? ' ' + orden : ''}
                      ${comentarios ? ` <span>(${comentarios})</span>` : ''}
                  </h3>`;

          // Siempre procesamos la letra, incluso si está vacía.
          // El bucle interno se encargará de si hay contenido real.
          const lines = letra.split('\n');
          let hasContent = false; // Bandera para saber si se renderizó al menos un par de líneas

          for (let i = 0; i < lines.length; i += 2) {
              let originalChordLine = (lines[i] || '');
              let lyricLine = (lines[i + 1] || '');

              // Aplica la transposición solo si la línea de acordes no está vacía
              const transposedChordLine = originalChordLine ? transposeLine(originalChordLine, currentTransposeSteps) : '';

              // Renderiza el par de líneas si CUALQUIERA de ellas tiene contenido
              if (transposedChordLine !== '' || lyricLine !== '') { // Comparar con cadena vacía, no con .trim()
                  htmlContent += `<pre class="chord-line-print">${transposedChordLine}</pre>`;
                  htmlContent += `<pre class="lyric-line-print">${lyricLine}</pre>`;
                  hasContent = true;
              }
          }

          // Si después de iterar, no se agregó ningún par de líneas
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

/*
### LÓGICA PRINCIPAL AL CARGAR LA PÁGINA (Actualizada)
*/
document.addEventListener("DOMContentLoaded", async () => {
  const params = new URLSearchParams(window.location.search);
  const id = params.get("id");

  const transposeUpBtn = document.getElementById('transposeUp');
  const transposeDownBtn = document.getElementById('transposeDown');
  const transposeValueSpan = document.getElementById('transposeValue');
  const currentKeySpan = document.getElementById('current-key');
  const downloadPdfBtn = document.getElementById('downloadPdfBtn');
  const printPdfBtn = document.getElementById('printPdfBtn');
  document.getElementById('editarBtn').addEventListener('click', function() {
  window.location.href = `agregar-acordes.html?id=${cancionId}`;
});

  if (!id) {
    document.querySelector("h1").textContent = "Canción no encontrada";
    document.querySelector(".encabezado-cancion p strong").textContent = "ID de canción no especificado en la URL.";
    return;
  }

  try {
    const docRef = doc(db, "canciones", id);
    const docSnap = await getDoc(docRef);

    if (docSnap.exists()) {
      const cancion = docSnap.data();
      globalSongFullData = cancion; // Almacena todos los datos completos de la canción

      // Renderizar encabezado de la canción para la vista en pantalla
      document.querySelector("h1").textContent = cancion.nombre || "Sin título";
      document.querySelector(".encabezado-cancion p strong").textContent = cancion.artista || "Sin artista";
      document.getElementById("tono").textContent = `${cancion.tono || ""}${cancion.bemol ? "♭" : ""}${cancion.sostenido ? "♯" : ""} ${cancion.modo || ""}`;
      document.getElementById("bpm").textContent = cancion.tempo || "";
      document.getElementById("tiempo").textContent = cancion.figura || "";

      currentKeySpan.textContent = `${cancion.tono || "N/A"}${cancion.bemol ? "♭" : ""}${cancion.sostenido ? "♯" : ""} ${cancion.modo || ""}`;

      allSectionsData = cancion.secciones || []; // Guardar datos originales de secciones

      renderMapaCancion(allSectionsData);
      renderAllSectionsForScreen(allSectionsData, currentSteps); // Renderiza para la pantalla

      // **AÑADIR EVENT LISTENERS PARA TRANSPOSICIÓN**
      if (transposeUpBtn) {
        transposeUpBtn.addEventListener('click', () => {
          currentSteps++;
          if (transposeValueSpan) transposeValueSpan.textContent = currentSteps;
          renderAllSectionsForScreen(allSectionsData, currentSteps); // Actualiza la pantalla
        });
      }
      if (transposeDownBtn) {
        transposeDownBtn.addEventListener('click', () => {
          currentSteps--;
          if (transposeValueSpan) transposeValueSpan.textContent = currentSteps;
          renderAllSectionsForScreen(allSectionsData, currentSteps); // Actualiza la pantalla
        });
      }

      // **AÑADIR EVENT LISTENER PARA DESCARGA DE PDF**
      if (downloadPdfBtn) {
        downloadPdfBtn.addEventListener('click', () => {
          if (globalSongFullData) {
            // Genera el HTML minimalista para el PDF
            const printHtml = generatePrintableHtml(globalSongFullData, currentSteps);
            const element = document.createElement('div');
            element.innerHTML = printHtml; // html2pdf necesita un elemento DOM para procesar
            
            // Opciones de configuración para html2pdf
            const opt = {
              margin:       [10, 10, 10, 10], // Margen en mm (top, left, bottom, right)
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

      // **AÑADIR EVENT LISTENER PARA IMPRIMIR (usando la función del navegador)**
      if (printPdfBtn) {
        printPdfBtn.addEventListener('click', () => {
          if (globalSongFullData) {
            // Genera el HTML minimalista para la ventana de impresión
            const printHtml = generatePrintableHtml(globalSongFullData, currentSteps);
            const printWindow = window.open('', '_blank');
            printWindow.document.write(printHtml);
            printWindow.document.close();
            printWindow.focus();
            printWindow.print(); // Abre el cuadro de diálogo de impresión del navegador
            printWindow.close(); // Cierra la ventana después de imprimir (o la pestaña si es un PDF)
          } else {
            console.error("No hay datos de canción cargados para imprimir.");
            alert("Por favor, espera a que la canción se cargue completamente.");
          }
        });
      }

    } else {
      document.querySelector("h1").textContent = "Canción no encontrada";
      document.querySelector(".encabezado-cancion p strong").textContent = "La canción con este ID no existe en la base de datos.";
    }
  } catch (error) {
    console.error("Error al obtener la canción:", error);
    document.querySelector("h1").textContent = "Error al cargar la canción";
    document.querySelector(".encabezado-cancion p strong").textContent = "Ocurrió un error al cargar los datos. Intenta de nuevo más tarde.";
  }
});
