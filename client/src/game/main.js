import Phaser from "phaser";
import { levelData } from './level-data.js';
import { BackgroundManager } from './BackgroundManager.js';
import { Enemy } from './Enemy.js';
import { AnimatedActor, FALL_MS } from './AnimatedActor.js';
import { Player, BOW_FIRST_FRAME, BOW_LAST_FRAME, BOW_FRAME_RATE } from './Player.js';
import { FxManager } from './FxManager.js'; 
import { ACTIVE_WPM_VERSION, TypingSpeed } from './TypingSpeed.js';
import { bossApproachMs, BOSS_HITS } from './bossPacing.js';
import { combatAudio } from './CombatAudio.js';
import { dawnShot, ENEMIES, HIT_DAMAGE, LIFE_HEALTH, nextHealth, roadAt, roads } from './roads.js';
import { foundry } from './foundry.js';

// Friendly ally words that give bonuses
const allyWords = {
  1: ["friend", "help", "aid", "boost", "gift"],
  2: ["ally", "support", "assist", "bonus", "power"],
  3: ["guardian", "protector", "blessing", "enhancement", "miracle"],
  4: ["champion", "salvation", "empowerment", "divine", "transcend"],
  5: ["ascendant", "omnipotent", "legendary", "ultimate", "infinity"]
};

// Ally character types
const allyTypes = {
  healer: {
    name: "Light Healer",
    sprite: "🧙‍♀️",
    color: "#00ff88",
    benefit: "extra_life",
    message: "+1 Life!"
  },
  sage: {
    name: "Wise Sage",
    sprite: "👴",
    color: "#ffaa00",
    benefit: "combo_multiplier",
    message: "+2x Combo!"
  },
  fairy: {
    name: "Magic Fairy",
    sprite: "🧚‍♀️",
    color: "#ff88aa",
    benefit: "time_slow",
    message: "Time Slowed!"
  },
  wizard: {
    name: "Grand Wizard",
    sprite: "🧙‍♂️",
    color: "#8888ff",
    benefit: "shield",
    message: "Shield Active!"
  }
};

class PlayScene extends Phaser.Scene {
  constructor({ practiceLevel = null, chapterLevel = null } = {}) {
    super({ key: "PlayScene" });
    this.practiceLevel = practiceLevel;
    this.chapterLevel = chapterLevel;
    this.road = roadAt(practiceLevel ?? chapterLevel ?? 1);
    this.reducedEffects = combatAudio.preferences.reducedEffects;
  }

  preload() {
    console.log('🤺 Preloading player assets...');
    // 1. Load the BASE (Walking/Idle/Slash/Cast) — 24-column LPC sheet
    this.load.spritesheet('player-sword', '/assets/player-sword.png', { 
        frameWidth: 64, frameHeight: 64 
    });

    // Load bow sprite sheet — 18-column LPC sheet
    this.load.spritesheet('player-bow', '/assets/bow-shooting.png', {
        frameWidth: 64,
        frameHeight: 64
    });

    this.load.json('wordlist', '/words.json');
    this.load.json('sentenceParts', '/sentence_parts.json');
    for (const road of roads) {
      AnimatedActor.preload(this, road.id);
      this.load.image(`relic-${road.level}`, road.relicIcon);
    }
    for (const { key } of Object.values(ENEMIES)) AnimatedActor.preload(this, key);
    BackgroundManager.preload(this);
    FxManager.preload(this);
  
    // Create magical particle texture
    this.add.graphics()
      .fillStyle(0xffffff)
      .fillRect(0, 0, 6, 6)
      .generateTexture('particle', 6, 6)
      .destroy();
  }

  create() {
    this.wordlist = this.cache.json.get('wordlist');
    this.sentenceParts = this.cache.json.get('sentenceParts');
    
    if (!this.wordlist || !this.sentenceParts) {
      console.error("🔥 FATAL ERROR: Word list or sentence parts JSON not found!");
      return; 
    }
    this.createArrowTexture();

    // --- PLAYER ANIMATIONS ---
    // player-sword.png: 24-column LPC spritesheet (64x64 frames)
    // Row 0-3: Spellcast (Up/Left/Down/Right), 7 frames each
    // Row 4-7: Thrust (Up/Left/Down/Right), 8 frames each
    // Row 8-11: Walk (Up/Left/Down/Right), 9 frames each
    // Row 12-15: Slash (Up/Left/Down/Right), 6 frames each

    // 2. SWORD SLASH UP (Row 12, frames 288-293) — actual wide sword swing
    this.anims.create({ key: 'slash-up', frames: this.anims.generateFrameNumbers('player-sword', { start: 288, end: 293 }), frameRate: 20, repeat: 0 });

    // 3. SPELLCAST UP (Row 0, frames 0-6) — kept for potential future use
    this.anims.create({ 
        key: 'cast-up', 
        frames: this.anims.generateFrameNumbers('player-sword', { start: 0, end: 6 }), 
        frameRate: 15, 
        repeat: 0 
    });

    this.anims.create({
        key: 'bow-shoot-up',
        frames: this.anims.generateFrameNumbers('player-bow', { start: BOW_FIRST_FRAME, end: BOW_LAST_FRAME }),
        frameRate: BOW_FRAME_RATE,
        repeat: 0
    });

    this.submissionId = Phaser.Utils.String.UUID();
    this.typingSpeed = new TypingSpeed();
    // --- GAME STATE ---
    this.gameState = {
      score: 0,
      level: this.road.level,
      lives: 3,
      health: LIFE_HEALTH,
      gameOver: false,
      spawnRate: this.road.spawnRate,
      wordsTyped: 0,
      correctWords: 0,
      alliesHelped: 0,
      livesLost: 0,
      totalCharactersTyped: 0,
      correctCharacters: 0,
      startTime: Date.now(),
      currentInput: "",
      bossActive: false,
      enemiesKilled: 0,
      enemiesPerBoss: this.road.kills,
      packs: 0,
      relicsCollected: 0,
      relicDropped: false,
      bossesDefeated: 0,
      comboMultiplier: 1,
      comboCount: 0,
      maxCombo: 0,
      shield: false,
      timeSlowActive: false,
      allySpawnChance: 0.15,
      healerSpawnedThisLevel: false,
      lastAllySpawnTime: 0,
      weaponStreak: 0
    };

    // --- MANAGERS ---
    this.backgroundManager = new BackgroundManager(this);
    this.backgroundManager.create();

    this.fxManager = new FxManager(this);
    this.fxManager.create();

    this.enemyGroup = this.add.group();
    this.allyGroup = this.add.group();
    this.projectileGroup = this.add.group(); // Group for missiles

    // --- PARTICLES ---
    this.hitParticles = this.add.particles(0, 0, 'particle', {
      speed: { min: 100, max: 200 },
      scale: { start: 1.2, end: 0 },
      lifespan: 400,
      tint: 0xc46b46,
      quantity: 8,
      emitting: false
    });

    // --- UI ---
    this.scoreText = this.add.text(20, 20, 'Score: 0', { fontSize: '24px', fontFamily: 'Courier New, monospace', fill: '#ff6b9d', stroke: '#000033', strokeThickness: 2 });
    this.levelText = this.add.text(20, 50, `Road: ${this.gameState.level}`, { fontSize: '24px', fontFamily: 'Courier New, monospace', fill: '#a8e6cf', stroke: '#000033', strokeThickness: 2 });
    this.livesText = this.add.text(20, 80, 'Lives: 3', { fontSize: '24px', fontFamily: 'Courier New, monospace', fill: '#ffd93d', stroke: '#000033', strokeThickness: 2 });
    this.wpmText = this.add.text(650, 20, 'WPM: 0', { fontSize: '24px', fontFamily: 'Courier New, monospace', fill: '#a29bfe', stroke: '#000033', strokeThickness: 2 });
    this.comboText = this.add.text(650, 50, 'Combo: x1', { fontSize: '20px', fontFamily: 'Courier New, monospace', fill: '#ffaa00', stroke: '#000033', strokeThickness: 2 });
    this.statusText = this.add.text(400, 50, '', { fontSize: '18px', fontFamily: 'Arial', fill: '#00ff88', stroke: '#000033', strokeThickness: 1 }).setOrigin(0.5);
    this.bossProgressText = this.add.text(400, 20, '', { fontSize: '18px', fontFamily: 'Arial', fill: '#fd79a8', stroke: '#000033', strokeThickness: 1 }).setOrigin(0.5);

    // --- PLAYER & GAME START ---
    const slashRadius = 250; 
    this.rangeCircle = this.add.graphics();
    const rangeColor = 0x82cddd;
    this.rangeCircle.lineStyle(2, rangeColor, 0.3);
    this.rangeCircle.fillStyle(rangeColor, 0.025);
    this.rangeCircle.fillCircle(400, 520, slashRadius); 
    this.rangeCircle.strokeCircle(400, 520, slashRadius);
    this.rangeCircle.setDepth(1); 

    this.player = new Player(this, 400, 650); 
    this.publishHealth();

    if (!this.practiceLevel) {
      this.startGame();
      this.updateBossProgress();
    }

    if (this.enemyTimer) {
      this.enemyTimer.paused = true;
    }
    
    this.player.playIntroSequence(() => {
      if (this.practiceLevel) {
        this.spawnBoss();
        return;
      }
      if (this.enemyTimer) {
        this.enemyTimer.paused = false; 
        this.enemyTimer.delay = this.gameState.spawnRate; 
      }
      this.showNotification("TYPE TO SURVIVE!", '#ff0000', 2000);
    });

  }

