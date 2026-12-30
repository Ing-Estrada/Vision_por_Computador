// Muestra un cuaderno del repositorio y ejecuta sus celdas con Pyodide.
import { leer, guardar, borrar } from "./progreso.js?v=283a2f0f14";

const REPO = "Ing-Estrada/Vision_por_Computador";
const CRUDO = `https://raw.githubusercontent.com/${REPO}/main/`;
const COLAB = `https://colab.research.google.com/github/${REPO}/blob/main/`;
const PYODIDE = "https://cdn.jsdelivr.net/pyodide/v314.0.8/full/";

// Solo se abren cuadernos de esta lista: la dirección nunca se arma con texto de la URL.
const CUADERNOS = {
  u0: { titulo: "Fundamentos de Python", unidad: "Unidad 0", siguiente: "u1-python",
        ruta: "Unidad_0_Fundamentos_de_Python/U0_Fundamentos_Python.ipynb" },
  "u1-python": { titulo: "Fundamentos de Python para imágenes", unidad: "Unidad 1",
        anterior: "u0", siguiente: "u1-imagenes",
        ruta: "Unidad_1_Procesamiento_de_imagenes/U1_Fundamentos_Python.ipynb" },
  "u1-imagenes": { titulo: "Procesamiento de imágenes", unidad: "Unidad 1", anterior: "u1-python",
        ruta: "Unidad_1_Procesamiento_de_imagenes/U1_Procesamiento_de_imagenes.ipynb" },
};

const AYUDAS = {
  NameError: "Python no conoce ese nombre. Ejecute primero las celdas anteriores y revise que esté bien escrito.",
  SyntaxError: "Hay algo mal escrito. Revise paréntesis, comillas y dos puntos en la línea señalada.",
  IndentationError: "Revise los espacios al inicio de la línea: cada bloque lleva 4.",
  ModuleNotFoundError: "Esa librería no está disponible en esta página. Abra el cuaderno en Colab.",
};

const $ = (id) => document.getElementById(id);
const contenedor = $("celdas");
const barra = $("barra");
const celdas = [];
const secciones = [];
let clave, datos;          // cuaderno elegido y su avance guardado
let cuaderno;              // contenido original del .ipynb
let activa = null;         // celda que se está ejecutando
let detenerEspera = null;  // cancela un input() o una subida pendiente
let promesaPython = null;  // carga única de Python
let cola = Promise.resolve();
let sinGuardar = false;

function decir(texto, tipo = "") {
  $("estado").textContent = texto;
  barra.dataset.tipo = tipo;
}

function crear(etiqueta, clase, texto) {
  const el = document.createElement(etiqueta);
  if (clase) el.className = clase;
  if (texto) el.textContent = texto;
  return el;
}

function boton(clase, texto, nombre, accion) {
  const el = crear("button", clase, texto);
  el.type = "button";
  el.setAttribute("aria-label", nombre);
  el.addEventListener("click", accion);
  return el;
}

/* ---------- Avance ---------- */
function persistir() {
  sinGuardar = !guardar(clave, datos);
}

