import * as THREE from 'three'
import { GUI } from 'gui'
import { TrackballControls } from 'trackball'
import { Diamante } from './Diamante.js'

class MyScene extends THREE.Scene {
    constructor(myCanvas) {
        super();
        this.renderer = this.createRenderer(myCanvas);
        this.gui = this.createGUI();
        this.createLights();
        this.createCamera();

        // Fondo claro pedido por el usuario
        this.background = new THREE.Color(0xD9E9FF);

        this.axis = new THREE.AxesHelper(1);
        this.add(this.axis);

        // El fondo negro y las luces puntuales que ya están creadas abajo 
        // serán suficientes para darle los matices de gemas y destellos.

        this.modelo = new Diamante(this.gui, "Propiedades de la Joya");
        this.add(this.modelo);
    }

    createCamera() {
        this.camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 100);
        this.camera.position.set(0, 1.5, 4);
        var look = new THREE.Vector3(0, 0, 0);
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
            lightPower: 800.0,
            ambientIntensity: 0.3,
            axisOnOff: true
        }
        var folder = gui.addFolder('Iluminación y Entorno');
        folder.add(this.guiControls, 'lightPower', 0, 2000, 20)
            .name('Luz puntual : ')
            .onChange((value) => this.setLightPower(value));
        folder.add(this.guiControls, 'ambientIntensity', 0, 1, 0.05)
            .name('Luz ambiental: ')
            .onChange((value) => this.setAmbientIntensity(value));
        folder.add(this.guiControls, 'axisOnOff')
            .name('Mostrar ejes : ')
            .onChange((value) => this.setAxisVisible(value));
        return gui;
    }

    createLights() {
        // Luz hemisférica para bañar todo el diamante (cielo blanco, suelo azulado)
        this.hemiLight = new THREE.HemisphereLight(0xffffff, 0x88bbff, 1.0);
        this.hemiLight.position.set(0, 10, 0);
        this.add(this.hemiLight);

        // Luz principal potente
        this.pointLight = new THREE.PointLight(0xffffff, this.guiControls.lightPower, 100);
        this.pointLight.position.set(4, 5, 4);
        this.add(this.pointLight);

        // Luz secundaria opuesta para darle brillo desde atrás
        this.puntoAtras = new THREE.PointLight(0xffffff, this.guiControls.lightPower * 0.8, 100);
        this.puntoAtras.position.set(-4, 0, -4);
        this.add(this.puntoAtras);

        // Spotlight desde abajo para las facetas inferiores
        this.luzAbajo = new THREE.PointLight(0xffffff, this.guiControls.lightPower * 0.5, 100);
        this.luzAbajo.position.set(0, -5, 0);
        this.add(this.luzAbajo);
    }

    setLightPower(valor) {
        this.pointLight.power = valor;
    }

    setAmbientIntensity(valor) {
        this.ambientLight.intensity = valor;
    }

    setAxisVisible(valor) {
        this.axis.visible = valor;
    }

    createRenderer(myCanvas) {
        var renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
        renderer.setSize(window.innerWidth, window.innerHeight);
        // Habilitar la precisión física de luz en el renderizador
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

        if (this.modelo && this.modelo.update) {
            this.modelo.update();
        }

        requestAnimationFrame(() => this.update())
    }
}

$(function () {
    var scene = new MyScene("#WebGL-output");
    window.addEventListener("resize", () => scene.onWindowResize());
    scene.update();
});
