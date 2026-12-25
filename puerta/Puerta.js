import * as THREE from 'three';

class Puerta extends THREE.Object3D {
  constructor() {
    super();

    // Propiedades de la puerta
    this.abierta = false;
    this.ancho = 2.0;
    this.alto = 3.0;
    this.grosor = 0.2;

    // Creamos un pivote que sera un grupo desde el que rotará
    this.pivot = new THREE.Object3D();
    this.add(this.pivot);

    // CReamos un cubo de las dimensiones de la puerta
    const puertaGeo = new THREE.BoxGeometry(this.ancho, this.alto, this.grosor);
    const texturaMadera = new THREE.TextureLoader().load('../imgs/pared.jpg');
    const puertaMat = new THREE.MeshStandardMaterial({
      color: 0x8B4513,
      roughness: 0.8
    });

    // Configuramos la puerta
    this.meshPuerta = new THREE.Mesh(puertaGeo, puertaMat);
    this.meshPuerta.castShadow = true;
    this.meshPuerta.receiveShadow = true;

    // Desplazamos la malla para que el eje de rotación quede en un extremo (la bisagra)
    this.meshPuerta.position.set(this.ancho / 2, this.alto / 2, 0);
    this.pivot.add(this.meshPuerta);

    // HAcemos una esfera para el pomo con material dorado
    const pomoGeo = new THREE.SphereGeometry(0.15, 16, 16);
    const pomoMat = new THREE.MeshStandardMaterial({
      color: 0xFFD700,
      metalness: 0.8,
      roughness: 0.2
    });

    // Ponemos el pomo en la puerta
    this.pomo = new THREE.Mesh(pomoGeo, pomoMat);
    this.pomo.position.set(this.ancho - 0.2, this.alto / 2, this.grosor / 2 + 0.05);
    this.pivot.add(this.pomo);

    // Para animación
    this.targetRotation = 0;
  }

  abrir() {
    if (!this.abierta) {
      this.abierta = true;
      this.targetRotation = Math.PI / 2; // 90 grados
      console.log("Abriendo la puerta...");
      this.animarApertura();
    }
  }

  //Hace el giro de forma suave
  animarApertura() {
    if (this.pivot.rotation.y < this.targetRotation) {
      this.pivot.rotation.y += 0.05;
      requestAnimationFrame(() => this.animarApertura());
    } else {
      this.pivot.rotation.y = this.targetRotation;
    }
  }
}

export { Puerta };
