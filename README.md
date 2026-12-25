# 🔦 Laberinto 3D FPS

**Videojuego de exploración y escape en primera persona desarrollado desde cero en el navegador con Three.js y WebGL, con modelado 3D 100% procedimental y renderizado multi-viewport en tiempo real.**

![JavaScript](https://img.shields.io/badge/JavaScript_ES6+-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)
![Three.js](https://img.shields.io/badge/Three.js-000000?style=for-the-badge&logo=threedotjs&logoColor=white)
![WebGL](https://img.shields.io/badge/WebGL-990000?style=for-the-badge&logo=webgl&logoColor=white)
![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=for-the-badge&logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=for-the-badge&logo=css3&logoColor=white)
![Python](https://img.shields.io/badge/Python_Server-3776AB?style=for-the-badge&logo=python&logoColor=white)

---

## 🎮 Vista previa

<p align="center">
  <img src="Screenshots/Juego1.png" width="280" alt="Vista en primera persona: moneda estrellada procedimental y minimapa" />
  <img src="Screenshots/Juego2.png" width="280" alt="Diamante facetado por CSG con iluminación dinámica" />
  <img src="Screenshots/Juego3.png" width="280" alt="Exploración con linterna direccional frente al perro robótico articulado" />
</p>

> [!TIP]
> **Objetivo del juego:** Tienes **45 segundos** para explorar un laberinto a oscuras guiado únicamente por una linterna parpadeante y tu minimapa, localizar y recoger los **4 objetivos** (llave, diamante, moneda y rescatar al perro robótico) y abrir la puerta de salida antes de que se agote el tiempo.

---

## ✨ Características principales

* **Experiencia FPS inmersiva:** Cámara en primera persona con `PointerLockControls`, brazos animados sincronizados con el desplazamiento, linterna direccional (`SpotLight`) con sombras suaves (`PCFSoftShadowMap`) y efecto de parpadeo aleatorio.
* **Minimapa cenital en tiempo real:** Vista ortográfica superior renderizada simultáneamente en pantalla mediante múltiples *viewports*, con iluminación independiente y marcador orientado en vivo con la rotación del jugador.
* **Rejugabilidad dinámica:** Los objetos coleccionables (llave, diamante y moneda) se generan de forma aleatoria en celdas transitables en cada partida, evitando solapamientos con el inicio, la salida y la ruta de patrulla.
* **Audio interactivo y cinemáticas:** Sistema de sonido basado en Web Audio API (`THREE.AudioListener`) con música ambiental, pasos sincronizados al movimiento y efectos de recolección, además de cinemáticas de victoria y derrota en HTML5 `<video>`.
* **Visores independientes por modelo:** Cada entidad 3D dispone de su propio entorno de pruebas aislado (`index.html` + `MyScene.js` + `dat.GUI`) para inspección, depuración geométrica y validación visual durante el desarrollo.

---

## 🧊 Modelado 3D 100% procedimental

Uno de los pilares técnicos del proyecto es que **no utiliza archivos externos `.obj` ni `.glb`**: todos los modelos 3D están construidos matemáticamente mediante código:

| Modelo | Técnicas de modelado y animación aplicadas |
| :--- | :--- |
| **🔑 Llave dorada** (`Llave.js`) | Sólido de revolución (`LatheGeometry`) + operaciones booleanas **CSG** (`three-bvh-csg`: unión de cilindros para la cabeza en trébol y sustracciones para huecos y dientes). |
| **💎 Diamante facetado** (`Diamante.js`) | Perfil de revolución (`LatheGeometry`) tallado mediante 8 cortes booleanos radiales + mesa superior por sustracción **CSG** (`three-bvh-csg`) con `flatShading` y luz puntual propia. |
| **🪙 Moneda estrellada** (`moneda.js`) | Extrusión de `THREE.Shape` con contornos y huecos (`ExtrudeGeometry`), unión de relieves y sustracción **CSG** (`three-csg-ts`) de una estrella pasante de 6 puntas. |
| **🤖 Perro robótico** (`perro_robotico.js`) | Barrido a lo largo de curva 3D (`CatmullRomCurve3` + `extrudePath`) para el torso, extrusión con bisel y huecos oculares mediante **CSG**, y **cinemática jerárquica** (pivotes de hombro y codo con marcha senoidal desfasada y patrulla con interpolación `lerp`). |
| **🚪 Puerta de salida** (`Puerta.js`) | Jerarquía basada en pivote de bisagra para rotación suave de 90° e interacción localizada específicamente sobre el pomo metálico. |

---

## 🛠️ Decisiones técnicas y arquitectura

* **Arquitectura modular con ES6 Modules e Import Maps:** Código desacoplado sin necesidad de *bundlers* externos. El motor principal (`Juego.js`) coordina de forma limpia al controlador del jugador (`Jugador.js`), el cargador del entorno (`Laberinto.js`) y las entidades 3D independientes.
* **Renderizado Multi-Viewport y capas (`THREE.Layers`):** En cada *frame* se ejecutan dos pasadas de renderizado (`autoClear = false` + `setViewport` + `setScissor`): la escena principal en penumbra y el minimapa ortográfico iluminado, aislando el indicador superior del jugador en la capa 1 para que nunca sea visible desde la cámara en primera persona.
* **Sistema de colisiones multirrayo con deslizamiento por ejes:** En lugar de frenar al jugador en seco al chocar, `Jugador.js` evalúa colisiones de forma independiente en los ejes **X** y **Z** lanzando una malla de 6 rayos por eje (2 alturas × 3 desplazamientos laterales), permitiendo deslizarse de forma natural por las paredes del laberinto.
* **Interacción por Raycasting con modo dual:** `THREE.Raycaster` detecta colisiones con *hitboxes* invisibles dedicadas y resuelve el nodo raíz en la jerarquía de escena. Soporta tanto puntero fijo FPS como modo cursor libre (alternable con la tecla `C`).
* **Diseño de niveles *Data-Driven*:** El mapa del laberinto se define en texto plano (`juego/laberinto.txt`) y se carga de forma asíncrona con `THREE.FileLoader` y sincronización por promesas (`$.Deferred`), traduciendo automáticamente coordenadas de matriz 2D a coordenadas del mundo 3D (`getMundoFromCelda`).

---

## 🕹️ Controles

| Acción | Control |
| :--- | :--- |
| **Desplazamiento** | `W`, `A`, `S`, `D` |
| **Mirar / Orientar cámara** | Movimiento del ratón |
| **Recoger objeto / Abrir puerta (pomo)** | Clic izquierdo |
| **Alternar modo puntero FPS / ratón libre** | Tecla `C` |
| **Pausar / Mostrar instrucciones** | Tecla `ESC` |

---

## 📂 Estructura del proyecto

```text
├── juego/                  # Motor principal del juego
│   ├── index.html          # Punto de entrada, Import Map y HUD
│   ├── estilo.css          # Estilos del HUD, puntero y marco del minimapa
│   ├── Juego.js            # Escena principal, bucle de juego, raycasting y multi-viewport
│   ├── Jugador.js          # Cámara FPS, linterna, colisiones multirrayo y audio
│   ├── Laberinto.js        # Parser de mapa 2D a geometría 3D
│   └── laberinto.txt       # Definición editable del laberinto en formato ASCII
├── llave/                  # Modelo procedimental de la llave + visor aislado
├── diamante/               # Modelo procedimental del diamante + visor aislado
├── moneda/                 # Modelo procedimental de la moneda + visor aislado
├── perroRobotico/          # Modelo articulado del perro robótico + visor aislado
├── puerta/                 # Modelo interactivo de la puerta + visor aislado
├── imgs/                   # Texturas (pared, suelo, oro, diamante, indicador)
├── sounds/                 # Efectos de sonido (MP3) y cinemáticas finales (MP4)
├── libs/                   # Three.js, controles, BVH-CSG y librerías auxiliares
└── server-launcher.py      # Servidor HTTP local en Python con MIME types configurados
```

---

## 💻 Stack tecnológico

* **Lenguaje:** JavaScript (ES6+ Modules)
* **Motor gráfico:** Three.js / WebGL
* **Geometría booleana (CSG):** `three-bvh-csg` y `three-csg-ts`
* **Interfaz y utilidades:** HTML5, CSS3, jQuery, `dat.GUI`
* **Servidor de desarrollo:** Python 3 (`http.server`)

---

## 🚀 Instalación y ejecución en local

Debido a las políticas CORS del navegador para módulos ES6 y carga de recursos locales (texturas, audio y `laberinto.txt`), el proyecto debe servirse a través de un servidor HTTP local.

```bash
# 1. Clona el repositorio
git clone https://github.com/dortmor/JuegoLaberinto.git

# 2. Entra en el directorio del proyecto
cd JuegoLaberinto

# 3. Inicia el servidor local incluido en el proyecto
python3 server-launcher.py
```

Una vez iniciado el servidor en el puerto `8000`, abre tu navegador y accede a:

* **Juego principal:** `http://localhost:8000/juego/`
* **Visores individuales de modelos 3D:**
  * `http://localhost:8000/perroRobotico/`
  * `http://localhost:8000/llave/`
  * `http://localhost:8000/diamante/`
  * `http://localhost:8000/moneda/`
  * `http://localhost:8000/puerta/`

---

## 👥 Autores

Proyecto desarrollado de forma colaborativa, aplicando diseño modular para el desarrollo paralelo de modelos procedimentales, mecánicas e integración final de la escena:

* **Daniel Ortega Moreno** — [@dortmor](https://github.com/dortmor)
* **Javier Ruiz Ramírez**
