# Visión por Computador

Cuadernos de práctica del curso **Visión por Computador** de la CUN.

**Docente:** Héctor Jaime Estrada Toledo

El curso empieza con las bases de Python y termina con el conteo y seguimiento de objetos en video. No se necesita experiencia previa en programación: cada cuaderno explica los pasos y trae el código listo para ejecutar.

**Página del curso:** [ing-estrada.github.io/Vision_por_Computador](https://ing-estrada.github.io/Vision_por_Computador/)

## Contenido

| Unidad | Cuaderno | Qué se practica | GPU | Abrir |
|---|---|---|---|---|
| 0 | [Fundamentos de Python](Unidad_0_Fundamentos_de_Python/U0_Fundamentos_Python.ipynb) | Condicionales, ciclos, listas, tuplas, diccionarios y menús | No | [Colab](https://colab.research.google.com/github/Ing-Estrada/Vision_por_Computador/blob/main/Unidad_0_Fundamentos_de_Python/U0_Fundamentos_Python.ipynb) |
| 1 | [Fundamentos de Python para imágenes](Unidad_1_Procesamiento_de_imagenes/U1_Fundamentos_Python.ipynb) | Python aplicado a píxeles y primeros pasos con NumPy | No | [Colab](https://colab.research.google.com/github/Ing-Estrada/Vision_por_Computador/blob/main/Unidad_1_Procesamiento_de_imagenes/U1_Fundamentos_Python.ipynb) |
| 1 | [Procesamiento de imágenes](Unidad_1_Procesamiento_de_imagenes/U1_Procesamiento_de_imagenes.ipynb) | Color, histograma, brillo, filtros, bordes y umbral | No | [Colab](https://colab.research.google.com/github/Ing-Estrada/Vision_por_Computador/blob/main/Unidad_1_Procesamiento_de_imagenes/U1_Procesamiento_de_imagenes.ipynb) |
| 2 | [Redes convolucionales](Unidad_2_Redes_convolucionales/U2_Redes_convolucionales.ipynb) ([PDF](Unidad_2_Redes_convolucionales/U2_Redes_convolucionales.pdf)) | Entrenar una red que reconoce 10 tipos de prendas | Recomendada | [Colab](https://colab.research.google.com/github/Ing-Estrada/Vision_por_Computador/blob/main/Unidad_2_Redes_convolucionales/U2_Redes_convolucionales.ipynb) |
| 3 | [Detección de objetos](Unidad_3_Deteccion_de_objetos/U3_Deteccion_de_objetos.ipynb) | YOLO11, cajas, confianza, conteo e IoU | Recomendada | [Colab](https://colab.research.google.com/github/Ing-Estrada/Vision_por_Computador/blob/main/Unidad_3_Deteccion_de_objetos/U3_Deteccion_de_objetos.ipynb) |
| 4 | [Segmentación de imágenes](Unidad_4_Segmentacion_de_imagenes/U4_Segmentacion_de_imagenes.ipynb) | Umbral, K-means, YOLO-seg y quitar el fondo | Recomendada | [Colab](https://colab.research.google.com/github/Ing-Estrada/Vision_por_Computador/blob/main/Unidad_4_Segmentacion_de_imagenes/U4_Segmentacion_de_imagenes.ipynb) |
| 5 | [Procesamiento de video](Unidad_5_Procesamiento_de_video/U5_Procesamiento_de_video.ipynb) | Movimiento, flujo óptico, conteo en una línea y seguimiento | Opcional | [Colab](https://colab.research.google.com/github/Ing-Estrada/Vision_por_Computador/blob/main/Unidad_5_Procesamiento_de_video/U5_Procesamiento_de_video.ipynb) |

Se recomienda seguir las unidades en orden. En la Unidad 1, primero va *Fundamentos de Python para imágenes*.

## Cómo usar los cuadernos

1. Haga clic en **Colab** en la fila del cuaderno. Necesita una cuenta de Google.
2. Guarde su propia copia: **Archivo → Guardar una copia en Drive**.
3. Si la tabla recomienda GPU, actívela: **Entorno de ejecución → Cambiar tipo de entorno → GPU (T4)**.
4. Ejecute las celdas en orden con **Shift + Enter**.

No hay que instalar nada en el computador. Los cuadernos que usan YOLO instalan esa librería en una de sus celdas.

> **Uso fuera de Colab.** Los pasos de las unidades 1 a 5 en los que se sube un archivo propio usan `google.colab` y no funcionan en un Jupyter local sin adaptarlos.

> **Privacidad.** Si va a subir fotos o videos con personas, pida autorización antes y no publique el resultado.

## Página del curso

La carpeta `docs/` contiene el sitio que publica GitHub Pages. Desde allí se abren todos los cuadernos en Colab, y los de las unidades 0 y 1 también se ejecutan en el navegador con [Pyodide](https://pyodide.org/), sin cuenta ni instalación. El código y el avance de cada estudiante se guardan solo en su navegador. La página lee los cuadernos de la rama `main`, así que muestra los cambios poco después de subirlos.

Si cambia el nombre o la carpeta de un cuaderno, actualice también los enlaces en `docs/index.html` y `docs/js/cuaderno.js`.

Después de cambiar algo en `docs/`, ejecute `python herramientas/versionar.py` antes de subirlo. Así los navegadores cargan la versión nueva en lugar de la que tenían guardada.

Para probar el sitio en un computador: `python -m http.server --directory docs` y abra `http://localhost:8000`.

## Estructura del repositorio

```text
Vision_por_Computador/
├── Unidad_0_Fundamentos_de_Python/
│   └── U0_Fundamentos_Python.ipynb
├── Unidad_1_Procesamiento_de_imagenes/
│   ├── U1_Fundamentos_Python.ipynb
│   └── U1_Procesamiento_de_imagenes.ipynb
├── Unidad_2_Redes_convolucionales/
│   ├── U2_Redes_convolucionales.ipynb
│   └── U2_Redes_convolucionales.pdf
├── Unidad_3_Deteccion_de_objetos/
│   └── U3_Deteccion_de_objetos.ipynb
├── Unidad_4_Segmentacion_de_imagenes/
│   └── U4_Segmentacion_de_imagenes.ipynb
├── Unidad_5_Procesamiento_de_video/
│   └── U5_Procesamiento_de_video.ipynb
├── docs/                 (página del curso)
├── herramientas/         (versión de la página)
├── .gitignore
└── README.md
```

## Herramientas

| Herramienta | Uso en el curso | Documentación |
|---|---|---|
| NumPy | Imágenes como tablas de números | [numpy.org](https://numpy.org/doc/) |
| Matplotlib | Mostrar imágenes y gráficas | [matplotlib.org](https://matplotlib.org/stable/) |
| OpenCV | Procesar imágenes y video | [docs.opencv.org](https://docs.opencv.org/4.x/) |
| scikit-image | Imágenes de ejemplo y segmentación | [scikit-image.org](https://scikit-image.org/docs/stable/) |
| TensorFlow / Keras | Redes convolucionales | [tensorflow.org](https://www.tensorflow.org/api_docs) |
| Ultralytics YOLO | Detección, segmentación y seguimiento | [docs.ultralytics.com](https://docs.ultralytics.com/) |

Los cuadernos de las unidades 3, 4 y 5, y el de Fundamentos de la Unidad 1, incluyen sus referencias al final.
