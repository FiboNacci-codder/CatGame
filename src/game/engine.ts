import type { SfxName } from "./audio";

export type Phase = "menu" | "playing" | "paused" | "gameover";
export type ItemType = "fish" | "yarn" | "golden" | "cucumber" | "drop";

export interface Star {
  x: number;
  y: number;
  r: number;
  p: number;
}
export interface Cloud {
  x: number;
  y: number;
  sc: number;
  sp: number;
}
export interface Building {
  x: number;
  y: number;
  w: number;
  h: number;
  windows: { x: number; y: number; lit: boolean; warm: boolean }[];
  antenna: boolean;
}
export interface Bulb {
  fx: number;
  ph: number;
}

export interface Item {
  type: ItemType;
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  vr: number;
  t: number;
  seed: number;
}
export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  max: number;
  size: number;
  color: string;
  grav: number;
  shape: "dot" | "spark" | "star";
}
export interface Popup {
  x: number;
  y: number;
  text: string;
  life: number;
  max: number;
  color: string;
  size: number;
}

export interface HudData {
  score: number;
  best: number;
  lives: number;
  level: number;
  combo: number;
  mult: number;
  comboT: number;
  frenzy: boolean;
}

export interface Game {
  w: number;
  h: number;
  phase: Phase;
  time: number;
  score: number;
  best: number;
  lives: number;
  level: number;
  combo: number;
  comboTimer: number;
  maxCombo: number;
  frenzyT: number;
  spawnT: number;
  shake: number;
  redFlash: number;
  goldFlash: number;
  cat: {
    x: number;
    vx: number;
    facing: number;
    hitT: number;
    blinkT: number;
    nextBlink: number;
    mouthT: number;
    runPhase: number;
  };
  items: Item[];
  parts: Particle[];
  pops: Popup[];
  caught: number;
  missed: number;
  newBest: boolean;
  input: { left: boolean; right: boolean };
  stars: Star[];
  clouds: Cloud[];
  backB: Building[];
  frontB: Building[];
  bulbs: Bulb[];
  onPhase: (p: Phase) => void;
  sfx: (name: SfxName, arg?: number) => void;
}

/* ---------------- helpers ---------------- */

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const rand = (a: number, b: number) => a + Math.random() * (b - a);

export function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const scaleOf = (h: number) => clamp(h / 720, 0.62, 1.3);
export const roofLine = (h: number) => h - 84 * scaleOf(h);

export const ITEM_POINTS: Record<ItemType, number> = {
  fish: 10,
  yarn: 25,
  golden: 100,
  cucumber: 0,
  drop: 0,
};

export const isGood = (t: ItemType) =>
  t === "fish" || t === "yarn" || t === "golden";

const BEST_KEY = "whisker-dash-best";

function readBest(): number {
  try {
    return Number(localStorage.getItem(BEST_KEY)) || 0;
  } catch {
    return 0;
  }
}
function writeBest(v: number) {
  try {
    localStorage.setItem(BEST_KEY, String(v));
  } catch {
    /* sandboxed — ignore */
  }
}

/* ---------------- scenery ---------------- */

function genBuildings(
  w: number,
  h: number,
  rng: () => number,
  minH: number,
  maxH: number,
  winChance: number
): Building[] {
  const arr: Building[] = [];
  let x = -40;
  while (x < w + 80) {
    const bw = 64 + rng() * 96;
    const bh = (minH + rng() * (maxH - minH)) * h;
    const b: Building = {
      x,
      y: h - bh,
      w: bw,
      h: bh,
      windows: [],
      antenna: rng() < 0.3,
    };
    const cols = Math.floor((bw - 16) / 22);
    const rows = Math.floor((bh - 24) / 27);
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (rng() < winChance) {
          b.windows.push({
            x: b.x + 10 + c * 22,
            y: b.y + 14 + r * 27,
            lit: rng() < 0.42,
            warm: rng() < 0.72,
          });
        }
      }
    }
    arr.push(b);
    x += bw + 10 + rng() * 46;
  }
  return arr;
}

export function buildScenery(g: Game) {
  const rng = mulberry32(20240501);
  g.stars = [];
  for (let i = 0; i < 110; i++) {
    g.stars.push({
      x: rng(),
      y: rng() * 0.62,
      r: 0.6 + rng() * 1.3,
      p: rng() * Math.PI * 2,
    });
  }
  g.clouds = [];
  for (let i = 0; i < 6; i++) {
    g.clouds.push({
      x: rng() * 1600,
      y: 0.08 + rng() * 0.3,
      sc: 0.7 + rng() * 1.1,
      sp: 4 + rng() * 9,
    });
  }
  g.backB = genBuildings(g.w, g.h, rng, 0.24, 0.48, 0.55);
  g.frontB = genBuildings(g.w, g.h, rng, 0.13, 0.3, 0.4);
  g.bulbs = [];
  for (let i = 0; i <= 8; i++) {
    g.bulbs.push({ fx: i / 8, ph: rng() * Math.PI * 2 });
  }
}