  getWordsForLevel(level) {
      if (level === foundry.level) return foundry.words;
      if (level >= 5) {
        return this.wordlist.expert;
      }
      if (level >= 4) {
        return this.wordlist.hard;
      }
      if (level >= 2) {
        return this.wordlist.medium;
      }
      return this.wordlist.easy;
    }

  generateBossSentence(level) {
    if (!this.bossPromptDeck?.length || this.promptDeckLevel !== level) {
      const mode = this.practiceLevel ? 'practice' : 'campaign';
      this.bossPromptDeck = Phaser.Utils.Array.Shuffle([...this.sentenceParts[mode][level - 1]]);
      this.promptDeckLevel = level;
    }
    return this.bossPromptDeck.pop();
  }
    

  startGame() {
    this.bossSpawnPending = false;
    // Start enemy spawning with magical timing
    this.enemyTimer = this.time.addEvent({
      delay: this.gameState.spawnRate,
      callback: this.spawnEnemy,
      callbackScope: this,
      loop: true
    });

    // Ally spawn timer (less frequent)
    this.allyTimer = this.time.addEvent({
      delay: 8000, // Every 8 seconds, check for ally spawn
      callback: this.trySpawnAlly,
      callbackScope: this,
      loop: true
    });
  }

  spawnEnemy() {
    if (this.gameState.gameOver || this.gameState.bossActive) return;

    // Check if it's time for a boss: wait until all active minions are dead before spawning boss
    if (this.gameState.enemiesKilled >= this.gameState.enemiesPerBoss) {
      if (this.enemyTimer) this.enemyTimer.paused = true;
      this.checkAndSpawnBoss();
      return;
    }

    const remaining = this.gameState.enemiesPerBoss - this.gameState.enemiesKilled - this.enemyGroup.getLength();
    if (remaining > 0) this.spawnEnemyPack(remaining);
  }

  checkAndSpawnBoss() {
    if (this.gameState.bossActive || this.gameState.gameOver || this.bossSpawnPending) return;
    if (this.gameState.enemiesKilled < this.gameState.enemiesPerBoss) return;

    const remainingMinions = this.enemyGroup.getChildren().filter(
      enemy => enemy.active && !enemy.getData('isBoss')
    );

    if (remainingMinions.length === 0) {
      if (this.enemyTimer) this.enemyTimer.paused = true;
      this.bossSpawnPending = true;
      this.time.delayedCall(600, () => {
        this.bossSpawnPending = false;
        if (!this.gameState.bossActive && !this.gameState.gameOver) {
          this.playShot('reveal', this.road.shots.reveal, () => this.spawnBoss());
        }
      });
    } else {
      this.updateBossProgress();
    }
  }

  trySpawnAlly() {
    if (this.gameState.gameOver || this.gameState.bossActive) return;

    // Cooldown: at least 10 seconds between ally spawns
    const now = this.time.now;
    if (now - this.gameState.lastAllySpawnTime < 10000) return;

    // Don't spawn if there's already an ally
    if (this.allyGroup.getLength() >= 1) return;

    // Check the random chance
    if (Math.random() <= this.gameState.allySpawnChance) {
      this.spawnAlly();
    }
  }

