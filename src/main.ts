import Phaser from 'phaser';
import { Adventure, GAME_HEIGHT, GAME_WIDTH, GRAVITY, type GameUpdate, type Run } from './game';
import { Controls } from './input';
import { LEVELS, TOTAL_STARS } from './levels';
import { Sound } from './sound';
import './style.css';

const app = document.querySelector<HTMLElement>('#app')!;

app.innerHTML = `
  <div class="game-shell">
    <header class="masthead">
      <div class="branding"><span class="brand-star" aria-hidden="true">✦</span><div><h1>星光快遞</h1><p>LICHU 2027</p></div></div>
      <div class="toolbar">
        <button id="sound" class="quiet-button" type="button" aria-label="音效開啟" aria-pressed="true"><span id="sound-symbol" aria-hidden="true">♫</span><span class="toolbar-label">音效</span></button>
        <button id="restart" class="quiet-button" type="button" aria-label="重新開始"><span aria-hidden="true">↻</span><span class="toolbar-label">重玩</span></button>
      </div>
    </header>

    <section class="game-card" aria-label="生日冒險遊戲">
      <div class="hud">
        <div class="level-info"><span class="stage-label" id="stage-label">01 / 03</span><strong id="level-name">晨光花園</strong></div>
        <div class="progress-group"><div class="progress-track" role="progressbar" aria-label="關卡進度" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0" id="progress-track"><div id="progress-fill"></div></div><span id="progress-text">0%</span></div>
        <div class="stars-info"><span aria-hidden="true" class="hud-star">✦</span><strong id="stars-count">0</strong><span class="stars-total">/ ${TOTAL_STARS}</span></div>
      </div>

      <div class="game-area" id="game-area" data-phase="intro">
        <div id="game-canvas" aria-label="2D 橫向闖關畫面"></div>
        <div class="toast" id="toast" role="status"></div>
        <div class="game-overlay" id="overlay">
          <div class="overlay-panel" id="overlay-panel" role="dialog" aria-labelledby="overlay-title">
            <div class="pixel-decoration" aria-hidden="true"><i></i><b>✦</b><i></i></div>
            <div id="overlay-eyebrow" class="eyebrow">A BIRTHDAY ADVENTURE</div>
            <h2 id="overlay-title">星光快遞</h2>
            <p id="overlay-text">和奇奇一起穿越花園、溪谷和星空，把最閃耀的生日祝福送到 Lichu 手中。</p>
            <div id="overlay-extra" class="overlay-extra"><span>✦ 3 個世界</span><span>✦ 隨心收集星星</span></div>
            <button id="primary-action" type="button" class="primary-button" disabled>載入中…</button>
          </div>
        </div>
        <div class="touch-panel" aria-label="觸控操作">
          <div class="direction-controls">
            <button type="button" class="control-button" data-control="left" aria-label="向左移動"><span aria-hidden="true">◀</span></button>
            <button type="button" class="control-button" data-control="right" aria-label="向右移動"><span aria-hidden="true">▶</span></button>
          </div>
          <div class="touch-hint"><span>← → 移動</span><span>空白鍵 跳躍</span></div>
          <button type="button" class="control-button jump-button" data-control="jump" aria-label="跳躍"><span aria-hidden="true">▲</span><small>跳躍</small></button>
        </div>
      </div>
    </section>

    <footer class="game-footer">
      <div id="stage-dots" class="stage-dots" aria-label="三個關卡進度">${LEVELS.map((level, index) => `<span class="stage-dot ${index === 0 ? 'current' : ''}" title="${level.name}"></span>`).join('')}</div>
      <span id="level-subtitle">${LEVELS[0].subtitle}</span>
      <span class="retry-count">重試 <strong id="falls-count">0</strong> 次</span>
    </footer>
    <p class="mobile-hint">手機可使用下方按鈕，橫向遊玩畫面更寬。</p>
  </div>
`;

const get = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const controls = new Controls(app);
const sound = new Sound();
const run: Run = { phase: 'intro', levelIndex: 0, collected: new Set(), falls: 0 };
let toastTimer: number | undefined;
let ready = false;

const primary = get<HTMLButtonElement>('primary-action');
const overlay = get('overlay');
const area = get('game-area');

function updateLevel() {
  const level = LEVELS[run.levelIndex];
  get('stage-label').textContent = `${String(run.levelIndex + 1).padStart(2, '0')} / 03`;
  get('level-name').textContent = level.name;
  get('level-subtitle').textContent = level.subtitle;
  get('stage-dots').querySelectorAll<HTMLElement>('.stage-dot').forEach((dot, index) => {
    dot.classList.toggle('current', index === run.levelIndex);
    dot.classList.toggle('cleared', index < run.levelIndex || run.phase === 'finished');
  });
}