/* ---------------- lifecycle ---------------- */

export function createGame(
  w: number,
  h: number,
  onPhase: (p: Phase) => void,
  sfx: (name: SfxName, arg?: number) => void
): Game {
  const g: Game = {
    w,
    h,
    phase: "menu",
    time: 0,
    score: 0,
    best: readBest(),
    lives: 9,
    level: 1,
    combo: 0,
    comboTimer: 0,
    maxCombo: 0,
    frenzyT: 0,
    spawnT: 0.7,
    shake: 0,
    redFlash: 0,
    goldFlash: 0,
    cat: {
      x: w / 2,
      vx: 0,
      facing: 1,
      hitT: 0,
      blinkT: 0,
      nextBlink: 2,
      mouthT: 0,
      runPhase: 0,
    },
    items: [],
    parts: [],
    pops: [],
    caught: 0,
    missed: 0,
    newBest: false,
    input: { left: false, right: false },
    stars: [],
    clouds: [],
    backB: [],
    frontB: [],
    bulbs: [],
    onPhase,
    sfx,
  };
  buildScenery(g);
  return g;
}

export function startRun(g: Game) {
  g.phase = "playing";
  g.score = 0;
  g.lives = 9;
  g.level = 1;
  g.combo = 0;
  g.comboTimer = 0;
  g.maxCombo = 0;
  g.frenzyT = 0;
  g.spawnT = 0.7;
  g.shake = 0;
  g.redFlash = 0;
  g.goldFlash = 0;
  g.items = [];
  g.pops = [];
  g.parts = [];
  g.caught = 0;
  g.missed = 0;
  g.newBest = false;
  g.cat.x = g.w / 2;
  g.cat.vx = 0;
  g.cat.hitT = 0;
  g.onPhase("playing");
}

export function togglePause(g: Game) {
  if (g.phase === "playing") {
    g.phase = "paused";
    g.onPhase("paused");
  } else if (g.phase === "paused") {
    g.phase = "playing";
    g.onPhase("playing");
  }
}

export function toMenu(g: Game) {
  g.phase = "menu";
  g.items = [];
  g.pops = [];
  g.parts = [];
  g.combo = 0;
  g.comboTimer = 0;
  g.frenzyT = 0;
  g.redFlash = 0;
  g.goldFlash = 0;
  g.cat.x = g.w / 2;
  g.cat.vx = 0;
  g.cat.hitT = 0;
  g.onPhase("menu");
}

export function hudOf(g: Game): HudData {
  return {
    score: g.score,
    best: g.best,
    lives: g.lives,
    level: g.level,
    combo: g.combo,
    mult: g.combo > 0 ? 1 + Math.min(4, Math.floor(g.combo / 4)) : 1,
    comboT: g.combo > 0 ? clamp(g.comboTimer / 3, 0, 1) : 0,
    frenzy: g.frenzyT > 0,
  };
}

/* ---------------- fx helpers ---------------- */

function addPop(
  g: Game,
  x: number,
  y: number,
  text: string,
  color: string,
  size: number
) {
  g.pops.push({ x, y, text, life: 0.95, max: 0.95, color, size });
  if (g.pops.length > 24) g.pops.shift();
}

function burst(g: Game, x: number, y: number, colors: string[], star = false) {
  const n = star ? 22 : 14;
  for (let i = 0; i < n; i++) {
    const a = rand(0, Math.PI * 2);
    const sp = rand(60, star ? 330 : 250);
    const shape: Particle["shape"] = star
      ? i % 3 === 0
        ? "star"
        : i % 2 === 0
          ? "spark"
          : "dot"
      : i % 2 === 0
        ? "dot"
        : "spark";
    g.parts.push({
      x,
      y,
      vx: Math.cos(a) * sp,
      vy: Math.sin(a) * sp - 60,
      life: rand(0.35, 0.7),
      max: 0.7,
      size: rand(2.5, 5.5),
      color: colors[i % colors.length],
      grav: shape === "star" ? 60 : 420,
      shape,
    });
  }
  if (g.parts.length > 260) g.parts.splice(0, g.parts.length - 260);
}

