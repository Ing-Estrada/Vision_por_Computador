"""Prepara Python en el navegador para que los cuadernos se comporten como en Colab.

La página asigna `_emitir_texto`, `_emitir_imagen`, `_preguntar_en_celda`,
`_preguntar_en_ventana` y `_pedir_archivos` antes de ejecutar este archivo.
"""
import base64
import builtins
import io
import os
import sys
import traceback
import types
import warnings

from pyodide.code import eval_code_async
from pyodide.ffi import can_run_sync, run_sync

os.environ["MPLBACKEND"] = "Agg"
NOMBRE_CELDA = "<celda>"


class _Salida(io.TextIOBase):
    """Envía a la celda lo que Python imprime."""

    def writable(self):
        return True

    def write(self, texto):
        _emitir_texto(texto)
        return len(texto)


sys.stdout = sys.stderr = _Salida()


def _input(mensaje=""):
    # Los navegadores recientes pueden esperar la respuesta dentro de la celda.
    if can_run_sync():
        respuesta = run_sync(_preguntar_en_celda(str(mensaje)))
    else:
        respuesta = _preguntar_en_ventana(str(mensaje))
    if respuesta is None:  # la persona detuvo la celda
        raise KeyboardInterrupt
    print(f"{mensaje}{respuesta}")
    return respuesta


builtins.input = _input


# --- Reemplazo mínimo de google.colab.files ---------------------------------
async def _subir():
    subidos = {}
    archivos = await _pedir_archivos()
    if archivos is None:  # la persona detuvo la celda
        raise KeyboardInterrupt
    for archivo in archivos:
        nombre = os.path.basename(archivo.name)
        contenido = archivo.datos.to_bytes()
        with open(nombre, "wb") as destino:
            destino.write(contenido)
        subidos[nombre] = contenido
    return subidos


_google = types.ModuleType("google")
_google.__path__ = []
_colab = types.ModuleType("google.colab")
_colab.files = types.SimpleNamespace(upload=_subir)
_google.colab = _colab
sys.modules["google"] = _google
sys.modules["google.colab"] = _colab


# --- Gráficas ---------------------------------------------------------------
def _mostrar_figuras(*_args, **_kwargs):
    import matplotlib.pyplot as plt

    for numero in plt.get_fignums():
        memoria = io.BytesIO()
        with warnings.catch_warnings():  # avisos internos de Matplotlib al guardar
            warnings.simplefilter("ignore")
            plt.figure(numero).savefig(memoria, format="png", bbox_inches="tight", dpi=100)
        _emitir_imagen(base64.b64encode(memoria.getvalue()).decode())
    plt.close("all")


def _error_legible(error):
    """Quita de la traza las líneas internas y deja solo las de la celda."""
    traza = error.__traceback__
    while traza and traza.tb_frame.f_code.co_filename != NOMBRE_CELDA:
        traza = traza.tb_next
    return "".join(traceback.format_exception(type(error), error, traza))


_espacio = {"__name__": "__main__"}


async def ejecutar_celda(codigo):
    """Ejecuta una celda. Devuelve "ok", "detenida" o el texto del error."""
    # En el navegador, elegir un archivo es una operación que se debe esperar.
    codigo = codigo.replace("await files.upload()", "files.upload()")
    codigo = codigo.replace("files.upload()", "await files.upload()")
    usa_graficas = "matplotlib" in codigo or "matplotlib.pyplot" in sys.modules
    try:
        if usa_graficas:
            import matplotlib.pyplot as plt

            plt.show = _mostrar_figuras
        valor = await eval_code_async(codigo, _espacio, filename=NOMBRE_CELDA)
        if usa_graficas:
            _mostrar_figuras()
        if valor is not None:
            print(repr(valor))
        return "ok"
    except KeyboardInterrupt:
        return "detenida"
    except BaseException as error:
        return _error_legible(error)
