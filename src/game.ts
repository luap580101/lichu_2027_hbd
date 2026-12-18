import Phaser from 'phaser';
import { createTextures, drawMarker, drawTerrain, drawWorld, preloadTextures } from './art';
import { Controls } from './input';
import { LEVELS, groundHeight, type Level, type PlatformSpec } from './levels';
import { Sound } from './sound';

export const GAME_WIDTH = 960;
export const GAME_HEIGHT = 540;
export const MOVE_SPEED = 232;
export const GRAVITY = 1080;
export const JUMP_SPEED = 490;

export type Phase = 'intro' | 'playing' | 'level-complete' | 'finished';

export interface Run {
  phase: Phase;
  levelIndex: number;
  collected: Set<string>;
  falls: number;
}

export interface GameUpdate {
  progress: number;
  stars: number;
  levelStars: number;
  falls: number;
}

interface Callbacks {
  ready(): void;
  update(data: GameUpdate): void;
  notify(message: string): void;
  complete(lastLevel: boolean): void;
}

type PlatformBody = Phaser.GameObjects.Zone & { body: Phaser.Physics.Arcade.Body };

interface MovingPlatform {
  spec: PlatformSpec;
  body: PlatformBody;
  art: Phaser.GameObjects.Graphics;
  direction: number;
}

export class Adventure extends Phaser.Scene {
  private level!: Level;
  private player!: Phaser.Types.Physics.Arcade.SpriteWithDynamicBody;
  private moving: MovingPlatform[] = [];
  private checkpoint = 80;
  private activeCheckpoint = -1;
  private lastGroundTime = -1000;
  private jumpBufferUntil = -1000;
  private lastProgress = -1;
  private lastStarCount = -1;
  private lastFalls = -1;
  private checkpointMarkers: Phaser.GameObjects.Graphics[] = [];
  private sparks!: Phaser.GameObjects.Particles.ParticleEmitter;

  constructor(
    private readonly run: Run,
    private readonly controls: Controls,
    private readonly effects: Sound,
    private readonly callbacks: Callbacks,
  ) {
    super('adventure');
  }

  preload() {
    preloadTextures(this);
  }

