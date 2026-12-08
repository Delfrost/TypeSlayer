import Phaser from 'phaser';

export const BOW_FIRST_FRAME = 288;
export const BOW_RELEASE_FRAME = 297;
export const BOW_LAST_FRAME = 300;
export const BOW_FRAME_RATE = 38;
const WALK_FIRST_FRAME = 192;
const WALK_FRAMES = 9;
const WALK_STRIDE = 54;

const clips = {
  slash: { key: 'slash-up', release: 290, contactMs: 100 },
  bow: {
    key: 'bow-shoot-up', release: BOW_RELEASE_FRAME,
    contactMs: (BOW_RELEASE_FRAME - BOW_FIRST_FRAME) * 1000 / BOW_FRAME_RATE
  },
  cast: { key: 'cast-up', release: 4, contactMs: 4 * 1000 / 15 }
};

export class Player extends Phaser.GameObjects.Sprite {
  constructor(scene, x, y) {
    super(scene, x, y, 'player-sword');
    this.setScale(1.5);
    this.setDepth(10);
    scene.add.existing(this);
    this.stance();
    this.slashRadius = 250;
    this.pendingMoves = [];
    this.move = null;
    this.on('animationupdate', (animation, frame) => this.releaseMove(animation.key, Number(frame.textureFrame)));
    this.on('animationcomplete', animation => {
      if (this.move?.clip.key !== animation.key) return;
      this.releaseMove(animation.key, Infinity);
      this.move = null;
      this.stance();
      this.startNextMove();
    });
  }

  stance() {
    this.setTexture('player-sword', WALK_FIRST_FRAME);
  }

  walkTo(y, duration, onComplete, exit = false) {
    const start = this.y;
    this.stance();
    this.scene.tweens.add({
      targets: this, y, duration, ease: 'Linear',
      onUpdate: tween => {
        const step = Math.floor(Math.abs(this.y - start) * WALK_FRAMES / WALK_STRIDE);
        this.setFrame(WALK_FIRST_FRAME + (step % WALK_FRAMES));
        if (exit) this.setAlpha(1 - Math.max(0, (tween.progress - 0.58) / 0.42));
      },
      onComplete: () => {
        this.stance();
        onComplete?.();
      }
    });
  }

  playIntroSequence(onComplete) {
    this.setPosition(400, 700);
    this.walkTo(520, 2000, onComplete);
  }

  playLevelTransition(onExitComplete, onEntryComplete) {
    this.walkTo(388, 1200, () => {
      onExitComplete?.();
      this.setPosition(400, 650).setAlpha(1);
      this.walkTo(520, 1500, onEntryComplete);
    }, true);
  }

  attack(targetX, targetY, onRelease) {
    const distance = Phaser.Math.Distance.Between(this.x, this.y, targetX, targetY);
    const weapon = distance < this.slashRadius ? 'slash' : 'bow';
    this.perform(weapon, onRelease && (() => onRelease(weapon)));
    return weapon;
  }

  perform(weapon, onRelease, { contactMs, onStart } = {}) {
    const clip = clips[weapon];
    const plain = !onStart && !contactMs;
    const last = this.pendingMoves.at(-1) ?? this.move;
    if (plain && last?.plain && last.clip === clip && !last.released && onRelease) {
      last.callbacks.push(onRelease);
      return;
    }
    this.pendingMoves.push({ clip, callbacks: onRelease ? [onRelease] : [], plain, contactMs, onStart });
    this.startNextMove();
  }

  startNextMove() {
    if (this.move || !this.pendingMoves.length || this.scene.gameState?.gameOver) return;
    this.move = this.pendingMoves.shift();
    const { clip, contactMs, onStart } = this.move;
    onStart?.();
    this.play({ key: clip.key, timeScale: contactMs ? clip.contactMs / contactMs : 1 });
  }

  releaseMove(animation, frame) {
    const move = this.move;
    if (!move || animation !== move.clip.key || frame < move.clip.release || move.released) return;
    move.released = true;
    this.anims.timeScale = 1;
    for (const callback of move.callbacks) callback();
  }
}