  spawnAlly() {
    const allyTypeNames = Object.keys(allyTypes).filter(name => name !== 'healer');
    const allyTypeName = Phaser.Utils.Array.GetRandom(allyTypeNames);
    const allyType = allyTypes[allyTypeName];

    // Update the last spawn time
    this.gameState.lastAllySpawnTime = this.time.now;
    // Get word for ally
    const currentWords = allyWords[Math.min(this.gameState.level, 5)] || allyWords[1];
    const word = Phaser.Utils.Array.GetRandom(currentWords);

    // Spawn from right side of screen
    const startX = 850;
    const startY = Phaser.Math.Between(150, 400);

    // Create ally with friendly appearance
    const ally = this.add.text(startX, startY, allyType.sprite, {
      fontSize: "36px"
    }).setOrigin(0.5);

    // Create word display above ally
    const allyWordText = this.add.text(startX, startY - 40, word, {
      fontSize: "18px",
      fontFamily: "Courier New, monospace",
      fill: allyType.color,
      backgroundColor: "#003300",
      padding: { x: 8, y: 4 },
      stroke: "#ffffff",
      strokeThickness: 1
    }).setOrigin(0.5);

    // Store ally data
    ally.setData('word', word);
    ally.setData('wordText', allyWordText);
    ally.setData('type', allyTypeName);
    ally.setData('benefit', allyType.benefit);
    ally.setData('message', allyType.message);
    ally.setData('matched', false);
    ally.setData('isAlly', true);

    this.allyGroup.add(ally);
  ally.once(Phaser.GameObjects.Events.DESTROY, () => allyWordText.destroy());

    // Animate ally movement (slower horizontal movement)
    const tween = this.tweens.add({
      targets: [ally, allyWordText],
      x: -50, // Move left across screen
      duration: 12000, // 12 seconds to cross
      ease: 'Linear',
      onComplete: () => {
        ally.destroy();
        allyWordText.destroy();
        this.syncWordsToBridge();
      }
    });

    ally.setData('tween', tween);
    allyWordText.setData('tween', tween);

    // Show ally notification
    this.showNotification("🧙‍♀️ Friendly ally appeared! 🧙‍♀️", allyType.color, 2000);
    this.syncWordsToBridge();
  }

spawnHealerAlly() {
  const allyType = allyTypes['healer'];
  const currentWords = allyWords[this.gameState.level] || allyWords[1];
  const word = Phaser.Utils.Array.GetRandom(currentWords);

  const startX = 850;
  const startY = Phaser.Math.Between(150, 400);

  const ally = this.add.text(startX, startY, allyType.sprite, { fontSize: "36px" }).setOrigin(0.5);
  const allyWordText = this.add.text(startX, startY - 40, word, {
    fontSize: "18px",
    fontFamily: "Courier New, monospace",
    fill: allyType.color,
    backgroundColor: "#003300",
    padding: { x: 8, y: 4 },
    stroke: "#ffffff",
    strokeThickness: 1
  }).setOrigin(0.5);

  ally.setData({
    word: word,
    wordText: allyWordText,
    type: 'healer',
    benefit: allyType.benefit,
    message: allyType.message,
    matched: false,
    isAlly: true
  });

  this.allyGroup.add(ally);
  ally.once(Phaser.GameObjects.Events.DESTROY, () => allyWordText.destroy());

  const tween = this.tweens.add({
    targets: [ally, allyWordText],
    x: -50,
    duration: 12000,
    ease: 'Linear',
    onComplete: () => {
      ally.destroy();
      allyWordText.destroy();
      this.syncWordsToBridge();
    }
  });

  ally.setData('tween', tween);
  this.showNotification("A healer comes to your aid!", allyType.color, 2000);
  this.syncWordsToBridge();
}

// client/src/game/main.js -> in PlayScene
  spawnEnemyPack(remaining) {
    const { packs, level } = this.gameState;
    const lanes = Phaser.Utils.Array.Shuffle([...levelData[level].paths]);
    const pairEvery = level >= 4 ? 2 : 3;
    const size = (packs + 1) % pairEvery === 0 ? (level >= 4 ? 3 : 2) : 1;
    const activeWords = [...this.enemyGroup.getChildren(), ...this.allyGroup.getChildren()]
      .filter(target => !target.getData('matched')).map(target => target.getData('word'));
    const candidates = this.getWordsForLevel(level)
      .filter(word => ![...activeWords, this.road.relic[1]].some(active => active.startsWith(word) || word.startsWith(active)));
    const word = Phaser.Utils.Array.GetRandom(candidates);
    if (!word) return;

    lanes.slice(0, Math.min(remaining, size)).forEach((path, index) => {
      const type = this.road.roster[(packs + index) % this.road.roster.length];
      this.spawnRegularEnemy(ENEMIES[type], word, path);
    });
    this.gameState.packs++;
    this.syncWordsToBridge();
  }

  spawnRegularEnemy(enemyType, word, path) {
    const enemy = new Enemy(this, path, enemyType, word);
    enemy.startFollow(() => {
      if (!enemy.active || enemy.getData('matched') || this.gameState.gameOver) return;
      if (enemyType.cadence) {
        const shoot = () => {
          if (!this.gameState.gameOver && !this.gameState.timeSlowActive && !enemy.getData('matched')) {
            this.enemyAttack(enemy, enemyType.attack);
          }
        };
        enemy.setData('shotTimer', this.time.addEvent({ delay: enemyType.cadence, callback: shoot, loop: true }));
        shoot();
      } else {
        this.enemyAttack(enemy, enemyType.attack, () => {
          enemy.destroy();
          this.syncWordsToBridge();
          this.checkAndSpawnBoss();
        });
      }
    });
  }

  playShot(id, shot, resume) {
    if (this.bridge?.onCinematic) this.bridge.onCinematic(id, shot, resume);
    else resume();
  }

  spawnBoss() {
    this.typingSpeed.endBurst();
    this.gameState.bossActive = true;
    const bossHp = this.road.phases?.length ?? BOSS_HITS[this.road.level - 1];
    const line = this.road.phases?.[0].sentence ?? this.generateBossSentence(this.road.level);
    const boss = new AnimatedActor(this, 400, 218, this.road.id);
    this.add.existing(boss);
    const wordText = this.add.text(400, 102, line, {
      fontSize: '18px', fontFamily: 'Courier New, monospace', color: '#ddf3ff',
      backgroundColor: '#151d26', padding: { x: 12, y: 8 }, align: 'center', wordWrap: { width: 420 }
    }).setOrigin(0.5).setDepth(12);
    boss.setData({ word: line, wordText, hp: bossHp, maxHp: bossHp, points: 100, matched: false, isBoss: true });
    this.enemyGroup.add(boss);
    this.bossTypedCount = 0;
    this.syncBoss(boss);
    this.syncWordsToBridge();
    this.updateBossProgress();
    this.showNotification(this.road.boss, '#a5e8ff', 2000);
    combatAudio.cue('bossEnter');
    if (!this.practiceLevel) this.bridge?.onStoryUpdate?.(this.road.shots.reveal.line);
    this.approachBoss(boss, wordText);
  }

  bossPhase(boss) {
    const index = boss.getData('maxHp') - boss.getData('hp');
    if (this.road.phases) return this.road.phases[index];
    const [attack, weapon] = this.road.threats[index % this.road.threats.length];
    return { attack, weapon };
  }

  syncBoss(boss) {
    const phase = this.bossPhase(boss);
    this.bridge?.onBossUpdate?.({
      active: true, name: this.road.boss, attack: phase.attack,
      sentence: boss.getData('word'), typedCount: this.bossTypedCount,
      hp: boss.getData('hp'), maxHp: boss.getData('maxHp'), charging: boss.getData('charging')
    });
  }

  approachBoss(boss, wordText) {
    if (this.practiceLevel) return;
    const phase = this.bossPhase(boss);
    const ranged = ['bow', 'storm', 'rune'].includes(phase.weapon);
    const attackY = ranged ? 325 : 435;
    const position = { y: boss.y };
    const tween = this.tweens.add({
      targets: position,
      y: attackY,
      duration: phase.approach ?? bossApproachMs(this.road.level, boss.getData('word')),
      ease: 'Linear',
      onUpdate: () => {
        boss.moveAlong(400, position.y);
        wordText.setY(position.y - 116);
      },
      onComplete: () => {
        if (!boss.getData('matched') && !this.gameState.gameOver) {
          this.bossAttack(boss, phase, () => {
            if (!this.gameState.gameOver && boss.active) this.retreatBoss(boss, wordText, false);
          });
        }
      }
    });
    if (this.gameState.timeSlowActive) tween.setTimeScale(0.5);
    boss.setData('tween', tween);
  }

