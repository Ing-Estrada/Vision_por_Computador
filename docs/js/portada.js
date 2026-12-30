import { leer } from "./progreso.js?v=283a2f0f14";

// Demostración de la portada: una imagen es una tabla de números y el umbral la separa.
const COLUMNAS = 19, FILAS = 11;
const rejilla = document.getElementById("rejilla");
const umbral = document.getElementById("umbral");
const valor = document.getElementById("valor");
const cuenta = document.getElementById("cuenta");
const grises = document.getElementById("grises");

// Brillo de cada píxel de un ojo dibujado con elipses.
function brillo(f, c) {
  const x = (c - 9) / 9, y = (f - 5) / 5, r = Math.hypot(c - 9, f - 5);
  const variacion = (f * 7 + c * 13) % 11;
  if (Math.hypot(c - 8, f - 4) < 0.8) return 250;               // reflejo
  if (r < 2) return 14 + variacion;                             // pupila
  if (r < 3.8) return 58 + variacion * 3;                       // iris
  const parpado = Math.abs(y) / Math.sqrt(Math.max(0.001, 1 - x * x));
  if (parpado < 0.82) return 226 + variacion * 2;               // blanco del ojo
  if (parpado < 1.08) return 42 + variacion * 2;                // borde
  return 158 + variacion * 2;                                   // piel
}

const pixeles = Array.from({ length: FILAS * COLUMNAS }, (_, i) =>
  brillo(Math.floor(i / COLUMNAS), i % COLUMNAS));
const cuadros = pixeles.map((v) => {
  const s = document.createElement("span");
  s.textContent = v;
  rejilla.append(s);
  return s;
});

function pintar(limite) {
  let blancos = 0;
  pixeles.forEach((v, i) => {
    const tono = limite === null ? v : v > limite ? 255 : 0;
    if (tono === 255) blancos++;
    cuadros[i].style.background = `rgb(${tono} ${tono} ${tono})`;
    cuadros[i].style.color = tono > 118 ? "#000" : "#fff";
  });
  grises.disabled = limite === null;
  valor.textContent = limite === null ? "sin aplicar" : limite;
  cuenta.textContent = limite === null
    ? "Cada cuadro es un píxel y su número es el brillo: 0 es negro y 255 es blanco."
    : `${blancos} de ${pixeles.length} píxeles superan ${limite} y quedan en blanco.`;
}

umbral.addEventListener("input", () => pintar(Number(umbral.value)));
grises.addEventListener("click", () => { pintar(null); umbral.focus(); });
pintar(null);

// Avance guardado de los cuadernos que se ejecutan en la página.
for (const fila of document.querySelectorAll("[data-cuaderno]")) {
  const { hechas, total } = leer(fila.dataset.cuaderno);
  if (!total || !hechas.length) continue;
  const avance = fila.querySelector(".avance");
  avance.hidden = false;
  avance.querySelector("progress").max = total;
  avance.querySelector("progress").value = hechas.length;
  avance.querySelector("span").textContent = `${hechas.length} de ${total} celdas ejecutadas`;
  fila.querySelector(".boton.fuerte").textContent = hechas.length < total ? "Continuar" : "Repasar";
}
