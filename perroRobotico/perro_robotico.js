import * as THREE from 'three';
import { CSG } from 'three-csg-ts';

//  MATERIALES
const matCuerpo = new THREE.MeshStandardMaterial({
    color: 0xf0f0f0, metalness: 0.5, roughness: 0.2, side: THREE.DoubleSide
});
const matDetalle = new THREE.MeshStandardMaterial({
    color: 0x777777, metalness: 0.8, roughness: 0.3, side: THREE.DoubleSide
});
const matArticulacion = new THREE.MeshStandardMaterial({
    color: 0x999999, metalness: 0.9, roughness: 0.15, side: THREE.DoubleSide
});
const matOjo = new THREE.MeshStandardMaterial({
    color: 0x00ccff, emissive: 0x00aaff, emissiveIntensity: 0.8, metalness: 0.2, roughness: 0.1
});
const matPata = new THREE.MeshStandardMaterial({
    color: 0xdddddd, metalness: 0.6, roughness: 0.3, side: THREE.DoubleSide
});
const matPie = new THREE.MeshStandardMaterial({
    color: 0x222222, metalness: 0.6, roughness: 0.5
});

//  DIMENSIONES PRINCIPALES
const TORSO_LARGO = 6;
const TORSO_ANCHO = 2.8;
const TORSO_ALTO = 1.6;
const PATA_SUP = 2.2;
const PATA_INF = 2.0;
const PATA_RADIO = 0.22;
const CABEZA_L = 1.6;
const CABEZA_A = 1.8;
const CABEZA_H = 1.2;

//  FORMAS AUXILIARES
function crearShapeRectRedondeado(ancho, alto, radio) {
    const shape = new THREE.Shape();
    const hw = ancho / 2, hh = alto / 2;
    shape.moveTo(-hw + radio, -hh);
    shape.lineTo(hw - radio, -hh);
    shape.absarc(hw - radio, -hh + radio, radio, -Math.PI / 2, 0, false);
    shape.lineTo(hw, hh - radio);
    shape.absarc(hw - radio, hh - radio, radio, 0, Math.PI / 2, false);
    shape.lineTo(-hw + radio, hh);
    shape.absarc(-hw + radio, hh - radio, radio, Math.PI / 2, Math.PI, false);
    shape.lineTo(-hw, -hh + radio);
    shape.absarc(-hw + radio, -hh + radio, radio, Math.PI, Math.PI * 1.5, false);
    return shape;
}

function extruirRecto(shape, profundidad, segmentos) {
    return new THREE.ExtrudeGeometry(shape, {
        steps: 1, depth: profundidad, bevelEnabled: false, curveSegments: segmentos || 16
    });
}

function extruirConBevel(shape, profundidad, bevelT, bevelS) {
    return new THREE.ExtrudeGeometry(shape, {
        steps: 1, depth: profundidad,
        bevelEnabled: true, bevelThickness: bevelT || 0.15,
        bevelSize: bevelS || 0.1, bevelSegments: 2, curveSegments: 16
    });
}

function extruirConTrayectoria(shape, trayectoria) {
    return new THREE.ExtrudeGeometry(shape, {
        steps: 10, extrudePath: trayectoria, bevelEnabled: true,
        bevelThickness: 0.2, bevelSize: 0.15, bevelSegments: 2, curveSegments: 8
    });
}

//  CONSTRUCCIÓN DE PARTES
function construirTorso() {
    const shapeTorso = crearShapeRectRedondeado(TORSO_ANCHO, TORSO_ALTO, 0.4);
    const puntosArco = [
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(0, 0.5, TORSO_LARGO / 2),
        new THREE.Vector3(0, 0, TORSO_LARGO)
    ];
    const trayectoriaTorso = new THREE.CatmullRomCurve3(puntosArco);
    const geoTorso = extruirConTrayectoria(shapeTorso, trayectoriaTorso);
    const meshTorso = new THREE.Mesh(geoTorso, matCuerpo);
    meshTorso.position.set(0, -0.25, -TORSO_LARGO / 2);
    return meshTorso;
}