  enemyAttack(enemy, attackType, onComplete, damage = HIT_DAMAGE[attackType]) {
    const isBow = attackType === 'bow';
    const isBoss = enemy.getData('isBoss');
    const targetX = this.player.x;
    const targetY = this.player.y - 10;
    const canStrike = () => enemy.active && !enemy.getData('matched') && !this.gameState.gameOver;
    let landed = false;
    let recovered = false;
    const finish = () => {
      if (landed && recovered && enemy.active) onComplete?.();
    };
    const hit = () => {
      if (!canStrike()) return;
      const angle = Phaser.Math.Angle.Between(enemy.x, enemy.y, targetX, targetY);
      if (attackType === 'slash') this.fxManager.playSwordSlash(targetX, targetY, enemy.x, enemy.y)?.setTint(0xff956f);
      if (attackType === 'hex') this.fxManager.playElement('mana-burst', targetX, targetY, { scale: 0.55 });
      this.playImpactSpark(targetX, targetY, angle, isBow, this.gameState.shield ? 0xffe18a : 0xff8266);
      this.takeEnemyHit(targetX, targetY, damage);
      if (enemy.active && !isBoss && !isBow && onComplete) {
        enemy.setData('matched', true);
        enemy.hideLabels();
        this.syncWordsToBridge();
      }
      landed = true;
      if (isBoss) onComplete?.();
      else finish();
    };
    const windup = isBow ? 360 : 500;
    enemy.windUp('attack', windup, () => {
      if (!canStrike()) return;
      if (isBow) {
        const origin = enemy.arrowOrigin();
        this.fireArrow(origin.x, origin.y, targetX, targetY, hit, 0xffac74);
      } else hit();
    }, isBoss ? undefined : () => {
      recovered = true;
      finish();
    });
  }

  publishHealth() {
    const { lives, health, shield, relicsCollected } = this.gameState;
    this.livesText.setText(`Lives: ${lives}`);
    this.bridge?.onHealthUpdate?.({ lives, health, shield, relics: relicsCollected });
  }

  takeEnemyHit(x, y, damage) {
    if (this.gameState.shield) {
      this.gameState.shield = false;
      this.publishHealth();
      this.updateStatusDisplay();
      this.showNotification('Shield absorbed the attack!', '#ffaa00', 1500);
      return;
    }
    if (!this.reducedEffects) {
      this.hitParticles.explode(8, x, y);
      this.player.setTintFill(0xff9b80);
      this.time.delayedCall(100, () => this.player.clearTint());
    }
    combatAudio.cue('damage');
    const { health, lives } = this.gameState;
    const next = nextHealth(health, lives, damage);
    this.gameState.health = next.health;
    this.resetWeaponStreak();
    if (next.lives < lives) this.loseLife();
    else this.publishHealth();
  }

  bossAttack(boss, phase, onComplete) {
    boss.setData('charging', true);
    this.syncBoss(boss);
    combatAudio.cue('foundryWarning');
    if (phase.weapon === 'bow') {
      this.enemyAttack(boss, 'bow', onComplete, HIT_DAMAGE.boss);
      return;
    }
    const { x, y } = this.player;
    const attacks = {
      frost: ['ice-spikes', 460, -65], storm: ['lightning-strike', 780, 0],
      earth: ['earth-spike', 560, 0], fire: ['fire-ring', 520, 0],
      rune: ['mana-burst', 420, 0], fusion: ['thunderclap', 480, 0]
    };
    const [effect, windup, offset] = attacks[phase.weapon];
    this.showNotification(phase.attack, '#a5e8ff', windup + 500);
    boss.setData('threatFx', [this.fxManager.playElement(effect, x + offset, y + 12, { scale: 1.1 })]);
    const clip = ['storm', 'rune', 'fusion'].includes(phase.weapon) ? 'cast' : 'attack';
    boss.windUp(clip, windup, () => {
      if (!boss.active || boss.getData('matched') || this.gameState.gameOver) return;
      boss.setData('threatFx', []);
      combatAudio.cue(phase.weapon === 'frost' ? 'frost' : 'storm');
      this.takeEnemyHit(x, y, HIT_DAMAGE.boss);
      onComplete();
    });
  }

  retreatBoss(boss, wordText, generateNewWord = true) {
    this.typingSpeed.endBurst();
    boss.setData({ matched: true, charging: false });
    this.bridge?.onBossUpdate?.({ active: true, name: this.road.boss, sentence: '', typedCount: 0, retreating: true });
    const position = { y: boss.y };
    this.tweens.add({
      targets: position,
      y: 218,
      delay: boss.recoveryRemaining,
      duration: 850,
      ease: 'Quad.easeOut',
      onUpdate: () => {
        boss.moveAlong(400, position.y, -1);
        wordText.setY(position.y - 116);
      },
      onComplete: () => {
        if (this.gameState.gameOver || !boss.active) return;
        if (generateNewWord) {
          const newLine = this.bossPhase(boss).sentence ?? this.generateBossSentence(this.road.level);
          boss.setData('word', newLine);
          wordText.setText(newLine);
        }
        this.bossTypedCount = 0;
        wordText.setAlpha(1);
        boss.setData('matched', false);
        boss.idle();
        this.syncBoss(boss);
        this.approachBoss(boss, wordText);
      }
    });
  }

  typeWord(spellText) {
    if (!spellText || this.gameState.gameOver || this.gameState.bossActive) return false;
    const word = spellText.trim().toLowerCase();
    const matches = target => target.active && !target.getData('matched') && target.getData('word').toLowerCase() === word;
    const allies = this.allyGroup.getChildren().filter(matches);
    const enemies = this.enemyGroup.getChildren().filter(enemy => !enemy.getData('isBoss') && matches(enemy));
    if (!allies.length && !enemies.length) return false;

    for (const ally of allies) {
      if (ally.getData('isRelic')) this.collectRelic(ally);
      else this.helpAlly(ally);
    }

    const previousMultiplier = this.gameState.comboMultiplier;
    let move;
    for (const enemy of enemies) {
      const streak = ++this.gameState.weaponStreak;
      const milestone = (streak - 1) % 9 + 1;
      const weapon = this.road.weapons.find(item => item.combo === milestone);
      move = weapon?.name ?? move;
      this.gameState.comboCount++;
      this.gameState.comboMultiplier = Math.min(5, Math.max(this.gameState.comboMultiplier, Math.floor(this.gameState.comboCount / 3) + 1));
      enemy.setData('scoreMultiplier', this.gameState.comboMultiplier);
      this.damageEnemy(enemy, enemy.getData('hp'), weapon?.id);
    }

    if (enemies.length) {
      const { comboCount, comboMultiplier } = this.gameState;
      this.gameState.maxCombo = Math.max(this.gameState.maxCombo, comboCount);
      if (comboMultiplier === 5 && comboMultiplier > previousMultiplier) {
        this.fxManager.playCombo(650, 95);
        combatAudio.cue('combo');
      }
      this.bridge?.onWeaponUpdate?.({ streak: this.gameState.weaponStreak, move });
      this.updateComboDisplay();
      if (enemies.length > 1) this.showNotification(`${enemies.length} linked enemies`, '#a5e8ff');
    }

    this.gameState.wordsTyped++;
    this.gameState.correctWords++;
    this.typingSpeed.endBurst();
    this.syncWordsToBridge();
    return true;
  }

  dropRelic() {
    const [name, word, reward, effect] = this.road.relic;
    const relic = this.add.image(560, 330, `relic-${this.road.level}`).setDepth(8);
    const wordText = this.add.text(560, 362, word, {
      fontFamily: 'Courier New, monospace', fontSize: '18px', backgroundColor: '#15231e',
      color: '#d9ff9e', padding: { x: 6, y: 3 }
    }).setOrigin(0.5).setDepth(8);
    relic.setData({ word, name, reward, effect, wordText, isRelic: true, matched: false });
    this.allyGroup.add(relic);
    relic.once(Phaser.GameObjects.Events.DESTROY, () => wordText.destroy());
    this.gameState.relicDropped = true;
    this.time.delayedCall(13500, () => {
      if (!relic.active) return;
      relic.destroy();
      this.syncWordsToBridge();
    });
  }

