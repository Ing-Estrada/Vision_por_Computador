// Tema claro u oscuro. Se carga antes de pintar la página para evitar un destello.
{
  const raiz = document.documentElement;
  let guardado = null;
  try { guardado = localStorage.getItem("vpc:tema"); } catch { /* almacenamiento bloqueado */ }
  if (guardado === "claro" || guardado === "oscuro") raiz.dataset.tema = guardado;

  document.addEventListener("DOMContentLoaded", () => {
    const boton = document.getElementById("tema");
    const esOscuro = () => raiz.dataset.tema
      ? raiz.dataset.tema === "oscuro"
      : matchMedia("(prefers-color-scheme: dark)").matches;
    const rotular = () => { boton.textContent = esOscuro() ? "Tema claro" : "Tema oscuro"; };
    boton.addEventListener("click", () => {
      raiz.dataset.tema = esOscuro() ? "claro" : "oscuro";
      try { localStorage.setItem("vpc:tema", raiz.dataset.tema); } catch { /* solo dura esta visita */ }
      rotular();
    });
    rotular();
  });
}
