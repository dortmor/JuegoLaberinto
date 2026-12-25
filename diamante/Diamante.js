import * as THREE from 'three';
import { Evaluator, Brush, SUBTRACTION, ADDITION } from '../../libs/three-bvh-csg.js';

class Diamante extends THREE.Object3D {
    constructor(gui, titleGui) {
        super();
        this.createGUI(gui, titleGui);
        // Cargamos la textura guardada
        const textureLoader = new THREE.TextureLoader();
        const texturaDiamante = textureLoader.load('../../imgs/diamante.png');

        // Configuramos el material como para un diamante
        this.materialDiamante = new THREE.MeshStandardMaterial({
            color: 0xffffff,            // Tono azul clarito
            map: texturaDiamante,
            metalness: 0.7,
            roughness: 0.1,
            flatShading: true           // Mantiene las caras planas del diamante
        });

        const csgEvaluator = new Evaluator();

        // Creamos la parte inferior por revolcuion para n caras
        // Definimos los puntos del contorno
        const puntosRevolucion = [
            new THREE.Vector2(0.0, -1.5),
            new THREE.Vector2(0.3, -1.2),
            new THREE.Vector2(0.6, -0.9),
            new THREE.Vector2(0.9, -0.6),
            new THREE.Vector2(1.05, -0.45),
            new THREE.Vector2(1.2, -0.3),
            new THREE.Vector2(1.5, 0),
            new THREE.Vector2(1.5, 0.2),
            new THREE.Vector2(0.9, 1.0),
            new THREE.Vector2(0.0, 1.0)
        ];

        //Generamos la geometria por revolucion
        const geometriaBase = new THREE.LatheGeometry(puntosRevolucion, 32);

        //Lo convertimos a brush para añadirle los cortes
        let diamanteBrush = new Brush(geometriaBase, this.materialDiamante);
        diamanteBrush.updateMatrixWorld();

        // Creamos un bloque y lo vamos recortando a la figura segun los detalles que se quieran
        const numeroDetalles = 8;
        const geometriaCorte = new THREE.BoxGeometry(2, 2, 2);

        for (let i = 0; i < numeroDetalles; i++) {
            const angulo = (i / numeroDetalles) * Math.PI * 2;

            const radioCorte = 1.3;
            const alturaCorte = 0.95;

            const corteBrush = new Brush(geometriaCorte, this.materialDiamante);

            corteBrush.position.set(
                Math.sin(angulo) * radioCorte,
                alturaCorte,
                Math.cos(angulo) * radioCorte
            );

            corteBrush.lookAt(0, alturaCorte, 0);
            corteBrush.rotateX(Math.PI / 4);
            corteBrush.updateMatrixWorld();

            diamanteBrush = csgEvaluator.evaluate(diamanteBrush, corteBrush, SUBTRACTION);
            diamanteBrush.updateMatrixWorld();
        }

        // Corte plano superior para forma realista
        const geometriaMesa = new THREE.BoxGeometry(4, 1, 4);
        const mesaBrush = new Brush(geometriaMesa, this.materialDiamante);
        // Ajustamos la altura segun donde se quiera cortar
        mesaBrush.position.set(0, 0.6, 0);
        mesaBrush.updateMatrixWorld();

        diamanteBrush = csgEvaluator.evaluate(diamanteBrush, mesaBrush, SUBTRACTION);
        diamanteBrush.updateMatrixWorld();

        const modeloFinal = new THREE.Mesh(diamanteBrush.geometry, this.materialDiamante);

        this.add(modeloFinal);
    }

    createGUI(gui, titleGui) {
        this.guiControls = {
            animar: false,
            rotacionY: 0.01
        };
        if (!gui) return;

        const folder = gui.addFolder(titleGui);
        folder.add(this.guiControls, 'animar').name('Girar automático');
        folder.add(this.guiControls, 'rotacionY', 0, 0.1, 0.001).name('Velocidad de giro');
    }

    update() {
        if (this.guiControls.animar) {
            this.rotation.y += this.guiControls.rotacionY;
        }
    }
}

export { Diamante };