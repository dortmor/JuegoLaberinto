import * as THREE from 'three'
import { GUI } from 'gui'
import { TrackballControls } from 'trackball'
import { Puerta } from './Puerta.js'

class MyScene extends THREE.Scene {
    constructor(myCanvas) {
        super();
        this.renderer = this.createRenderer(myCanvas);
        this.gui = this.createGUI();
        this.createLights();
        this.createCamera();

        // Fondo claro parecido al de las otras escenas individuales
        this.background = new THREE.Color(0xD9E9FF);

        // Añadimos ejes para ubicarnos
        this.axis = new THREE.AxesHelper(3);
        this.add(this.axis);

        // Instanciamos la puerta y la añadimos al centro
        this.modelo = new Puerta();
        this.add(this.modelo);
    }

    createCamera() {
        this.camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 100);
        // Colocamos la cámara un poco elevada y alejada
        this.camera.position.set(2, 3, 6);
        // Miramos hacia el centro aproximado de la puerta (ancho 2, alto 3)
        var look = new THREE.Vector3(1, 1.5, 0); 
        this.camera.lookAt(look);
        this.add(this.camera);

        this.cameraControl = new TrackballControls(this.camera, this.renderer.domElement);
        this.cameraControl.rotateSpeed = 5;
        this.cameraControl.zoomSpeed = -2;
        this.cameraControl.panSpeed = 0.5;
        this.cameraControl.target = look;
    }

    createGUI() {
        var gui = new GUI();
        this.guiControls = {
            ambientIntensity: 0.8,
            lightPower: 500,
            abrir: () => { this.modelo.abrir(); }
        }
        var folder = gui.addFolder('Controles Puerta');
        folder.add(this.guiControls, 'ambientIntensity', 0, 2, 0.05)
            .name('Luz ambiental: ')
            .onChange((value) => this.setAmbientIntensity(value));
        folder.add(this.guiControls, 'lightPower', 0, 2000, 20)
            .name('Intensidad puntual: ')
            .onChange((value) => this.setLightPower(value));
        folder.add(this.guiControls, 'abrir').name('Abrir puerta');
        return gui;
    }

    createLights() {
        this.ambientLight = new THREE.AmbientLight(0xffffff, this.guiControls.ambientIntensity);
        this.add(this.ambientLight);

        this.pointLight = new THREE.PointLight(0xffffff, this.guiControls.lightPower, 100);
        this.pointLight.position.set(4, 5, 4);
        this.add(this.pointLight);
    }

    setAmbientIntensity(valor) {
        this.ambientLight.intensity = valor;
    }

    setLightPower(valor) {
        this.pointLight.power = valor;
    }

    createRenderer(myCanvas) {
        var renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
        renderer.setSize(window.innerWidth, window.innerHeight);
        renderer.useLegacyLights = false;
        $(myCanvas).append(renderer.domElement);
        return renderer;
    }

    getCamera() { return this.camera; }

    setCameraAspect(ratio) {
        this.camera.aspect = ratio;
        this.camera.updateProjectionMatrix();
    }

    onWindowResize() {
        this.setCameraAspect(window.innerWidth / window.innerHeight);
        this.renderer.setSize(window.innerWidth, window.innerHeight);
    }

    update() {
        this.renderer.render(this, this.getCamera());
        this.cameraControl.update();

        requestAnimationFrame(() => this.update())
    }
}

$(function () {
    var scene = new MyScene("#WebGL-output");
    window.addEventListener("resize", () => scene.onWindowResize());
    scene.update();
});
