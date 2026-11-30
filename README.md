# Graficador de arreglos, árboles y grafos

Aplicativo web educativo para aprender **algoritmos de búsqueda** y **grafos**
mediante visualizaciones interactivas paso a paso. Pensado para estudiantes
universitarios.

## Estado del proyecto

| Bloque | Tema | Estado |
| --- | --- | --- |
| 1. Búsqueda | Secuencial y binaria | ✅ Disponible |
| 1. Búsqueda | Hashing y colisiones | ✅ Disponible |
| 1. Búsqueda | Árboles digitales (DST y trie por residuos) | ✅ Disponible |
| 1. Búsqueda | Residuos múltiple (trie R-ario) | ✅ Disponible |
| 1. Búsqueda | Índices para archivos (primario/secundario, denso/disperso, multinivel) | ✅ Disponible |
| Extra | Árbol de Huffman (codificación) | ✅ Disponible |
| 1. Búsqueda | Índices para archivos | ⏳ Planificado |
| 2. Grafos | Definiciones, recorridos, representaciones | ⏳ Planificado |
| 2. Grafos | Árboles de expansión (Prim, Kruskal) | ⏳ Planificado |
| 2. Grafos | Conjuntos de corte, coloreado, pareamientos, envolventes | ⏳ Planificado |

### Módulo de búsqueda secuencial y binaria

- **Tamaño de la clave** (dígitos por elemento): define el rango permitido de
  cada valor. Clave 2 → valores de 0 (00) a 99; clave 3 → de 000 a 999. Solo se
  aceptan enteros no negativos; los valores se muestran con ceros a la izquierda
  y se advierte si un valor no cabe en la cantidad de dígitos indicada.
- Arreglo editable: se indica el tamaño y se ingresan los valores uno a uno.
- La búsqueda solo se habilita cuando el arreglo está **completo**.
- La búsqueda **binaria** requiere, además, que el arreglo esté **ordenado**
  (usa el botón «Ordenar»).
- Botón **Eliminar**: busca el valor con animación y, al encontrarlo, lo quita;
  los demás elementos se recorren y el arreglo disminuye de tamaño.
- Arreglos grandes (> 30): se muestran la primera casilla, la última y el
  entorno de la casilla activa; el resto se colapsa en «…».
- **Guardar / Cargar JSON**: exporta el arreglo a un archivo `.json` y vuelve a
  cargarlo. Formato aceptado: `{ "array": [1, 2, 3] }` o un arreglo simple
  `[1, 2, 3]`.

### Módulo de hashing y colisiones

- Tabla hash interactiva (array de cubetas) donde se insertan y buscan claves.
- **Funciones hash** seleccionables: módulo (`k mod M`), cuadrado (mid-square),
  truncamiento y binaria por bits (`k` en base 2, se usan los ⌈log₂M⌉ bits
  bajos; el detalle muestra la clave en binario).
- **Estrategias de colisión**: encadenamiento (listas por cubeta), reasignación
  por sondeo lineal (direccionamiento abierto) y arreglos anidados (sub-arreglo
  de capacidad fija por cubeta). En los anidados, al llenarse el sub-arreglo los
  elementos extra pasan a una **zona de desborde** a la derecha (marcada en
  rojo); la rejilla muestra los **índices de columna** y las cubetas tienen un
  color diferenciado.
- **Redimensionamiento dinámico** (opcional, solo arreglos anidados): la tabla
  se expande o reduce según dos densidades y se rehashea. Dos modos: **total**
  (duplica: 2,4,8,16…) y **parcial** (2,3,4,6,8,12,16…).
  - Densidad de **expansión** = elementos / (M · capacidad); expande cuando es
    ≥ umbral de expansión.
  - Densidad de **reducción** = elementos / M; reduce cuando es < umbral de
    reducción.
  - El umbral de expansión va de 1–99%; el de reducción puede superar el 100%
    (hasta 800%), porque la densidad elementos/M crece con el desborde. Se avisa
    (sin bloquear) si la combinación puede provocar oscilación. Un panel muestra
    ambas densidades en fracción y decimal e indica si cumplen su condición.
- La rejilla anidada se dibuja en **columnas verticales**: cada cubeta apila sus
  datos de arriba hacia abajo y la zona de desborde continúa hacia abajo. Una
  columna de etiquetas a la izquierda numera cada fila. Para tablas grandes, las
  columnas (muchas cubetas) y las filas (mucha capacidad/desborde) se
  **simplifican** mostrando las primeras, las últimas y las de la operación.
- **Panel comparativo** de estrategias: complejidad teórica (promedio y peor
  caso) junto a los accesos promedio y peor caso medidos en la tabla actual.
- Animación paso a paso del sondeo y de las colisiones, con el detalle del
  cálculo de la función hash. La vista se enfoca en la cubeta operada y vuelve
  arriba al terminar.
- **Insertar, buscar y eliminar** claves. La búsqueda recorre visiblemente cada
  elemento en colisión (nodos de la cadena o cubetas sondeadas).
