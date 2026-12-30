// Muestra un cuaderno del repositorio y ejecuta sus celdas con Pyodide.
const REPO = "Ing-Estrada/Vision_por_Computador";
const CRUDO = `https://raw.githubusercontent.com/${REPO}/main/`;
const COLAB = `https://colab.research.google.com/github/${REPO}/blob/main/`;
const PYODIDE = "https://cdn.jsdelivr.net/pyodide/v314.0.8/full/";

// Solo se abren cuadernos de esta lista: la dirección nunca se arma con texto de la URL.
const CUADERNOS = {
  u0: { titulo: "Fundamentos de Python", unidad: "Unidad 0",
        ruta: "Unidad_0_Fundamentos_de_Python/U0_Fundamentos_Python.ipynb" },
  "u1-python": { titulo: "Fundamentos de Python para imágenes", unidad: "Unidad 1",
        ruta: "Unidad_1_Procesamiento_de_imagenes/U1_Fundamentos_Python.ipynb" },
  "u1-imagenes": { titulo: "Procesamiento de imágenes", unidad: "Unidad 1",
        ruta: "Unidad_1_Procesamiento_de_imagenes/U1_Procesamiento_de_imagenes.ipynb" },
};

const $ = (id) => document.getElementById(id);
const estado = $("estado");
const contenedor = $("celdas");
const celdas = [];
let cuaderno;              // contenido original del .ipynb
let activa = null;         // celda que se está ejecutando
let promesaPython = null;  // carga única de Python
let cola = Promise.resolve();
let modificado = false;

function decir(texto, tipo = "") {
  estado.textContent = texto;
  estado.dataset.tipo = tipo;
}

function crear(etiqueta, clase, texto) {
  const el = document.createElement(etiqueta);
  if (clase) el.className = clase;
  if (texto) el.textContent = texto;
  return el;
}

/* ---------- Salidas de la celda ---------- */
function escribir(texto) {
  let ultimo = activa.salida.lastElementChild;
  if (!ultimo || ultimo.className !== "texto") {
    ultimo = crear("pre", "texto");
    activa.salida.append(ultimo);
  }
  ultimo.append(texto);
}

function dibujar(base64) {
  const img = crear("img");
  img.src = `data:image/png;base64,${base64}`;
  img.alt = `Gráfica producida por la celda ${activa.numero}`;
  activa.salida.append(img);
}

function preguntar(mensaje) {
  // Mientras Python espera, la página no se redibuja: se repite lo último impreso.
  const previo = activa.salida.textContent.trimEnd().split("\n").slice(-12).join("\n");
  return window.prompt(previo ? `${previo}\n\n${mensaje}` : mensaje, "");
}

function pedirArchivos() {
  return new Promise((resolver) => {
    const etiqueta = crear("label", "subir", "Elija una foto (JPG o PNG)");
    const entrada = crear("input");
    entrada.type = "file";
    entrada.accept = "image/*";
    etiqueta.append(entrada);
    activa.salida.append(etiqueta);
    decir("La celda espera que elija una foto.");
    entrada.focus();
    entrada.addEventListener("change", async () => {
      const lista = await Promise.all([...entrada.files].map(async (f) => (
        { name: f.name, datos: new Uint8Array(await f.arrayBuffer()) })));
      if (lista.length) { etiqueta.remove(); resolver(lista); }
    });
  });
}

/* ---------- Python ---------- */
async function cargarPython() {
  decir("Descargando Python. La primera vez puede tardar cerca de un minuto.", "trabajando");
  const { loadPyodide } = await import(`${PYODIDE}pyodide.mjs`);
  const py = await loadPyodide({ indexURL: PYODIDE });
  py.globals.set("_emitir_texto", escribir);
  py.globals.set("_emitir_imagen", dibujar);
  py.globals.set("_preguntar", (m) => preguntar(m) ?? undefined);
  py.globals.set("_pedir_archivos", pedirArchivos);
  const respuesta = await fetch("py/entorno.py");
  if (!respuesta.ok) throw new Error("entorno.py no disponible");
  py.runPython(await respuesta.text());
  return py;
}

function python() {
  promesaPython ??= cargarPython().catch((e) => { promesaPython = null; throw e; });
  return promesaPython;
}

async function ejecutar(celda) {
  celda.boton.disabled = true;
  celda.raiz.dataset.estado = "trabajando";
  let resultado;
  try {
    const py = await python();
    const codigo = celda.editor.value;
    decir(`Preparando la celda ${celda.numero}. Si usa librerías nuevas, se descargan ahora.`, "trabajando");
    await py.loadPackagesFromImports(codigo);
    activa = celda;
    celda.salida.replaceChildren();
    decir(`Ejecutando la celda ${celda.numero}.`, "trabajando");
    await new Promise((r) => setTimeout(r, 30));  // deja que el navegador pinte el estado
    const correr = py.globals.get("ejecutar_celda");
    resultado = await correr(codigo);
    correr.destroy();
  } catch (error) {
    console.error(error);
    celda.raiz.dataset.estado = "error";
    decir("No se pudo cargar Python. Revise su conexión y ejecute la celda otra vez, o abra el cuaderno en Colab.", "error");
    return false;
  } finally {
    celda.boton.disabled = false;
  }
  if (resultado === "ok") {
    celda.raiz.dataset.estado = "ok";
    decir(`Celda ${celda.numero} lista.`, "ok");
    return true;
  }
  if (resultado === "detenida") {
    celda.raiz.dataset.estado = "";
    escribir("\nEjecución detenida.\n");
    decir(`Celda ${celda.numero} detenida.`);
    return false;
  }
  celda.raiz.dataset.estado = "error";
  celda.salida.append(crear("pre", "fallo", resultado));
  decir(`La celda ${celda.numero} tiene un error. La última línea del mensaje dice cuál es.`, "error");
  return false;
}