function puff(g: Game, x: number, y: number, color: string) {
  for (let i = 0; i < 6; i++) {
    g.parts.push({
      x: x + rand(-12, 12),
      y,
      vx: rand(-40, 40),
      vy: rand(-70, -20),
      life: rand(0.3, 0.5),
      max: 0.5,
      size: rand(2, 4),
      color,
      grav: -30,
      shape: "dot",
    });
  }
}

const CATCH_COLORS: Record<ItemType, string[]> = {
  fish: ["#ffb703", "#fb8500", "#ffe8b0"],
  yarn: ["#ff5e5b", "#ff8fa3", "#ffd0d8"],
  golden: ["#ffd166", "#fff3b0", "#ffffff"],
  cucumber: ["#63b845", "#8fd46f", "#ff5e5b"],
  drop: ["#4cc9f0", "#9be3fa", "#e0f7ff"],
};

/* ---------------- spawning & scoring ---------------- */

function spawnItem(g: Game) {
  const roll = Math.random();
  let type: ItemType;
  if (roll < 0.045 && g.level >= 2) type = "golden";
  else if (roll < 0.175) type = "drop";
  else if (roll < 0.305) type = "cucumber";
  else if (roll < 0.53) type = "yarn";
  else type = "fish";

  const base = (148 + (g.level - 1) * 24) * clamp(g.h / 720, 0.6, 1.35);
  const mult =
    type === "yarn" ? 0.9 : type === "golden" ? 1.12 : type === "drop" ? 1.28 : type === "cucumber" ? 1.04 : 1;

  g.items.push({
    type,
    x: rand(34, g.w - 34),
    y: -46,
    vx: rand(-34, 34),
    vy: base * mult * rand(0.9, 1.15),
    rot: rand(0, Math.PI * 2),
    vr: rand(-2.6, 2.6),
    t: 0,
    seed: rand(0, Math.PI * 2),
  });
}

function collectItem(g: Game, it: Item) {
  const c = g.cat;
  const sc = scaleOf(g.h);

  if (isGood(it.type)) {
    g.combo++;
    g.maxCombo = Math.max(g.maxCombo, g.combo);
    g.comboTimer = 3;
    const mult = 1 + Math.min(4, Math.floor(g.combo / 4));
    const frenzy = g.frenzyT > 0;
    const val = ITEM_POINTS[it.type] * mult * (frenzy ? 2 : 1);
    g.score += val;
    g.caught++;
    c.mouthT = 0.28;

    const popColor =
      it.type === "golden" ? "#fff3b0" : it.type === "yarn" ? "#ff8fa3" : "#ffd166";
    addPop(g, it.x, it.y - 16, "+" + val, popColor, 16 + Math.min(mult * 2, 10));
    if (g.combo > 1 && g.combo % 4 === 0) {
      addPop(
        g,
        c.x,
        roofLine(g.h) - 156 * sc,
        "COMBO ×" + mult,
        "#ff9f43",
        21
      );
    }
    burst(g, it.x, it.y, CATCH_COLORS[it.type], it.type === "golden");

    if (it.type === "golden") {
      g.frenzyT = 6;
      g.goldFlash = 0.8;
      addPop(g, g.w / 2, g.h * 0.32, "FRENZY ×2!", "#ffd166", 32);
      g.sfx("golden");
    } else {
      g.sfx("catch", g.combo);
    }
  } else {
    if (c.hitT > 0) return; // brief invulnerability after a hit
    g.lives--;
    g.combo = 0;
    g.comboTimer = 0;
    g.frenzyT = 0;
    c.hitT = 1.5;
    g.shake = 15;
    g.redFlash = 0.55;
    addPop(
      g,
      it.x,
      it.y - 12,
      it.type === "drop" ? "SPLASH!" : "YUCK!",
      "#ff5e5b",
      21
    );
    burst(g, it.x, it.y, CATCH_COLORS[it.type]);
    g.sfx("bad");

    if (g.lives <= 0) {
      g.lives = 0;
      g.phase = "gameover";
      g.newBest = g.score > g.best;
      if (g.newBest) {
        g.best = g.score;
        writeBest(g.best);
      }
      g.shake = 22;
      g.onPhase("gameover");
      g.sfx("over");
    }
  }
}

/* ---------------- update ---------------- */

