import Phaser from 'phaser';
import animation from './actor-animations.json';

const RECOVERY_MS = 340;
export const HIT_POSE_MS = 150;
export const FALL_MS = 370;

export function releaseFrame(elapsed, windup, count) {
  const contact = animation.contact;
  if (elapsed < windup) return Math.floor(elapsed * contact / windup);
  const recovery = Math.min(1, (elapsed - windup) / RECOVERY_MS);
  return contact + Math.floor(recovery * (count - 1 - contact));
}

/** Uses the same ground anchor for every pose, including a planted attack and hit reaction. */
export class AnimatedActor extends Phaser.GameObjects.Sprite {
  static preload(scene, key) {
    const { width, height } = animation.actors[key];
    scene.load.spritesheet(key, `/assets/actor-animations/${key}.webp`, { frameWidth: width, frameHeight: height });
  }

  constructor(scene, x, y, key) {
    super(scene, x, y, key);
    this.motionData = animation.actors[key];
    this.distance = 0;
    this.setOrigin(0.5, this.motionData.originY).setDepth(3);
    this.idle();
  }

  showPose(clip, frame) {
    const [first] = this.motionData.clips[clip];
    const index = first + frame;
    if (this.frame.name !== index) this.setFrame(index);
  }

  idle() {
    this.motion = { clip: 'idle', elapsed: 0 };
    this.showPose('idle', 0);
  }

  moveAlong(x, y, direction = 1) {
    this.distance += Math.hypot(x - this.x, y - this.y) * direction;
    this.setPosition(x, y);
    const [, count] = this.motionData.clips.walk;
    const step = Math.floor(this.distance * count / this.motionData.stride);
    this.motion = { clip: 'walk' };
    this.showPose('walk', this.scene.reducedEffects ? 0 : ((step % count) + count) % count);
  }

  windUp(clip, windup, onRelease, onRecovery) {
    this.motion = { clip, elapsed: 0, windup, onRelease, onRecovery };
    this.showPose(clip, 0);
  }

  react() {
    this.motion = { clip: 'hit', elapsed: 0, duration: HIT_POSE_MS };
    this.showPose('hit', 0);
  }

  fall() {
    this.motion = { clip: 'fall', elapsed: 0, duration: FALL_MS };
    this.showPose('fall', 0);
  }

  arrowOrigin() {
    const [x, y] = this.motionData.release;
    return { x: this.x + x, y: this.y + y };
  }

  get recoveryRemaining() {
    const { clip, elapsed, windup } = this.motion;
    if (windup) return Math.max(0, windup + RECOVERY_MS - elapsed);
    return clip === 'hit' ? Math.max(0, HIT_POSE_MS - elapsed) : 0;
  }

  preUpdate(time, delta) {
    super.preUpdate(time, delta);
    const motion = this.motion;
    if (motion.clip === 'walk') return;
    motion.elapsed += delta;
    const [, count] = this.motionData.clips[motion.clip];
    if (motion.clip === 'idle') {
      if (!this.scene.reducedEffects) this.showPose('idle', Math.floor(motion.elapsed / 125) % count);
      return;
    }
    if (motion.windup) {
      if (motion.elapsed >= motion.windup && motion.onRelease) {
        motion.elapsed = motion.windup;
        this.showPose(motion.clip, animation.contact);
        const release = motion.onRelease;
        motion.onRelease = null;
        release();
        return;
      }
      this.showPose(motion.clip, releaseFrame(motion.elapsed, motion.windup, count));
      if (motion.elapsed >= motion.windup + RECOVERY_MS) {
        this.idle();
        motion.onRecovery?.();
      }
      return;
    }
    const progress = Math.min(1, motion.elapsed / motion.duration);
    this.showPose(motion.clip, Math.floor(progress * (count - 1)));
    if (motion.clip === 'hit' && progress === 1) this.idle();
  }
}
