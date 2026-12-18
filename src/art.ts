import Phaser from 'phaser';
import type { Level, PlatformSpec } from './levels';

const chipmunkPalette: Record<string, number> = {
  o: 0x4b3028,
  b: 0x90512f,
  a: 0xc98446,
  l: 0xefb778,
  c: 0xffe2a9,
  d: 0x6c432c,
  p: 0xda9382,
  w: 0xfff6dd,
  e: 0x392b2d,
  n: 0x2c2630,
  s: 0x8b79cf,
  y: 0xffd285,
};

// Custom chipmunk courier sprite. All animation frames share the same canvas.
const chipmunk = [
  '.............ooo............',
  '.......ooooooadooo..oooo....',
  '......oabaaaoooadaaoaaapao..',
  '.....oabppbaaaaadaaaaoppaao.',
  '.....oapppbaaaaaaaaaaoppaao.',
  '......obppbaallaaalaaaopao..',
  '.......ooooaallllaaalllaao..',
  '.......oaaballwllaallwlaao..',
  '..oooo.oaabllwweaaawweaao...',
  '.obbbboaabllwweaallwweaoo...',
  'oblddboaaallwweaallwwecnno..',
  'obldddobaaacccaaaaccccnnno..',
  'obldddobacccccccccccccccoo..',
  'oalddbboacccccccceeccecco...',
  '.obldddboaccccccccewccccoo..',
  '.oblddboaoaccccccccecccoo...',
  '..obldboaossssssssssoo......',
  '..obldboobsbssssssyo........',
  '...obdbobsbbaocccaaoo.......',
  '...obbboabaccccccaacoo......',
  '....oaboaabcccccaacaao......',
  '.....ooooaaccccccaaoo.......',
  '........oaabccccbaao........',
  '.........oaaoooaaao.........',
  '........oaaa..oaaao.........',
  '........oooo..ooooo.........',
];

const chipmunkRun1 = [
  ...chipmunk.slice(0, 21),
  '.....ooooaaccccccaaoo.......',
  '........oaabccccbaao........',
  '.........oaaooaooo..........',
  '.......oaaao..oao...........',
  '......oooo....ooo...........',
];

const chipmunkRun2 = [
  ...chipmunk.slice(0, 21),
  '.....ooooaaccccccaaoo.......',
  '........oaabccccbaao........',
  '.........oaoooaaao..........',
  '..........ooo..oaaao........',
  '..........oo....ooooo.......',
];

const chipmunkJump = [
  ...chipmunk.slice(0, 21),
  '.....ooooaaccccccaaoo.......',
  '........oaaabcccbaao........',
  '........oaaaoooaaao.........',
  '.......oooo...oooooo........',
  '..............ooo...........',
];

function pixelTexture(scene: Phaser.Scene, key: string, rows: string[], palette: Record<string, number>) {
  const graphic = scene.add.graphics();
  const width = Math.max(...rows.map((row) => row.length));
  rows.forEach((row, y) => {
    [...row].forEach((pixel, x) => {
      if (pixel === '.') return;
      graphic.fillStyle(palette[pixel]).fillRect(x * 2, y * 2, 2, 2);
    });
  });
  graphic.generateTexture(key, width * 2, rows.length * 2);
  graphic.destroy();
}

export function createTextures(scene: Phaser.Scene) {
  if (scene.textures.exists('courier-idle')) return;

  pixelTexture(scene, 'courier-idle', chipmunk, chipmunkPalette);
  pixelTexture(scene, 'courier-run-1', chipmunkRun1, chipmunkPalette);
  pixelTexture(scene, 'courier-run-2', chipmunkRun2, chipmunkPalette);
  pixelTexture(scene, 'courier-jump', chipmunkJump, chipmunkPalette);
  pixelTexture(scene, 'star', [
    '......o......', '.....oyo.....', '.....oyo.....', '....oyyyo....',
    'oooooyyyooooo', '.oyywwyyyyo..', '..oywwyyyyo..', '...oyyyyyo...',
    '...oyyyyyo...', '..oyyyoyyyo..', '..oyoo.ooyo..', '..oo.....oo..',
  ], { o: 0x945d78, y: 0xffd879, w: 0xfff5d5 });
  pixelTexture(scene, 'spark', ['.w.', 'www', '.w.'], { w: 0xffedaf });
  pixelTexture(scene, 'cake', [
    '.............w.............', '............wfw............', '............fff............',
    '.............c.............', '.............c.............', '....ooooooooooooooooooo....',
    '...owwwwwwwwwwwwwwwwwwwo...', '..owwpwwpwwpwwpwwpwwpwwwo..',
    '..oppppppppppppppppppppo..', '..owwwwwwwwwwwwwwwwwwwwo..',
    '..obbbbbbbbbbbbbbbbbbbbo..', '.ooooooooooooooooooooooooo.', 'ohhhhhhhhhhhhhhhhhhhhhhhhho',
  ], { o: 0x604464, w: 0xfff0d8, p: 0xef9dab, b: 0xca848d, c: 0xa6d5db, f: 0xffc567, h: 0xbd9fd8 });

  scene.anims.create({ key: 'courier-run', frames: [
    { key: 'courier-run-1' }, { key: 'courier-idle' }, { key: 'courier-run-2' }, { key: 'courier-idle' },
  ], frameRate: 10, repeat: -1 });
}

