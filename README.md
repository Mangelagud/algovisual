# Graficador de arreglos, árboles y grafos

Aplicativo web educativo para aprender **algoritmos de búsqueda** y **grafos**
mediante visualizaciones interactivas paso a paso. Pensado para estudiantes
universitarios.

## Estado del proyecto

| Bloque | Tema | Estado |
| --- | --- | --- |
| 1. Búsqueda | Secuencial y binaria | ✅ Disponible |
| 1. Búsqueda | Hashing y colisiones | ⏳ Planificado |
| 1. Búsqueda | Búsquedas por residuos, árboles digitales | ⏳ Planificado |
| 1. Búsqueda | Índices para archivos | ⏳ Planificado |
| 2. Grafos | Definiciones, recorridos, representaciones | ⏳ Planificado |
| 2. Grafos | Árboles de expansión (Prim, Kruskal) | ⏳ Planificado |
| 2. Grafos | Conjuntos de corte, coloreado, pareamientos, envolventes | ⏳ Planificado |

## Cómo ejecutarlo

Es una aplicación web estática (HTML + CSS + JavaScript, sin dependencias).
Como usa módulos ES (`import`/`export`), hay que servirla por HTTP (no abrir el
archivo directamente con `file://`).

```bash
# Opción 1: Python
python3 -m http.server 8000

# Opción 2: Node (npx)
npx serve .
```

Luego abre <http://localhost:8000> en el navegador.

## Estructura

```
.
├── index.html              # Página principal
├── css/
│   └── styles.css          # Estilos globales
└── js/
    ├── main.js             # Punto de entrada y navegación
    ├── engine.js           # Motor de reproducción paso a paso (StepPlayer)
    ├── algorithms/
    │   └── search.js       # Lógica de los algoritmos (genera los "pasos")
    └── modules/
        ├── home.js         # Página de inicio
        └── sequentialBinary.js  # UI del módulo de búsqueda
```

### Arquitectura

La idea central es separar **la lógica del algoritmo** de **la interfaz**:

1. Cada algoritmo (en `js/algorithms/`) no se ejecuta de golpe: genera una lista
   de *pasos*. Cada paso describe qué resaltar y qué mensaje mostrar.
2. El `StepPlayer` (en `js/engine.js`) reproduce esos pasos hacia adelante y
   hacia atrás, con play/pausa y control de velocidad.
3. Cada módulo de UI (en `js/modules/`) dibuja la pantalla y pinta cada paso.

Este patrón se reutilizará para los módulos de grafos.

## Licencia

Proyecto educativo.
