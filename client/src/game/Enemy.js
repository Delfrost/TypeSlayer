import Phaser from "phaser";
import { AnimatedActor } from './AnimatedActor.js';

/**
 * Represents a single enemy in the game.
 * Walks stone paths at physically matched speeds with progressive letter reveal.
 */
export class Enemy extends AnimatedActor {
  constructor(scene, path, enemyType, word) {
    const startPoint = path.getStartPoint();
    super(scene, startPoint.x, startPoint.y, enemyType.key);

    this.scene = scene;
    this.path = path;
    this.enemyType = enemyType;
    this.word = word;
    this.id = `enemy_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    this.revealedCount = 0;
    this.pathProgress = 0;

    // --- Set up data for main game logic & React bridge ---
    this.setData({
      id: this.id,
      word: this.word,
      hp: 1,
      maxHp: 1,
      type: this.enemyType.name,
      points: this.enemyType.points,
      color: this.enemyType.color,
      matched: false,
      isBoss: false,
      isAlly: false,
      revealedCount: 0,
      pathProgress: 0
    });

    this.createWordText();
    this.healthTrack = scene.add.rectangle(this.x, this.y - 24, 32, 4, 0x111620).setDepth(5);
    this.healthFill = scene.add.rectangle(this.x - 16, this.y - 24, 32, 2, Phaser.Display.Color.HexStringToColor(enemyType.color).color)
      .setOrigin(0, 0.5).setDepth(6);

    scene.add.existing(this);
    scene.enemyGroup.add(this);
  }

  /**
   * Creates the text display hovering above the enemy head.
   * Starts with placeholder dots; letters reveal progressively as enemy approaches.
   */
  createWordText() {
    const initialPlaceholder = '• '.repeat(this.word.length).trim();
    this.wordText = this.scene.add.text(this.x, this.y - 40, initialPlaceholder, {
      fontSize: "18px",
      fontFamily: "Courier New, monospace",
      fill: "#e0e0e0",
      backgroundColor: "#000022cc",
      padding: { x: 6, y: 3 },
      stroke: this.enemyType.color,
      strokeThickness: 1
    }).setOrigin(0.5).setDepth(5);

    this.setData('wordText', this.wordText);
  }

  /**
   * Updates revealed letters based on distance to player along the path (t: 0 to 1).
   */
  updateWordReveal(t) {
    this.pathProgress = t;
    this.setData('pathProgress', t);

    // Progressive reveal: start at 15% path progress, fully visible at 80%
    let count = 0;
    if (t >= 0.8) {
      count = this.word.length;
    } else if (t > 0.15) {
      count = Math.floor(((t - 0.15) / 0.65) * this.word.length);
    }

    if (count !== this.revealedCount) {
      this.revealedCount = count;
      this.setData('revealedCount', count);

      const revealed = this.word.slice(0, count).toUpperCase();
      const hidden = ' •'.repeat(this.word.length - count);
      this.wordText.setText((revealed + hidden).trim());

      if (count === this.word.length) {
        this.wordText.setStyle({ fill: this.enemyType.color });
      }
    }
  }

  /**
   * Starts enemy movement along its path with speed matched to walk animation.
   * shortcut: linear velocity assumes uniform curve spacing; fine for line segments.
   */
  startFollow(onCompleteCallback) {
    const pathLength = this.path.getLength();
    const end = this.enemyType.range ?? 1;
    const duration = (pathLength * end / this.enemyType.speed) * 1000;

    const tween = this.scene.tweens.add({
      targets: { t: 0 },
      t: end,
      duration: duration,
      ease: 'Linear',
      onUpdate: (tw) => {
        const t = tw.targets[0].t;
        const position = this.path.getPoint(t);
        this.moveAlong(position.x, position.y);
        this.wordText.setPosition(position.x, this.y - 40);
        this.healthTrack.setPosition(position.x, this.y - 24);
        this.healthFill.setPosition(position.x - 16, this.y - 24);
        this.updateWordReveal(t / end);
      },
      onComplete: () => {
        this.idle();
        onCompleteCallback(this);
      }
    });

    if (this.scene.gameState.timeSlowActive) {
      tween.setTimeScale(0.5);
    }

    this.setData('tween', tween);
  }

  destroy(fromScene) {
    if (!this.scene) return;
    this.getData('shotTimer')?.remove();
    this.getData('tween')?.stop();
    this.wordText?.destroy();
    this.healthTrack?.destroy();
    this.healthFill?.destroy();
    super.destroy(fromScene);
  }

  hideLabels() {
    this.wordText.setVisible(false);
    this.healthTrack.setVisible(false);
    this.healthFill.setVisible(false);
  }
}