- No se permiten **claves repetidas**.
- Al eliminar en **sondeo lineal** se aplica el reacomodo (rehash del grupo
  contiguo, algoritmo de Knuth) para que las claves desplazadas por colisión
  ocupen el hueco y la búsqueda no se rompa. En encadenamiento, los siguientes
  de la lista se corren.
- No se puede cambiar la función hash ni la estrategia de colisión mientras la
  tabla tiene datos (hay que reiniciarla).
- Tablas grandes (M > 30): se muestran las primeras y últimas cubetas y las
  implicadas en la operación; el resto se colapsa.
- La lista de encadenamiento se muestra en horizontal y baja de fila al llenarse.
- Estadísticas en vivo: número de elementos, factor de carga (α) y colisiones
  acumuladas.

### Módulo de árboles digitales

- Dos estructuras que ramifican por los **bits** de la clave (0 = izquierda,
  1 = derecha), del bit más significativo al menos significativo:
  - **Árbol de búsqueda digital (DST)**: cada nodo almacena una clave.
  - **Trie por residuos** (radix binario): las claves viven solo en las hojas;
    los nodos internos solo ramifican por bits.
- Las claves son letras **A–Z numeradas 1 a 26** (A=1 … Z=26, 5 bits).
- Insertar, buscar, **eliminar** e insertar aleatoria, con animación paso a paso
  del descenso por el árbol y el binario de la clave resaltando el bit usado.
- En el trie, la **colisión de prefijo** se anima bit por bit: se ve cómo se
  crean los nodos internos mientras los bits coinciden y dónde divergen.
- El **borrado reorganiza** el árbol: en el DST se reinsertan las claves del
  subárbol afectado (incluso al borrar la raíz); en el trie se colapsan los
  nodos internos que quedan con un solo hijo.
- Visualización del árbol en SVG, estadísticas (claves, altura) y no se permiten
  claves repetidas.

### Módulo de residuos múltiple (trie R-ario)

- Variante del trie que ramifica por **grupos de r bits** (r = 2 → 4 hijos por
  nodo). La clave se lee en residuos de 2 bits, de MSB a LSB.
- Insertar, buscar y eliminar con animación paso a paso; la colisión de prefijo
  se anima creando los nodos internos residuo a residuo.

### Módulo de índices para archivos

- **Índice primario** (archivo ordenado, índice disperso o denso) e **índice
  secundario** (archivo no ordenado → índice denso que apunta a la posición
  real del registro).
- **Denso** (una entrada por registro) vs **disperso** (una entrada por bloque).
- **Un nivel** y **multinivel** (un índice sobre el índice de 1er nivel).
- **Cálculo de accesos a disco**: cada bloque leído = 1 acceso; la búsqueda en
  el índice ordenado es binaria. Panel con la fórmula por caso
  (p. ej. `⌈log₂(bloques)⌉ + 1`) y conteo en vivo durante la animación.
- Soporta miles de registros con compresión visual de las columnas.

### Módulo de Huffman (extra)

- Construye el **árbol de Huffman** a partir de un texto (se calculan las
  frecuencias) o de caracteres con frecuencias editables.
- Anima la construcción: en cada paso se fusionan los dos nodos de menor
  frecuencia hasta formar la raíz.
- Muestra la **tabla de códigos** (0 = izquierda, 1 = derecha) y la comparación
  de tamaño frente a un código de longitud fija.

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
├── index.html              # Cáscara: carga Tailwind, drawer y monta la app
├── css/
│   ├── shell.css           # Estilos de la cáscara de navegación (maqueta)
│   └── styles.css          # Estilos de los módulos de visualización (tema oscuro)
└── js/
    ├── app.js              # Navegación de 4 niveles, drawer y montaje de módulos
    ├── illustrations.js    # Ilustraciones SVG de las tarjetas de temas
    ├── engine.js           # Motor de reproducción paso a paso (StepPlayer)
    ├── algorithms/         # Lógica de cada algoritmo (genera los "pasos")
    └── modules/            # UI de cada módulo (renderXxx(container))
```

### Arquitectura

**Cáscara de navegación.** `js/app.js` define un árbol de temas (Búsquedas y
Grafos → categorías → subtemas) y renderiza una interfaz de 4 niveles (inicio,
rama, categoría, workspace) con un panel lateral (drawer) y tarjetas ilustradas.
Cada subtema conectado a un módulo tiene un campo `module`; al entrar a su
workspace, `app.js` monta ese módulo real sobre el lienzo (y limpia el anterior).

**Módulos de visualización.** La idea central es separar **la lógica del
algoritmo** de **la interfaz**:

1. Cada algoritmo (en `js/algorithms/`) no se ejecuta de golpe: genera una lista
   de *pasos*. Cada paso describe qué resaltar y qué mensaje mostrar.
2. El `StepPlayer` (en `js/engine.js`) reproduce esos pasos hacia adelante y
   hacia atrás, con play/pausa y control de velocidad.
3. Cada módulo de UI (en `js/modules/`) exporta `renderXxx(container)`, dibuja la
   pantalla dentro de ese contenedor y pinta cada paso.

Los subtemas de **Grafos** aún no tienen módulo: muestran un placeholder
«Próximamente» hasta que se construyan.

## Licencia

Proyecto educativo.