  collectRelic(relic) {
    const { x, y } = relic;
    const reward = relic.getData('reward');
    if (reward === 'health') this.gameState.health = Math.min(LIFE_HEALTH, this.gameState.health + 3);
    if (reward === 'shield') this.gameState.shield = true;
    if (reward === 'slow') this.activateTimeSlow(5000);
    if (reward === 'score') this.updateScore(100);
    this.gameState.relicsCollected++;
    this.publishHealth();
    this.showNotification(relic.getData('name'), '#d9ff9e');
    this.fxManager.playCollectBurst(x, y);
    combatAudio.cue('ally');
    relic.destroy();
  }

  typeBossChar(char) {
    if (!this.gameState.bossActive || this.gameState.gameOver) return false;
    const boss = this.enemyGroup.getChildren().find(e => e.active && e.getData('isBoss'));
    if (!boss || boss.getData('matched')) return false;

    const sentence = boss.getData('word') || '';
    if (this.bossTypedCount === undefined) this.bossTypedCount = 0;
    const expectedChar = sentence[this.bossTypedCount];

    // Case-insensitive character match so player doesn't fail on capital letters
    const correct = char.toLowerCase() === (expectedChar || '').toLowerCase();
    this.recordTypingSpeed(correct ? 1 : 0);
    if (correct) {
      this.bossTypedCount++;
      this.gameState.totalCharactersTyped++;
      this.gameState.correctCharacters++;

      this.updateBossWordDisplay(boss, this.bossTypedCount);

      this.syncBoss(boss);

      // Whole sentence typed!
      if (this.bossTypedCount >= sentence.length) {
        this.typingSpeed.endBurst();
        this.bossTypedCount = 0;
        this.gameState.wordsTyped += sentence.trim().split(/\s+/).length;
        this.damageEnemy(boss, 1, this.road.phases ? this.bossPhase(boss).weapon : this.road.weapons[(boss.getData('maxHp') - boss.getData('hp')) % 3].id);
      }
      return true;
    } else {
      this.gameState.totalCharactersTyped++;
        this.resetWeaponStreak();
      return false;
    }
  }

  backspaceBossChar() {
    if (!this.gameState.bossActive || this.bossTypedCount <= 0) return;
    this.bossTypedCount--;
    const boss = this.enemyGroup.getChildren().find(e => e.active && e.getData('isBoss'));
    if (boss) {
      this.updateBossWordDisplay(boss, this.bossTypedCount);
      this.syncBoss(boss);
    }
  }

  updateBossWordDisplay(boss, typedCount) {
    const wordText = boss.getData('wordText');
    if (!wordText || !wordText.active) return;
    const sentence = boss.getData('word') || '';
    const typed = sentence.slice(0, typedCount);
    const remaining = sentence.slice(typedCount);
    wordText.setText(`[${typed}] ${remaining}`);
  }

  syncWordsToBridge() {
    if (!this.bridge || !this.bridge.onWordsUpdate) return;
    if (this.gameState.gameOver) {
      this.bridge.onWordsUpdate([]);
      return;
    }

    const words = [];
    this.enemyGroup.getChildren().forEach((enemy) => {
      if (enemy.active && !enemy.getData('matched') && !enemy.getData('isBoss')) {
        words.push({
          id: enemy.name || (enemy.name = Phaser.Utils.String.UUID()),
          word: enemy.getData('word'),
          type: enemy.getData('type'),
          attack: enemy.enemyType.attack,
          color: enemy.getData('color') || '#ffaa44',
          progress: enemy.getData('pathProgress') || 0
        });
      }
    });

    this.allyGroup.getChildren().forEach((ally) => {
      if (ally.active && !ally.getData('matched')) {
        words.push({
          id: ally.name || (ally.name = Phaser.Utils.String.UUID()),
          word: ally.getData('word'),
          type: ally.getData('type'),
          color: '#00ff88',
          progress: 0.5,
          isAlly: true,
          relic: ally.getData('isRelic') ? { name: ally.getData('name'), effect: ally.getData('effect'), icon: this.road.relicIcon } : null
        });
      }
    });

    words.sort((a, b) => b.progress - a.progress);
    this.bridge.onWordsUpdate(words);
  }

  helpAlly(ally) {
    this.gameState.alliesHelped++;
    ally.setData('matched', true);

    // Stop movement
    const tween = ally.getData('tween');
    if (tween) {
      tween.stop();
    }

    const benefit = ally.getData('benefit');
    const message = ally.getData('message');

    // Apply ally benefit
    switch (benefit) {
      case 'extra_life':
        this.gameState.lives = Math.min(5, this.gameState.lives + 1);
        this.gameState.health = LIFE_HEALTH;
        break;

      case 'combo_multiplier': {
        const prevMult = this.gameState.comboMultiplier;
        this.gameState.comboMultiplier = Math.min(5, this.gameState.comboMultiplier + 2);
        if (this.gameState.comboMultiplier === 5 && this.gameState.comboMultiplier > prevMult) {
          this.fxManager.playCombo(650, 95);
        }
        break;

      }
      case 'time_slow':
        this.activateTimeSlow();
        break;

      case 'shield':
        this.gameState.shield = true;
        break;
    }

    // Show benefit message
    this.showNotification(message, '#00ff88', 2000);
    this.fxManager.playCollectBurst(ally.x, ally.y);
    combatAudio.cue('ally');

    // Destroy ally with magical effect
    const wordText = ally.getData('wordText');

    this.tweens.add({
      targets: [ally, wordText],
      alpha: 0,
      scale: 1.3,
      y: ally.y - 50,
      duration: 800,
      ease: 'Back.easeOut',
      onComplete: () => {
        ally.destroy();
        wordText.destroy();
      }
    });

    this.updateStatusDisplay();
    this.publishHealth();
  }

  activateTimeSlow(duration = 8000) {
    if (this.gameState.timeSlowActive) return;

    this.gameState.timeSlowActive = true;

    // Native Phaser timeScale: scales path tween & footfall animation without breaking callbacks
    this.enemyGroup.getChildren().forEach((enemy) => {
      const tween = enemy.getData('tween');
      if (tween && tween.isPlaying()) {
        tween.setTimeScale(0.5);
      }
      if (enemy.anims) {
        enemy.anims.timeScale = 0.5;
      }
    });

    // Auto-disable after 8 seconds and restore normal speed
    this.time.delayedCall(duration, () => {
      this.gameState.timeSlowActive = false;
      this.enemyGroup.getChildren().forEach((enemy) => {
        const tween = enemy.getData('tween');
        if (tween && tween.isPlaying()) {
          tween.setTimeScale(1.0);
        }
        if (enemy.anims) {
          enemy.anims.timeScale = 1;
        }
      });
      this.updateStatusDisplay();
    });
  }

  updateComboDisplay() {
    this.comboText.setText(`Combo: x${this.gameState.comboMultiplier}`);

    // Add combo visual effect
    if (this.gameState.comboMultiplier > 1) {
      this.tweens.add({
        targets: this.comboText,
        scaleX: 1.2,
        scaleY: 1.2,
        duration: 150,
        yoyo: true,
        ease: 'Back.easeOut'
      });
    }
  }

