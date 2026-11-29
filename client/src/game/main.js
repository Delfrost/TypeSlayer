import Phaser from "phaser";
import { levelData } from './level-data.js';
import { BackgroundManager } from './BackgroundManager.js';
import { Enemy } from './Enemy.js';
import { Player, BOW_FIRST_FRAME, BOW_LAST_FRAME, BOW_FRAME_RATE, ATTACK_CONTACT_MS } from './Player.js';
import { FxManager } from './FxManager.js'; 
import { ACTIVE_WPM_VERSION, TypingSpeed } from './TypingSpeed.js';
import { bossApproachMs, BOSS_HITS } from './bossPacing.js';
import { combatAudio } from './CombatAudio.js';
import { campaignStory } from './campaignStory.js';
import { foundry } from './foundry.js';

// Friendly ally words that give bonuses
const allyWords = {
  1: ["friend", "help", "aid", "boost", "gift"],
  2: ["ally", "support", "assist", "bonus", "power"],
  3: ["guardian", "protector", "blessing", "enhancement", "miracle"],
  4: ["champion", "salvation", "empowerment", "divine", "transcend"],
  5: ["ascendant", "omnipotent", "legendary", "ultimate", "infinity"]
};

// Enemy types and their properties (slowed down speeds)
const enemyTypes = {
  minion: {
    key: "minion",
    name: "Shadow Minion",
    hp: 1,
    speed: 4000,
    color: "#666666",
    points: 10,
    sprite: "👻",
    scale: 0.8
  },
  warrior: {
    key: "warrior",
    name: "Dark Warrior",
    hp: 2,
    speed: 4500,
    color: "#aa4444",
    points: 25,
    sprite: "⚔️",
    scale: 0.9
  },
  mage: {
    key: "mage",
    name: "Evil Mage",
    hp: 2,
    speed: 5000,
    color: "#4444aa",
    points: 30,
    sprite: "🔮",
    scale: 0.9
  },
  demon: {
    key: "demon",
    name: "Demon",
    hp: 3,
    speed: 5500,
    color: "#aa44aa",
    points: 40,
    sprite: "👹",
    scale: 1.0
  },
  boss: {
    key: "boss",
    name: "Dark Lord",
    hp: 2, // Base HP — overridden per level in spawnBoss()
    speed: 14000, // Base speed — overridden per level in spawnBoss()
    color: "#ff0088",
    points: 100,
    sprite: "👾",
    scale: 1.2
  }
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
  constructor({ practiceLevel = null, foundryChapter = false } = {}) {
    super({ key: "PlayScene" });
    this.practiceLevel = practiceLevel;
    this.foundryChapter = foundryChapter;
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

    // Load villain sprite sheet — 13-column LPC sheet
    this.load.spritesheet('villain', '/assets/villian.png', {
        frameWidth: 64,
        frameHeight: 64
    });
    this.load.image('enemy-bow-background', '/assets/enemy-bow-background.png');
    this.load.image('enemy-bow-foreground', '/assets/enemy-bow-foreground.png');

    this.load.json('wordlist', '/words.json');
    this.load.json('sentenceParts', '/sentence_parts.json');
    if (this.foundryChapter) this.load.image('frostforged-sentinel', '/assets/foundry/sentinel.png');
    BackgroundManager.preload(this, this.foundryChapter);
    FxManager.preload(this, this.foundryChapter);
  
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
    this.createEnemyBowTexture();

    // --- PLAYER ANIMATIONS ---
    // player-sword.png: 24-column LPC spritesheet (64x64 frames)
    // Row 0-3: Spellcast (Up/Left/Down/Right), 7 frames each
    // Row 4-7: Thrust (Up/Left/Down/Right), 8 frames each
    // Row 8-11: Walk (Up/Left/Down/Right), 9 frames each
    // Row 12-15: Slash (Up/Left/Down/Right), 6 frames each

    // 1. WALK UP (Row 8, frames 192-200)
    this.anims.create({ key: 'walk-up', frames: this.anims.generateFrameNumbers('player-sword', { start: 192, end: 200 }), frameRate: 15, repeat: -1 });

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

    // --- VILLAIN ANIMATIONS ---
    // villian.png: 13-column LPC spritesheet (64x64 frames)
    // Row 10: Walk Down (frames 130-138) — enemy walks toward player
    this.anims.create({
        key: 'villain-walk-down',
        frames: this.anims.generateFrameNumbers('villain', { start: 130, end: 138 }),
        frameRate: 8,
        repeat: -1
    });
    // Row 14: Slash Down (frames 182-187) — villain attack animation
    this.anims.create({
        key: 'villain-slash-down',
        frames: this.anims.generateFrameNumbers('villain', { start: 182, end: 187 }),
        frameRate: 12,
        repeat: 0
    });
    this.anims.create({
        key: 'villain-shoot-down',
        frames: this.anims.generateFrameNumbers('villain-bow', { start: 0, end: 12 }),
        frameRate: BOW_FRAME_RATE,
        repeat: 0
    });

    this.submissionId = Phaser.Utils.String.UUID();
    this.typingSpeed = new TypingSpeed();
    // --- GAME STATE ---
    this.gameState = {
      score: 0,
      level: this.foundryChapter ? foundry.level : (this.practiceLevel ?? 1),
      lives: 3,
      gameOver: false,
      enemySpeed: 4000, 
      spawnRate: 2500, 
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
      enemiesPerBoss: this.foundryChapter ? foundry.kills : 8,
      comboMultiplier: 1,
      comboCount: 0,
      maxCombo: 0,
      shield: false,
      timeSlowActive: false,
      allySpawnChance: 0.15,
      healerSpawnedThisLevel: false,
      lastAllySpawnTime: 0,
      foundryStreak: 0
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
    const rangeColor = this.foundryChapter ? 0x82cddd : 0x00ff88;
    this.rangeCircle.lineStyle(2, rangeColor, 0.3);
    this.rangeCircle.fillStyle(rangeColor, this.foundryChapter ? 0.025 : 0.05);
    this.rangeCircle.fillCircle(400, 520, slashRadius); 
    this.rangeCircle.strokeCircle(400, 520, slashRadius);
    this.rangeCircle.setDepth(1); 

    this.player = new Player(this, 400, 650); 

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
      if (this.foundryChapter) return foundry.words;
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

    // Spawn regular enemy with word
    this.spawnRegularEnemy();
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
          if (this.foundryChapter && this.bridge?.onCinematic) this.bridge.onCinematic('reveal', () => this.spawnBoss());
          else this.spawnBoss();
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
  const currentWords = this.foundryChapter ? allyWords[1] : (allyWords[this.gameState.level] || allyWords[1]);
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
spawnRegularEnemy() {
  const enemyTypeNames = ['minion', 'warrior', 'mage', 'demon'];
  const enemyTypeName = Phaser.Utils.Array.GetRandom(enemyTypeNames);
  const enemyType = enemyTypes[enemyTypeName];

  const currentWords = this.getWordsForLevel(this.gameState.level);
  const word = Phaser.Utils.Array.GetRandom(currentWords);

  // Get the path data for the current level
  const levelPaths = levelData[this.gameState.level]?.paths;
  if (!levelPaths || levelPaths.length === 0) {
    console.error(`No paths found for level ${this.gameState.level}!`);
    return;
  }
  // Select a random path for this enemy to follow
  const path = Phaser.Utils.Array.GetRandom(levelPaths);

  // Create a new Enemy instance
  const enemy = new Enemy(this, path, enemyType, word);

  // Tell the enemy to start moving and define what happens when it finishes
  enemy.startFollow((finishedEnemy) => {
    if (finishedEnemy.getData('matched') || this.gameState.gameOver) {
      finishedEnemy.destroy();
      return;
    }
    finishedEnemy.setData('matched', true);
    finishedEnemy.getData('wordText').setVisible(false);
    this.enemyAttack(finishedEnemy, 'slash', () => {
      finishedEnemy.destroy();
      this.checkAndSpawnBoss();
    });
    this.syncWordsToBridge();
  });

  this.syncWordsToBridge();
}

  // Boss HP and speed scale with level
  getBossHpForLevel(level) {
    return BOSS_HITS[level - 1];
  }

  spawnBoss() {
    this.typingSpeed.endBurst();
    this.gameState.bossActive = true;
    const bossType = enemyTypes.boss;

    // Scale boss difficulty per level
    const bossHp = this.foundryChapter ? foundry.phases.length : this.getBossHpForLevel(this.gameState.level);

    // Get boss line for current level
    const line = this.foundryChapter ? foundry.phases[0].sentence : this.generateBossSentence(this.gameState.level);

    const startX = 400; // Center spawn for boss
    const startY = this.foundryChapter ? 218 : -50;

    // Create boss line display first (appears 2 seconds early)
    const tone = this.foundryChapter ? '#a5e8ff' : bossType.color;
    const bossLineText = this.add.text(startX, startY - (this.foundryChapter ? 116 : 60), line, {
      fontSize: "18px",
      fontFamily: "Courier New, monospace",
      fill: tone,
      backgroundColor: "#000033",
      padding: { x: 12, y: 8 },
      stroke: this.foundryChapter ? '#315268' : '#ff0088',
      strokeThickness: 2,
      wordWrap: { width: 400 },
      align: 'center'
    }).setOrigin(0.5).setDepth(2);

    // Create boss as a villain sprite (scaled up to appear as a boss)
    const boss = this.add.sprite(startX, startY, this.foundryChapter ? 'frostforged-sentinel' : 'villain').setDepth(1);
    if (this.foundryChapter) boss.setOrigin(0.5, 0.65).setScale(1.25);
    else boss.setScale(2.5).play('villain-walk-down');

    // Store boss data — use level-scaled HP
    boss.setData('word', line);
    boss.setData('wordText', bossLineText);
    boss.setData('hp', bossHp);
    boss.setData('maxHp', bossHp);
    boss.setData('type', 'boss');
    boss.setData('points', bossType.points);
    boss.setData('matched', false);
    boss.setData('isBoss', true);
    boss.setData('isAlly', false);

    this.bossTypedCount = 0;
    this.syncBoss(boss);
    this.syncWordsToBridge();

    this.enemyGroup.add(boss);
    this.updateBossProgress();

    // Dramatic boss entrance
    this.showNotification(this.foundryChapter ? foundry.boss : '🔥 BOSS APPROACHES! 🔥', tone, 2000);
    combatAudio.cue('bossEnter');
    if (!this.practiceLevel && !this.foundryChapter) this.bridge?.onStoryUpdate?.(campaignStory[this.gameState.level - 1].boss);

    this.approachBoss(boss, bossLineText);
  }

  foundryPhase(boss) {
    return foundry.phases[foundry.phases.length - boss.getData('hp')];
  }

  syncBoss(boss) {
    const phase = this.foundryChapter ? this.foundryPhase(boss) : null;
    this.bridge?.onBossUpdate?.({
      active: true,
      sentence: boss.getData('word') || '',
      typedCount: this.bossTypedCount,
      ...(phase && { name: foundry.boss, attack: phase.attack, hp: boss.getData('hp'), charging: boss.getData('charging') })
    });
  }

  approachBoss(boss, wordText) {
    if (this.practiceLevel) {
      boss.setData('tween', this.tweens.add({
        targets: [boss, wordText],
        y: target => target === boss ? 205 : 145,
        duration: 600,
        onComplete: () => boss.stop()
      }));
      return;
    }

    // Animate boss descent
    const phase = this.foundryChapter ? this.foundryPhase(boss) : null;
    const attackType = this.gameState.level === 5 ? 'bow' : 'slash';
    const attackY = phase ? (phase.weapon === 'storm' ? 310 : 438) : (attackType === 'bow' ? 310 : 475);
    const tween = this.tweens.add({
      targets: [boss, wordText],
      y: target => target === boss ? attackY : attackY - (phase ? 116 : 60),
      duration: phase?.approach ?? bossApproachMs(this.gameState.level, boss.getData('word')),
      ease: 'Linear',
      onUpdate: phase && !combatAudio.preferences.reducedEffects ? (_tween, target) => {
        if (target === boss) boss.setRotation(Math.sin(boss.y / 12) * 0.035);
      } : undefined,
      onComplete: () => {
        if (!boss.getData('matched') && !this.gameState.gameOver) {
          const recover = () => {
            if (!this.gameState.gameOver && boss.active) this.retreatBoss(boss, wordText, false);
          };
          if (phase) this.foundryBossAttack(boss, phase, recover);
          else this.enemyAttack(boss, attackType, recover);
        }
      }
    });

    if (this.gameState.timeSlowActive) {
      tween.setTimeScale(0.5);
      boss.anims.timeScale = 0.5;
    }

    boss.setData('tween', tween);
  }

  enemyAttack(enemy, attackType, onComplete) {
    const isBow = attackType === 'bow';
    enemy.play(isBow ? 'villain-shoot-down' : 'villain-slash-down');
    const targetX = this.player.x;
    const targetY = this.player.y - 10;
    const hit = () => {
      if (!enemy.active || this.gameState.gameOver || (enemy.getData('isBoss') && enemy.getData('matched'))) return;
      const angle = Phaser.Math.Angle.Between(enemy.x, enemy.y, targetX, targetY);
      if (!isBow) this.fxManager.playSwordSlash(targetX, targetY, enemy.x, enemy.y)?.setTint(0xff956f);
      this.playImpactSpark(targetX, targetY, angle, isBow, this.gameState.shield ? 0xffe18a : 0xff8266);
      this.takeEnemyHit(targetX, targetY);
      onComplete();
    };
    this.time.delayedCall(isBow ? ATTACK_CONTACT_MS.bow : 1000 / 6, () => {
      if (!enemy.active || this.gameState.gameOver || (enemy.getData('isBoss') && enemy.getData('matched'))) return;
      if (isBow) this.fireArrow(enemy.x - 8, enemy.y + 18, targetX, targetY, hit);
      else {
        combatAudio.cue('slash');
        hit();
      }
    });
  }

  takeEnemyHit(x, y) {
    if (this.gameState.shield) {
      this.gameState.shield = false;
      this.updateStatusDisplay();
      this.showNotification('Shield absorbed the attack!', '#ffaa00', 1500);
      return;
    }
    if (!combatAudio.preferences.reducedEffects) {
      this.hitParticles.explode(8, x, y);
      this.player.setTintFill(0xff9b80);
      this.time.delayedCall(100, () => this.player.clearTint());
    }
    this.loseLife();
  }

  foundryBossAttack(boss, phase, onComplete) {
    boss.setData('charging', true);
    this.syncBoss(boss);
    const { x, y } = this.player;
    const isRime = phase.weapon !== 'storm';
    const isStorm = phase.weapon !== 'frost';
    const windup = isStorm ? 780 : 460;
    const reduced = combatAudio.preferences.reducedEffects;
    if (!reduced) this.tweens.add({ targets: boss, angle: -11, duration: windup / 2, yoyo: true });
    this.showNotification(phase.attack, '#a5e8ff', windup + 500);
    combatAudio.cue('foundryWarning');
    boss.setData('threatFx', [
      isRime && this.fxManager.playElement('ice-spikes', x - (reduced ? 48 : 80), y + 12, { scale: 1.1 }),
      isStorm && this.fxManager.playElement('lightning-strike', x, y + 12, { scale: 1.24 })
    ]);
    this.time.delayedCall(windup, () => {
      if (!boss.active || boss.getData('matched') || this.gameState.gameOver) return;
      boss.setData('threatFx', []);
      combatAudio.cue(isStorm ? 'storm' : 'frost');
      this.takeEnemyHit(x, y);
      onComplete();
    });
  }

  retreatBoss(boss, wordText, generateNewWord = true) {
    this.typingSpeed.endBurst();
    boss.setData('matched', true);
    boss.setData('charging', false);
    this.bridge?.onBossUpdate?.({ active: true, sentence: '', typedCount: 0, retreating: true });
    this.tweens.add({
      targets: [boss, wordText],
      y: target => this.foundryChapter ? (target === boss ? 218 : 102) : -100,
      duration: this.foundryChapter ? 850 : 1500,
      ease: 'Back.easeOut',
      onComplete: () => {
        if (this.gameState.gameOver || !boss.active) return;
        
        if (generateNewWord) {
            const newLine = this.foundryChapter ? this.foundryPhase(boss).sentence : this.generateBossSentence(this.gameState.level);
            boss.setData('word', newLine);
            wordText.setText(newLine);
        }
        this.bossTypedCount = 0;
        this.syncBoss(boss);
        wordText.setAlpha(1);
        boss.setData('matched', false);
        if (this.foundryChapter) boss.setRotation(0);
        else boss.play('villain-walk-down');
        
        this.approachBoss(boss, wordText);
      }
    });
  }

  typeWord(spellText) {
    if (!spellText || this.gameState.gameOver) return false;
    spellText = spellText.trim().toLowerCase();

    let spellCast = false;
    let allyHelped = false;

    // Check allies first
    this.allyGroup.getChildren().forEach((ally) => {
      const allyWord = (ally.getData('word') || '').toLowerCase();
      if (allyWord === spellText && !ally.getData('matched')) {
        allyHelped = true;
        spellCast = true;
        this.helpAlly(ally);
      }
    });

    // Check enemies: target closest enemy with this word
    if (!allyHelped) {
      let targetEnemy = null;
      let maxProgress = -1;
      this.enemyGroup.getChildren().forEach((enemy) => {
        if (!enemy.getData('matched') && !enemy.getData('isBoss')) {
          const enemyWord = (enemy.getData('word') || '').toLowerCase();
          if (enemyWord === spellText) {
            const prog = enemy.getData('pathProgress') || 0;
            if (prog > maxProgress) {
              maxProgress = prog;
              targetEnemy = enemy;
            }
          }
        }
      });

      if (targetEnemy) {
        spellCast = true;
        this.gameState.enemiesDefeated = (this.gameState.enemiesDefeated || 0) + 1;
        const damage = targetEnemy.getData('hp');
        let weapon;
        if (this.foundryChapter) {
          const streak = ++this.gameState.foundryStreak;
          weapon = foundry.weapons.find(item => item.combo === (streak - 1) % foundry.kills + 1);
          this.bridge?.onFoundryCombo?.({ streak, move: weapon?.name });
        }
        this.damageEnemy(targetEnemy, damage, weapon?.id);
      }
    }

    if (spellCast) {
      this.gameState.wordsTyped++;
      this.gameState.correctWords++;
      this.typingSpeed.endBurst();

      if (!allyHelped) {
        const prevMultiplier = this.gameState.comboMultiplier;
        this.gameState.comboCount++;
        this.gameState.comboMultiplier = Math.min(5, Math.floor(this.gameState.comboCount / 3) + 1);
        this.gameState.maxCombo = Math.max(this.gameState.maxCombo, this.gameState.comboCount);
        if (this.gameState.comboMultiplier === 5 && this.gameState.comboMultiplier > prevMultiplier) {
          this.fxManager.playCombo(650, 95);
          combatAudio.cue('combo');
        }
        this.updateComboDisplay();
      }

      this.syncWordsToBridge();
      return true;
    }
    return false;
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
        this.damageEnemy(boss, 1, this.foundryChapter ? this.foundryPhase(boss).weapon : undefined);
      }
      return true;
    } else {
      this.gameState.totalCharactersTyped++;
      this.gameState.comboCount = 0;
      this.gameState.comboMultiplier = 1;
      this.updateComboDisplay();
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
          color: enemy.getData('color') || '#ffaa44',
          progress: enemy.getData('pathProgress') || 0
        });
      }
    });

    this.allyGroup.getChildren().forEach((ally) => {
      if (ally.active && !ally.getData('matched')) {
        words.push({
          id: 'ally_' + ally.getData('word'),
          word: ally.getData('word'),
          type: ally.getData('type'),
          color: '#00ff88',
          progress: 0.5,
          isAlly: true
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
        this.livesText.setText(`Lives: ${this.gameState.lives}`);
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
    
    const points = enemy.getData('points') * this.gameState.comboMultiplier;
    this.updateScore(points);

    if (isBoss) {
      this.gameState.bossActive = false;
      this.bossTypedCount = 0;
      this.bossSpawnPending = false;
      this.bridge?.onBossUpdate?.({ active: false, sentence: '', typedCount: 0 });
      this.gameState.enemiesKilled = 0;
      if (this.foundryChapter) this.fxManager.playElement('ice-shatter', enemy.x, enemy.y + 44, { scale: 1.7 });
      else this.fxManager.playBossDeath(enemy.x, enemy.y);
      combatAudio.cue('bossDown');
      this.showNotification("🎉 BOSS DEFEATED! 🎉", '#ffaa00', 1500);
      
      // Level up after boss defeat
      if (this.foundryChapter) {
        this.time.delayedCall(1350, () => {
          if (this.bridge?.onCinematic) this.bridge.onCinematic('dawn', () => this.gameOver(true));
          else this.gameOver(true);
        });
      } else if (this.practiceLevel) {
        this.time.delayedCall(900, () => this.gameOver(true));
      } else if (this.gameState.level < 5) {
        this.time.delayedCall(2000, () => {
          if (!this.gameState.gameOver) {
            this.levelUp(this.gameState.level + 1);
          }
        });
      } else {
        this.showNotification("🏆 YOU SAVED DELFROST! 🏆", '#00ff88', 3000);
        this.time.delayedCall(2500, () => {
          if (!this.gameState.gameOver) {
            this.gameOver(true);
          }
        });
      }
    } else {
      this.gameState.enemiesKilled++;
      this.fxManager.playEnemyDeath(enemy.x, enemy.y);
    }

    if (this.gameState.comboMultiplier > 1) {
      this.showNotification(`${points} pts (x${this.gameState.comboMultiplier} combo!)`, '#ffaa00', 1000);
    }

    enemy.destroy();
    if (wordText) wordText.destroy();
    this.updateBossProgress();
    this.syncWordsToBridge();
    this.checkAndSpawnBoss();
  }

  damageEnemy(enemy, damage, weapon) {
    enemy.setData('matched', true);
    enemy.getData('tween')?.stop();
    enemy.getData('threatFx')?.forEach(fx => fx && fx.destroy());
    if (weapon) {
      this.attackWithFoundryWeapon(enemy, damage, weapon);
      return;
    }
    const attackType = this.player.attack(enemy.x, enemy.y);
    const hit = () => {
      if (enemy.active && !this.gameState.gameOver) this.applyAttackImpact(enemy, damage, attackType);
    };
    this.time.delayedCall(ATTACK_CONTACT_MS[attackType], () => {
      if (!enemy.active || this.gameState.gameOver) return;
      if (attackType === 'bow') {
        this.fireArrow(this.player.x + 9, this.player.y - 37, enemy.x, enemy.y - 8, hit);
      } else {
        hit();
      }
    });
  }

  attackWithFoundryWeapon(enemy, damage, weapon) {
    const { x, y } = enemy;
    const isBoss = enemy.getData('isBoss');
    const impactY = Math.max(126, y);
    const groundY = impactY + (isBoss ? 48 : 14);
    const hasFrost = weapon !== 'storm';
    const hasStorm = weapon !== 'frost';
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
        this.fxManager.playElement(weapon === 'storm' ? 'zap-hit' : 'thunderclap', x, weapon === 'storm' ? impactY : groundY);
        if (!isBoss) this.gameState.shield = true;
      }
      this.applyAttackImpact(enemy, damage, weapon, impactY);
    };

    if (hasFrost) {
      if (weapon === 'fusion') this.player.cast();
      else this.time.delayedCall(430 - ATTACK_CONTACT_MS.slash, () => {
        if (enemy.active && !this.gameState.gameOver) this.player.slash();
      });
      this.fxManager.playElement('frost-nova', x, groundY, { scale: weapon === 'fusion' ? 1.35 : 1, depth: 8 });
      this.time.delayedCall(430, impact);
    } else {
      this.player.shootBow();
      this.time.delayedCall(ATTACK_CONTACT_MS.bow, () => {
        if (!enemy.active || this.gameState.gameOver) return;
        this.fireArrow(this.player.x + 9, this.player.y - 37, x, impactY - 8, impact, amber);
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
      if (!combatAudio.preferences.reducedEffects) {
        enemy.setTintFill(0xffdc98);
        this.time.delayedCall(65, () => { if (enemy.active) enemy.clearTint(); });
      }
      if (!this.foundryChapter) this.fxManager.playBossHit(enemy.x, enemy.y);
      this.showNotification('Boss HP ' + newHp + '/' + enemy.getData('maxHp'), '#ff0088', 1000);
      const wordText = enemy.getData('wordText');
      wordText.setAlpha(0);
      if (this.foundryChapter && newHp === foundry.phases.length - 1 && this.bridge?.onCinematic) {
        this.time.delayedCall(550, () => {
          if (!this.gameState.gameOver) this.bridge.onCinematic('fracture', () => this.retreatBoss(enemy, wordText));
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

  createEnemyBowTexture() {
    const size = 64;
    const width = 13 * size;
    const texture = this.textures.createCanvas('villain-bow', width, size);
    const layers = [['enemy-bow-background', 2], ['villain', 18], ['enemy-bow-foreground', 2]];
    for (const [key, row] of layers) {
      const image = this.textures.get(key).getSourceImage();
      texture.context.drawImage(image, 0, row * size, width, size, 0, 0, width, size);
    }
    for (let frame = 0; frame < 13; frame++) texture.add(frame, 0, frame * size, 0, size, size);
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
    this.gameState.level = newLevel;
    this.levelText.setText(`Road: ${this.gameState.level}`);

    // Increase difficulty more gradually
    this.gameState.enemySpeed = Math.max(2500, 4200 - (this.gameState.level * 300));
    this.gameState.spawnRate = Math.max(1800, 2700 - (this.gameState.level * 150));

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

    this.showNotification(`🌟 Level ${this.gameState.level}! 🌟`, '#ffaa00', 2000);
    this.bridge?.onStoryUpdate?.(campaignStory[newLevel - 1].arrival);

    // Player walks off-screen, background changes, player walks back in
    this.player.playLevelTransition(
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
    );
  }

  loseLife() {
    combatAudio.cue('damage');
    this.gameState.lives--;
    this.gameState.livesLost++;
    this.livesText.setText(`Lives: ${this.gameState.lives}`);

    // Spawn a healer if one hasn't been spawned this level
  if (this.gameState.lives > 0 && !this.gameState.healerSpawnedThisLevel) {
    this.spawnHealerAlly();
    this.gameState.healerSpawnedThisLevel = true;
  }

    // Reset combo on life lost
    this.gameState.comboCount = 0;
    this.gameState.comboMultiplier = 1;
    this.resetFoundryStreak();
    this.updateComboDisplay();

    if (this.gameState.lives <= 0) {
      this.gameOver();
    } else {
      if (!combatAudio.preferences.reducedEffects) this.cameras.main.shake(280, 0.018);
      this.showNotification('💀 Life Lost! 💀', '#ff4444', 1000);
    }
  }

  resetFoundryStreak() {
    if (!this.gameState.foundryStreak) return;
    this.gameState.foundryStreak = 0;
    this.bridge?.onFoundryCombo?.({ streak: 0 });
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
    this.enemyGroup.clear(true, true);
    this.allyGroup.clear(true, true);
    this.bridge?.onWordsUpdate?.([]);
    this.bridge?.onBossUpdate?.({ active: false, sentence: '', typedCount: 0 });

    // Hide player, range circle UI so they don't show through the overlay
    if (this.player) this.player.setVisible(false);
    if (this.rangeCircle) this.rangeCircle.setVisible(false);

    // Trigger game session save if callback exists
    const result = this.getGameSessionData(isVictory);
    this.onGameComplete?.(result, isVictory);
  }

  getGameSessionData(isVictory = false) {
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
      gameMode: this.foundryChapter ? 'foundry' : (this.practiceLevel ? 'practice' : 'normal'),
      gameStats: {
        enemiesDefeated: this.gameState.enemiesDefeated || 0,
        bossesDefeated: this.practiceLevel || this.foundryChapter ? Number(isVictory) : (isVictory ? 5 : this.gameState.level - 1),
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
          if (playScene.foundryChapter && !correct && targets.length) playScene.resetFoundryStreak();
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
