import Phaser from "phaser";
import { AnimatedActor } from './AnimatedActor.js';

/**
 * Represents a single enemy in the game.
 * Walks stone paths with a readable word once the enemy enters the arena.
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
   * Wait for room above the sprite before drawing the label at the top edge.
   */
  createWordText() {
    this.wordText = this.scene.add.text(this.x, this.wordLabelY, this.word.toUpperCase(), {
      fontSize: "18px",
      fontFamily: "Courier New, monospace",
      fill: "#ffffff",
      backgroundColor: "#000022cc",
      padding: { x: 6, y: 3 },
      stroke: this.enemyType.color,
      strokeThickness: 1
    }).setOrigin(0.5).setDepth(5).setVisible(false);

    this.setData('wordText', this.wordText);
  }

  get wordLabelY() {
    return this.y - 44;
  }

  get canShowWordLabel() {
    return this.wordLabelY - this.wordText.height / 2 >= 4;
  }

  /**
   * Tracks approach progress for threat ordering.
   */
  updatePathProgress(t) {
    this.pathProgress = t;
    this.setData('pathProgress', t);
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
        this.healthTrack.setPosition(position.x, this.y - 24);
        this.healthFill.setPosition(position.x - 16, this.y - 24);
        this.updatePathProgress(t / end);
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