  updateStatusDisplay() {
    let statusText = "";

    if (this.gameState.shield) {
      statusText += "🛡️ Shield Active ";
    }

    if (this.gameState.timeSlowActive) {
      statusText += "⏰ Time Slowed ";
    }

    this.statusText.setText(statusText);
  }

  handleEnemyDefeat(enemy) {
    if (!enemy || !enemy.active) return;
    const isBoss = enemy.getData('isBoss');
    const wordText = enemy.getData('wordText');
    
    const points = enemy.getData('points') * (enemy.getData('scoreMultiplier') ?? this.gameState.comboMultiplier);
    this.updateScore(points);

    if (isBoss) {
      this.gameState.bossesDefeated++;
      this.gameState.bossActive = false;
      this.bossTypedCount = 0;
      this.bossSpawnPending = false;
      this.bridge?.onBossUpdate?.({ active: false, sentence: '', typedCount: 0 });
      this.gameState.enemiesKilled = 0;
      if (this.road.phases) this.fxManager.playElement('ice-shatter', enemy.x, enemy.y + 44, { scale: 1.7 });
      else this.fxManager.playBossDeath(enemy.x, enemy.y);
      combatAudio.cue('bossDown');
      this.showNotification("🎉 BOSS DEFEATED! 🎉", '#ffaa00', 1500);
      
      // Level up after boss defeat
      if (this.practiceLevel) {
        this.time.delayedCall(900, () => this.gameOver(true));
      } else if (!this.chapterLevel && this.road.level < roads.length) {
        const nextLevel = this.road.level + 1;
        this.time.delayedCall(1200, () => {
          if (nextLevel === foundry.level) {
            this.playShot('dawn', { ...dawnShot, action: 'Continue to the Foundry' }, () => this.levelUp(nextLevel));
          } else {
            this.levelUp(nextLevel);
          }
        });
      } else {
        const ending = this.road.shots.dawn ?? (this.road.level === 5 ? dawnShot : {
          ...this.road.shots.arrival, title: 'Chapter complete',
          line: `${this.road.boss} has fallen. The road lies open.`, action: 'Finish chapter'
        });
        this.time.delayedCall(1350, () => this.playShot('dawn', ending, () => this.gameOver(true)));
      }
    } else {
      this.gameState.enemiesDefeated = (this.gameState.enemiesDefeated || 0) + 1;
      this.gameState.enemiesKilled++;
      this.fxManager.playEnemyDeath(enemy.x, enemy.y);
      if (!this.gameState.relicDropped && this.gameState.enemiesKilled >= 3) this.dropRelic();
    }

    if (this.gameState.comboMultiplier > 1) {
      this.showNotification(`${points} pts (x${this.gameState.comboMultiplier} combo!)`, '#ffaa00', 1000);
    }

    this.enemyGroup.remove(enemy);
    enemy.hideLabels?.();
    if (isBoss) wordText.destroy();
    enemy.fall();
    this.tweens.add({
      targets: enemy,
      delay: FALL_MS * 0.45,
      alpha: 0,
      duration: FALL_MS * 0.55,
      onComplete: () => enemy.destroy()
    });
    this.updateBossProgress();
    this.syncWordsToBridge();
    this.checkAndSpawnBoss();
  }

  damageEnemy(enemy, damage, weapon) {
    enemy.setData('matched', true);
    enemy.getData('tween')?.stop();
    enemy.getData('threatFx')?.forEach(fx => fx && fx.destroy());
    enemy.idle();
    if (weapon) {
      this.attackWithWeapon(enemy, damage, weapon);
      return;
    }
    this.player.attack(enemy.x, enemy.y, attackType => {
      if (!enemy.active || this.gameState.gameOver) return;
      const hit = () => {
        if (enemy.active && !this.gameState.gameOver) this.applyAttackImpact(enemy, damage, attackType);
      };
      if (attackType === 'bow') this.fireArrow(this.player.x + 9, this.player.y - 37, enemy.x, enemy.y - 8, hit);
      else hit();
    });
  }

  attackWithWeapon(enemy, damage, weapon) {
    const { x, y } = enemy;
    const isBoss = enemy.getData('isBoss');
    const impactY = Math.max(126, y);
    const groundY = impactY + (isBoss ? 48 : 14);
    const hasFrost = weapon === 'frost' || weapon === 'fusion';
    const hasStorm = weapon === 'storm' || weapon === 'fusion' || weapon === 'bolt';
    const amber = 0xffcf76;
    const impact = () => {
      if (!enemy.active || this.gameState.gameOver) return;
      if (hasFrost) {
        combatAudio.cue('frost');
        this.fxManager.playElement('snowflake-burst', x, impactY, { scale: 0.72 });
        if (!isBoss) this.activateTimeSlow(3000);
      }
      if (hasStorm) {
        combatAudio.cue('storm');
        this.fxManager.playElement(weapon === 'fusion' ? 'thunderclap' : 'zap-hit', x, weapon === 'fusion' ? groundY : impactY);
        if (!isBoss) this.gameState.shield = true;
      }
      if (weapon === 'fire' && !isBoss) this.updateScore(30);
      if (weapon === 'rune' && !isBoss) this.gameState.health = Math.min(LIFE_HEALTH, this.gameState.health + 2);
      if (weapon === 'earth' && !isBoss) this.activateTimeSlow(3000);
      this.publishHealth();
      this.applyAttackImpact(enemy, damage, weapon, impactY);
    };

    if (hasFrost) {
      this.player.perform(weapon === 'fusion' ? 'cast' : 'slash', impact, {
        contactMs: 430,
        onStart: () => this.fxManager.playElement('frost-nova', x, groundY, {
          scale: weapon === 'fusion' ? 1.35 : 1, depth: 8
        })
      });
    } else if (weapon === 'storm') {
      this.player.perform('bow', () => {
        if (!enemy.active || this.gameState.gameOver) return;
        this.fireArrow(this.player.x + 9, this.player.y - 37, x, impactY - 8, impact, amber);
      });
    } else {
      const effects = { fire: ['fire-ring', 460], rune: ['mana-burst', 340], earth: ['quake', 430], bolt: ['lightning-strike', 780] };
      const [effect, delay] = effects[weapon];
      this.player.perform('cast', impact, {
        contactMs: delay,
        onStart: () => {
          this.fxManager.playElement(effect, x, groundY);
          if (weapon === 'bolt') this.fxManager.playElement('chain-lightning', x - 46, impactY);
        }
      });
    }
  }