function construirCabeza() {
    const grupo = new THREE.Group();
    const shapeCab = crearShapeRectRedondeado(CABEZA_A, CABEZA_H, 0.3);
    const geoCab = extruirConBevel(shapeCab, CABEZA_L, 0.15, 0.1);
    let meshCab = new THREE.Mesh(geoCab, matCuerpo);
    meshCab.position.set(0, 0, -CABEZA_L / 2);
    meshCab.updateMatrix();

    // CSG para huecos de ojos
    const geoOjoHueco = new THREE.SphereGeometry(0.22, 8, 8);
    const separacionOjos = CABEZA_A * 0.3;
    for (const sx of [-1, 1]) {
        const tool = new THREE.Mesh(geoOjoHueco, matOjo);
        tool.position.set(sx * separacionOjos, 0.1, -CABEZA_L / 2 - 0.1);
        tool.updateMatrix();
        meshCab = CSG.subtract(meshCab, tool);
    }
    meshCab.material = matCuerpo;
    grupo.add(meshCab);

    // Luces de los ojos
    const geoOjoLuz = new THREE.SphereGeometry(0.16, 8, 8);
    for (const sx of [-1, 1]) {
        const ojo = new THREE.Mesh(geoOjoLuz, matOjo);
        ojo.position.set(sx * separacionOjos, 0.1, -CABEZA_L / 2 - 0.05);
        grupo.add(ojo);
    }

    // Hocico
    const shapeHocico = crearShapeRectRedondeado(CABEZA_A * 0.5, CABEZA_H * 0.4, 0.15);
    const geoHocico = extruirRecto(shapeHocico, 0.5, 8);
    const meshHocico = new THREE.Mesh(geoHocico, matDetalle);
    meshHocico.position.set(0, -0.15, -CABEZA_L / 2 - 0.5);
    grupo.add(meshHocico);

    return grupo;
}


function construirPierna() {
    const pivotHombro = new THREE.Group();
    const artSup = new THREE.Mesh(new THREE.SphereGeometry(0.3, 12, 12), matArticulacion);
    pivotHombro.add(artSup);

    const muslo = new THREE.Mesh(new THREE.CylinderGeometry(PATA_RADIO, PATA_RADIO * 0.9, PATA_SUP, 10), matPata);
    muslo.position.y = -PATA_SUP / 2;
    pivotHombro.add(muslo);

    const pivotCodo = new THREE.Group();
    pivotCodo.position.y = -PATA_SUP;
    pivotHombro.add(pivotCodo);

    const artInf = new THREE.Mesh(new THREE.SphereGeometry(0.25, 12, 12), matArticulacion);
    pivotCodo.add(artInf);

    const tibia = new THREE.Mesh(new THREE.CylinderGeometry(PATA_RADIO * 0.85, PATA_RADIO * 0.7, PATA_INF, 10), matPata);
    tibia.position.y = -PATA_INF / 2;
    pivotCodo.add(tibia);

    const pie = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.15, 0.6), matPie);
    pie.position.y = -PATA_INF;
    pivotCodo.add(pie);

    return { grupo: pivotHombro, pivotHombro, pivotCodo };
}

function ensamblarPerro() {
    const perro = new THREE.Group();
    perro.add(construirTorso());

    const cabeza = construirCabeza();
    cabeza.position.set(0, TORSO_ALTO * 0.3, -TORSO_LARGO / 2 - 0.3);
    perro.add(cabeza);


    const anclajesPiernas = [
        { x: TORSO_ANCHO / 2 + 0.05, y: -TORSO_ALTO / 2, z: -TORSO_LARGO / 2 + 0.6, fase: 0 },
        { x: -TORSO_ANCHO / 2 - 0.05, y: -TORSO_ALTO / 2, z: -TORSO_LARGO / 2 + 0.6, fase: Math.PI },
        { x: TORSO_ANCHO / 2 + 0.05, y: -TORSO_ALTO / 2, z: TORSO_LARGO / 2 - 0.6, fase: Math.PI },
        { x: -TORSO_ANCHO / 2 - 0.05, y: -TORSO_ALTO / 2, z: TORSO_LARGO / 2 - 0.6, fase: 0 },
    ];

    const piernas = [];
    for (const anclaje of anclajesPiernas) {
        const pierna = construirPierna();
        pierna.grupo.position.set(anclaje.x, anclaje.y, anclaje.z);
        pierna.fase = anclaje.fase;
        perro.add(pierna.grupo);
        piernas.push(pierna);
    }

    perro.userData.piernas = piernas;
    perro.position.y = PATA_SUP + PATA_INF + TORSO_ALTO / 2 + 0.15;
    return perro;
}

const clock = new THREE.Clock();
export function animarPerro(perro) {
    const t = clock.getElapsedTime();
    const velocidad = 3.0, ampHombro = 0.35, ampCodo = 0.30;
    const piernas = perro.userData.piernas;
    if (!piernas) return;

    for (const pierna of piernas) {
        const angulo = t * velocidad + pierna.fase;
        pierna.pivotHombro.rotation.x = Math.sin(angulo) * ampHombro;
        pierna.pivotCodo.rotation.x = Math.abs(Math.sin(angulo + 0.8)) * ampCodo;
    }
    perro.position.y += Math.sin(t * velocidad * 2) * 0.02;
    perro.rotation.x = Math.sin(t * velocidad * 2) * 0.04;
    perro.rotation.z = Math.sin(t * velocidad) * 0.06;
}

export function crearPerro() {
    return ensamblarPerro();
}
