import * as THREE from 'three';

class Laberinto extends THREE.Object3D {
  static WALL = "X";
  static FREE = " ";

  constructor(archivo, sincronizacion = null) {
    super();

    // Tamaño de los bloques
    this.anchoBloque = 2.0;
    this.altoBloque = 3.0;

    // Lista de muros para calcular las colisiones
    this.muros = [];

    // Cremoas las paredes y las subimos para que no se vean hundidas
    const bloqueGeo = new THREE.BoxGeometry(this.anchoBloque, this.altoBloque, this.anchoBloque);
    bloqueGeo.translate(0, this.altoBloque / 2, 0); // Sistema de referencia en la base

    // Añadimos textura a las paredes
    const texturaPared = new THREE.TextureLoader().load('../imgs/pared.jpg');
    const bloqueMat = new THREE.MeshStandardMaterial({ map: texturaPared });

    // Cargamos el fichero .txt y creamos el laberinto
    const loader = new THREE.FileLoader();
    loader.load(archivo, (file) => {
      const laberintoMatriz = file.split(/\r?\n/); //
      if (laberintoMatriz[laberintoMatriz.length - 1] === "") laberintoMatriz.pop();

      this.xNumBloques = laberintoMatriz[0].length;
      this.zNumBloques = laberintoMatriz.length;
      this.matriz = laberintoMatriz;
      var unBloque;

      for (let fila = 0; fila < this.zNumBloques; fila++) {
        for (let columna = 0; columna < this.xNumBloques; columna++) {
          if (laberintoMatriz[fila][columna] === Laberinto.WALL) {
            unBloque = new THREE.Mesh(bloqueGeo, bloqueMat);
            unBloque.position.set(columna * this.anchoBloque, 0, fila * this.anchoBloque);
            unBloque.castShadow = true;
            unBloque.receiveShadow = true;
            this.add(unBloque);
            this.muros.push(unBloque); // Lo guardamos en nuestra lista
          }
        }
      }

      const desfaseX = (this.xNumBloques - 1) / 2 * this.anchoBloque;
      const desfaseZ = (this.zNumBloques - 1) / 2 * this.anchoBloque;
      this.position.x = -desfaseX;
      this.position.z = -desfaseZ;

      if (sincronizacion) sincronizacion.resolve();
    });
  }

  // Funcion para pasar de coordenadas 2D a laberinto
  getMundoFromCelda(fila, columna, salida) {
    salida.x = columna * this.anchoBloque + this.position.x;
    salida.z = fila * this.anchoBloque + this.position.z;
  }

  update() { }
}

export { Laberinto };