function hash(value: number) {
  return ((Math.sin(value * 78.233) * 43758.5453) % 1 + 1) % 1;
}

function hillLayer(scene: Phaser.Scene, level: Level, color: number, height: number, factor: number, seed: number) {
  const g = scene.add.graphics().setScrollFactor(factor).setDepth(-8 + factor);
  const points: Phaser.Math.Vector2[] = [new Phaser.Math.Vector2(-80, 540)];
  for (let x = -80; x < level.width + 1100; x += 24) {
    const wave = Math.sin(x / 124 + seed) * 35 + Math.sin(x / 62 + seed * 2) * 15;
    points.push(new Phaser.Math.Vector2(x, Math.round((height + wave) / 8) * 8));
  }
  points.push(new Phaser.Math.Vector2(level.width + 1100, 540));
  g.fillStyle(color).fillPoints(points, true);
}

export function drawWorld(scene: Phaser.Scene, level: Level) {
  const sky = scene.add.graphics().setScrollFactor(0).setDepth(-12);
  for (let y = 0; y < 540; y += 12) {
    const blended = Phaser.Display.Color.Interpolate.ColorWithColor(
      Phaser.Display.Color.IntegerToColor(level.sky[0]),
      Phaser.Display.Color.IntegerToColor(level.sky[1]), 540, y,
    );
    sky.fillStyle(Phaser.Display.Color.GetColor(blended.r, blended.g, blended.b)).fillRect(0, y, 960, 12);
  }

  const skyDetails = scene.add.graphics().setScrollFactor(0.08).setDepth(-10);
  const moon = level.theme === 'stars';
  skyDetails.fillStyle(moon ? 0xffefd3 : 0xffe8c7, 0.94);
  skyDetails.fillRect(674, 63, 72, 72).fillRect(666, 75, 88, 48).fillRect(685, 55, 50, 88);
  if (moon) {
    skyDetails.fillStyle(level.sky[0]).fillRect(719, 58, 52, 56).fillRect(733, 68, 40, 67);
  }
  for (let i = 0; i < 28; i++) {
    const x = Math.floor(hash(i + 4) * (level.width * 0.2 + 900) / 4) * 4;
    const y = 30 + Math.floor(hash(i + 80) * 190 / 4) * 4;
    if (moon) {
      skyDetails.fillStyle(i % 3 === 0 ? 0xffeab4 : 0xdfd8f9, 0.6 + hash(i) * 0.4).fillRect(x, y, 4, 4);
      if (i % 4 === 0) skyDetails.fillRect(x - 4, y + 2, 12, 2).fillRect(x + 2, y - 4, 2, 12);
    } else if (i % 3 === 0) {
      skyDetails.fillStyle(0xffeee3, 0.4).fillRect(x, y, 80, 12).fillRect(x + 12, y - 8, 44, 12).fillRect(x + 28, y - 16, 24, 12);
    }
  }

  hillLayer(scene, level, level.hills[0], 282, 0.17, 2.2);
  hillLayer(scene, level, level.hills[1], 350, 0.35, 5.5);

  const background = scene.add.graphics().setDepth(-2);
  for (let x = 42; x < level.width - 60; x += 140 + Math.round(hash(x) * 100)) {
    const ground = level.ground.find((g) => x >= g.x + 20 && x <= g.x + g.width - 50);
    if (!ground) continue;
    drawTree(background, x, ground.y, level, 0.8 + hash(x + 1) * 0.5);
  }

  const water = scene.add.graphics().setDepth(-1);
  for (let x = 0; x < level.width; x += 32) {
    water.fillStyle(level.theme === 'stars' ? 0x7775a4 : 0x789eb2, 0.85).fillRect(x, 510, 32, 30);
    water.fillStyle(level.theme === 'stars' ? 0xc5b9e0 : 0xc9e3df, 0.6).fillRect(x + (Math.floor(hash(x) * 16)), 518, 12, 3);
    water.fillStyle(0x433e70, 0.3).fillRect(x, 530, 20, 3);
  }
}

