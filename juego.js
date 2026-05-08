class Juego extends Phaser.Scene {
  constructor() {
    super('Juego');

    this.DISPLAY_W = 100;
    this.DISPLAY_H = 100;
    this.COLLIDER_RATIO = 1.0;
    this.PLAYER_COLLIDER_RATIO = 2.0;

    // Colliders no visibles en el juego
    this.DEBUG_PLAYER_BODY = false;
    

    // Ajustes para colliders
    this.ARROW_COLLIDER_RATIO = 0.6;

    // Ratios separadas para el collider de Steve
    this.STEVE_COLLIDER_HORIZONTAL_RATIO = 0.80;
    this.STEVE_COLLIDER_VERTICAL_RATIO = 0.90;
    this.STEVE_COLLIDER_VERTICAL_OFFSET = -6;
  }

  preload() {
    this.load.image('Fondo', 'fondo.png');
    this.load.image('platformTile', 'platform.png');
    this.load.image('Steve', 'steve.png');
    this.load.image('Esqueleto', 'esqueleto.png');
    this.load.image('Zombie', 'zombie.png');
    this.load.image('Creeper', 'creeper.png');
    this.load.image('Arrow', 'arrow.png');
    this.load.image('coin', 'coin.png');
    this.load.audio('bgm', 'bgm.mp3');
  }

  create() {
    this.add.image(this.scale.width / 2, this.scale.height / 2, 'Fondo')
      .setOrigin(0.5).setDisplaySize(this.scale.width, this.scale.height).setDepth(-1);

    this.speed = 350;
    this.jumpVelocity = -1000;
    this.jumpBufferTime = 200;
    this.spawnMinGap = 350;
    this.spawnMaxGap = 800;
    this.distanceTraveled = 0;
    this.isDead = false;
    this.finishSpawned = false;
    this.winDistance = 150000;
    this.coinsToWin = 30;

    this.sueloVisual = this.add.tileSprite(0, this.scale.height - 64, this.scale.width, 64, 'platformTile').setOrigin(0, 0);
    this.sueloCol = this.physics.add.staticImage(this.scale.width / 2, this.scale.height - 32, 'platformTile')
      .setOrigin(0.5).setDisplaySize(this.scale.width, 64).refreshBody();
    this.sueloTopY = this.sueloCol.y - (this.sueloCol.displayHeight / 2);

    this.cubo = this.physics.add.sprite(120, this.sueloTopY, 'Steve').setOrigin(0.5, 1);
    this._applySteveCollider(this.cubo, {
      horizontalRatio: this.STEVE_COLLIDER_HORIZONTAL_RATIO,
      verticalRatio: this.STEVE_COLLIDER_VERTICAL_RATIO,
      verticalOffset: this.STEVE_COLLIDER_VERTICAL_OFFSET
    });
    this.cubo.setCollideWorldBounds(true);
    this.physics.add.collider(this.cubo, this.sueloCol);

    // No se dibujan colliders (DEBUG_PLAYER_BODY = false)

    this.spikes = this.physics.add.group({ allowGravity: false, immovable: true });
    this.arrows = this.physics.add.group({ allowGravity: false, immovable: true });
    this.coins = this.physics.add.group({ allowGravity: false, immovable: true });

    this.physics.add.overlap(this.cubo, this.spikes, this._onPlayerHit, null, this);
    this.physics.add.overlap(this.cubo, this.arrows, this._onPlayerHit, null, this);
    this.physics.add.overlap(this.cubo, this.coins, this._onCollectCoin, null, this);

    this.lastJumpInput = 0;
    this.input.on('pointerdown', () => { this.lastJumpInput = this.time.now; });
    this.spaceKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);

    this.distText = this.add.text(16, 16, '0', { fontSize: '28px', fill: '#000000' });
    this.coinText = this.add.text(20, 40, 'Diamantes: 0', { fontSize: '26px', fill: 'rgb(0, 34, 255)' });
    this.coinCount = 0;

    this._arrowTimer = this.time.addEvent({ delay: 20000, callback: () => this._spawnArrow(), loop: true });
    this._coinTimer = this.time.addEvent({ delay: 5000, callback: () => this._spawnCoin(), loop: true });

    this.nextSpawnDistance = Phaser.Math.Between(this.spawnMinGap, this.spawnMaxGap);

    this._createGameOverUI();
    this._createWinUI();

    if (this.sound && this.cache.audio.exists('bgm')) {
      this.bgm = this.sound.add('bgm', { loop: true, volume: 0.5 });
      try { this.bgm.play(); } catch (e) { /* reproducción bloqueada hasta interacción */ }
    } else {
      this.bgm = null;
    }

    this.events.on('shutdown', () => { if (this.bgm && this.bgm.isPlaying) this.bgm.stop(); });
    this.events.on('destroy',  () => { if (this.bgm && this.bgm.isPlaying) this.bgm.stop(); });
  }

  update(time, delta) {
    if (this.isDead) return;

    const dx = (this.speed * delta) / 1000;
    this.distanceTraveled += dx;
    this.sueloVisual.tilePositionX += dx;

    const cleanGroup = g => {
      if (!g) return;
      g.children.each(e => {
        if (e && e.active && e.x < -100) e.disableBody(true, true);
      });
    };
    cleanGroup(this.spikes);
    cleanGroup(this.arrows);
    cleanGroup(this.coins);

    if (this.distanceTraveled >= this.nextSpawnDistance) {
      this._spawnEnemyCube(this.scale.width + 60, this.sueloTopY);
      this.nextSpawnDistance = this.distanceTraveled + Phaser.Math.Between(this.spawnMinGap, this.spawnMaxGap);
    }

    if (!this.finishSpawned && this.distanceTraveled >= this.winDistance) {
      this._spawnFinishZone(this.scale.width + 120, this.sueloTopY - 20);
      this.finishSpawned = true;
    }

    if (this.finishZone && this.finishZone.body) {
      this.finishZone.x = Math.round(this.finishZone.body.x + this.finishZone.displayWidth * this.finishZone.originX);
      this.finishZone.y = Math.round(this.finishZone.body.y + this.finishZone.displayHeight * this.finishZone.originY);

      if (this.finishZone.x < -this.finishZone.displayWidth) {
        if (this.finishZone.body) this.finishZone.body.destroy();
        this.finishZone.destroy();
        this.finishZone = null;
      }
    }

    if (Phaser.Input.Keyboard.JustDown(this.spaceKey)) this.lastJumpInput = time;
    if (this.lastJumpInput && (time - this.lastJumpInput) <= this.jumpBufferTime && this.cubo.body.onFloor()) {
      this.cubo.setVelocityY(this.jumpVelocity);
      this.lastJumpInput = 0;
    }

    this.distText.setText(Math.floor(this.distanceTraveled));
  }

  _stopGameFlow(reason) {
    if (this.isDead) return;
    this.isDead = true;

    if (this._arrowTimer) this._arrowTimer.paused = true;
    if (this._coinTimer) this._coinTimer.paused = true;

    if (this.cubo) {
      this.cubo.setVelocity(0, 0);
      if (this.cubo.body) this.cubo.body.enable = false;
    }

    const disableGroup = g => {
      if (!g) return;
      g.children.each(e => {
        if (e && e.body) {
          e.body.enable = false;
          if (e.body.velocity) { e.body.velocity.x = 0; e.body.velocity.y = 0; }
        }
      });
    };
    disableGroup(this.spikes);
    disableGroup(this.arrows);
    disableGroup(this.coins);

    if (this.bgm && this.bgm.isPlaying) this.bgm.stop();

    this._endReason = reason;
  }

  _createGameOverUI() {
    const w = this.scale.width;
    const h = this.scale.height;

    this.gameOverContainer = this.add.container(0, 0).setDepth(100).setVisible(false);
    this._gameOverOverlay = this.add.rectangle(w / 2, h / 2, w, h, 0xff0000, 0.0).setOrigin(0.5);

    const panelW = Math.min(520, Math.floor(w * 0.75));
    const panelH = 320;
    const panel = this.add.rectangle(w / 2, h / 2, panelW, panelH, 0x111111, 0.95).setStrokeStyle(4, 0xffffff, 0.2).setOrigin(0.5);

    const title = this.add.text(w / 2, h / 2 - 110, 'Game Over', { fontSize: '44px', fill: '#ff4444', fontStyle: 'bold' }).setOrigin(0.5);
    this.finalScoreText = this.add.text(w / 2, h / 2 - 50, 'Distancia: 0', { fontSize: '22px', fill: '#ffffff' }).setOrigin(0.5);
    this.finalCoinsText = this.add.text(w / 2, h / 2 - 18, 'Diamantes: 0', { fontSize: '22px', fill: '#ffff66' }).setOrigin(0.5);

    const restartBtnX = w / 2 - 140;
    const restartBtn = this.add.rectangle(restartBtnX, h / 2 + 80, 260, 64, 0x00aaee).setOrigin(0.5).setInteractive({ useHandCursor: true });
    const restartText = this.add.text(restartBtnX, h / 2 + 80, 'Reiniciar', { fontSize: '22px', fill: '#fff', fontStyle: 'bold' }).setOrigin(0.5);

    const menuBtnX = w / 2 + 140;
    const menuBtn = this.add.rectangle(menuBtnX, h / 2 + 80, 260, 64, 0x4444aa).setOrigin(0.5).setInteractive({ useHandCursor: true });
    const menuText = this.add.text(menuBtnX, h / 2 + 80, 'Menu', { fontSize: '22px', fill: '#fff', fontStyle: 'bold' }).setOrigin(0.5);

    restartBtn.on('pointerover', () => restartBtn.setFillStyle(0x33c7ff));
    restartBtn.on('pointerout', () => restartBtn.setFillStyle(0x00aaee));
    restartBtn.on('pointerdown', () => this._restartLevel());

    menuBtn.on('pointerover', () => menuBtn.setFillStyle(0x6666cc));
    menuBtn.on('pointerout', () => menuBtn.setFillStyle(0x4444aa));
    menuBtn.on('pointerdown', () => this._goToMenu());

    this.input.keyboard.on('keydown-SPACE', () => { if (this.isDead) this._restartLevel(); });

    this.gameOverContainer.add([this._gameOverOverlay, panel, title, this.finalScoreText, this.finalCoinsText, restartBtn, restartText, menuBtn, menuText]);
  }

  _createWinUI() {
    const w = this.scale.width;
    const h = this.scale.height;

    this.winContainer = this.add.container(0, 0).setDepth(110).setVisible(false);
    this._winOverlay = this.add.rectangle(w / 2, h / 2, w, h, 0x0044ff, 0.0).setOrigin(0.5);

    const panelW = Math.min(520, Math.floor(w * 0.75));
    const panelH = 300;
    const panel = this.add.rectangle(w / 2, h / 2, panelW, panelH, 0x0b1220, 0.95).setStrokeStyle(4, 0xffffff, 0.15).setOrigin(0.5);

    const title = this.add.text(w / 2, h / 2 - 90, '¡Nivel Completado!', { fontSize: '40px', fill: '#66ccff', fontStyle: 'bold' }).setOrigin(0.5);
    this.winScoreText = this.add.text(w / 2, h / 2 - 30, 'Distancia: 0', { fontSize: '22px', fill: '#ffffff' }).setOrigin(0.5);
    this.winCoinsText = this.add.text(w / 2, h / 2 + 2, 'Diamantes: 0', { fontSize: '22px', fill: '#ffff66' }).setOrigin(0.5);

    const restartBtnX = w / 2 - 140;
    const restartBtn = this.add.rectangle(restartBtnX, h / 2 + 90, 260, 60, 0x00aaee).setOrigin(0.5).setInteractive({ useHandCursor: true });
    const restartText = this.add.text(restartBtnX, h / 2 + 90, 'Reiniciar', { fontSize: '20px', fill: '#fff', fontStyle: 'bold' }).setOrigin(0.5);

    const menuBtnX = w / 2 + 140;
    const menuBtn = this.add.rectangle(menuBtnX, h / 2 + 90, 260, 60, 0x4444aa).setOrigin(0.5).setInteractive({ useHandCursor: true });
    const menuText = this.add.text(menuBtnX, h / 2 + 90, 'Menu', { fontSize: '20px', fill: '#fff', fontStyle: 'bold' }).setOrigin(0.5);

    restartBtn.on('pointerover', () => restartBtn.setFillStyle(0x33c7ff));
    restartBtn.on('pointerout', () => restartBtn.setFillStyle(0x00aaee));
    restartBtn.on('pointerdown', () => this._restartLevel());

    menuBtn.on('pointerover', () => menuBtn.setFillStyle(0x6666cc));
    menuBtn.on('pointerout', () => menuBtn.setFillStyle(0x4444aa));
    menuBtn.on('pointerdown', () => this._goToMenu());

    this.winContainer.add([this._winOverlay, panel, title, this.winScoreText, this.winCoinsText, restartBtn, restartText, menuBtn, menuText]);
  }

  _spawnFinishZone(x, y) {
    const w = 300;
    const h = 300;

    if (this.finishZone && this.finishZone.active) return;

    const rect = this.add.rectangle(x, y, w, h, 0x800080, 0.45).setOrigin(0.5, 1);

    this.physics.add.existing(rect);
    rect.body.setAllowGravity(false);
    rect.body.setImmovable(true);
    rect.body.setSize(w, h);
    rect.body.setOffset(-w / 2, -h);

    rect.body.setVelocityX(-this.speed);

    this.finishZone = rect;

    this.physics.add.overlap(this.cubo, this.finishZone, this._onPlayerWin, null, this);
  }

  _showGameOver() {
    if (this.isDead) return;
    this._stopGameFlow('gameover');

    this.tweens.killTweensOf(this._gameOverOverlay);
    this._gameOverOverlay.setAlpha(0);
    this.tweens.add({
      targets: this._gameOverOverlay,
      alpha: 0.6,
      duration: 250,
      ease: 'Cubic.easeOut',
      onComplete: () => {
        this.finalScoreText.setText('Distancia: ' + Math.floor(this.distanceTraveled));
        this.finalCoinsText.setText('Diamantes: ' + this.coinCount);
        this.gameOverContainer.setVisible(true);
      }
    });
  }

  _onPlayerHit() {
    if (this.isDead) return;
    this._showGameOver();
  }

  _onPlayerWin() {
    if (this.isDead) return;
    this._stopGameFlow('finish');

    this.tweens.killTweensOf(this._winOverlay);
    this._winOverlay.setAlpha(0);
    this.tweens.add({
      targets: this._winOverlay,
      alpha: 0.55,
      duration: 300,
      ease: 'Cubic.easeOut',
      onComplete: () => {
        this.winScoreText.setText('Distancia: ' + Math.floor(this.distanceTraveled));
        this.winCoinsText.setText('Diamantes: ' + this.coinCount);
        this.winContainer.setVisible(true);
      }
    });
  }

  _restartLevel() {
    if (this.gameOverContainer) this.gameOverContainer.setVisible(false);
    if (this.winContainer) this.winContainer.setVisible(false);

    if (this._arrowTimer) { this._arrowTimer.remove(false); this._arrowTimer = null; }
    if (this._coinTimer) { this._coinTimer.remove(false); this._coinTimer = null; }

    if (this.spikes) this.spikes.clear(true, true);
    if (this.arrows) this.arrows.clear(true, true);
    if (this.coins) this.coins.clear(true, true);

    if (this.finishZone) {
      if (this.finishZone.body) this.finishZone.body.destroy();
      this.finishZone.destroy();
      this.finishZone = null;
    }

    this.distanceTraveled = 0;
    if (this.distText) this.distText.setText('0');
    this.coinCount = 0;
    if (this.coinText) this.coinText.setText('Diamantes: 0');
    this.isDead = false;
    this.finishSpawned = false;

    this.winDistance = 5000;

    this.cubo.setPosition(120, this.sueloTopY);
    this.cubo.setAlpha(1);
    this.cubo.setScale(1);
    if (this.cubo.body) {
      this._applySteveCollider(this.cubo, {
        horizontalRatio: this.STEVE_COLLIDER_HORIZONTAL_RATIO,
        verticalRatio: this.STEVE_COLLIDER_VERTICAL_RATIO,
        verticalOffset: this.STEVE_COLLIDER_VERTICAL_OFFSET
      });
      this.cubo.body.enable = true;
      this.cubo.setVelocity(0, 0);
    }

    this.nextSpawnDistance = Phaser.Math.Between(this.spawnMinGap, this.spawnMaxGap);
    this._arrowTimer = this.time.addEvent({ delay: 15000, callback: () => this._spawnArrow(), loop: true });
    this._coinTimer = this.time.addEvent({ delay: 5000, callback: () => this._spawnCoin(), loop: true });

    if (this._gameOverOverlay) this._gameOverOverlay.setAlpha(0);
    if (this._winOverlay) this._winOverlay.setAlpha(0);

    if (this.bgm) {
      try {
        if (this.bgm.isPlaying) this.bgm.stop();
        this.bgm.play();
      } catch (e) { /* reproducción bloqueada */ }
    }

    this.tweens.killTweensOf(this._gameOverOverlay);
    this.tweens.killTweensOf(this._winOverlay);
  }

  _goToMenu() {
    if (this.bgm && this.bgm.isPlaying) this.bgm.stop();

    if (this._arrowTimer) { this._arrowTimer.remove(false); this._arrowTimer = null; }
    if (this._coinTimer) { this._coinTimer.remove(false); this._coinTimer = null; }

    if (this.spikes) this.spikes.clear(true, true);
    if (this.arrows) this.arrows.clear(true, true);
    if (this.coins) this.coins.clear(true, true);

    if (this.finishZone) {
      if (this.finishZone.body) this.finishZone.body.destroy();
      this.finishZone.destroy();
      this.finishZone = null;
    }

    this.isDead = false;
    this.scene.start('Inicio');
  }

  _applyCollider(obj) {
    obj.setDisplaySize(this.DISPLAY_W, this.DISPLAY_H);
    obj.setOrigin(0.5, 1);
    const w = Math.round(this.DISPLAY_W * this.COLLIDER_RATIO);
    const h = Math.round(this.DISPLAY_H);
    obj.body.setSize(w, h);
    const offsetX = Math.round((this.DISPLAY_W - w) / 2);
    obj.body.setOffset(offsetX, 0);
  }

  _applySteveCollider(player, opts = {}) {
    if (!player) return;

    const legacyRatio = (typeof opts.ratio === 'number') ? opts.ratio : null;

    const horizontalRatio = (typeof opts.horizontalRatio === 'number')
      ? opts.horizontalRatio
      : (legacyRatio !== null ? legacyRatio : (this.STEVE_COLLIDER_HORIZONTAL_RATIO || 0.95));

    const verticalRatio = (typeof opts.verticalRatio === 'number')
      ? opts.verticalRatio
      : (legacyRatio !== null ? legacyRatio : (this.STEVE_COLLIDER_VERTICAL_RATIO || horizontalRatio));

    const verticalOffset = (typeof opts.verticalOffset === 'number')
      ? opts.verticalOffset
      : (this.STEVE_COLLIDER_VERTICAL_OFFSET || 0);

    if (!player.body) {
      this.physics.add.existing(player);
      player.body.setAllowGravity(true);
    }

    const displayW = Math.round(player.displayWidth || player.width || this.DISPLAY_W);
    const displayH = Math.round(player.displayHeight || player.height || this.DISPLAY_H);

    const bodyW = Math.max(4, Math.round(displayW * horizontalRatio));
    const bodyH = Math.max(4, Math.round(displayH * verticalRatio));

    if (player.body && typeof player.body.setSize === 'function') {
      player.body.setSize(bodyW, bodyH);

      const offsetX = Math.round((displayW - bodyW) / 2);
      const offsetY = Math.round(displayH - bodyH) + verticalOffset;

      player.body.setOffset(offsetX, offsetY);

      if (player.body.position) {
        player.body.position.x = Math.round(player.x - player.displayWidth * player.originX + offsetX);
        player.body.position.y = Math.round(player.y - player.displayHeight * player.originY + offsetY);
      }
    }
  }

  _applyEnemyCollider(enemy) {
    enemy.setDisplaySize(this.DISPLAY_W, this.DISPLAY_H);
    enemy.setOrigin(0.5, 1);

    const w = 130;
    const h = 110;

    enemy.body.setSize(w, h);

    const offsetX = Math.round((this.DISPLAY_W - w) / 2);
    const offsetY = Math.round(this.DISPLAY_H - h);

    enemy.body.setOffset(offsetX, offsetY);
  }

  _spawnEnemyCube(x, y) {
    const type = Phaser.Utils.Array.GetRandom(['Esqueleto', 'Zombie', 'Creeper']);
    let enemy = this.spikes.get(x, y, type);
    if (!enemy) {
      enemy = this.physics.add.image(x, y, type).setOrigin(0.5, 1);
      this.spikes.add(enemy);
    } else {
      enemy.enableBody(true, x, y, true, true);
    }
    this._applyEnemyCollider(enemy);
    if (enemy.body) enemy.body.setVelocityX(-this.speed);
  }

  _spawnArrow() {
    const x = this.scale.width + 60, y = this.sueloTopY - 40;
    let arrow = this.arrows.get(x, y, 'Arrow');
    if (!arrow) {
      arrow = this.physics.add.image(x, y, 'Arrow').setOrigin(0.5, 1);
      this.arrows.add(arrow);
    } else {
      arrow.enableBody(true, x, y, true, true);
    }

    this._applyArrowCollider(arrow);

    if (arrow.body) arrow.body.setVelocityX(-this.speed * 1.2);
  }

  _applyArrowCollider(arrow) {
    if (!arrow || !arrow.body) return;

    const displayW = Math.round(arrow.displayWidth || (arrow.width || this.DISPLAY_W));
    const displayH = Math.round(arrow.displayHeight || (arrow.height || this.DISPLAY_H));

    const ratio = (typeof this.ARROW_COLLIDER_RATIO === 'number') ? this.ARROW_COLLIDER_RATIO : 0.6;
    const bodyW = Math.max(2, Math.round(displayW * ratio));
    const bodyH = Math.max(2, Math.round(displayH * ratio));

    arrow.body.setSize(bodyW, bodyH);

    const offsetX = Math.round((displayW - bodyW) / 2);
    const offsetY = Math.round(displayH - bodyH);

    arrow.body.setOffset(offsetX, offsetY);
  }

  _spawnCoin() {
    const x = this.scale.width + 60;
    const y = Phaser.Math.Between(this.sueloTopY - 60, this.sueloTopY - 20);
    let coin = this.coins.get(x, y, 'coin');
    if (!coin) {
      coin = this.physics.add.image(x, y, 'coin').setOrigin(0.5, 1);
      this.coins.add(coin);
    } else {
      coin.enableBody(true, x, y, true, true);
    }
    this._applyCoinCollider(coin);
    if (coin.body) coin.body.setVelocityX(-this.speed);
  }

  _applyCoinCollider(coin) {
    const coinDisplay = 40;
    coin.setDisplaySize(coinDisplay, coinDisplay);
    coin.setOrigin(0.5, 1);
    const w = Math.round(coinDisplay * 1.0);
    const h = Math.round(coinDisplay * 1.0);
    coin.body.setSize(w, h);
    coin.body.setOffset(0, 0);
  }

  _onCollectCoin(player, coin) {
    if (!coin || !coin.body) return;
    coin.disableBody(true, true);
    this.coinCount++;
    this.coinText.setText('Diamantes: ' + this.coinCount);

    if (this.coinCount >= this.coinsToWin) {
      this._onPlayerWin();
    }
  }
}
