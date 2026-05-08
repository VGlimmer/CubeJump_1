class Carga extends Phaser.Scene {
  constructor() {
    super("Carga");
  }

  preload() {
    let ancho = this.scale.width;
    let alto = this.scale.height;

    // Texto de carga
    let texto = this.add.text(ancho/2, alto/2 - 50, "Cargando...", {
      fontSize: "30px",
      fill: "#00e1ff"
    }).setOrigin(0.5);

    // Barra de progreso (fondo)
    let barraFondo = this.add.rectangle(ancho/2, alto/2, 300, 30, 0xffffff, 0.3);

    // Barra real
    let barra = this.add.rectangle(ancho/2 - 150, alto/2, 0, 30, 0xffffff).setOrigin(0, 0.5);

    this.load.on("progress", (value) => {
      barra.width = 300 * value;
    });

    this.load.on('loaderror', (file) => console.error('Load error:', file.key, file.src));
    this.load.on('filecomplete', (key) => console.log('Loaded:', key));

    // ================= CARGA DE ASSETS =================
    // Carga del título como PNG estático
     this.load.image('CUBEJUMPImg', 'assets/CUBEJUMP.png');

// (Opcional) Si tienes un spritesheet animado para el título:
// this.load.spritesheet('TitleAnim', 'assets/TitleAnim.png', { frameWidth: 512, frameHeight: 128 });

    // Player (Steve)
    this.load.image('Steve', 'Steve.png', { frameWidth: 256, frameHeight: 256 });

    // Fondo
    this.load.image('Fondo', 'Fondo_M.jpg');
    this.load.image('Menu', 'Menu.png');

    // Moneda / Coin
    this.load.image('coin', 'coin.png');

    // Enemigos
    this.load.image('Esqueleto', 'Esqueleto.png');
    this.load.image('Zombie', 'Zombie.png');
    this.load.image('Creeper', 'Creeper.png');

    // Suelo tileable (para el TileSprite)
    this.load.image('platformTile', 'Floor.png');

    // Flecha
    this.load.image('Arrow', 'Arrow.png');

    // Enemigo tipo cubo (usar Esqueleto como ejemplo)
    this.load.image('enemyCube', 'Esqueleto.png');

    // ------------------ MÚSICA ------------------
    // Carga la pista principal en dos formatos para mayor compatibilidad
    this.load.audio('bgm', ['Sweden.mp3', 'Sweden.ogg']);

    this.load.on('complete', () => {
      // listo para continuar
    });
  }

  create() {
    this.scene.start("Inicio");
  }
}
