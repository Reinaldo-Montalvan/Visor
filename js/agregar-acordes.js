document.querySelector(".guardar").addEventListener("click", async () => {
  const params = new URLSearchParams(window.location.search);
  const id = params.get("id");

  const secciones = [];
  document.querySelectorAll('#contenedorSecciones section').forEach(section => {
    const parte = section.querySelector('select[name="parte[]"]').value;
    const orden = section.querySelector('input[name="orden[]"]').value;
    const letra = section.querySelector('textarea[name="letra[]"]').value;
    const comentarios = section.querySelector('input[name="comentarios[]"]').value;

    secciones.push({ parte, orden: parseInt(orden), letra, comentarios });
  });

  try {
    const docRef = doc(db, "canciones", id);
    await updateDoc(docRef, { secciones });
    alert("Secciones guardadas correctamente.");
  } catch (error) {
    console.error("Error al guardar secciones:", error);
    alert("Hubo un error al guardar las secciones.");
  }
});
