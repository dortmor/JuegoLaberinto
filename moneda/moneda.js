import * as THREE from 'three';
import { CSG } from 'three-csg-ts';

//PARÁMETROS GLOBALES
const RADIO_INTERIOR = 2.0;
const RADIO_BORDE = 2.3;
const GROSOR_INTERIOR = 0.25;
const GROSOR_BORDE = 0.35;
const SEGMENTOS = 64;

// Dimensiones del hueco estrellado pasante
const RADIO_EST_EXT = 1.0;
const RADIO_EST_INT = 0.45;



//DIBUJAR ESTRELLA
function crearShapeEstrella(puntos, radioExt, radioInt) {
    const shape = new THREE.Shape();
    const anguloPaso = (Math.PI * 2) / (puntos * 2);

    for (let i = 0; i < puntos * 2; i++) {
        const r = (i % 2 === 0) ? radioExt : radioInt;
        const x = Math.cos(i * anguloPaso - Math.PI / 2) * r;
        const y = Math.sin(i * anguloPaso - Math.PI / 2) * r;
        if (i === 0) shape.moveTo(x, y);
        else shape.lineTo(x, y);
    }
    shape.closePath();
    return shape;
}


//DIBUJAR CIRCULO 
function crearShapeCirculo(radio) {
    const shape = new THREE.Shape();
    shape.moveTo(radio, 0);
    shape.absarc(0, 0, radio, 0, Math.PI * 2, false);
    return shape;
}


//EXTRUIR CIRCULO
function crearDiscoExtruido(radio, grosor, segmentos) {
    const shape = crearShapeCirculo(radio);
    const geo = new THREE.ExtrudeGeometry(shape, {
        steps: 1,
        depth: grosor,
        bevelEnabled: false,
        curveSegments: segmentos
    });
    return geo;
}


//EXTRUIR ANILLO 
function crearAnilloExtruido(radioExt, radioInt, grosor, segmentos) {
    const shape = crearShapeCirculo(radioExt);

    const hole = new THREE.Path();
    hole.moveTo(radioInt, 0);
    hole.absarc(0, 0, radioInt, 0, Math.PI * 2, true);
    shape.holes.push(hole);

    const geo = new THREE.ExtrudeGeometry(shape, {
        steps: 1,
        depth: grosor,
        bevelEnabled: false,
        curveSegments: segmentos
    });
    return geo;
}



// PROCESAMIENTO CSG: Unión de relieves + Estrella central pasante
function aplicarCSGCompleto(meshDisco, matDisco) {
    const RADIO_RELIEVE = RADIO_INTERIOR * 0.90;

    // 1. Crear el bloque del relieve
    const geoRelieve = crearDiscoExtruido(RADIO_RELIEVE, GROSOR_BORDE, SEGMENTOS);
    const meshRelieve = new THREE.Mesh(geoRelieve, matDisco);

    // 2. Unir relieve al disco base
    const monedaConRelieve = CSG.union(meshDisco, meshRelieve);

    // 3. Crear la estrella central pasante
    const shapeEstrella = crearShapeEstrella(6, RADIO_EST_EXT, RADIO_EST_INT);
    // Grosor suficiente para atravesar todo
    const geoEstrella = new THREE.ExtrudeGeometry(shapeEstrella, { depth: 5.0, bevelEnabled: false });

    const matHuecoInterno = new THREE.MeshStandardMaterial({ color: 0x1a1a1a });
    const toolEstrella = new THREE.Mesh(geoEstrella, matHuecoInterno);

    // SUBTRACCIÓN: Quitamos la estrella del disco
    const final = CSG.subtract(monedaConRelieve, toolEstrella);
    final.material = matDisco;

    return final;
}


// FUNCIÓN PRINCIPAL
export function construirMoneda() {
    const grupo = new THREE.Group();

    // Materiales
    // Borde exterior: oro oscuro metálico
    const matBorde = new THREE.MeshStandardMaterial({
        color: 0xDAA520,
        metalness: 0.9,
        roughness: 0.2,
        side: THREE.DoubleSide
    });

    // Disco interior: oro brillante
    const matDisco = new THREE.MeshStandardMaterial({
        color: 0xFFD700,
        metalness: 0.85,
        roughness: 0.15,
        side: THREE.DoubleSide
    });




    // PASO 1: Borde exterior
    const geoBorde = crearAnilloExtruido(RADIO_BORDE, RADIO_INTERIOR, GROSOR_BORDE, SEGMENTOS);
    const meshBorde = new THREE.Mesh(geoBorde, matBorde);

    grupo.add(meshBorde);

    // PASO 2: Disco interior
    const zOffset = (GROSOR_BORDE - GROSOR_INTERIOR) / 2;

    const geoDisco = crearDiscoExtruido(RADIO_INTERIOR, GROSOR_INTERIOR, SEGMENTOS);
    const meshDisco = new THREE.Mesh(geoDisco, matDisco);
    meshDisco.position.z = zOffset;
    meshDisco.updateMatrix();
    grupo.add(meshDisco);

    // PASO 3: Procesamiento CSG (Relieve y Hueco)
    const meshDiscoFinal = aplicarCSGCompleto(meshDisco, matDisco);

    grupo.remove(meshDisco);
    grupo.add(meshDiscoFinal);


    return grupo;
}