  applyAttackImpact(enemy, damage, attackType, impactY = enemy.y) {
    const newHp = enemy.getData('hp') - damage;
    enemy.setData('hp', newHp);
    combatAudio.cue(enemy.getData('isBoss') ? 'bossHit' : 'hit');
    if (attackType === 'slash' || attackType === 'frost') {
      combatAudio.cue('slash');
      const slash = this.fxManager.playSwordSlash(enemy.x, impactY);
      if (attackType === 'frost') slash?.setTint(0x8bdbff);
    }
    const impactAngle = Phaser.Math.Angle.Between(this.player.x, this.player.y, enemy.x, impactY);
    this.playImpactSpark(enemy.x, impactY - 8, impactAngle, attackType === 'bow' || attackType === 'storm');

    if (newHp <= 0) {
      this.handleEnemyDefeat(enemy);
    } else if (enemy.getData('isBoss')) {
      enemy.react();
      if (!combatAudio.preferences.reducedEffects) {
        enemy.setTintFill(0xffdc98);
        this.time.delayedCall(65, () => { if (enemy.active) enemy.clearTint(); });
      }
      this.showNotification('Boss HP ' + newHp + '/' + enemy.getData('maxHp'), '#ff0088', 1000);
      const wordText = enemy.getData('wordText');
      wordText.setAlpha(0);
      if (!this.practiceLevel && this.road.shots.fracture && newHp === enemy.getData('maxHp') - 1) {
        this.time.delayedCall(550, () => {
          if (!this.gameState.gameOver) this.playShot('fracture', this.road.shots.fracture, () => this.retreatBoss(enemy, wordText));
        });
      } else {
        this.retreatBoss(enemy, wordText);
      }
    }
    this.updateBossProgress();
  }

  createArrowTexture() {
    if (this.textures.exists('flight-arrow')) return;
    const sheet = this.textures.get('player-bow').getSourceImage();
    const texture = this.textures.createCanvas('flight-arrow', 24, 4);
    const { context } = texture;
    // The right-facing arrow in frame 348 overlaps the bow above and below its shaft.
    const x = 6 * 64 + 39;
    const y = 19 * 64 + 28;
    context.drawImage(sheet, x, y + 1, 24, 2, 0, 1, 24, 2);
    context.drawImage(sheet, x + 19, y, 5, 1, 19, 0, 5, 1);
    context.drawImage(sheet, x + 19, y + 3, 5, 1, 19, 3, 5, 1);
    texture.refresh();
  }

  fireArrow(fromX, fromY, toX, toY, onImpact, tint) {
    const angle = Phaser.Math.Angle.Between(fromX, fromY, toX, toY);
    combatAudio.cue('arrow');
    const release = this.fxManager.playHitSpark(fromX, fromY, angle);
    if (release) release.setScale(release.scaleX * 0.36).setAlpha(release.alpha * 0.65);
    const duration = Phaser.Math.Distance.Between(fromX, fromY, toX, toY) * 1.05;
    const arrow = this.add.image(fromX, fromY, 'flight-arrow')
      .setOrigin(0.9, 0.5)
      .setScale(1.75)
      .setDepth(17)
      .setRotation(angle);
    if (tint !== undefined) arrow.setTint(tint);

    this.projectileGroup.add(arrow);
    this.tweens.add({
      targets: arrow,
      x: toX,
      y: toY,
      duration,
      onComplete: () => {
        arrow.destroy();
        onImpact();
      }
    });
  }

  playImpactSpark(x, y, angle, isBow, tint) {
    const spark = this.fxManager.playHitSpark(x, y, angle);
    if (tint) spark?.setTint(tint);
    if (isBow && spark) spark.setScale(spark.scaleX * 0.85, spark.scaleY * 0.65);
  }

  updateScore(points) {
    this.gameState.score += points;
    this.scoreText.setText(`Score: ${this.gameState.score}`);
    
    // Note: Level progression is now handled by defeating bosses in handleEnemyDefeat
  }

  recordTypingSpeed(correctCharacters) {
    this.typingSpeed.record(correctCharacters);
    this.wpmText.setText(`WPM: ${this.typingSpeed.wpm}`);
  }

  updateBossProgress() {
    const remaining = this.gameState.enemiesPerBoss - this.gameState.enemiesKilled;
    if (this.gameState.bossActive) {
      this.bossProgressText.setText("🔥 BOSS BATTLE 🔥");
    } else if (remaining > 0) {
      this.bossProgressText.setText(`⚔️ ${remaining} enemies until boss appears`);
    } else {
      const activeMinions = this.enemyGroup.getChildren().filter(
        e => e.active && !e.getData('matched') && !e.getData('isBoss')
      ).length;
      if (activeMinions > 0) {
        this.bossProgressText.setText(`⚔️ Clear ${activeMinions} remaining minion${activeMinions > 1 ? 's' : ''} for Boss!`);
      } else {
        this.bossProgressText.setText("🔥 BOSS APPROACHING... 🔥");
      }
    }
  }

  levelUp(newLevel) {
    this.road = roadAt(newLevel);
    this.gameState.level = newLevel;
    this.gameState.enemiesPerBoss = this.road.kills;
    this.gameState.packs = 0;
    this.gameState.relicDropped = false;
    this.levelText.setText(`Road: ${this.gameState.level}`);
    this.resetWeaponStreak();
    this.bridge?.onRoadUpdate?.(this.road);

    this.gameState.spawnRate = this.road.spawnRate;

    // Increase ally spawn chance slightly each level
    this.gameState.allySpawnChance = Math.min(0.25, 0.15 + (this.gameState.level * 0.02));

    // Pause enemy spawning during transition
    if (this.enemyTimer) this.enemyTimer.paused = true;
    if (this.allyTimer) this.allyTimer.paused = true;

    // Stop active tweens before clearing to prevent them from completing and dealing damage
    this.enemyGroup.getChildren().forEach(enemy => {
      const tween = enemy.getData('tween');
      if (tween) tween.stop();
      enemy.setData('matched', true);
    });

    // Clear remaining enemies on screen
    this.enemyGroup.clear(true, true);
    this.allyGroup.clear(true, true);
    this.bridge?.onWordsUpdate?.([]);
    this.bridge?.onBossUpdate?.({ active: false, sentence: '', typedCount: 0 });

    // Hide range circle during transition
    if (this.rangeCircle) this.rangeCircle.setVisible(false);

    this.bridge?.onStoryUpdate?.(this.road.arrival);
    this.playShot('arrival', this.road.shots.arrival, () => this.player.playLevelTransition(
      // onExitComplete: player is off-screen, swap the background
      () => {
        this.backgroundManager.updateBackground(newLevel);
      },
      // onEntryComplete: player is back in position, resume gameplay
      () => {
        // Redraw range circle at player position
        if (this.rangeCircle) {
          this.rangeCircle.setVisible(true);
        }

        // Update spawn timer and resume
        if (this.enemyTimer) {
          this.enemyTimer.delay = this.gameState.spawnRate;
          this.enemyTimer.paused = false;
        }
        if (this.allyTimer) this.allyTimer.paused = false;

        this.gameState.healerSpawnedThisLevel = false;
        this.gameState.enemiesKilled = 0;
        this.updateBossProgress();

        this.showNotification("TYPE TO SURVIVE!", '#ff0000', 2000);
      }
    ));
  }

  loseLife() {
    this.gameState.lives--;
    this.gameState.livesLost++;
    this.publishHealth();

    // Spawn a healer if one hasn't been spawned this level
    if (this.gameState.lives > 0 && !this.gameState.healerSpawnedThisLevel) {
      this.spawnHealerAlly();
      this.gameState.healerSpawnedThisLevel = true;
    }

    if (this.gameState.lives <= 0) {
      this.gameOver();
    } else {
      if (!combatAudio.preferences.reducedEffects) this.cameras.main.shake(280, 0.018);
      this.showNotification('💀 Life Lost! 💀', '#ff4444', 1000);
    }
  }

