<h1 align="center">Laberinto 3D FPS</h1>

<p align="center">
  <strong>Videojuego de exploración y escape en primera persona desarrollado desde cero para navegador con Three.js y WebGL, con modelado 3D procedimental y renderizado multi-viewport en tiempo real.</strong>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/JavaScript_ES6+-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black" alt="JavaScript" />
  <img src="https://img.shields.io/badge/Three.js-000000?style=for-the-badge&logo=threedotjs&logoColor=white" alt="Three.js" />
  <img src="https://img.shields.io/badge/WebGL-990000?style=for-the-badge&logo=webgl&logoColor=white" alt="WebGL" />
  <img src="https://img.shields.io/badge/HTML5-E34F26?style=for-the-badge&logo=html5&logoColor=white" alt="HTML5" />
  <img src="https://img.shields.io/badge/CSS3-1572B6?style=for-the-badge&logo=css3&logoColor=white" alt="CSS3" />
  <img src="https://img.shields.io/badge/Python_Server-3776AB?style=for-the-badge&logo=python&logoColor=white" alt="Python" />
</p>

<p align="center">
  <a href="#vista-previa">Vista previa</a> •
  <a href="#características">Características</a> •
  <a href="#modelado-3d-procedimental">Modelado 3D</a> •
  <a href="#arquitectura-y-decisiones-técnicas">Arquitectura</a> •
  <a href="#controles">Controles</a> •
  <a href="#instalación-y-ejecución-en-local">Instalación</a> •
  <a href="#autores">Autores</a>
</p>

---

## Vista previa

<p align="center">
  <img src="Screenshots/Juego1.png" width="280" alt="Vista en primera persona: moneda procedimental y minimapa" />
  <img src="Screenshots/Juego2.png" width="280" alt="Diamante facetado mediante CSG con iluminación dinámica" />
  <img src="Screenshots/Juego3.png" width="280" alt="Exploración con linterna direccional frente al perro robótico articulado" />
</p>

> **Objetivo del juego:** el jugador dispone de **45 segundos** para explorar un laberinto a oscuras, guiado únicamente por una linterna parpadeante y un minimapa, y debe localizar y recoger los **4 objetivos** (llave, diamante, moneda y rescatar al perro robótico) antes de abrir la puerta de salida.

---

## Características

- **Experiencia FPS inmersiva:** cámara en primera persona mediante `PointerLockControls`, brazos animados sincronizados con el desplazamiento, linterna direccional (`SpotLight`) con sombras suaves (`PCFSoftShadowMap`) y efecto de parpadeo aleatorio.
- **Minimapa cenital en tiempo real:** vista ortográfica superior renderizada simultáneamente mediante múltiples *viewports*, con iluminación independiente y marcador orientado según la rotación del jugador.
- **Rejugabilidad dinámica:** los objetos coleccionables (llave, diamante y moneda) se generan aleatoriamente en celdas transitables en cada partida, evitando solapamientos con el inicio, la salida y la ruta de patrulla.
- **Audio interactivo y cinemáticas:** sistema de sonido basado en Web Audio API (`THREE.AudioListener`) con música ambiental, pasos sincronizados con el movimiento y efectos de recolección, además de cinemáticas de victoria y derrota en HTML5 `<video>`.
- **Visores independientes por modelo:** cada entidad 3D dispone de un entorno de pruebas aislado (`index.html` + `MyScene.js` + `dat.GUI`) para inspección, depuración geométrica y validación visual durante el desarrollo.

---

## Modelado 3D procedimental

El proyecto no utiliza archivos externos `.obj` ni `.glb`. Todos los modelos 3D se construyen mediante código:

| Modelo | Técnicas aplicadas |
| :--- | :--- |
| **Llave dorada** (`Llave.js`) | Sólido de revolución (`LatheGeometry`) y operaciones booleanas CSG (`three-bvh-csg`): unión de cilindros para la cabeza en trébol y sustracciones para huecos y dientes. |
| **Diamante facetado** (`Diamante.js`) | Perfil de revolución (`LatheGeometry`) tallado mediante 8 cortes booleanos radiales y mesa superior por sustracción CSG (`three-bvh-csg`), con `flatShading` y luz puntual propia. |
| **Moneda estrellada** (`moneda.js`) | Extrusión de `THREE.Shape` con contornos y huecos (`ExtrudeGeometry`), unión de relieves y sustracción CSG (`three-csg-ts`) de una estrella pasante de seis puntas. |
| **Perro robótico** (`perro_robotico.js`) | Barrido a lo largo de una curva 3D (`CatmullRomCurve3` + `extrudePath`) para el torso, extrusión con bisel y huecos oculares mediante CSG, y cinemática jerárquica con pivotes de hombro y codo, marcha senoidal desfasada y patrulla con interpolación `lerp`. |
| **Puerta de salida** (`Puerta.js`) | Jerarquía basada en pivote de bisagra para una rotación suave de 90° e interacción localizada sobre el pomo metálico. |

---