function encolar(celda) {
  const turno = cola.then(() => ejecutar(celda));
  cola = turno.catch(() => {});
  return turno;
}

/* ---------- Dibujo del cuaderno ---------- */
function ajustarAlto(editor) {
  editor.style.height = "auto";
  editor.style.height = `${editor.scrollHeight + 2}px`;
}

function sangrar(evento) {
  // Enter conserva la sangría y agrega 4 espacios después de dos puntos.
  const ed = evento.target;
  const antes = ed.value.slice(0, ed.selectionStart);
  const linea = antes.slice(antes.lastIndexOf("\n") + 1);
  const sangria = linea.match(/^ */)[0] + (/:\s*(#.*)?$/.test(linea) ? "    " : "");
  evento.preventDefault();
  ed.setRangeText(`\n${sangria}`, ed.selectionStart, ed.selectionEnd, "end");
  ed.dispatchEvent(new Event("input"));
}

function celdaCodigo(fuente, indice) {
  const raiz = crear("section", "celda");
  const numero = celdas.length + 1;
  raiz.setAttribute("aria-label", `Celda de código ${numero}`);
  const boton = crear("button", "ejecutar", "Ejecutar");
  boton.type = "button";
  boton.setAttribute("aria-label", `Ejecutar la celda ${numero}`);
  const editor = crear("textarea");
  editor.value = fuente;
  editor.spellcheck = false;
  editor.autocapitalize = "off";
  editor.rows = 1;
  editor.setAttribute("aria-label", `Código de la celda ${numero}`);
  const salida = crear("div", "salida");
  raiz.append(boton, editor, salida);
  const celda = { raiz, boton, editor, salida, numero, indice };
  celdas.push(celda);

  boton.addEventListener("click", () => encolar(celda));
  editor.addEventListener("input", () => { modificado = true; ajustarAlto(editor); });
  editor.addEventListener("keydown", (e) => {
    if (e.key !== "Enter" || e.isComposing) return;
    if (e.shiftKey || e.ctrlKey || e.metaKey) {
      e.preventDefault();
      if (!boton.disabled) encolar(celda);
      celdas[numero]?.editor.focus();
    } else sangrar(e);
  });
  return raiz;
}

function pintar() {
  cuaderno.cells.forEach((c, i) => {
    const fuente = [].concat(c.source).join("");
    if (!fuente.trim()) return;
    if (c.cell_type === "code") contenedor.append(celdaCodigo(fuente, i));
    else {
      const texto = crear("div", "explicacion");
      texto.innerHTML = DOMPurify.sanitize(marked.parse(fuente));
      contenedor.append(texto);
    }
  });
  celdas.forEach((c) => ajustarAlto(c.editor));
}

function descargar(nombre) {
  const copia = structuredClone(cuaderno);
  for (const c of copia.cells) if (c.cell_type === "code") { c.outputs = []; c.execution_count = null; }
  for (const c of celdas) copia.cells[c.indice].source = c.editor.value;
  const enlace = crear("a");
  enlace.href = URL.createObjectURL(new Blob([JSON.stringify(copia, null, 1)], { type: "application/x-ipynb+json" }));
  enlace.download = nombre;
  enlace.click();
  setTimeout(() => URL.revokeObjectURL(enlace.href), 1000);
  modificado = false;
}

async function iniciar() {
  const clave = new URLSearchParams(location.search).get("c") ?? "";
  const datos = Object.hasOwn(CUADERNOS, clave) ? CUADERNOS[clave] : null;
  if (!datos) {
    $("titulo").textContent = "Cuaderno no encontrado";
    $("acciones").hidden = true;
    decir("Vuelva a la página del curso y elija un cuaderno de la lista.", "error");
    return;
  }
  document.title = `${datos.titulo} | Visión por Computador`;
  $("titulo").textContent = datos.titulo;
  $("unidad").textContent = datos.unidad;
  $("colab").href = COLAB + datos.ruta;
  try {
    const r = await fetch(CRUDO + datos.ruta);
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    cuaderno = await r.json();
    pintar();
  } catch (error) {
    console.error(error);
    decir("No se pudo leer el cuaderno. Recargue la página o ábralo en Colab.", "error");
    return;
  }
  decir("Listo para empezar. Ejecute las celdas en orden.");
  $("todo").disabled = $("descargar").disabled = false;
  $("todo").addEventListener("click", async () => {
    $("todo").disabled = true;
    for (const c of celdas) if (!(await encolar(c))) break;  // se detiene en el primer error
    $("todo").disabled = false;
  });
  $("descargar").addEventListener("click", () => descargar(datos.ruta.split("/").pop()));
  addEventListener("beforeunload", (e) => { if (modificado) e.preventDefault(); });
  addEventListener("resize", () => celdas.forEach((c) => ajustarAlto(c.editor)));
}

iniciar();
