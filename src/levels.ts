export interface PlatformSpec {
  x: number;
  y: number;
  width: number;
  movement?: { axis: 'x' | 'y'; distance: number; speed: number };
}

export interface Level {
  name: string;
  subtitle: string;
  width: number;
  sky: [number, number];
  hills: [number, number];
  grass: number;
  soil: number;
  accent: number;
  theme: 'garden' | 'river' | 'stars';
  ground: PlatformSpec[];
  platforms: PlatformSpec[];
  stars: { x: number; y: number }[];
  checkpoints: number[];
  goal: number;
}

export const LEVELS: Level[] = [
  {
    name: '晨光花園',
    subtitle: '在花草間練習跳躍，收集第一束星光。',
    width: 2780,
    sky: [0xf5a9b3, 0xffe0bc],
    hills: [0xa998c6, 0x7d91b4],
    grass: 0x78bd91,
    soil: 0x806589,
    accent: 0xffce90,
    theme: 'garden',
    ground: [
      { x: 0, y: 438, width: 385 },
      { x: 460, y: 438, width: 535 },
      { x: 1080, y: 416, width: 525 },
      { x: 1700, y: 438, width: 515 },
      { x: 2295, y: 438, width: 485 },
    ],
    platforms: [
      { x: 240, y: 365, width: 100 },
      { x: 650, y: 365, width: 120 },
      { x: 805, y: 298, width: 106 },
      { x: 1390, y: 343, width: 110 },
      { x: 1870, y: 363, width: 130 },
      { x: 2035, y: 300, width: 92 },
      { x: 2425, y: 365, width: 105 },
    ],
    stars: [
      { x: 285, y: 330 }, { x: 425, y: 374 }, { x: 704, y: 326 },
      { x: 853, y: 260 }, { x: 1035, y: 374 }, { x: 1445, y: 307 },
      { x: 1650, y: 350 }, { x: 2080, y: 260 }, { x: 2478, y: 328 },
    ],
    checkpoints: [1200, 1850],
    goal: 2660,
  },
  {
    name: '暮色溪谷',
    subtitle: '觀察移動的平台，找準時機渡過溪流。',
    width: 3040,
    sky: [0x7979b0, 0xf4bcac],
    hills: [0x7678ac, 0x536d98],
    grass: 0x78b5b5,
    soil: 0x53577e,
    accent: 0xffcf99,
    theme: 'river',
    ground: [
      { x: 0, y: 438, width: 495 },
      { x: 610, y: 418, width: 365 },
      { x: 1210, y: 438, width: 515 },
      { x: 1845, y: 411, width: 370 },
      { x: 2430, y: 438, width: 610 },
    ],
    platforms: [
      { x: 315, y: 363, width: 110 },
      { x: 720, y: 345, width: 112 },
      { x: 1040, y: 385, width: 100, movement: { axis: 'x', distance: 35, speed: 48 } },
      { x: 1380, y: 363, width: 112 },
      { x: 1530, y: 292, width: 108 },
      { x: 1980, y: 338, width: 110 },
      { x: 2280, y: 375, width: 110, movement: { axis: 'y', distance: 23, speed: 32 } },
      { x: 2685, y: 363, width: 105 },
    ],
    stars: [
      { x: 368, y: 325 }, { x: 554, y: 365 }, { x: 775, y: 309 },
      { x: 1090, y: 325 }, { x: 1432, y: 327 }, { x: 1580, y: 255 },
      { x: 1780, y: 361 }, { x: 2035, y: 303 }, { x: 2340, y: 322 },
      { x: 2740, y: 326 },
    ],
    checkpoints: [1300, 2530],
    goal: 2920,
  },
  {
    name: '星光之丘',
    subtitle: '穿越最後的星河，把生日祝福送到終點。',
    width: 3150,
    sky: [0x282b66, 0x70659e],
    hills: [0x59548a, 0x444b7a],
    grass: 0xaaa1db,
    soil: 0x45436d,
    accent: 0xffdd99,
    theme: 'stars',
    ground: [
      { x: 0, y: 438, width: 405 },
      { x: 535, y: 410, width: 390 },
      { x: 1040, y: 440, width: 350 },
      { x: 1625, y: 410, width: 365 },
      { x: 2110, y: 391, width: 405 },
      { x: 2650, y: 420, width: 500 },
    ],
    platforms: [
      { x: 240, y: 363, width: 106 },
      { x: 660, y: 335, width: 106 },
      { x: 805, y: 267, width: 90 },
      { x: 1200, y: 365, width: 106 },
      { x: 1468, y: 382, width: 112, movement: { axis: 'x', distance: 34, speed: 55 } },
      { x: 1750, y: 335, width: 110 },
      { x: 2185, y: 316, width: 106 },
      { x: 2330, y: 253, width: 105, movement: { axis: 'y', distance: 14, speed: 27 } },
      { x: 2780, y: 345, width: 112 },
    ],
    stars: [
      { x: 290, y: 325 }, { x: 470, y: 368 }, { x: 713, y: 297 },
      { x: 850, y: 230 }, { x: 984, y: 354 }, { x: 1250, y: 330 },
      { x: 1520, y: 326 }, { x: 1805, y: 297 }, { x: 2050, y: 344 },
      { x: 2380, y: 204 }, { x: 2585, y: 342 }, { x: 2836, y: 306 },
    ],
    checkpoints: [1150, 1740, 2700],
    goal: 3020,
  },
];

export const TOTAL_STARS = LEVELS.reduce((total, level) => total + level.stars.length, 0);

export function groundHeight(level: Level, x: number) {
  return level.ground.find((platform) => x >= platform.x && x <= platform.x + platform.width)?.y ?? 440;
}