## Arquitectura y decisiones técnicas

- **Arquitectura modular con ES6 Modules e Import Maps:** código desacoplado sin necesidad de *bundlers* externos. El motor principal (`Juego.js`) coordina el controlador del jugador (`Jugador.js`), el cargador del entorno (`Laberinto.js`) y las entidades 3D independientes.
- **Renderizado multi-viewport y capas (`THREE.Layers`):** en cada fotograma se ejecutan dos pasadas de renderizado (`autoClear = false`, `setViewport` y `setScissor`): la escena principal en penumbra y el minimapa ortográfico iluminado. El indicador del jugador se aísla en la capa 1 para que nunca sea visible desde la cámara en primera persona.
- **Colisiones multirrayo con deslizamiento por ejes:** en lugar de detener al jugador al chocar, `Jugador.js` evalúa las colisiones de forma independiente en los ejes X y Z mediante una malla de 6 rayos por eje (2 alturas × 3 desplazamientos laterales), lo que permite deslizarse por las paredes.
- **Interacción mediante *raycasting* con modo dual:** `THREE.Raycaster` detecta colisiones con *hitboxes* invisibles dedicadas y resuelve el nodo raíz de la jerarquía de escena. Admite tanto el puntero fijo en primera persona como un modo de cursor libre, alternable con la tecla `C`.
- **Diseño de niveles *data-driven*:** el mapa se define en texto plano (`juego/laberinto.txt`) y se carga de forma asíncrona con `THREE.FileLoader` y sincronización por promesas (`$.Deferred`). Las coordenadas de la matriz 2D se traducen automáticamente a coordenadas del mundo 3D (`getMundoFromCelda`).

---

## Controles

| Acción | Control |
| :--- | :--- |
| Desplazamiento | `W`, `A`, `S`, `D` |
| Orientar la cámara | Movimiento del ratón |
| Recoger objeto / abrir puerta (pomo) | Clic izquierdo |
| Alternar modo puntero FPS / ratón libre | `C` |
| Pausar / mostrar instrucciones | `ESC` |

---

## Estructura del proyecto

```text
├── juego/                  # Motor principal del juego
│   ├── index.html          # Punto de entrada, Import Map y HUD
│   ├── estilo.css          # Estilos del HUD, puntero y marco del minimapa
│   ├── Juego.js            # Escena principal, bucle de juego, raycasting y multi-viewport
│   ├── Jugador.js          # Cámara FPS, linterna, colisiones multirrayo y audio
│   ├── Laberinto.js        # Parser de mapa 2D a geometría 3D
│   └── laberinto.txt       # Definición editable del laberinto en formato ASCII
├── llave/                  # Modelo procedimental de la llave y visor aislado
├── diamante/               # Modelo procedimental del diamante y visor aislado
├── moneda/                 # Modelo procedimental de la moneda y visor aislado
├── perroRobotico/          # Modelo articulado del perro robótico y visor aislado
├── puerta/                 # Modelo interactivo de la puerta y visor aislado
├── imgs/                   # Texturas (pared, suelo, oro, diamante, indicador)
├── sounds/                 # Efectos de sonido (MP3) y cinemáticas finales (MP4)
├── libs/                   # Three.js, controles, three-bvh-csg y librerías auxiliares
└── server-launcher.py      # Servidor HTTP local en Python con tipos MIME configurados
```

---

## Stack tecnológico

| Área | Tecnología |
| :--- | :--- |
| Lenguaje | JavaScript (ES6+ Modules) |
| Motor gráfico | Three.js / WebGL |
| Geometría booleana (CSG) | `three-bvh-csg` y `three-csg-ts` |
| Interfaz y utilidades | HTML5, CSS3, jQuery, `dat.GUI` |
| Servidor de desarrollo | Python 3 (`http.server`) |

---

## Instalación y ejecución en local

Debido a las políticas CORS del navegador para módulos ES6 y a la carga de recursos locales (texturas, audio y `laberinto.txt`), el proyecto debe servirse mediante un servidor HTTP local.

```bash
# 1. Clonar el repositorio
git clone https://github.com/dortmor/JuegoLaberinto.git

# 2. Acceder al directorio del proyecto
cd JuegoLaberinto

# 3. Iniciar el servidor local incluido
python3 server-launcher.py
```

Una vez iniciado el servidor en el puerto `8000`, acceda a:

- **Juego principal:** `http://localhost:8000/juego/`
- **Visores individuales de modelos 3D:**
  - `http://localhost:8000/perroRobotico/`
  - `http://localhost:8000/llave/`
  - `http://localhost:8000/diamante/`
  - `http://localhost:8000/moneda/`
  - `http://localhost:8000/puerta/`

---

## Autores

Proyecto desarrollado de forma colaborativa, aplicando un diseño modular que permite el desarrollo paralelo de los modelos procedimentales, las mecánicas y la integración final de la escena:

- **Daniel Ortega Moreno**: [@dortmor](https://github.com/dortmor)
- **Javier Ruiz Ramírez**

---
