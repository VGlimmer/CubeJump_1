class Inicio extends Phaser.Scene {
  constructor() {
    super("Inicio");
  }

  create() {
    const ancho = this.scale.width;
    const alto = this.scale.height;

    // Fondo (igual que antes)
    if (this.textures.exists('Menu')) {
      this.add.image(ancho / 2, alto / 2, 'Menu')
        .setOrigin(0.5)
        .setDisplaySize(ancho, alto)
        .setDepth(-2);
    } else {
      this.cameras.main.setBackgroundColor("#0f172a");
    }

    // ------------------ TÍTULO COMO IMAGEN (PNG) ------------------
    // Imagen del título (usa la key 'TitleImg' cargada en Carga.preload)
    // Ajusta displayWidth/displayHeight si necesitas otro tamaño
    const tituloImg = this.add.image(ancho/2, alto/2 - 270, 'CUBEJUMPImg')
      .setOrigin(0.5)
      .setDepth(2);

    // Escala inicial (ajusta según el tamaño real del PNG)
    tituloImg.setScale(0.9);

    // Animación tipo "pulse" (igual que el tween del texto)
    this.tweens.add({
      targets: tituloImg,
      scale: 1.02,
      duration: 800,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut'
    });

    // ------------------ OPCIÓN: TÍTULO ANIMADO POR FRAMES (SPRITESHEET) ------------------
    // Si tienes un spritesheet (TitleAnim) con varios frames del título animado,
    // descomenta lo siguiente y comenta el bloque anterior.
    /*
    // Crear animación (solo una vez)
    if (!this.anims.exists('title_anim')) {
      this.anims.create({
        key: 'title_anim',
        frames: this.anims.generateFrameNumbers('TitleAnim', { start: 0, end: 7 }),
        frameRate: 10,
        repeat: -1
      });
    }

    // Sprite animado
    const tituloSprite = this.add.sprite(ancho/2, alto/2 - 120, 'TitleAnim')
      .setOrigin(0.5)
      .setDepth(2)
      .play('title_anim');

    // Si quieres además un ligero pulso sobre el sprite animado:
    this.tweens.add({
      targets: tituloSprite,
      scale: 1.03,
      duration: 900,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut'
    });
    */

    // ------------------ Botón jugar (igual que antes) ------------------
    const botonBg = this.add.rectangle(ancho/2, alto/2, 260, 70, 0x020617, 0.75)
      .setOrigin(0.5)
      .setStrokeStyle(2, 0x38bdf8)
      .setDepth(1)
      .setInteractive({ useHandCursor: true });

    const botonText = this.add.text(ancho/2, alto/2, "Start", {
      fontFamily: "Minecraft",
      fontSize: "32px",
      fill: "#38bdf8"
    }).setOrigin(0.5).setDepth(2);

    botonBg.on("pointerover", () => {
      botonBg.setScale(1.05);
      botonText.setScale(1.05);
    });
    botonBg.on("pointerout", () => {
      botonBg.setScale(1);
      botonText.setScale(1);
    });
    botonBg.on("pointerdown", () => {
      this.scene.start("Juego");
    });

    // Instrucciones (igual que antes)
    this.add.text(ancho/2, alto/2 + 100,
      "Prueba Geometry Dash",
      {
        fontFamily: "Minecraft",
        fontSize: "18px",
        fill: "#f7ff0f"
      }
    ).setOrigin(0.5).setDepth(2);
  }
}