  resetWeaponStreak() {
    if (!this.gameState.weaponStreak && this.gameState.comboMultiplier === 1) return;
    this.gameState.weaponStreak = 0;
    this.gameState.comboCount = 0;
    this.gameState.comboMultiplier = 1;
    this.bridge?.onWeaponUpdate?.({ streak: 0 });
    this.updateComboDisplay();
  }

  gameOver(isVictory = false) {
    if (this.gameState.gameOver) return;
    this.gameState.gameOver = true;
    combatAudio.cue(isVictory ? 'victory' : 'defeat');

    // Stop spawning
    if (this.enemyTimer) {
      this.enemyTimer.remove();
    }
    if (this.allyTimer) {
      this.allyTimer.remove();
    }

    // Clear remaining enemies and allies
    for (const enemy of this.enemyGroup.getChildren()) {
      if (enemy.getData('isBoss')) enemy.getData('wordText')?.destroy();
    }
    this.enemyGroup.clear(true, true);
    this.allyGroup.clear(true, true);
    this.projectileGroup.clear(true, true);
    this.bridge?.onWordsUpdate?.([]);
    this.bridge?.onBossUpdate?.({ active: false, sentence: '', typedCount: 0 });

    // Hide player, range circle UI so they don't show through the overlay
    if (this.player) this.player.setVisible(false);
    if (this.rangeCircle) this.rangeCircle.setVisible(false);

    // Trigger game session save if callback exists
    const result = this.getGameSessionData();
    this.onGameComplete?.(result, isVictory);
  }

  getGameSessionData() {
    const timeElapsed = (Date.now() - this.gameState.startTime) / 1000;
    const charAccuracy = this.gameState.totalCharactersTyped > 0 ?
      Math.round((this.gameState.correctCharacters / this.gameState.totalCharactersTyped) * 100) : 0;

    return {
      submissionId: this.submissionId || (this.submissionId = Phaser.Utils.String.UUID()),
      score: this.gameState.score,
      levelReached: this.gameState.level,
      wpm: this.typingSpeed.wpm,
      wpmVersion: ACTIVE_WPM_VERSION,
      accuracy: Math.max(0, charAccuracy),
      wordsTyped: this.gameState.wordsTyped || this.gameState.correctWords,
      durationSeconds: Math.round(timeElapsed),
      gameMode: this.practiceLevel ? 'practice' : (this.chapterLevel ? 'chapter' : 'normal'),
      gameStats: {
        enemiesDefeated: this.gameState.enemiesDefeated || 0,
        bossesDefeated: this.gameState.bossesDefeated,
        relicsCollected: this.gameState.relicsCollected,
        alliesHelped: this.gameState.alliesHelped,
        livesLost: this.gameState.livesLost
      }
    };
  }

  showNotification(text, color, duration = 1500) {
    const notification = this.add.text(400, 200, text, {
      fontSize: '28px',
      fontFamily: 'Courier New, monospace',
      fill: color,
      stroke: '#000033',
      strokeThickness: 3
    }).setOrigin(0.5);

    this.tweens.add({
      targets: notification,
      y: notification.y - 30,
      alpha: 0,
      duration: duration,
      ease: 'Power2',
      onComplete: () => notification.destroy()
    });
  }

  update(time, delta) {
    // Update status and approaching words.
    if (!this.gameState.gameOver) {
      this.updateStatusDisplay();

      // Give nearby enemies first choice of label position when lanes converge.
      const labels = [];
      this.enemyGroup.getChildren()
        .filter(enemy => enemy.active && enemy.y >= 0 && !enemy.getData('isBoss') && !enemy.getData('matched'))
        .sort((a, b) => b.y - a.y)
        .forEach(enemy => {
          const text = enemy.wordText;
          const width = text.width;
          const height = text.height;
          const x = Phaser.Math.Clamp(enemy.x, width / 2 + 4, 796 - width / 2);
          let y = Math.max(height / 2 + 4, enemy.y - 44);
          const overlaps = () => labels.some(label => Math.abs(label.x - x) < (label.width + width) / 2 + 4
            && Math.abs(label.y - y) < (label.height + height) / 2 + 4);
          while (overlaps() && y > height * 1.5 + 8) y -= height + 4;
          while (overlaps()) y += height + 4;
          text.setPosition(x, y);
          labels.push({ x, y, width, height });
        });

      this.bridgeSyncTimer = (this.bridgeSyncTimer || 0) + (delta || 16);
      if (this.bridgeSyncTimer > 250) {
        this.bridgeSyncTimer = 0;
        this.syncWordsToBridge();
      }
    }
  }
}

// Game configuration
const config = {
  type: Phaser.AUTO,
  width: 800,
  height: 600,
  parent: 'game-container',
  backgroundColor: '#1a0a2e',
  pixelArt: true,
  loader: { imageLoadType: 'HTMLImageElement' },
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  physics: {
    default: 'arcade',
    arcade: {
      gravity: { y: 0 },
      debug: false
    }
  }
};

// Initialize game when DOM is ready
let game = null;

export function initializeGame(parentElement, onGameComplete, bridge, options) {
  if (game) {
    game.destroy(true);
  }

  const gameConfig = {
    ...config,
    parent: parentElement,
    scene: [new PlayScene(options)]
  };

  const instance = new Phaser.Game(gameConfig);
  game = instance;
  
  // Set the game complete callback on the PlayScene and attach bridge
  instance.events.on('ready', () => {
    if (game !== instance) return;
    const playScene = instance.scene.getScene('PlayScene');
    if (playScene) {
      if (onGameComplete) {
        playScene.onGameComplete = onGameComplete;
      }
      if (bridge) {
        let pausedAt = null;
        let wantsPause = Boolean(bridge.paused);
        playScene.events.on('create', () => { if (wantsPause) bridge.setPaused(true); });
        bridge.setPaused = (paused) => {
          wantsPause = paused;
          if (!playScene.gameState || playScene.gameState.gameOver) return;
          if (paused && pausedAt === null) {
            playScene.typingSpeed.endBurst();
            pausedAt = Date.now();
            instance.scene.pause('PlayScene');
          }
          if (!paused && pausedAt !== null) { playScene.gameState.startTime += Date.now() - pausedAt; pausedAt = null; instance.scene.resume('PlayScene'); }
        };
        bridge.recordInput = (inserted, value) => {
          if (!playScene.gameState || playScene.gameState.gameOver || !inserted) return;
          const targets = [...playScene.enemyGroup.getChildren(), ...playScene.allyGroup.getChildren()].filter(e => !e.getData('matched')).map(e => (e.getData('word') || '').toLowerCase());
          const correct = targets.some(word => word.startsWith(value.toLowerCase()));
          if (!correct && targets.length) playScene.resetWeaponStreak();
          playScene.gameState.totalCharactersTyped += inserted.length;
          if (correct) playScene.gameState.correctCharacters += inserted.length;
          if (targets.length && inserted.length === 1) {
            playScene.recordTypingSpeed(correct ? 1 : 0);
          } else {
            playScene.typingSpeed.endBurst();
          }
        };
        playScene.bridge = bridge;
        bridge.typeWord = (word) => playScene.typeWord(word);
        bridge.typeBossChar = (char) => playScene.typeBossChar(char);
        bridge.backspaceBossChar = () => playScene.backspaceBossChar();
      }
    }
  });
  
  return instance;
}

export function destroyGame() {
  if (game) {
    game.destroy(true);
    game = null;
  }
}
