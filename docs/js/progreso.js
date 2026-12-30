// Guarda en este navegador el código editado y las celdas ejecutadas de cada cuaderno.
const llave = (id) => `vpc:${id}`;

export function leer(id) {
  try {
    const d = JSON.parse(localStorage.getItem(llave(id)));
    if (d && typeof d.codigo === "object" && Array.isArray(d.hechas)) return d;
  } catch { /* sin datos o almacenamiento bloqueado */ }
  return { codigo: {}, hechas: [], total: 0 };
}

export function guardar(id, datos) {
  try {
    localStorage.setItem(llave(id), JSON.stringify(datos));
    return true;
  } catch { return false; }
}

export function borrar(id) {
  try { localStorage.removeItem(llave(id)); } catch { /* nada que borrar */ }
}
