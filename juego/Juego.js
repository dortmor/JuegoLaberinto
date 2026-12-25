import * as THREE from 'three';
import { Laberinto } from './Laberinto.js';
import { Jugador } from './Jugador.js';

// Importamos los pickups
import { Llave } from '../llave/Llave.js';
import { Diamante } from '../diamante/Diamante.js';
import { construirMoneda } from '../moneda/moneda.js';
import { crearPerro, animarPerro } from '../perroRobotico/perro_robotico.js';
import { Puerta } from '../puerta/Puerta.js';

class Juego extends THREE.Scene {
  constructor(myCanvas) {
    super();
    this.background = new THREE.Color(0x010105);

    // Renderizador que dibuja los graficos y ajusta la pantalla
    this.renderer = new THREE.WebGLRenderer({ antialias: true });
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.autoClear = false; // Necesario para múltiples viewports
    $(myCanvas).append(this.renderer.domElement);

    // CÁMARA Y LUZ PARA EL MINIMAPA 
    const frustumSize = 40;
    this.camaraMinimapa = new THREE.OrthographicCamera(
      -frustumSize / 2, frustumSize / 2,
      frustumSize / 2, -frustumSize / 2,
      1, 100
    );
    this.camaraMinimapa.position.set(0, 50, 0);
    this.camaraMinimapa.up.set(0, 0, -1); // Imprescindible al mirar hacia abajo
    this.camaraMinimapa.lookAt(0, 0, 0);
    this.camaraMinimapa.layers.enable(1);

    // Luz ambiente para el minimapa
    this.luzMinimapa = new THREE.AmbientLight(0xffffff, 2.0);
    this.luzMinimapa.visible = false;
    this.add(this.luzMinimapa);

    // Indicador del jugador 
    this.indicadorJugador = new THREE.Group();

    const textureDiablo = new THREE.TextureLoader().load('../imgs/diablo.png');
    const indGeo = new THREE.PlaneGeometry(8, 8)
    const indMat = new THREE.MeshBasicMaterial({
      map: textureDiablo,
      side: THREE.DoubleSide,
      transparent: true // Activa la transparencia del PNG
    });
    const planoDiablo = new THREE.Mesh(indGeo, indMat);
    planoDiablo.rotation.x = -Math.PI / 2; // Lo tumbamos para verlo desde arriba

    this.indicadorJugador.layers.set(1);
    planoDiablo.layers.set(1);
    this.indicadorJugador.add(planoDiablo);
    this.add(this.indicadorJugador);

    // Creamos cubos gigantes para simular el suelo
    const geometryGround = new THREE.BoxGeometry(100, 0.02, 100);
    const texture = new THREE.TextureLoader().load('../imgs/suelo.jpeg');
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(20, 20); // Repetimos la textura 20 veces en cada eje
    const materialGround = new THREE.MeshStandardMaterial({ map: texture });
    const ground = new THREE.Mesh(geometryGround, materialGround);
    ground.position.y = -0.01;
    ground.receiveShadow = true;
    this.add(ground);

    // Instanciamos el jugador con sus instrucciones
    this.jugador = new Jugador(this, document.getElementById('instrucciones'));

    // Creamos el laberinto indicando qeu se debe leer del disco duro el arhcivo del laberinto con una "promesa"
    var laberintoCargado = $.Deferred();
    //Llamamos al constructor del laberinto con los parametros
    this.laberinto = new Laberinto("./laberinto.txt?" + Date.now(), laberintoCargado);
    this.add(this.laberinto);

    // Colocamos los distintos objetos para la configuracion del laberinto
    laberintoCargado.done(() => {
      console.log("Laberinto construido. Colocando cosas...");
      const posSalida = new THREE.Vector3();

      //Colocamos el jugador en la casilla de salida 1,1 del laberinto.txt
      this.laberinto.getMundoFromCelda(1, 1, posSalida);
      // Una vez obtenida esa casilla en el mapa 3D con sus coordenadas la usamos para colocar objetos
      this.jugador.setPosition(posSalida.x, 1.5, posSalida.z);

      // ASignacion aleatoria de pickups
      // Recopilamos las coordenadas libres del laberinto para distribuir los pickups (llave, diamante, moneda)
      const celdasLibres = [];
      for (let fila = 0; fila < this.laberinto.zNumBloques; fila++) {
        for (let columna = 0; columna < this.laberinto.xNumBloques; columna++) {
          if (this.laberinto.matriz[fila] && this.laberinto.matriz[fila][columna] === ' ') {
            // Evitamos la posicion del jugador y la puerta de salida
            if ((fila === 1 && columna === 1) || (fila === 14 && columna === 12)) {
              continue;
            }
            // Evitamos que aparezca en el recorrido del perro ya marcado
            if (fila === 7 && columna >= 1 && columna <= 13) {
              continue;
            }
            celdasLibres.push({ fila, columna });
          }
        }
      }

      // Seleccionar aleatoriamente 3 posiciones sin repetición para los 3 pickups
      const celdasSeleccionadas = [];
      for (let i = 0; i < 3; i++) {
        if (celdasLibres.length === 0) break;
        const indiceAleatorio = Math.floor(Math.random() * celdasLibres.length);
        celdasSeleccionadas.push(celdasLibres.splice(indiceAleatorio, 1)[0]);
      }

      // Asignamos las posiciones aleatorias a los pickups
      const celdaLlave = celdasSeleccionadas[0] || { fila: 1, columna: 3 };
      const celdaDiamante = celdasSeleccionadas[1] || { fila: 1, columna: 9 };
      const celdaMoneda = celdasSeleccionadas[2] || { fila: 5, columna: 5 };

      // Material invisible para las hitboxes de los pickups
      const hitboxMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0 });

      // Creamos la llave y la añadimos
      this.llave = new Llave();
      this.laberinto.getMundoFromCelda(celdaLlave.fila, celdaLlave.columna, this.llave.position);
      this.llave.position.y = 0.5;
      this.llave.scale.set(0.5, 0.5, 0.5);
      const hitboxLlave = new THREE.Mesh(new THREE.BoxGeometry(3, 3, 3), hitboxMat);
      this.llave.add(hitboxLlave);
      this.add(this.llave);

      // Creamos el diamante y lo añadimos
      this.diamante = new Diamante();
      this.laberinto.getMundoFromCelda(celdaDiamante.fila, celdaDiamante.columna, this.diamante.position);
      this.diamante.position.y = 1.; // Lo elevamos un metro para que se vea elevado
      this.diamante.scale.set(0.5, 0.5, 0.5);
      const hitboxDiamante = new THREE.Mesh(new THREE.BoxGeometry(3, 3, 3), hitboxMat);
      this.diamante.add(hitboxDiamante);
      this.add(this.diamante);

      // Añadimos una luz para que el diamante se vea mejor el brillo
      this.luzDiamante = new THREE.PointLight(0xffffff, 25, 8);

      // La colocamos exactamente en la misma casilla , pero encima del diamante
      this.luzDiamante.position.set(
        this.diamante.position.x,
        this.diamante.position.y + 1.5,
        this.diamante.position.z
      );
      this.add(this.luzDiamante);

      // Creamos la moneda y la añadimos
      this.moneda = new THREE.Object3D();
      this.moneda.add(construirMoneda());
      this.laberinto.getMundoFromCelda(celdaMoneda.fila, celdaMoneda.columna, this.moneda.position);
      this.moneda.position.y = 0.8;
      this.moneda.scale.set(0.2, 0.2, 0.2); // Ajuste de tamaño
      const hitboxMoneda = new THREE.Mesh(new THREE.BoxGeometry(5.5, 5.5, 5.5), hitboxMat);
      this.moneda.add(hitboxMoneda);
      this.add(this.moneda);

      // Añadimos una luz para la moneda
      this.luzMoneda = new THREE.PointLight(0xFFD700, 25, 8); // Color dorado
      this.luzMoneda.position.set(
        this.moneda.position.x,
        this.moneda.position.y,
        this.moneda.position.z
      );
      this.add(this.luzMoneda);

      // Creamos el perro robotico y lo añadimos
      this.perro = new THREE.Object3D();
      this.perroModelo = crearPerro();
      this.perro.add(this.perroModelo);
      this.perro.position.y = 0.1; // El perro va por el suelo
      this.perro.scale.set(0.15, 0.15, 0.15); // Lo ajustamos al tamaño del laberinto
      const hitboxPerro = new THREE.Mesh(new THREE.BoxGeometry(10, 10, 10), hitboxMat);
      this.perro.add(hitboxPerro);
      this.add(this.perro);

      // Definimos la fila y los límites del perro estáticamente (fila 7, de 1 a 13)
      this.perroCelda = {
        fila: 7,
        columna: 1,
        colMin: 1,
        colMax: 13
      };

      this.direccionRuta = 1; // 1 = adelante, -1 = atras (ida y vuelta)
      this.velocidadPerro = 2.0; // Velocidad de movimiento del perro

      // Colocamos el perro en su celda inicial original (7, 1)
      const posInicial = new THREE.Vector3();
      this.laberinto.getMundoFromCelda(7, 1, posInicial);
      this.perro.position.x = posInicial.x;
      this.perro.position.z = posInicial.z;

      // Creamos la puerta y la añadimos al final de un pasillo o zona adecuada
      this.puerta = new Puerta();
      // Tu hueco está en la última fila (14) y en la columna 11
      this.laberinto.getMundoFromCelda(14, 12, this.puerta.position);
      this.puerta.rotation.y = Math.PI;
      this.puerta.position.x -= 1;
      this.add(this.puerta);

    });

    this.reloj = new THREE.Clock();

    // Contador para los objetos recolectados
    this.objetosRecogidos = 0;
    this.totalObjetos = 4;
    this.tieneLlave = false;
    this.juegoTerminado = false; // Variable para saber si hemos ganado
    //Conectamos con el html para poder actualizarlo en el juego
    this.divMarcador = document.getElementById('marcador');
    this.divTemporizador = document.getElementById('temporizador');
    this.tiempoTotal = 45.0; // 45 segundos para pasarse el juego
    this.tiempoRestante = this.tiempoTotal;

    // Raycaster
    this.raycaster = new THREE.Raycaster();

    // Medida de seguridad para detectar cmabios de pantalla y reajustar camara
    window.addEventListener("resize", () => this.onWindowResize());

    window.addEventListener('mousedown', (evento) => {
      if (evento.button === 0) {
        this.intentarRecoger(evento);
      }
    });

    this.update();
  }

  //Permite ajustar la camara para evitar fallos
  onWindowResize() {
    this.jugador.camara.aspect = window.innerWidth / window.innerHeight;
    this.jugador.camara.updateProjectionMatrix();
    this.renderer.setSize(window.innerWidth, window.innerHeight);
  }

  // Funcion para recoger pickups
  intentarRecoger(evento) {
    //Comprobamos que exista un jugador y que no este bloqueado
    if (!this.jugador || (!this.jugador.controles.isLocked && !this.jugador.modoRaton)) return;

    //Comprueba el modo activo segun estos requisitos
    // El rayo apuntara al centro de la pantalla o a la posicion del cursor si el raton esta liberado
    const mouseCoords = this.jugador.modoRaton && evento ?
      //Calcula el lugar del raton en todo momento
      new THREE.Vector2((evento.clientX / window.innerWidth) * 2 - 1, -(evento.clientY / window.innerHeight) * 2 + 1) :
      new THREE.Vector2(0, 0);
    this.raycaster.setFromCamera(mouseCoords, this.jugador.camara);

    // Preparamos el choque para los objetos que implementamos
    const objetosParaCoger = [];
    if (this.llave) objetosParaCoger.push(this.llave);
    if (this.diamante) objetosParaCoger.push(this.diamante);
    if (this.moneda) objetosParaCoger.push(this.moneda);
    if (this.perro) objetosParaCoger.push(this.perro);
    if (this.puerta) objetosParaCoger.push(this.puerta);

    if (objetosParaCoger.length === 0) return;

    // Guardamos los objetos que ha chocado
    const intersecciones = this.raycaster.intersectObjects(objetosParaCoger, true);

    if (intersecciones.length > 0) {
      const objetoTocado = intersecciones[0];

      // Configuramos para que detecte el hijo por si es la figura en si
      if (objetoTocado.distance <= 2) {
        let objetoRaiz = objetoTocado.object;
        while (objetoRaiz.parent && objetoRaiz.parent.type !== 'Scene') {
          if (objetoRaiz === this.llave || objetoRaiz === this.diamante ||
            objetoRaiz === this.moneda || objetoRaiz === this.perro) break;
          //Almacenamos el primer objeto chocado en esta variable
          objetoRaiz = objetoRaiz.parent;
        }

        // Si el objeto es cualquiera de los pickups implementados actualizamos el juego
        if (objetoRaiz === this.llave) {
          console.log("¡Llave recogida!");
          this.tieneLlave = true;
          this.remove(this.llave);
          this.llave = null;
          this.sumarPunto();
        } else if (objetoRaiz === this.diamante) {
          console.log("¡Diamante recogido!");
          this.remove(this.diamante);
          this.remove(this.luzDiamante);
          this.diamante = null;
          this.sumarPunto();
        } else if (objetoRaiz === this.moneda) {
          console.log("¡Moneda recogida!");
          this.remove(this.moneda);
          this.remove(this.luzMoneda);
          this.moneda = null;
          this.sumarPunto();
        } else if (objetoRaiz === this.perro) {
          console.log("¡Perro rescatado!");
          this.remove(this.perro);
          this.perro = null;
          this.sumarPunto();
        } else if (objetoTocado.object === this.puerta.pomo) {
          if (this.tieneLlave && this.objetosRecogidos === this.totalObjetos) {
            this.puerta.abrir();
          } else {
            console.log("Aún necesitas recoger todos los objetos y la llave para abrir la puerta.");
          }
        }
      } else {
        console.log("Demasiado lejos...");
      }
    }
  }

  //Para indicar que se ha cogido un objeto mas
  sumarPunto() {
    if (this.jugador) {
      this.jugador.reproducirSonidoRecoger();
    }
    this.objetosRecogidos++;

    // Actualizamos el texto del HTML para actualizar los objetos recogidos
    this.divMarcador.innerHTML = `Objetos: ${this.objetosRecogidos} / ${this.totalObjetos}`;

    // Comprobamos si hemos ganado
    if (this.objetosRecogidos === this.totalObjetos) {
      this.divMarcador.innerHTML = "¡OBJETIVOS COMPLETADOS!";
      this.divMarcador.style.color = "#00FF00"; // Lo ponemos en verde
      console.log("¡Puerta desbloqueada!");
    }
  }

  // Función que se llama al cruzar la puerta final
  victoria() {
    this.juegoTerminado = true;
    this.jugador.controles.unlock(); // Liberamos el ratón

    const pantallaFinal = document.getElementById('pantalla-final');
    if (pantallaFinal) {
      pantallaFinal.src = "../sounds/escapar.mp4";
      pantallaFinal.style.display = 'block';
      pantallaFinal.play().catch(err => console.log("Error al reproducir el video:", err));
    }
  }

  derrota() {
    this.juegoTerminado = true;
    this.jugador.controles.unlock(); // Liberamos el ratón

    const pantallaFinal = document.getElementById('pantalla-final');
    if (pantallaFinal) {
      pantallaFinal.src = "../sounds/final.mp4";
      pantallaFinal.style.display = 'block';
      pantallaFinal.play().catch(err => console.log("Error al reproducir el video:", err));
    }
  }

  update() {
    if (this.juegoTerminado) return;

    // Permite el refresco del navegador a 60fps
    requestAnimationFrame(() => this.update());
    const delta = this.reloj.getDelta();

    // Rellenamos la lista de obstaculos con el laberinto y los objetos activos
    const obstaculos = [...this.laberinto.muros];
    if (this.llave) obstaculos.push(this.llave);
    if (this.diamante) obstaculos.push(this.diamante);
    if (this.moneda) obstaculos.push(this.moneda);
    if (this.perro) obstaculos.push(this.perro);
    if (this.puerta && !this.puerta.abierta) obstaculos.push(this.puerta.meshPuerta);

    // Si el juego no ha terminado, el jugador se puede mover
    if (!this.juegoTerminado) {
      this.jugador.update(delta, obstaculos);

      // Si el juego está bloqueado/activo, el tiempo corre
      if (this.jugador.controles.isLocked || this.jugador.modoRaton) {
        this.tiempoRestante -= delta;
        if (this.tiempoRestante <= 0) {
          this.tiempoRestante = 0;
          this.derrota();
        }
      }

      // Actualizamos el marcador del temporizador
      if (this.divTemporizador) {
        this.divTemporizador.innerHTML = `Tiempo: ${Math.ceil(this.tiempoRestante)}s`;
      }

      // Comprobar si hemos cruzado la puerta
      if (this.puerta && this.puerta.abierta) {
        if (this.jugador.camara.position.z > this.puerta.position.z + 0.5) {
          this.victoria();
        }
      }
    }

    this.laberinto.update();

    // Giramos los pickups para hacerlos visuales
    if (this.llave) this.llave.rotation.y += 2 * delta;
    if (this.diamante) this.diamante.rotation.y += 0.5 * delta;
    if (this.moneda) this.moneda.rotation.y += 1.5 * delta; // La moneda gira sobre si misma
    // Movemos el perro por su ruta 
    if (this.perro) {
      animarPerro(this.perroModelo);

      // Calculamos los límites del pasillo en metros 3D de forma dinámica a partir de su spawn
      const posA = new THREE.Vector3();
      const posB = new THREE.Vector3();
      this.laberinto.getMundoFromCelda(this.perroCelda.fila, this.perroCelda.colMin, posA);
      this.laberinto.getMundoFromCelda(this.perroCelda.fila, this.perroCelda.colMax, posB);

      // Solo movemos al perro en el eje X si hay un pasillo transitable horizontal (colMin < colMax)
      if (this.perroCelda.colMin < this.perroCelda.colMax) {
        this.perro.position.x += this.velocidadPerro * delta * this.direccionRuta;

        // Definimos hacia dónde debería estar mirando (Giro de 180º)
        const anguloObjetivo = (this.direccionRuta === 1) ? -Math.PI / 2 : Math.PI / 2;
        this.perro.rotation.y = THREE.MathUtils.lerp(this.perro.rotation.y, anguloObjetivo, 0.04);

        // Comprobamos si ha llegado a los extremos para dar la vuelta
        if (this.perro.position.x >= posB.x) {
          this.perro.position.x = posB.x;
          this.direccionRuta = -1; // Cambiamos dirección a la izquierda
        } else if (this.perro.position.x <= posA.x) {
          this.perro.position.x = posA.x;
          this.direccionRuta = 1; // Cambiamos dirección a la derecha
        }
      } else {
        // Si no hay espacio para moverse, el perro se queda quieto y animado
        this.perro.rotation.y = THREE.MathUtils.lerp(this.perro.rotation.y, 0, 0.04);
      }
    }

    // Sincronizamos el indicador del jugador con la cámara real
    this.indicadorJugador.position.x = this.jugador.camara.position.x;
    this.indicadorJugador.position.z = this.jugador.camara.position.z;
    this.indicadorJugador.position.y = 10;
    // Rotamos la imagen según hacia donde mire el jugador
    this.indicadorJugador.rotation.y = this.jugador.camara.rotation.y;

    // 1. Renderizamos la cámara principal
    this.luzMinimapa.visible = false; // Laberinto oscuro para el jugador
    this.renderer.setViewport(0, 0, window.innerWidth, window.innerHeight);
    this.renderer.setScissorTest(false);
    this.renderer.clear();
    this.renderer.render(this, this.jugador.camara);

    // 2. Renderizamos el minimapa
    this.luzMinimapa.visible = true; // Laberinto iluminado para la vista superior
    const mapSize = 250;
    const mapX = window.innerWidth - mapSize - 20;
    const mapY = window.innerHeight - mapSize - 20;

    this.renderer.setViewport(mapX, mapY, mapSize, mapSize);
    this.renderer.setScissor(mapX, mapY, mapSize, mapSize);
    this.renderer.setScissorTest(true);
    this.renderer.clear(); // Limpiamos la zona del minimapa

    this.renderer.render(this, this.camaraMinimapa);

    this.renderer.setScissorTest(false);
  }
}

// Inicializamos
$(function () {
  var scene = new Juego("#WebGL-output");
});