  create() {
    this.level = LEVELS[this.run.levelIndex];
    this.moving = [];
    this.checkpointMarkers = [];
    this.checkpoint = 80;
    this.activeCheckpoint = -1;
    this.lastGroundTime = -1000;
    this.jumpBufferUntil = -1000;
    this.lastProgress = -1;
    this.lastStarCount = -1;
    this.lastFalls = -1;
    this.physics.world.resume();
    createTextures(this);
    drawWorld(this, this.level);

    const platforms = [...this.level.ground, ...this.level.platforms].map((spec) => {
      return this.createPlatform(spec, this.level.ground.includes(spec));
    });
    this.player = this.physics.add.sprite(80, groundHeight(this.level, 80) - 25, 'courier-idle').setDepth(5);
    // Anchor the new, taller artwork at the previous foot position so jumps and landings stay the same.
    this.player.setOrigin(0.5, (this.player.height - 20) / this.player.height);
    this.player.body.setSize(25, 36, true);
    this.player.body.setOffset((this.player.width - 25) / 2, this.player.height - 36);
    this.player.body.setMaxVelocity(MOVE_SPEED, 800);
    this.physics.add.collider(this.player, platforms);

    this.level.stars.forEach((position, index) => {
      const key = `${this.run.levelIndex}-${index}`;
      if (this.run.collected.has(key)) return;
      const star = this.physics.add.staticImage(position.x, position.y, 'star').setDepth(3);
      star.body.setSize(33, 33);
      this.tweens.add({ targets: star, y: position.y - 6, duration: 850 + (index % 3) * 100, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
      this.physics.add.overlap(this.player, star, () => {
        if (this.run.phase !== 'playing' || this.run.collected.has(key)) return;
        this.run.collected.add(key);
        this.sparks.explode(8, star.x, star.y);
        this.effects.play('star');
        star.destroy();
        this.publish();
      });
    });

    this.checkpointMarkers = this.level.checkpoints.map((x) => drawMarker(this, x, groundHeight(this.level, x), false, false));
    const goalY = groundHeight(this.level, this.level.goal);
    drawMarker(this, this.level.goal, goalY, true, this.run.levelIndex === LEVELS.length - 1);
    const goal = this.add.zone(this.level.goal, goalY - 35, 55, 70);
    this.physics.add.existing(goal, true);
    this.physics.add.overlap(this.player, goal, () => this.finish());

    this.sparks = this.add.particles(0, 0, 'spark', {
      lifespan: { min: 250, max: 550 }, speed: { min: 25, max: 110 },
      scale: { start: 1.25, end: 0.1 }, gravityY: 110, emitting: false,
    }).setDepth(7);

    this.cameras.main.setBounds(0, 0, this.level.width, GAME_HEIGHT);
    this.cameras.main.startFollow(this.player, false, 0.12, 1, -100, 0);
    this.cameras.main.roundPixels = true;
    this.cameras.main.setDeadzone(190, GAME_HEIGHT * 2);

    this.addWorldLabels();
    this.publish();
    this.controls.setEnabled(this.run.phase === 'playing');
    if (this.run.phase !== 'playing') this.physics.world.pause();
    this.callbacks.ready();
  }

  begin() {
    this.run.phase = 'playing';
    this.controls.clear();
    this.controls.setEnabled(true);
    this.physics.world.resume();
  }

  nextLevel() {
    this.run.levelIndex++;
    this.run.phase = 'playing';
    this.controls.clear();
    this.scene.restart();
  }

  restartRun() {
    this.run.phase = 'playing';
    this.run.levelIndex = 0;
    this.run.collected.clear();
    this.run.falls = 0;
    this.controls.clear();
    this.scene.restart();
  }

  update(time: number) {
    if (this.run.phase !== 'playing') return;
    this.updateMovingPlatforms();
    const body = this.player.body;
    const onGround = body.blocked.down || body.touching.down;
    if (onGround) this.lastGroundTime = time;
    if (this.controls.takeJump()) this.jumpBufferUntil = time + 150;

    this.player.setVelocityX(this.controls.direction * MOVE_SPEED);
    if (this.controls.direction) this.player.setFlipX(this.controls.direction < 0);
    if (this.jumpBufferUntil >= time && time - this.lastGroundTime <= 125) {
      this.player.setVelocityY(-JUMP_SPEED);
      this.lastGroundTime = -1000;
      this.jumpBufferUntil = -1000;
      this.effects.play('jump');
      this.sparks.explode(4, this.player.x, this.player.y + 17);
    }

    if (!onGround || body.velocity.y < -20) {
      this.player.anims.stop();
      this.player.setTexture('courier-jump');
    } else if (this.controls.direction) {
      this.player.anims.play('courier-run', true);
    } else {
      this.player.anims.stop();
      this.player.setTexture('courier-idle');
    }

    if (this.player.x < 20 || this.player.x > this.level.width - 20) {
      this.player.x = Phaser.Math.Clamp(this.player.x, 20, this.level.width - 20);
    }
    this.updateCheckpoint();
    if (this.player.y > GAME_HEIGHT + 45) this.respawn();
    this.publish();
  }

  private createPlatform(spec: PlatformSpec, ground: boolean) {
    const art = drawTerrain(this, spec, this.level, ground);
    const height = ground ? GAME_HEIGHT - spec.y + 36 : 25;
    const zone = this.add.zone(spec.x + spec.width / 2, spec.y + height / 2, spec.width, height);
    this.physics.add.existing(zone, !spec.movement);
    if (!ground) {
      const body = zone.body as Phaser.Physics.Arcade.Body | Phaser.Physics.Arcade.StaticBody;
      // Raised platforms can be approached from below and landed on from above.
      body.checkCollision.down = false;
      body.checkCollision.left = false;
      body.checkCollision.right = false;
    }
    if (spec.movement) {
      const moving = zone as PlatformBody;
      moving.body.setAllowGravity(false).setImmovable(true).setFriction(1, 0);
      this.moving.push({ spec, body: moving, art, direction: 1 });
    }
    return zone;
  }

  private updateMovingPlatforms() {
    this.moving.forEach((platform) => {
      const { spec, body, art } = platform;
      const movement = spec.movement!;
      const origin = movement.axis === 'x' ? spec.x + spec.width / 2 : spec.y + 12.5;
      const position = movement.axis === 'x' ? body.x : body.y;
      if (position > origin + movement.distance) platform.direction = -1;
      if (position < origin - movement.distance) platform.direction = 1;
      body.body.setVelocity(movement.axis === 'x' ? movement.speed * platform.direction : 0,
        movement.axis === 'y' ? movement.speed * platform.direction : 0);
      art.setPosition(body.x - spec.width / 2, body.y - 12.5);
    });
  }

  private updateCheckpoint() {
    this.level.checkpoints.forEach((x, index) => {
      if (index <= this.activeCheckpoint || this.player.x < x || this.player.x > x + 70) return;
      const y = groundHeight(this.level, x);
      if (this.player.y < y - 150 || this.player.y > y + 10) return;
      this.checkpoint = x;
      this.activeCheckpoint = index;
      this.checkpointMarkers[index].fillStyle(0xffeabe).fillRect(3, -76, 34, 22).fillRect(3, -54, 20, 5);
      this.checkpointMarkers[index].fillStyle(0x957bc7).fillRect(17, -70, 6, 12).fillRect(14, -67, 12, 6);
      this.sparks.explode(16, x, groundHeight(this.level, x) - 62);
      this.effects.play('checkpoint');
      this.callbacks.notify('存檔點已啟用！');
    });
  }

  private respawn() {
    this.run.falls++;
    this.effects.play('fall');
    this.player.body.reset(this.checkpoint, groundHeight(this.level, this.checkpoint) - 25);
    this.lastGroundTime = -1000;
    this.jumpBufferUntil = -1000;
    this.controls.clear();
    this.cameras.main.centerOn(this.checkpoint, GAME_HEIGHT / 2);
    this.callbacks.notify('再試一次，你可以的！');
    this.publish();
  }

  private finish() {
    if (this.run.phase !== 'playing') return;
    const last = this.run.levelIndex === LEVELS.length - 1;
    this.run.phase = last ? 'finished' : 'level-complete';
    this.player.setVelocity(0, 0);
    this.physics.world.pause();
    this.controls.setEnabled(false);
    this.player.anims.stop();
    this.player.setTexture('courier-idle');
    this.sparks.explode(35, this.level.goal, groundHeight(this.level, this.level.goal) - 45);
    this.effects.play('finish');
    this.publish(true);
    this.callbacks.complete(last);
  }

  private publish(complete = false) {
    if (!this.player) return;
    const progress = complete ? 100 : Math.max(0, Math.min(99, Math.round((this.player.x - 80) / (this.level.goal - 80) * 100)));
    const stars = this.run.collected.size;
    const falls = this.run.falls;
    if (progress === this.lastProgress && stars === this.lastStarCount && falls === this.lastFalls) return;
    this.lastProgress = progress;
    this.lastStarCount = stars;
    this.lastFalls = falls;
    const levelStars = [...this.run.collected].filter((key) => key.startsWith(`${this.run.levelIndex}-`)).length;
    this.callbacks.update({ progress, stars, levelStars, falls });
  }

  private addWorldLabels() {
    const caption = (x: number, y: number, phrase: string) => {
      this.add.text(x, y, phrase, {
        fontFamily: 'system-ui, sans-serif', fontSize: '15px', fontStyle: 'bold',
        color: '#fff3d4', backgroundColor: '#4f456c', padding: { x: 10, y: 6 },
      }).setOrigin(0.5, 1).setDepth(4);
    };
    const hint = ['跳過小溪，往星光前進！', '等待平台靠近再跳。', '最後一段路，祝福就在前方。'][this.run.levelIndex];
    caption(220, groundHeight(this.level, 220) - 70, hint);
    caption(this.level.goal, groundHeight(this.level, this.level.goal) - 103, this.run.levelIndex === LEVELS.length - 1 ? '生日驚喜' : '下一個世界');
  }
}
