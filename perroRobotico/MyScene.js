import * as THREE from 'three';
import { crearPerro, animarPerro } from './perro_robotico.js';
import { TrackballControls } from 'trackball';

export class MyScene extends THREE.Scene {
    constructor(myCanvas) {
        super();

        // Lo básico: Renderer, cámara y luces
        this.renderer = this.createRenderer(myCanvas);
        this.camera = this.createCamera();
        this.createLights();

        // Visualizadores de ayuda
        this.add(new THREE.AxesHelper(5));

        // Construcción de la geometría
        this.createModel();

        // Controles de la cámara
        this.trackballControls = this.createControls(this.camera, this.renderer);
    }

    createControls(camera, renderer) {
        var controls = new TrackballControls(camera, renderer.domElement);
        controls.rotateSpeed = 5;
        controls.zoomSpeed = -2;
        controls.panSpeed = 0.5;
        controls.target.set(0, 0, 0);
        return controls;
    }

    createRenderer(myCanvas) {
        var renderer = new THREE.WebGLRenderer({ antialias: true });
        renderer.setClearColor(new THREE.Color(0xEEEEEE), 1.0);
        renderer.setSize(window.innerWidth, window.innerHeight);
        myCanvas.appendChild(renderer.domElement);
        return renderer;
    }

    createCamera() {
        var camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 1000);
        camera.position.set(15, 10, 15);
        camera.lookAt(new THREE.Vector3(0, 0, 0));
        return camera;
    }

    createLights() {
        // Luz ambiente al máximo
        var ambientLight = new THREE.AmbientLight(0xffffff, 1.0);
        this.add(ambientLight);

        // Luz de hemisferio para iluminación global sin sombras
        var hemiLight = new THREE.HemisphereLight(0xffffff, 0xffffff, 1.0);
        this.add(hemiLight);

        // Luz direccional frontal derecha
        var dirLight1 = new THREE.DirectionalLight(0xffffff, 1.2);
        dirLight1.position.set(15, 20, 15);
        this.add(dirLight1);

        // Luz direccional frontal izquierda
        var dirLight2 = new THREE.DirectionalLight(0xffffff, 1.2);
        dirLight2.position.set(-15, 20, 15);
        this.add(dirLight2);

        // Luz direccional trasera para iluminar el otro lado
        var dirLight3 = new THREE.DirectionalLight(0xffffff, 1.0);
        dirLight3.position.set(0, -10, -20);
        this.add(dirLight3);

        // Luz puntual potente para brillos intensos
        var pointLight = new THREE.PointLight(0xffffff, 5.0, 100);
        pointLight.position.set(0, 15, 20);
        this.add(pointLight);
    }

    createModel() {
        // Añadimos el perro
        this.perro = crearPerro();
        this.add(this.perro);
    }

    update() {
        requestAnimationFrame(() => this.update());

        // Animamos el perro robótico
        if (this.perro) {
            animarPerro(this.perro);
        }

        // Actualización de controles
        this.trackballControls.update();

        this.renderer.render(this, this.camera);
    }

    onWindowResize() {
        this.camera.aspect = window.innerWidth / window.innerHeight;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(window.innerWidth, window.innerHeight);
        this.trackballControls.handleResize();
    }
}

// Inicialización
let scene;
$(function () {
    scene = new MyScene(document.getElementById("WebGL-output"));
    scene.update();
});

// Ajuste al redimensionar la ventana
window.addEventListener("resize", () => {
    if (scene) scene.onWindowResize();
});