function drawTree(g: Phaser.GameObjects.Graphics, x: number, y: number, level: Level, scale: number) {
  const h = Math.round(95 * scale / 4) * 4;
  const foliage = level.theme === 'garden' ? 0x638e92 : level.theme === 'river' ? 0x697fa1 : 0x776ca7;
  const light = level.theme === 'garden' ? 0xa1c2a2 : level.theme === 'river' ? 0x97c0be : 0xa497cb;
  g.fillStyle(level.soil, 0.8).fillRect(x - 4, y - h + 18, 8, h - 18);
  g.fillStyle(foliage, 0.85).fillRect(x - 24, y - h + 5, 48, 42).fillRect(x - 36, y - h + 18, 72, 20).fillRect(x - 16, y - h - 7, 32, 14);
  g.fillStyle(light, 0.75).fillRect(x - 18, y - h + 5, 36, 9).fillRect(x - 28, y - h + 20, 16, 7);
  g.fillStyle(level.accent, 0.72).fillRect(x + 14, y - h + 24, 5, 5).fillRect(x - 18, y - h + 14, 4, 4);
}

export function drawTerrain(scene: Phaser.Scene, spec: PlatformSpec, level: Level, isGround: boolean) {
  const g = scene.add.graphics().setDepth(1);
  const height = isGround ? 540 - spec.y + 36 : 25;
  const width = spec.width;
  g.fillStyle(0x514460).fillRect(0, 4, width, height);
  g.fillStyle(level.soil).fillRect(3, 10, width - 6, height - 10);
  g.fillStyle(level.grass).fillRect(0, 0, width, 12);
  g.fillStyle(0xffffff, 0.23).fillRect(0, 0, width, 3);
  g.fillStyle(0x362f50, 0.28).fillRect(0, 12, width, 5);
  for (let x = 7; x < width - 5; x += 16) {
    g.fillStyle(level.grass).fillRect(x, 10, 7, 5 + Math.round(hash(x) * 3));
    g.fillStyle(0xffffff, 0.17).fillRect(x, 21, 6, 3);
    if (isGround) {
      for (let y = 29; y < height - 8; y += 18) {
        if (hash(x * 12 + y) > 0.45) g.fillStyle(0x332a4f, 0.17).fillRect(x + 2, y, 6, 4);
      }
      if (hash(x + spec.x) > 0.79 && x > 18) {
        g.fillStyle(level.grass).fillRect(x, -11, 3, 11);
        g.fillStyle(level.accent).fillRect(x - 3, -13, 9, 5).fillRect(x - 1, -15, 5, 9);
        g.fillStyle(0xffe8c0).fillRect(x, -12, 3, 3);
      }
    }
  }
  if (!isGround) {
    g.fillStyle(0x322c50, 0.5).fillRect(4, height - 3, width - 8, 3);
  }
  g.setPosition(spec.x, spec.y);
  return g;
}

export function drawMarker(scene: Phaser.Scene, x: number, y: number, goal: boolean, final: boolean) {
  const g = scene.add.graphics().setPosition(x, y).setDepth(2);
  if (goal) {
    g.fillStyle(0x574464).fillRect(-28, -85, 56, 85);
    g.fillStyle(0xceb3df).fillRect(-25, -82, 50, 4).fillRect(-25, -78, 4, 78).fillRect(21, -78, 4, 78);
    g.fillStyle(0x886fba, 0.95).fillRect(-19, -75, 38, 75);
    g.fillStyle(0xffe2a2, 0.8).fillRect(-15, -70, 30, 4).fillRect(-15, -66, 3, 66).fillRect(12, -66, 3, 66);
    if (final) scene.add.image(x, y - 23, 'cake').setDepth(3).setScale(0.95);
    else scene.add.image(x, y - 48, 'star').setDepth(3);
  } else {
    g.fillStyle(0x614a72).fillRect(-2, -78, 5, 78);
    g.fillStyle(0xfff1c7).fillRect(-4, -85, 9, 9);
    g.fillStyle(0x957bc7).fillRect(3, -76, 34, 22).fillRect(3, -54, 20, 5);
    g.fillStyle(0xffd78c).fillRect(17, -70, 6, 12).fillRect(14, -67, 12, 6);
  }
  return g;
}
