import * as THREE from 'three'
import { Evaluator, Brush, ADDITION, SUBTRACTION } from '../../libs/three-bvh-csg.js';

//Creamos clase propia para la llave para editarla sin afectar al resto
class Llave extends THREE.Object3D {
    constructor(gui, titleGui) {
        super();

        this.createGUI(gui, titleGui);

        // Cargamos textura 
        const textura = new THREE.TextureLoader().load('../../imgs/oro.jpg');

        // Aplicamos las propiedades a la llave
        this.materialLlave = new THREE.MeshStandardMaterial({
            color: 0xffff00, // Amarillo para que se vea mas dorada
            map: textura,
            //Estas caracteristicas hacen la llave mas realista
            metalness: 0.9,
            roughness: 0.6
        });

        //Motor de calculo para csg
        const csgEvaluator = new Evaluator();

        // Perfil para el tronco de la llave (revolucion)
        const points = [];

        //base de la llave
        points.push(new THREE.Vector2(0.001, 0.0));
        points.push(new THREE.Vector2(0.1, 0.0));
        points.push(new THREE.Vector2(0.1, 0.2));

        // Aro inferior
        points.push(new THREE.Vector2(0.15, 0.25));
        points.push(new THREE.Vector2(0.15, 0.35));
        points.push(new THREE.Vector2(0.1, 0.4));

        // Diente inferior
        points.push(new THREE.Vector2(0.085, 0.75));
        points.push(new THREE.Vector2(0.07, 0.78));
        points.push(new THREE.Vector2(0.085, 0.81));
        points.push(new THREE.Vector2(0.1, 0.84));

        // Diente superior
        points.push(new THREE.Vector2(0.085, 1.25));
        points.push(new THREE.Vector2(0.07, 1.28));
        points.push(new THREE.Vector2(0.085, 1.31));
        points.push(new THREE.Vector2(0.1, 1.34));

        // Aro superior
        points.push(new THREE.Vector2(0.1, 1.8));
        points.push(new THREE.Vector2(0.2, 1.85));
        points.push(new THREE.Vector2(0.2, 1.95));
        points.push(new THREE.Vector2(0.1, 2.0));
        points.push(new THREE.Vector2(0.001, 2.0));

        // Revolucionamos el perfil para obtener la figura
        const llave = new THREE.LatheGeometry(points, 32);
        const llaveMesh = new THREE.Mesh(llave, this.materialLlave);
        this.add(llaveMesh);

        //Agarre circular de la llave
        // Creamos un cilindro de radio 0.3 altura 0.1 con 32 caras
        const cilindro = new THREE.CylinderGeometry(0.3, 0.3, 0.1, 32);
        // los rotamos 90 grados para que "esten de pie"
        cilindro.rotateX(Math.PI / 2);

        // Cilindros interiores (para crear el hueco)
        const hueco = new THREE.CylinderGeometry(0.15, 0.15, 0.1, 32);
        hueco.rotateX(Math.PI / 2);

        // Creamos los 3 cilindros exteriores usando brush para poder usar csg
        let circulo_sup = new Brush(cilindro.clone(), this.materialLlave);
        circulo_sup.position.set(0, 2.3, 0);
        //Importante para que csg funcione (guarda las coordenadas exactas)
        circulo_sup.updateMatrixWorld();

        const circulo_izq = new Brush(cilindro.clone(), this.materialLlave);
        circulo_izq.position.set(-0.25, 1.95, 0);
        circulo_izq.updateMatrixWorld();

        const circulo_der = new Brush(cilindro.clone(), this.materialLlave);
        circulo_der.position.set(0.25, 1.95, 0);
        circulo_der.updateMatrixWorld();

        // Sumamos los 3 cilindros exteriores (forma de trébol)
        circulo_sup = csgEvaluator.evaluate(circulo_sup, circulo_izq, ADDITION);
        circulo_sup.updateMatrixWorld();
        circulo_sup = csgEvaluator.evaluate(circulo_sup, circulo_der, ADDITION);
        circulo_sup.updateMatrixWorld();

        // Preparamos los huecos (resta en csg)
        const hueco_sup = new Brush(hueco.clone(), this.materialLlave);
        hueco_sup.position.set(0, 2.3, 0);
        hueco_sup.updateMatrixWorld();

        const hueco_izq = new Brush(hueco.clone(), this.materialLlave);
        hueco_izq.position.set(-0.25, 1.95, 0);
        hueco_izq.updateMatrixWorld();

        const hueco_der = new Brush(hueco.clone(), this.materialLlave);
        hueco_der.position.set(0.25, 1.95, 0);
        hueco_der.updateMatrixWorld();

        // Por CSG recortamos el interior
        circulo_sup = csgEvaluator.evaluate(circulo_sup, hueco_sup, SUBTRACTION);
        circulo_sup.updateMatrixWorld();
        circulo_sup = csgEvaluator.evaluate(circulo_sup, hueco_izq, SUBTRACTION);
        circulo_sup.updateMatrixWorld();
        circulo_sup = csgEvaluator.evaluate(circulo_sup, hueco_der, SUBTRACTION);

        // Creamos la malla final con la misma textura
        const cabeza_llave = new THREE.Mesh(circulo_sup.geometry, this.materialLlave);
        this.add(cabeza_llave);

        // Parte inferior de la llave (dientes)
        // Un rectángulo del que restaremos piezas para darle una forma de E
        const diente1 = 0.4;
        const diente2 = 0.6;
        const diente3 = 0.08;

        // Rectángulo base
        const base = new THREE.BoxGeometry(diente1, diente2, diente3);
        let baseBrush = new Brush(base, this.materialLlave);
        // Lo posicionamos abajo pegado al cilindro
        baseBrush.position.set(0.28, 0.3, 0);
        baseBrush.updateMatrixWorld();

        // Hueco 1 (inferior)
        const recorte = new THREE.BoxGeometry(0.3, 0.15, 0.2);
        const cutter1 = new Brush(recorte, this.materialLlave);
        cutter1.position.set(0.4, 0.2, 0);
        cutter1.updateMatrixWorld();

        // Hueco 2 (superior)
        const recorte2 = new THREE.BoxGeometry(0.2, 0.15, 0.2);
        const cutter2 = new Brush(recorte2, this.materialLlave);
        cutter2.position.set(0.45, 0.45, 0);
        cutter2.updateMatrixWorld();

        // Recortamos mediante CSG
        baseBrush = csgEvaluator.evaluate(baseBrush, cutter1, SUBTRACTION);
        baseBrush.updateMatrixWorld();
        baseBrush = csgEvaluator.evaluate(baseBrush, cutter2, SUBTRACTION);

        const cerradura = new THREE.Mesh(baseBrush.geometry, this.materialLlave);
        this.add(cerradura);
        /*
                const cerradura2 = cerradura.clone();
                cerradura2.position.set(0.0, 0.6, 0);
                cerradura2.rotateY(Math.PI);
                cerradura2.rotateX(Math.PI);
                this.add(cerradura2);
        
                const cerradura3 = cerradura2.clone();
                cerradura3.position.set(0.0, 0.6, 0.0);
                cerradura3.rotateY(Math.PI / 2);
        
        
                this.add(cerradura3);
        
                const cerradura4 = cerradura2.clone();
                cerradura4.position.set(0.0, 0.6, 0.0);
                cerradura4.rotateY(-Math.PI / 2);
        
        
                this.add(cerradura4);*/
    }

    createGUI(gui, titleGui) {
        if (!gui) return

        this.guiControls = {
            // Activamos si queremos giro automatico
            animar: false
        };
        const folder = gui.addFolder(titleGui);
        folder.add(this.guiControls, 'animar').name('Rotar llave automática');
    }

    update() {
        // Rotacion
        if (this.guiControls.animar) {
            this.rotation.y += 0.01;
        }
    }
}

export { Llave }
