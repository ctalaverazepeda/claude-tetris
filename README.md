# Tetris

Implementación del clásico **Tetris** en JavaScript vanilla, usando HTML5 Canvas y CSS. Sin dependencias externas, sin frameworks, sin proceso de build: solo abrir y jugar.

![Tech](https://img.shields.io/badge/HTML5-Canvas-orange)
![Tech](https://img.shields.io/badge/CSS3-blueviolet)
![Tech](https://img.shields.io/badge/JavaScript-Vanilla-yellow)

---

## Tabla de contenidos

- [Tetris](#tetris)
  - [Tabla de contenidos](#tabla-de-contenidos)
  - [Qué hace el proyecto](#qué-hace-el-proyecto)
  - [Cómo ejecutar el juego](#cómo-ejecutar-el-juego)
    - [Opción 1: abrir el archivo directamente](#opción-1-abrir-el-archivo-directamente)
    - [Opción 2: servidor local (recomendado)](#opción-2-servidor-local-recomendado)
  - [Controles](#controles)
  - [Cómo funciona](#cómo-funciona)
    - [1. `index.html`](#1-indexhtml)
    - [2. `style.css`](#2-stylecss)
    - [3. `game.js`](#3-gamejs)
    - [Flujo del juego](#flujo-del-juego)
  - [Tecnologías](#tecnologías)
  - [Estructura del proyecto](#estructura-del-proyecto)
  - [Personalización](#personalización)
  - [Licencia](#licencia)

---

## Qué hace el proyecto

Es una versión jugable del Tetris clásico con todas las mecánicas que esperarías:

- Tablero de **10 × 20** celdas.
- Las **7 piezas estándar** (I, O, T, S, Z, J, L) con colores diferenciados.
- **Rotación** con _wall kicks_ básicos (pequeños desplazamientos para que la pieza pueda rotar pegada a la pared).
- **Soft drop** (bajada acelerada) y **hard drop** (caída instantánea).
- **Pieza fantasma** (_ghost piece_): muestra dónde aterrizará la pieza actual.
- **Vista previa** de la siguiente pieza.
- **Hold**: reserva la pieza actual para usarla más tarde, una vez por pieza.
- **Sistema de puntuación** clásico de Tetris (100 / 300 / 500 / 800 multiplicado por nivel).
- **Combos**: limpiar líneas con piezas consecutivas multiplica los puntos (x2, x3, x4…).
- **Bonus** por T-spin, Tetris o T-spin encadenados (_back-to-back_) y tablero limpio (_Perfect Clear_).
- **Efectos** visuales y sonoros, con botón para silenciar (se guarda en `localStorage`).
- **Menú de inicio** con modo Clásico, modo **Extra** y cinco **desafíos**.
- **Piezas especiales** (solo en Extra): `+`, `U`, `Y` y `3×3` hueca aparecen de vez en cuando (10 %); un Tetris premia con una pieza `1×1`.
- **Power-ups** (solo en Extra): cada 5 líneas llega una pieza especial de 1×1.
- **Habilidades** (solo en Extra): las líneas cargan una barra de energía que se gasta en una de cuatro ayudas.
- **Récords locales**: Top 5 compartido por todos los modos, con nombre de jugador, mejor combo y máximo de líneas (ver [Récords](#récords)).
- **Niveles** que aumentan cada 10 líneas y aceleran la caída.
- **Pausa** y **Game Over** con opción de reinicio.
- **Tema claro/oscuro** con un botón en la esquina superior derecha. Por defecto es oscuro y la elección se guarda en `localStorage`.

---

## Cómo ejecutar el juego

No hay nada que instalar ni compilar. Tienes dos opciones:

### Opción 1: abrir el archivo directamente

```bash
open index.html        # macOS
xdg-open index.html    # Linux
start index.html       # Windows
```

### Opción 2: servidor local (recomendado)

Cualquier servidor estático funciona. Algunos ejemplos:

```bash
# Con Python 3
python3 -m http.server 8000

# Con Node.js (npx)
npx serve .

# Con PHP
php -S localhost:8000
```

Después abre `http://localhost:8000` en el navegador.

---

## Controles

| Tecla     | Acción                            |
| --------- | --------------------------------- |
| `←` / `→` | Mover la pieza horizontalmente    |
| `↑` o `X` | Rotar la pieza en sentido horario |
| `↓`       | Soft drop (bajar más rápido)      |
| `Espacio` | Hard drop (caída instantánea)     |
| `P`       | Pausar / reanudar                 |
| `C` o `Shift` | Reservar / intercambiar pieza |
| `E`       | Usar habilidad (modo Extra, barra llena) |

---

## Récords

El Top 5 se guarda en `localStorage` y es común a todos los modos; cada entrada indica el modo y las líneas. Se muestra junto al menú de inicio y junto a la pantalla de fin de partida.

- Si la puntuación (mayor que 0) entra en el Top 5, la fila se resalta y puedes escribir tu nombre (máximo 12 caracteres) y pulsar `Enter` o **Guardar**. Si pulsas **Reiniciar** o **Menú** sin guardar, el récord se conserva con el nombre escrito, o `Jugador`.
- Debajo aparecen el mejor combo y el máximo de líneas, que se actualizan al terminar cada partida. Las partidas abandonadas no cuentan.
- **Borrar récords** vacía la tabla y las estadísticas; pide un segundo clic para confirmar.

---

## Desafíos

| Desafío | Regla | Se gana al |
| --- | --- | --- |
| Sprint | Límite de 2 minutos | Limpiar 40 líneas |
| Basura | Cada 10 s sube una fila con un hueco | Sobrevivir 2 minutos |
| Bloques fijos | El tablero empieza con bloques grises | Eliminar todos los grises |
| Invisible | Los bloques fijados desaparecen a los 0,5 s | Limpiar 20 líneas |
| Inversa | Empieza en nivel 4; desde el 5 el giro se invierte | Limpiar 30 líneas |

---

## Power-ups

Aparecen en el modo Extra cada 5 líneas. Se mueven como una pieza de 1×1 y actúan al aterrizar:

| Power-up | Efecto |
| --- | --- |
| 💣 Bomba | Destruye el área 3×3 que la rodea |
| ⚡ Rayo | Vacía su fila y su columna |
| 🎨 Tinte | Convierte en comodines todos los bloques del color que tiene debajo; una fila con comodín se limpia aunque le falte un hueco |
| ⬇ Gravedad | Compacta los huecos de cada columna |
| ❄ Congelar | Detiene la caída automática 5 s |

---

## Habilidades

En el modo Extra cada línea suma un 10 % de energía. Con la barra llena, `E` pausa el juego y permite elegir (teclas `1`–`4`, `Esc` cierra sin gastar):

1. **Ver 5 piezas** durante las próximas 10 colocaciones.
2. **Cambiar pieza**: sustituye la actual por una de las 7 estándar.
3. **Ralentizar**: la caída es 2,5 veces más lenta durante 10 s.
4. **Deshacer** la última colocación.

---

## Cómo funciona

El juego se compone de estos archivos que cooperan:

### 1. `index.html`

Define la estructura visual:

- Un `<canvas id="board">` de **300 × 600** píxeles donde se renderiza el tablero.
- Un panel izquierdo con la pieza reservada (`HOLD`).
- Un panel derecho con `SCORE`, `LINES`, `LEVEL`, vista de la siguiente pieza y la lista de controles.
- Un overlay para el menú de inicio y los estados **PAUSA**, **GAME OVER** y **¡COMPLETADO!**.

### 2. `style.css`

Aporta el aspecto visual con estética _dark / retro arcade_: fondo oscuro, tipografía monoespaciada para los marcadores y _backdrop blur_ en los overlays.

### 3. `game.js`

Contiene toda la lógica del juego. A grandes rasgos:

- **Modelo del tablero**: una matriz `ROWS × COLS` donde cada celda guarda `0` (vacía) o un índice de color (1–19) que identifica la pieza o el bloque.
- **Piezas**: definidas como matrices cuadradas. Para rotar se calcula la transposición + reverso de filas (`rotateCW`).
- **Detección de colisiones** (`collide`): comprueba que ninguna celda de la pieza salga del tablero ni se solape con bloques ya fijados.
- **Wall kicks** (`tryRotate`): si la rotación choca, intenta desplazar la pieza ±1 y ±2 columnas antes de descartar el giro.
- **Game loop** (`loop`): basado en `requestAnimationFrame`, acumula el tiempo transcurrido y baja la pieza una fila cuando se supera `dropInterval`.
- **Limpieza de líneas** (`clearLines`): recorre el tablero de abajo hacia arriba; cada fila completa se elimina y se inserta una vacía en la cima.
- **Puntuación**: el hard drop suma 2 puntos por celda recorrida y el soft drop 1 punto por fila; las líneas se puntúan en `scoring.js`.
- **Nivel y velocidad**: el nivel sube cada 10 líneas; la velocidad de caída se calcula como `max(100, 1000 − (level − 1) × 90)` milisegundos.
- **Ghost piece** (`ghostY`): proyecta la posición final de la pieza actual hacia abajo y la dibuja con `globalAlpha = 0.2`.

### 4. `scoring.js`

Calcula los puntos de cada pieza fijada, siempre multiplicados por el nivel:

| Jugada | Puntos |
| --- | --- |
| 1 / 2 / 3 / 4 líneas | 100 / 300 / 500 / 800 |
| T-spin con 0 / 1 / 2 / 3 líneas | 400 / 800 / 1200 / 1600 |
| Combo | puntos de líneas × número de limpiezas seguidas |
| Back-to-back | × 1,5 |
| Tablero limpio con 1 / 2 / 3 / 4 líneas | + 800 / 1200 / 1800 / 2000 |

### 5. `effects.js`

Destello de las filas limpiadas, textos de bonus sobre el tablero y sonidos generados con Web Audio.

### 6. `modes.js`

Menú de inicio, datos de cada desafío y sus temporizadores, que avanzan desde el bucle y se detienen en pausa.

### 7. `records.js`

Tabla de récords: la carga y guarda en `localStorage`, la pinta junto al overlay y gestiona el campo del nombre.

### Flujo del juego

```
showMenu() → startGame() → init()

init()
  ├─ createBoard()                  → matriz vacía
  ├─ resetQueue()                   → cola de 5 piezas
  ├─ spawn()                        → saca la primera de la cola a current
  └─ requestAnimationFrame(loop)
        ↓
   loop(timestamp)
     ├─ acumula dt
     ├─ si dt ≥ dropInterval → baja la pieza o llama a lockPiece()
     ├─ draw()  (grid + tablero + ghost + pieza actual)
     └─ requestAnimationFrame(loop)

   keydown → mover / rotar / soft-drop / hard-drop / pausa
```

Cuando una pieza recién generada ya colisiona al aparecer (`spawn`), se dispara `endGame()` y se muestra el overlay de **Game Over**.

---

## Tecnologías

- **HTML5** — marcado y tres elementos `<canvas>` (tablero, vista previa y reserva).
- **CSS3** — _flexbox_, variables de color, `backdrop-filter` y `box-shadow`.
- **JavaScript (ES6+) vanilla** — `const`/`let`, _arrow functions_, _spread operator_, `Array.from`, _template literals_…
- **Canvas 2D API** — para todo el renderizado del juego.
- **`requestAnimationFrame`** — para el bucle de juego sincronizado con el navegador.

**Sin dependencias.** No hay `package.json`, ni bundler, ni transpilador.

---

## Estructura del proyecto

```
03-tetris/
├── index.html      # Estructura del DOM y canvas
├── style.css       # Estilos del juego (dark theme)
├── game.js         # Núcleo: tablero, bucle y controles
├── pieces.js       # Piezas, colores y cola de siguientes
├── powerups.js     # Power-ups del modo Extra
├── abilities.js    # Energía y habilidades del modo Extra
├── scoring.js      # Puntuación, combos y bonus
├── effects.js      # Efectos visuales y sonido
├── modes.js        # Menú y desafíos
├── records.js      # Récords locales
└── README.md
```

---

## Personalización

Algunos parámetros fáciles de tunear en `game.js` (`COLORS` está en `pieces.js` y `LINE_SCORES` en `scoring.js`):

| Constante      | Significado                              | Por defecto           |
| -------------- | ---------------------------------------- | --------------------- |
| `COLS`         | Columnas del tablero                     | `10`                  |
| `ROWS`         | Filas del tablero                        | `20`                  |
| `BLOCK`        | Tamaño en píxeles de cada celda          | `30`                  |
| `COLORS`       | Paleta de colores por tipo de pieza      | 19 colores            |
| `LINE_SCORES`  | Puntos por 1, 2, 3 o 4 líneas eliminadas | `[0,100,300,500,800]` |
| `dropInterval` | Velocidad inicial de caída en ms         | `1000`                |

> Si cambias `COLS`, `ROWS` o `BLOCK`, recuerda ajustar también `width` y `height` del `<canvas id="board">` en `index.html` para que coincida (`COLS × BLOCK` × `ROWS × BLOCK`).

---

## Licencia

Proyecto de uso libre con fines educativos y de práctica.
