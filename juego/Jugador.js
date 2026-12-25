import * as THREE from 'three';
import { PointerLockControls } from 'pointerlock';

class Jugador {
    constructor(escena, divInstrucciones) {
        //Ajustamos la camara como si fuera un humano
        this.camara = new THREE.PerspectiveCamera(70, window.innerWidth / window.innerHeight, 0.1, 100);
        this.camara.position.set(0, 1.5, 0); // Altura humana

        // Permite la deteccion del raton para la rotacion de la camara
        this.controles = new PointerLockControls(this.camara, document.body);

        this.modoRaton = false;

        // Referencia al elemento HTML del puntero
        const divPuntero = document.getElementById('puntero');

        //El "click" inicia la partida
        divInstrucciones.addEventListener('click', () => {
            this.controles.lock();
            // Reproducir sonido de ambiente cuando empiece la partida
            if (this.sonidoAmbiente && !this.sonidoAmbiente.isPlaying) {
                this.sonidoAmbiente.play();
            }
        });

        // "Boton de pausa" al pulsar ESC se ocultan las instrucciones y se fija el puntero
        this.controles.addEventListener('lock', () => {
            divInstrucciones.style.display = 'none';
            divPuntero.style.display = 'block';
        });

        // Proceso inverso a la pausa, muestra las instrucciones
        this.controles.addEventListener('unlock', () => {
            if (!this.modoRaton) {
                divInstrucciones.style.display = 'block'; // Usamos block para centrar el texto
            }
            divPuntero.style.display = 'none';
        });

        // Añadimos una linterna al jugador con más radio y alcance
        this.linterna = new THREE.SpotLight(0xffffff, 12, 20, Math.PI / 4, 0.5, 1);
        this.linterna.position.set(0, 0, 0);
        this.linterna.target.position.set(0, 0, -1);
        this.linterna.castShadow = true;
        this.linterna.shadow.mapSize.width = 1024;
        this.linterna.shadow.mapSize.height = 1024;
        this.camara.add(this.linterna);
        this.camara.add(this.linterna.target);

        escena.add(this.camara);

        // Inicializamos las teclas para el movimiento
        this.teclas = { adelante: false, atras: false, izquierda: false, derecha: false };
        this.velocidad = 5.0;

        // Detectamos la pulsacion de las teclas
        document.addEventListener('keydown', (e) => this.onKeyDown(e));
        document.addEventListener('keyup', (e) => this.onKeyUp(e));

        // Creamos los brazos del jugador
        this.crearBrazos();
        this.relojBrazos = 0;

        // Configuración de sonido de pasos y de ambiente
        this.listener = new THREE.AudioListener();
        this.camara.add(this.listener);
        this.sonidoPasos = new THREE.Audio(this.listener);
        this.sonidoAmbiente = new THREE.Audio(this.listener);

        const audioLoader = new THREE.AudioLoader();
        audioLoader.load('../sounds/pasos.mp3', (buffer) => {
            this.sonidoPasos.setBuffer(buffer);
            this.sonidoPasos.setLoop(true);
            this.sonidoPasos.setVolume(0.3);
        });

        audioLoader.load('../sounds/ambiente.mp3', (buffer) => {
            this.sonidoAmbiente.setBuffer(buffer);
            this.sonidoAmbiente.setLoop(true);
            this.sonidoAmbiente.setVolume(0.7);
        });

        // Configuración de sonido de recoger
        this.sonidoRecoger = new THREE.Audio(this.listener);
        audioLoader.load('../sounds/recoger.mp3', (buffer) => {
            this.sonidoRecoger.setBuffer(buffer);
            this.sonidoRecoger.setVolume(0.9);
        });

        // Raycaster para colisiones
        this.raycaster = new THREE.Raycaster();
    }

    crearBrazos() {
        this.brazos = new THREE.Group();

        // Materiales para los brazos
        const matPiel = new THREE.MeshStandardMaterial({ color: 0xe0ac69 }); // Color piel
        const matCamisa = new THREE.MeshStandardMaterial({ color: 0x333333 }); // Color de la manga

        // Función para crear un brazo
        const crearBrazo = (lado) => {
            const brazoG = new THREE.Group();

            // Antebrazo (cilindro)
            const geoAntebrazo = new THREE.CylinderGeometry(0.08, 0.06, 0.4, 16);
            const antebrazo = new THREE.Mesh(geoAntebrazo, matCamisa);
            antebrazo.rotation.x = Math.PI / 2;
            brazoG.add(antebrazo);

            // Mano (esfera o caja pequeña)
            const geoMano = new THREE.BoxGeometry(0.08, 0.05, 0.12);
            const mano = new THREE.Mesh(geoMano, matPiel);
            mano.position.z = -0.25;
            brazoG.add(mano);

            brazoG.position.set(lado * 0.35, -0.25, -0.3);
            return brazoG;
        };

        this.brazoIzq = crearBrazo(-1);
        this.brazoDer = crearBrazo(1);

        this.brazos.add(this.brazoIzq);
        this.brazos.add(this.brazoDer);

        // Añadimos los brazos a la cámara para que siempre se muevan con ella
        this.camara.add(this.brazos);
    }

    // Metodo para colocar la camara
    setPosition(x, y, z) {
        this.camara.position.set(x, y, z);
    }