function mostrarAvance() {
  const hechas = new Set(datos.hechas);
  $("avance").max = celdas.length;
  $("avance").value = hechas.size;
  $("avance-texto").textContent = `${hechas.size} de ${celdas.length} celdas ejecutadas`;
  for (const s of secciones) {
    const lista = s.celdas.length > 0 && s.celdas.every((c) => hechas.has(c.indice));
    s.enlace.classList.toggle("hecha", lista);
    s.marca.textContent = lista ? "Hecha" : "";
  }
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

// Muestra un control en la celda y espera la respuesta. Devuelve undefined si se detiene.
function esperar(control, aviso, conectar) {
  const celda = activa;
  return new Promise((resolver) => {
    const cerrar = (valor) => {
      detenerEspera = null;
      control.remove();
      celda.accion.textContent = "Ejecutando";
      celda.accion.disabled = true;
      decir(`Ejecutando la celda ${celda.numero}.`, "trabajando");
      resolver(valor);
    };
    detenerEspera = () => cerrar(undefined);
    conectar(cerrar);
    celda.salida.append(control);
    celda.accion.textContent = "Detener";
    celda.accion.disabled = false;
    decir(`La celda ${celda.numero} ${aviso}`, "espera");
    control.querySelector("input").focus();
  });
}

function preguntarEnCelda(mensaje) {
  const forma = crear("form", "pregunta");
  const etiqueta = crear("label", "", mensaje || "Escriba un dato");
  const entrada = crear("input");
  entrada.type = "text";
  entrada.autocomplete = "off";
  etiqueta.append(entrada);
  forma.append(etiqueta, crear("button", "boton fuerte", "Enviar"));
  return esperar(forma, "espera su respuesta.", (cerrar) => {
    forma.addEventListener("submit", (e) => { e.preventDefault(); cerrar(entrada.value); });
  });
}

function preguntarEnVentana(mensaje) {
  // Mientras Python espera, la página no se redibuja: se repite lo último impreso.
  const previo = activa.salida.textContent.trimEnd().split("\n").slice(-12).join("\n");
  return window.prompt(previo ? `${previo}\n\n${mensaje}` : mensaje, "") ?? undefined;
}

function pedirArchivos() {
  const etiqueta = crear("label", "subir", "Elija una foto JPG o PNG. No sale de su equipo.");
  const entrada = crear("input");
  entrada.type = "file";
  entrada.accept = "image/*";
  etiqueta.append(entrada);
  return esperar(etiqueta, "espera que elija una foto.", (cerrar) => {
    entrada.addEventListener("change", async () => {
      const lista = await Promise.all([...entrada.files].map(async (f) => (
        { name: f.name, datos: new Uint8Array(await f.arrayBuffer()) })));
      if (lista.length) cerrar(lista);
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
  py.globals.set("_preguntar_en_celda", preguntarEnCelda);
  py.globals.set("_preguntar_en_ventana", preguntarEnVentana);
  py.globals.set("_pedir_archivos", pedirArchivos);
  const respuesta = await fetch("py/entorno.py?v=283a2f0f14");
  if (!respuesta.ok) throw new Error("entorno.py no disponible");
  py.runPython(await respuesta.text());
  return py;
}

function python() {
  promesaPython ??= cargarPython().catch((e) => { promesaPython = null; throw e; });
  return promesaPython;
}

function avisarDescarga(mensaje) {
  const nombres = mensaje.match(/^Loading (.+)$/)?.[1];
  if (nombres) decir(`Descargando librerías: ${nombres}.`, "trabajando");
}

function marcar(celda, estado, texto) {
  celda.raiz.dataset.estado = estado;
  celda.nota.textContent = texto;
}

async function ejecutar(celda) {
  marcar(celda, "trabajando", "");
  celda.accion.textContent = "Ejecutando";
  let resultado;
  try {
    const py = await python();
    const codigo = celda.editor.getValue();
    await py.loadPackagesFromImports(codigo, { messageCallback: avisarDescarga });
    activa = celda;
    celda.salida.replaceChildren();
    decir(`Ejecutando la celda ${celda.numero}.`, "trabajando");
    await new Promise((r) => setTimeout(r, 30));  // deja que el navegador pinte el estado
    const correr = py.globals.get("ejecutar_celda");
    // Sin esta función del navegador, input() usa una ventana emergente.
    resultado = await ("promising" in WebAssembly
      ? correr.callPromising(codigo) : correr(codigo));
    correr.destroy();
  } catch (error) {
    console.error(error);
    marcar(celda, "error", "Sin conexión");
    decir("No se pudo cargar Python. Revise su conexión y ejecute la celda otra vez, o abra el cuaderno en Colab.", "error");
    return false;
  } finally {
    celda.accion.textContent = "Ejecutar";
    celda.accion.disabled = false;
  }
  if (resultado === "ok") {
    marcar(celda, "ok", "Hecha");
    if (!datos.hechas.includes(celda.indice)) datos.hechas.push(celda.indice);
    persistir();
    mostrarAvance();
    decir(`Celda ${celda.numero} lista.`, "ok");
    return true;
  }
  if (resultado === "detenida") {
    marcar(celda, "", "Detenida");
    decir(`Celda ${celda.numero} detenida.`);
    return false;
  }
  marcar(celda, "error", "Con error");
  const tipo = resultado.trimEnd().split("\n").at(-1).split(":")[0];
  if (AYUDAS[tipo]) celda.salida.append(crear("p", "pista", AYUDAS[tipo]));
  celda.salida.append(crear("pre", "fallo", resultado.trimEnd()));
  decir(`La celda ${celda.numero} tiene un error. Revise el mensaje debajo del código.`, "error");
  return false;
}

function encolar(celda) {
  celda.accion.disabled = true;
  celda.accion.textContent = "En espera";
  const turno = cola.then(() => ejecutar(celda));
  cola = turno.catch(() => {});
  return turno;
}

/* ---------- Dibujo del cuaderno ---------- */
function celdaCodigo(original, indice) {
  const numero = celdas.length + 1;
  const guardada = datos.codigo[indice];
  // Si el docente cambió la celda después de guardarla, se muestra la versión nueva.
  const vigente = guardada && guardada.original === original;
  if (guardada && !vigente) delete datos.codigo[indice];

  const raiz = crear("section", "celda");
  raiz.id = `celda-${numero}`;
  raiz.setAttribute("aria-label", `Celda de código ${numero}`);
  const cabecera = crear("div", "cabecera");
  const nota = crear("span", "nota");
  const salida = crear("div", "salida");
  const celda = { raiz, salida, nota, numero, indice };

  celda.accion = boton("ejecutar", "Ejecutar", `Ejecutar o detener la celda ${numero}`, () => {
    if (activa === celda && detenerEspera) detenerEspera();
    else encolar(celda);
  });
  celda.restablecer = boton("discreto", "Restablecer código", `Restablecer el código de la celda ${numero}`,
    () => celda.editor.setValue(original));
  celda.restablecer.hidden = !vigente;
  cabecera.append(celda.accion, nota, celda.restablecer);
  const caja = crear("div", "editor");
  raiz.append(cabecera, caja, salida);
  contenedor.append(raiz);

  const correrYSeguir = () => {
    if (!celda.accion.disabled) encolar(celda);
    celdas[numero]?.editor.focus();
  };
  // CodeMirror 5: se carga como archivo suelto, sin herramientas de compilación.
  celda.editor = CodeMirror(caja, {
    value: vigente ? guardada.texto : original,
    mode: { name: "python", version: 3 },
    indentUnit: 4, matchBrackets: true, viewportMargin: Infinity, inputStyle: "contenteditable",
    screenReaderLabel: `Código de la celda ${numero}`,
    // Tab queda libre para poder recorrer la página con el teclado.
    extraKeys: { Tab: false, "Shift-Tab": false, "Shift-Enter": correrYSeguir,
                 "Ctrl-Enter": () => { if (!celda.accion.disabled) encolar(celda); } },
  });
  celda.editor.on("change", () => {
    const texto = celda.editor.getValue();
    if (texto === original) delete datos.codigo[indice];
    else datos.codigo[indice] = { original, texto };
    celda.restablecer.hidden = texto === original;
    persistir();
  });
  celdas.push(celda);
  return celda;
}

function agregarSeccion(titulo, destino) {
  const enlace = crear("a", "", titulo);
  enlace.href = `#${destino}`;
  const marca = crear("span", "marca");
  enlace.append(marca);
  const fila = crear("li");
  fila.append(enlace);
  $("indice").append(fila);
  const seccion = { enlace, marca, destino, celdas: [] };
  secciones.push(seccion);
  return seccion;
}

// Título de una celda cuando el cuaderno no trae encabezados: su primer comentario.
function tituloDeCelda(fuente, numero) {
  const comentario = fuente.match(/^\s*#+\s*(.+)/)?.[1];
  const funcion = fuente.match(/^\s*def (\w+)/)?.[1];
  if (funcion) return funcion[0].toUpperCase() + funcion.slice(1).replaceAll("_", " ");
  if (!comentario) return `Celda ${numero}`;
  const limpio = comentario.replace(/^Ejemplo( Básico)?( de)?( un)? /i, "").split(/[:;(]/)[0].replace(/\.$/, "").trim();
  return limpio[0].toUpperCase() + limpio.slice(1);
}

function pintar() {
  const conTitulos = cuaderno.cells.some((c) => c.cell_type === "markdown" && /^##\s/m.test([].concat(c.source).join("")));
  let seccion = null;
  cuaderno.cells.forEach((c, i) => {
    let fuente = [].concat(c.source).join("");
    if (!fuente.trim()) return;
    if (c.cell_type === "code") {
      if (!conTitulos) {
        const numero = celdas.length + 1;
        seccion = agregarSeccion(tituloDeCelda(fuente, numero), `celda-${numero}`);
      }
      const celda = celdaCodigo(fuente, i);
      seccion?.celdas.push(celda);
      return;
    }
    fuente = fuente.replace(/^# .+\n?/, "");  // el título ya está en la cabecera de la página
    const texto = crear("div", "explicacion");
    texto.innerHTML = DOMPurify.sanitize(marked.parse(fuente));
    const titulo = texto.querySelector("h2");
    if (titulo) {
      titulo.id = `seccion-${secciones.length + 1}`;
      seccion = agregarSeccion(titulo.textContent, titulo.id);
    }
    if (/^\*\*Ahora tú/.test(fuente)) texto.classList.add("turno");
    contenedor.append(texto);
  });
  datos.total = celdas.length;
  const indices = new Set(celdas.map((c) => c.indice));
  datos.hechas = datos.hechas.filter((i) => indices.has(i));
}

// Resalta en el índice la sección que se está leyendo.
function seguirLectura() {
  let pendiente = false;
  const actualizar = () => {
    pendiente = false;
    let actual = secciones[0];
    for (const s of secciones) {
      if (document.getElementById(s.destino).getBoundingClientRect().top < innerHeight * 0.35) actual = s;
    }
    for (const s of secciones) {
      if (s === actual) s.enlace.setAttribute("aria-current", "true");
      else s.enlace.removeAttribute("aria-current");
    }
  };
  addEventListener("scroll", () => {
    if (!pendiente) { pendiente = true; requestAnimationFrame(actualizar); }
  }, { passive: true });
  actualizar();
}

function descargar(nombre) {
  const copia = structuredClone(cuaderno);
  for (const c of copia.cells) if (c.cell_type === "code") { c.outputs = []; c.execution_count = null; }
  for (const c of celdas) copia.cells[c.indice].source = c.editor.getValue();
  const enlace = crear("a");
  enlace.href = URL.createObjectURL(new Blob([JSON.stringify(copia, null, 1)], { type: "application/x-ipynb+json" }));
  enlace.download = nombre;
  enlace.click();
  setTimeout(() => URL.revokeObjectURL(enlace.href), 1000);
}

function enlazarVecinos(info) {
  const poner = (texto, titulo, destino) => {
    const a = crear("a", "vecino");
    a.href = destino;
    a.append(crear("span", "", texto), crear("strong", "", titulo));
    $("vecinos").append(a);
  };
  if (info.anterior) poner("Cuaderno anterior", CUADERNOS[info.anterior].titulo, `?c=${info.anterior}`);
  if (info.siguiente) poner("Cuaderno siguiente", CUADERNOS[info.siguiente].titulo, `?c=${info.siguiente}`);
  else poner("Siguiente, en Colab", "Redes convolucionales", "index.html#unidad-2");
}

async function iniciar() {
  clave = new URLSearchParams(location.search).get("c") ?? "";
  const info = Object.hasOwn(CUADERNOS, clave) ? CUADERNOS[clave] : null;
  if (!info) {
    document.body.classList.add("sin-cuaderno");
    $("titulo").textContent = "Cuaderno no encontrado";
    decir("Vuelva a la página del curso y elija un cuaderno de la lista.", "error");
    return;
  }
  document.title = `${info.titulo} | Visión por Computador`;
  $("titulo").textContent = info.titulo;
  $("unidad").textContent = info.unidad;
  $("colab").href = COLAB + info.ruta;
  datos = leer(clave);
  try {
    const r = await fetch(CRUDO + info.ruta);
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    cuaderno = await r.json();
    pintar();
  } catch (error) {
    console.error(error);
    decir("No se pudo leer el cuaderno. Recargue la página o ábralo en Colab.", "error");
    return;
  }
  mostrarAvance();
  seguirLectura();
  enlazarVecinos(info);
  decir(datos.hechas.length || Object.keys(datos.codigo).length
    ? "Su código sigue guardado. Ejecute de nuevo desde la primera celda."
    : "Listo para empezar. Ejecute las celdas en orden.");
  $("todo").disabled = $("descargar").disabled = $("cero").disabled = false;
  $("todo").addEventListener("click", async () => {
    $("todo").disabled = true;
    for (const c of celdas) if (!(await encolar(c))) break;  // se detiene en el primer error
    $("todo").disabled = false;
  });
  $("descargar").addEventListener("click", () => descargar(info.ruta.split("/").pop()));
  $("cero").addEventListener("click", () => {
    if (!confirm("Se borrarán su código y su avance de este cuaderno en este navegador. ¿Continuar?")) return;
    borrar(clave);
    sinGuardar = false;
    location.reload();
  });
  // En pantallas anchas el índice siempre está abierto.
  const ancha = matchMedia("(min-width: 64rem)");
  const abrir = () => { $("panel").open = ancha.matches; };
  ancha.addEventListener("change", abrir);
  abrir();
  $("indice").addEventListener("click", () => { if (!ancha.matches) $("panel").open = false; });
  addEventListener("beforeunload", (e) => { if (sinGuardar) e.preventDefault(); });
}

iniciar();
