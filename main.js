// main.js - configuración principal de Phaser
const config = {
  type: Phaser.AUTO,
  width: window.innerWidth,
  height: window.innerHeight,
  scale: {
    mode: Phaser.Scale.RESIZE,
    autoCenter: Phaser.Scale.CENTER_BOTH
  },
  render: {
    pixelArt: false
  },
  physics: {
    default: 'arcade',
    arcade: {
      gravity: { y: 2000 }, 
      debug: false          //hitboxes
    }
  },
  scene: [Carga, Inicio, Juego]
};

window.onerror = function(message, source, lineno, colno, error) {
  // Log global para atrapar errores que rompen la carga
  console.error('Global error:', message, 'at', source + ':' + lineno + ':' + colno);
  if (error && error.stack) console.error(error.stack);
};

window.onload = function() {
  new Phaser.Game(config);
};