    // Reproducir el efecto de sonido al recoger un objeto
    reproducirSonidoRecoger() {
        if (this.sonidoRecoger) {
            if (this.sonidoRecoger.isPlaying) {
                this.sonidoRecoger.stop(); // Detenemos por si ya estaba sonando
            }
            this.sonidoRecoger.play();
        }
    }

    //Detectamos las pulsaciones de las teclas
    //SEgun la que pulsemos activaremos ese bool de direccion
    onKeyDown(event) {
        if (event.code === 'KeyC') {
            if (!this.modoRaton && !this.controles.isLocked) return;
            this.modoRaton = !this.modoRaton;
            if (this.modoRaton) {
                this.controles.unlock();
            } else {
                this.controles.lock();
            }
            return;
        }
        switch (event.code) {
            case 'KeyW': this.teclas.adelante = true; break;
            case 'KeyA': this.teclas.izquierda = true; break;
            case 'KeyS': this.teclas.atras = true; break;
            case 'KeyD': this.teclas.derecha = true; break;
        }
    }

    onKeyUp(event) {
        switch (event.code) {
            case 'KeyW': this.teclas.adelante = false; break;
            case 'KeyA': this.teclas.izquierda = false; break;
            case 'KeyS': this.teclas.atras = false; break;
            case 'KeyD': this.teclas.derecha = false; break;
        }
    }

    update(delta, arrayObstaculos) {
        // Si esta pausado el juego no ejecuta nada
        if (!this.controles.isLocked && !this.modoRaton) return;

        // Calcular vectores de dirección basados en la camara y su giro
        const forward = new THREE.Vector3(0, 0, -1);
        forward.applyQuaternion(this.camara.quaternion);
        forward.y = 0; // Movimiento solo en el plano horizontal
        forward.normalize();

        const right = new THREE.Vector3(1, 0, 0);
        right.applyQuaternion(this.camara.quaternion);
        right.y = 0;
        right.normalize();

        // Calculamos el movimiento deseado segun las teclas pulsadas
        const moveVector = new THREE.Vector3();
        if (this.teclas.adelante) moveVector.add(forward);
        if (this.teclas.atras) moveVector.add(forward.clone().negate());
        if (this.teclas.derecha) moveVector.add(right);
        if (this.teclas.izquierda) moveVector.add(right.clone().negate());

        //Si hay movimiento comprobamos colisiones
        if (moveVector.lengthSq() > 0) {
            //Ajustamos velocidad diagonal normalizando
            moveVector.normalize().multiplyScalar(this.velocidad * delta);

            // Comprueba las colisiones en los ejes
            const checkAxisCollision = (axis, amount, obstaculos) => {
                const dir = new THREE.Vector3();
                // Indica la direccion 1, -1, 0
                dir[axis] = Math.sign(amount);

                // Comprobamos colisiones a diferentes alturas
                const alturas = [0.5, 1.2];
                // "Cuerpo" del jugador
                const offsets = [-0.4, 0, 0.4];

                // Comprobamos si hay choque para cada rayo valorando el espacio del personaje
                for (let h of alturas) {
                    for (let off of offsets) {
                        const origen = this.camara.position.clone();
                        origen.y = h;
                        // Tenemos en cuenta el eje de movimiento para calcular el espacio del personaje
                        if (axis === 'x') origen.z += off;
                        else origen.x += off;

                        // Vemos si chocamos con alguno de los objetos de la lista
                        this.raycaster.set(origen, dir);
                        const hits = this.raycaster.intersectObjects(obstaculos, true);
                        if (hits.length > 0 && hits[0].distance < 0.7) return true;
                    }
                }
                return false;
            };

            // Si no chocamos en el eje x movemos
            if (moveVector.x !== 0) {
                if (!checkAxisCollision('x', moveVector.x, arrayObstaculos)) {
                    this.camara.position.x += moveVector.x;
                }
            }

            // Si no chocamos en el eje z movemos
            if (moveVector.z !== 0) {
                if (!checkAxisCollision('z', moveVector.z, arrayObstaculos)) {
                    this.camara.position.z += moveVector.z;
                }
            }
        }

        // Animación de los brazos (balanceo al caminar)
        if (this.teclas.adelante || this.teclas.atras || this.teclas.izquierda || this.teclas.derecha) {
            this.relojBrazos += delta * 8;

            // Sonido de pasos
            if (this.sonidoPasos && !this.sonidoPasos.isPlaying && (this.controles.isLocked || this.modoRaton)) {
                this.sonidoPasos.play();
            }

            // Un poco de rotación
            this.brazoIzq.rotation.x = Math.sin(this.relojBrazos) * 0.1;
            this.brazoDer.rotation.x = Math.sin(this.relojBrazos + Math.PI) * 0.1;
        } else {
            // Volver a posición inicial suavemente
            if (this.sonidoPasos && this.sonidoPasos.isPlaying) {
                this.sonidoPasos.pause();
            }
        }

        // Parpadeo de la linterna
        if (this.linterna) {
            if (this.linterna.intensity === 12 && Math.random() > 0.99) {
                this.linterna.intensity = 2;
                setTimeout(() => { this.linterna.intensity = 12; }, 125);
            }
        }
    }
}

export { Jugador };
