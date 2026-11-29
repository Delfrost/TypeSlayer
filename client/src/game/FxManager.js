import Phaser from 'phaser';
import { combatAudio } from './CombatAudio.js';

const baseEffects = ['sword-slash', 'hit-spark', 'poof', 'crit-hit', 'plasma-explosion', 'combo-counter', 'collect-burst'];
const foundryEffects = ['frost-nova', 'ice-spikes', 'ice-shatter', 'snowflake-burst', 'zap-hit', 'thunderclap', 'lightning-strike'];

/**
 * Manages PixelFX animations and visual effects in TypeSlayer.
 * Loads lightweight Aseprite-format sprite sheets and controls playback,
 * positioning, rotation, and lifecycle.
 */
export class FxManager {
  /**
   * @param {Phaser.Scene} scene The Phaser scene controlling this manager.
   */
  constructor(scene) {
    this.scene = scene;
    this.activeFx = new Set();
  }

  /**
   * Preload all PixelFX sprite sheets and metadata.
   * @param {Phaser.Scene} scene
   */
  static preload(scene, foundryChapter = false) {
    const keys = foundryChapter ? [...baseEffects, ...foundryEffects] : baseEffects;
    for (const key of keys) {
      scene.load.aseprite(key, `/assets/fx/${key}.png`, `/assets/fx/${key}.json`);
    }
  }

  /**
   * Initialize animations from loaded Aseprite files.
   */
  create() {
    const keys = this.scene.foundryChapter ? [...baseEffects, ...foundryEffects] : baseEffects;

    for (const key of keys) {
      const sheet = this.scene.cache.json.get(key);
      if (!Array.isArray(sheet?.frames) || !sheet.meta?.pixelfx?.fps) continue;
      this.scene.anims.create({
        key,
        frames: sheet.frames.map(({ filename }) => ({ key, frame: filename })),
        frameRate: sheet.meta.pixelfx.fps,
        repeat: 0
      });
    }

    // Clean up all active FX sprites if scene shuts down
    this.scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.destroyAll();
    });
  }

  /**
   * Internal helper to spawn and track a one-shot FX sprite.
   * Ensures automatic destruction on animation complete to prevent memory leaks.
   */
  _spawnFx(key, x, y, originX, originY, scale = 1.0, depth = 15, rotation = 0) {
    const reduced = combatAudio.preferences.reducedEffects;
    if (!this.scene.anims.exists(key) || (reduced && key === 'combo-counter')) {
      return null;
    }

    const fx = this.scene.add.sprite(x, y, key);
    fx.setOrigin(originX, originY);
    fx.setRotation(rotation);
    fx.setScale(reduced ? scale * 0.62 : scale);
    if (reduced) fx.setAlpha(0.62);
    fx.setDepth(depth);

    this.activeFx.add(fx);

    fx.play(key);
    fx.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => {
      this.activeFx.delete(fx);
      fx.destroy();
    });
    fx.once(Phaser.GameObjects.Events.DESTROY, () => this.activeFx.delete(fx));

    return fx;
  }

  playElement(key, x, y, { scale = 1, depth = 17 } = {}) {
    const meta = this.scene.cache.json.get(key)?.meta.pixelfx;
    if (!meta) return null;
    const [width, height] = meta.frameSize;
    const [pivotX, pivotY] = meta.pivot;
    return this._spawnFx(key, x, y, pivotX / width, pivotY / height, scale, depth);
  }

  /**
   * Plays a sword-slash effect slicing across the target position.
   * Rotates towards the target direction from the source (e.g. player).
   */
  playSwordSlash(targetX, targetY, sourceX, sourceY) {
    const sX = sourceX ?? (this.scene.player ? this.scene.player.x : 400);
    const sY = sourceY ?? (this.scene.player ? this.scene.player.y : 520);
    const angle = Phaser.Math.Angle.Between(sX, sY, targetX, targetY);

    // Pivot/crescent center inside 136x104 frame is at ~(74, 57)
    return this._spawnFx('sword-slash', targetX, targetY, 0.54, 0.55, 1.2, 15, angle);
  }

  /**
   * Plays a snappy hit-spark cross flare on physical or arrow impact.
   */
  playHitSpark(x, y, angle = 0) {
    // Pivot/core diamond inside 136x80 frame is at ~(44, 44)
    return this._spawnFx('hit-spark', x, y, 0.32, 0.55, 1.1, 16, angle);
  }

  /**
   * Plays a magical sparkle burst on successful word typing or ally help.
   */
  playCollectBurst(x, y) {
    // Pivot/core inside 112x108 frame is at ~(56, 64)
    return this._spawnFx('collect-burst', x, y, 0.5, 0.59, 1.0, 16);
  }

  /**
   * Plays a cartoon death poof with smoke and stars when an enemy is defeated.
   */
  playEnemyDeath(x, y) {
    // Pivot/core inside 112x92 frame is at ~(56, 56)
    return this._spawnFx('poof', x, y, 0.5, 0.61, 1.2, 14);
  }

  /**
   * Plays a dramatic critical hit starburst and shock ring when boss takes damage.
   */
  playBossHit(x, y) {
    // Pivot/star inside 216x136 frame is at ~(84, 80)
    return this._spawnFx('crit-hit', x, y, 0.39, 0.59, 1.2, 18);
  }

  /**
   * Plays a massive blue-violet plasma explosion when boss is defeated.
   */
  playBossDeath(x, y) {
    // Center inside 224x200 frame is at (112, 100)
    return this._spawnFx('plasma-explosion', x, y, 0.5, 0.5, 1.6, 18);
  }

  /**
   * Plays a combo banner celebration near the combo HUD.
   */
  playCombo(x = 650, y = 95) {
    // Center inside 208x100 frame is at (104, 50)
    return this._spawnFx('combo-counter', x, y, 0.5, 0.5, 0.85, 25);
  }

  /**
   * Destroys all active FX sprites.
   */
  destroyAll() {
    for (const fx of this.activeFx) {
      if (fx && fx.destroy) {
        fx.destroy();
      }
    }
    this.activeFx.clear();
  }
}