export function update(g: Game, dt: number) {
  if (g.phase === "paused") return;

  g.time += dt;
  g.shake *= Math.exp(-5.5 * dt);
  if (g.shake < 0.08) g.shake = 0;
  g.redFlash = Math.max(0, g.redFlash - dt * 1.4);
  g.goldFlash = Math.max(0, g.goldFlash - dt * 1.1);

  const c = g.cat;
  const sc = scaleOf(g.h);
  c.nextBlink -= dt;
  if (c.nextBlink <= 0) {
    c.blinkT = 0.13;
    c.nextBlink = rand(2, 5.5);
  }
  c.blinkT = Math.max(0, c.blinkT - dt);
  c.mouthT = Math.max(0, c.mouthT - dt);
  c.hitT = Math.max(0, c.hitT - dt);
  g.frenzyT = Math.max(0, g.frenzyT - dt);

  if (g.phase === "playing") {
    const dir = (g.input.right ? 1 : 0) - (g.input.left ? 1 : 0);
    const maxV = 660 * sc;
    if (dir !== 0) {
      c.vx += dir * 4200 * sc * dt;
      c.facing = dir;
      c.runPhase += dt * (4 + Math.abs(c.vx) / (60 * sc));
    } else {
      c.vx *= Math.exp(-10 * dt);
      if (Math.abs(c.vx) < 4) c.vx = 0;
    }
    c.vx = clamp(c.vx, -maxV, maxV);
    c.x += c.vx * dt;
    const margin = 46 * sc;
    if (c.x < margin) {
      c.x = margin;
      c.vx = 0;
    } else if (c.x > g.w - margin) {
      c.x = g.w - margin;
      c.vx = 0;
    }

    if (g.combo > 0) {
      g.comboTimer -= dt;
      if (g.comboTimer <= 0) {
        g.combo = 0;
        g.comboTimer = 0;
      }
    }

    g.spawnT -= dt;
    if (g.spawnT <= 0) {
      spawnItem(g);
      const base = clamp(1.12 - (g.level - 1) * 0.085, 0.42, 1.12);
      g.spawnT = base * rand(0.65, 1.3);
    }

    if (g.frenzyT > 0 && Math.random() < dt * 20) {
      const ry = roofLine(g.h);
      g.parts.push({
        x: c.x + rand(-30, 30) * sc,
        y: ry - rand(8, 112) * sc,
        vx: rand(-20, 20),
        vy: rand(-70, -30),
        life: rand(0.3, 0.55),
        max: 0.55,
        size: rand(2, 4.4),
        color: Math.random() < 0.5 ? "#ffd166" : "#fff3b0",
        grav: -40,
        shape: Math.random() < 0.3 ? "star" : "dot",
      });
    }

    const ry = roofLine(g.h);
    const catchHalfW = 62 * sc;
    const catchTop = ry - 140 * sc;
    for (let i = g.items.length - 1; i >= 0; i--) {
      const it = g.items[i];
      it.t += dt;
      it.y += it.vy * dt;
      it.x += (it.vx + Math.sin(it.t * 2.4 + it.seed) * 26) * dt;
      it.rot += it.vr * dt;
      if (it.x < 18) {
        it.x = 18;
        it.vx = Math.abs(it.vx);
      } else if (it.x > g.w - 18) {
        it.x = g.w - 18;
        it.vx = -Math.abs(it.vx);
      }

      if (it.y > catchTop && it.y < ry + 8 && Math.abs(it.x - c.x) < catchHalfW) {
        g.items.splice(i, 1);
        collectItem(g, it);
        continue;
      }

      if (it.y > g.h + 46) {
        g.items.splice(i, 1);
        if (isGood(it.type)) {
          g.missed++;
          if (g.combo > 2) {
            addPop(g, it.x, ry - 26 * sc, "DROPPED", "#8ea0d0", 13);
          }
          g.combo = 0;
          g.comboTimer = 0;
          puff(g, it.x, ry, "rgba(142,160,208,0.7)");
          g.sfx("miss");
        }
      }
    }

    const lvl = 1 + Math.floor(g.score / 350);
    if (lvl > g.level) {
      g.level = lvl;
      g.goldFlash = 0.45;
      addPop(g, g.w / 2, g.h * 0.3, "LEVEL " + lvl, "#2ec4b6", 34);
      g.sfx("level");
    }
  }

  for (let i = g.parts.length - 1; i >= 0; i--) {
    const p = g.parts[i];
    p.life -= dt;
    if (p.life <= 0) {
      g.parts.splice(i, 1);
      continue;
    }
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += p.grav * dt;
  }

  for (let i = g.pops.length - 1; i >= 0; i--) {
    const p = g.pops[i];
    p.life -= dt;
    p.y -= 36 * dt;
    if (p.life <= 0) g.pops.splice(i, 1);
  }
}