function updateHud(data: GameUpdate) {
  get('progress-fill').style.width = `${data.progress}%`;
  get('progress-track').setAttribute('aria-valuenow', String(data.progress));
  get('progress-text').textContent = `${data.progress}%`;
  get('stars-count').textContent = String(data.stars);
  get('falls-count').textContent = String(data.falls);
}

function announce(message: string) {
  const toast = get('toast');
  toast.textContent = message;
  toast.classList.add('show');
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toast.classList.remove('show'), 2000);
}

function hideOverlay() {
  overlay.classList.add('hidden');
  overlay.setAttribute('aria-hidden', 'true');
  area.dataset.phase = run.phase;
  primary.blur();
}

function showCompletion(finished: boolean) {
  area.dataset.phase = run.phase;
  updateLevel();
  const currentStars = [...run.collected].filter((key) => key.startsWith(`${run.levelIndex}-`)).length;
  get('overlay-eyebrow').textContent = finished ? 'HAPPY BIRTHDAY' : `STAGE ${run.levelIndex + 1} CLEAR`;
  get('overlay-title').textContent = finished ? 'Lichu，生日快樂！' : `${LEVELS[run.levelIndex].name} 通關！`;
  get('overlay-text').textContent = finished
    ? '願新的一年，所有的小小冒險都能找到自己的星光。祝你每天開心，2027 生日快樂！'
    : `收集了 ${currentStars} / ${LEVELS[run.levelIndex].stars.length} 顆星星。下一站，${LEVELS[run.levelIndex + 1].name}。`;
  get('overlay-extra').innerHTML = finished
    ? `<span>✦ ${run.collected.size} / ${TOTAL_STARS} 顆星光</span><span>✦ 三個世界全部完成</span>`
    : `<span>✦ 關卡 ${run.levelIndex + 1} / ${LEVELS.length}</span><span>✦ 共 ${run.collected.size} 顆星光</span>`;
  primary.textContent = finished ? '再玩一次' : '前往下一關 →';
  overlay.classList.remove('hidden');
  overlay.removeAttribute('aria-hidden');
  overlay.classList.toggle('celebration', finished);
}

const adventure = new Adventure(run, controls, sound, {
  ready() {
    ready = true;
    updateLevel();
    if (run.phase === 'intro') {
      primary.disabled = false;
      primary.textContent = '開始冒險 →';
    } else if (run.phase === 'playing') {
      hideOverlay();
    }
  },
  update: updateHud,
  notify: announce,
  complete: showCompletion,
});

primary.addEventListener('click', () => {
  if (!ready) return;
  sound.unlock();
  overlay.classList.remove('celebration');
  if (run.phase === 'intro') adventure.begin();
  else if (run.phase === 'level-complete') adventure.nextLevel();
  else if (run.phase === 'finished') adventure.restartRun();
  hideOverlay();
});

get<HTMLButtonElement>('restart').addEventListener('click', (event) => {
  if (!ready || run.phase === 'intro') return;
  (event.currentTarget as HTMLElement).blur();
  sound.unlock();
  adventure.restartRun();
  overlay.classList.remove('celebration');
  hideOverlay();
});

get<HTMLButtonElement>('sound').addEventListener('click', (event) => {
  const button = event.currentTarget as HTMLButtonElement;
  sound.enabled = !sound.enabled;
  if (sound.enabled) sound.unlock();
  button.setAttribute('aria-pressed', String(sound.enabled));
  button.setAttribute('aria-label', sound.enabled ? '音效開啟' : '音效關閉');
  get('sound-symbol').textContent = sound.enabled ? '♫' : '♪̸';
  button.blur();
});

const portraitLayout = window.matchMedia('(max-width: 700px) and (orientation: portrait)');
const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game-canvas',
  width: portraitLayout.matches ? 720 : GAME_WIDTH,
  height: GAME_HEIGHT,
  backgroundColor: '#aaa0c9',
  pixelArt: true,
  antialias: false,
  physics: { default: 'arcade', arcade: { gravity: { x: 0, y: GRAVITY }, fixedStep: true, fps: 60 } },
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  scene: [adventure],
});

portraitLayout.addEventListener('change', () => {
  game.scale.setGameSize(portraitLayout.matches ? 720 : GAME_WIDTH, GAME_HEIGHT);
});
