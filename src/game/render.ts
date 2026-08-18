import type { Building, Game, Item } from "./engine";
import { roofLine, scaleOf } from "./engine";

const TAU = Math.PI * 2;

export function render(ctx: CanvasRenderingContext2D, g: Game) {
  const { w, h } = g;
  const sc = scaleOf(h);

  ctx.clearRect(0, 0, w, h);
  ctx.save();
  if (g.shake > 0) {
    const a = Math.random() * TAU;
    ctx.translate(Math.cos(a) * g.shake, Math.sin(a) * g.shake * 0.7);
  }

  drawSky(ctx, w, h);
  drawStars(ctx, g);
  drawMoon(ctx, w, h, sc);
  drawClouds(ctx, g);
  drawBuildings(ctx, g.backB, "#101d42", g.time, 0.9);
  drawBuildings(ctx, g.frontB, "#0a1330", g.time, 0.55);
  drawStringLights(ctx, g);
  drawRoof(ctx, g);

  for (const it of g.items) drawItem(ctx, it, sc);
  drawCat(ctx, g);
  drawParticles(ctx, g);
  drawPopups(ctx, g, sc);

  ctx.restore();

  if (g.redFlash > 0) {
    ctx.fillStyle = `rgba(255,72,72,${(g.redFlash * 0.3).toFixed(3)})`;
    ctx.fillRect(0, 0, w, h);
  }
  if (g.goldFlash > 0) {
    ctx.fillStyle = `rgba(255,209,102,${(g.goldFlash * 0.2).toFixed(3)})`;
    ctx.fillRect(0, 0, w, h);
  }
  drawVignette(ctx, w, h);
}

/* ---------------- background ---------------- */

function drawSky(ctx: CanvasRenderingContext2D, w: number, h: number) {
  const grd = ctx.createLinearGradient(0, 0, 0, h);
  grd.addColorStop(0, "#05091a");
  grd.addColorStop(0.55, "#0c1734");
  grd.addColorStop(1, "#1a2b58");
  ctx.fillStyle = grd;
  ctx.fillRect(0, 0, w, h);

  const warm = ctx.createRadialGradient(w / 2, h, 40, w / 2, h, Math.max(w, h) * 0.75);
  warm.addColorStop(0, "rgba(255,140,70,0.13)");
  warm.addColorStop(1, "rgba(255,140,70,0)");
  ctx.fillStyle = warm;
  ctx.fillRect(0, 0, w, h);
}

function drawStars(ctx: CanvasRenderingContext2D, g: Game) {
  for (const s of g.stars) {
    const tw = 0.35 + 0.55 * (0.5 + 0.5 * Math.sin(g.time * 1.7 + s.p));
    ctx.fillStyle = `rgba(214,230,255,${tw.toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(s.x * g.w, s.y * g.h, s.r, 0, TAU);
    ctx.fill();
  }
}

function drawMoon(ctx: CanvasRenderingContext2D, w: number, h: number, sc: number) {
  const mx = w * 0.78;
  const my = h * 0.18;
  const r = 50 * sc;

  const glow = ctx.createRadialGradient(mx, my, r * 0.4, mx, my, r * 3.1);
  glow.addColorStop(0, "rgba(255,240,200,0.22)");
  glow.addColorStop(1, "rgba(255,240,200,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(mx - r * 3.2, my - r * 3.2, r * 6.4, r * 6.4);

  ctx.fillStyle = "#ffedb8";
  ctx.beginPath();
  ctx.arc(mx, my, r, 0, TAU);
  ctx.fill();

  ctx.fillStyle = "rgba(214,185,125,0.55)";
  const craters: [number, number, number][] = [
    [-0.3, -0.22, 0.18],
    [0.24, 0.1, 0.13],
    [-0.08, 0.34, 0.1],
    [0.3, -0.34, 0.09],
  ];
  for (const [cx, cy, cr] of craters) {
    ctx.beginPath();
    ctx.arc(mx + cx * r, my + cy * r, cr * r, 0, TAU);
    ctx.fill();
  }
}

function drawClouds(ctx: CanvasRenderingContext2D, g: Game) {
  ctx.fillStyle = "rgba(23,37,79,0.6)";
  for (const c of g.clouds) {
    const span = g.w + 380;
    const x = ((c.x + g.time * c.sp) % span) - 190;
    const y = c.y * g.h;
    const s = c.sc * scaleOf(g.h);
    ctx.beginPath();
    ctx.ellipse(x, y, 66 * s, 20 * s, 0, 0, TAU);
    ctx.ellipse(x + 44 * s, y - 12 * s, 46 * s, 17 * s, 0, 0, TAU);
    ctx.ellipse(x - 46 * s, y - 8 * s, 40 * s, 15 * s, 0, 0, TAU);
    ctx.fill();
  }
}

function drawBuildings(
  ctx: CanvasRenderingContext2D,
  row: Building[],
  color: string,
  time: number,
  winAlpha: number
) {
  for (const b of row) {
    ctx.fillStyle = color;
    ctx.fillRect(b.x, b.y, b.w, b.h);

    if (b.antenna) {
      ctx.strokeStyle = color;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(b.x + b.w * 0.5, b.y);
      ctx.lineTo(b.x + b.w * 0.5, b.y - 26);
      ctx.stroke();
      const blink = 0.4 + 0.6 * (0.5 + 0.5 * Math.sin(time * 2.6 + b.x));
      ctx.fillStyle = `rgba(255,94,91,${blink.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(b.x + b.w * 0.5, b.y - 28, 2.6, 0, TAU);
      ctx.fill();
    }

    for (const wnd of b.windows) {
      if (wnd.lit) {
        ctx.fillStyle = wnd.warm
          ? `rgba(255,209,102,${(0.75 * winAlpha).toFixed(3)})`
          : `rgba(120,220,210,${(0.6 * winAlpha).toFixed(3)})`;
      } else {
        ctx.fillStyle = `rgba(255,255,255,${(0.045 * winAlpha).toFixed(3)})`;
      }
      ctx.fillRect(wnd.x, wnd.y, 9, 12);
    }
  }
}

function bulbPos(g: Game, fx: number): [number, number] {
  const sc = scaleOf(g.h);
  const y0 = 24 * sc;
  const sag = 36 * sc;
  return [fx * g.w, y0 + Math.sin(Math.PI * fx) * sag];
}

function drawStringLights(ctx: CanvasRenderingContext2D, g: Game) {
  const sc = scaleOf(g.h);
  ctx.strokeStyle = "rgba(140,160,210,0.32)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  for (let i = 0; i <= 32; i++) {
    const [x, y] = bulbPos(g, i / 32);
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();

  for (const b of g.bulbs) {
    const [x, y] = bulbPos(g, b.fx);
    const flick = 0.55 + 0.45 * Math.sin(g.time * 3 + b.ph);
    const glow = ctx.createRadialGradient(x, y, 1, x, y, 13 * sc);
    glow.addColorStop(0, `rgba(255,209,102,${(0.4 * flick).toFixed(3)})`);
    glow.addColorStop(1, "rgba(255,209,102,0)");
    ctx.fillStyle = glow;
    ctx.fillRect(x - 14 * sc, y - 14 * sc, 28 * sc, 28 * sc);
    ctx.fillStyle = "#ffd166";
    ctx.beginPath();
    ctx.arc(x, y + 3 * sc, 2.7 * sc, 0, TAU);
    ctx.fill();
  }
}

function drawRoof(ctx: CanvasRenderingContext2D, g: Game) {
  const { w, h } = g;
  const sc = scaleOf(h);
  const ry = roofLine(h);

  ctx.fillStyle = "#182044";
  ctx.fillRect(0, ry, w, h - ry);

  // coping stone
  ctx.fillStyle = "#243059";
  ctx.fillRect(0, ry, w, 11 * sc);
  ctx.fillStyle = "#3a4d94";
  ctx.fillRect(0, ry, w, 3);

  // brick seams
  ctx.strokeStyle = "rgba(0,0,0,0.22)";
  ctx.lineWidth = 1.5;
  const rowH = 17 * sc;
  let row = 0;
  for (let y = ry + 14 * sc; y < h; y += rowH, row++) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
    const off = row % 2 === 0 ? 0 : 34 * sc;
    for (let x = off; x < w; x += 68 * sc) {
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x, Math.min(y + rowH, h));
      ctx.stroke();
    }
  }

  // little antenna on our roof, left side
  const ax = w * 0.1;
  ctx.strokeStyle = "#2c3a6e";
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(ax, ry);
  ctx.lineTo(ax, ry - 64 * sc);
  ctx.moveTo(ax - 13 * sc, ry - 44 * sc);
  ctx.lineTo(ax + 13 * sc, ry - 44 * sc);
  ctx.moveTo(ax - 9 * sc, ry - 56 * sc);
  ctx.lineTo(ax + 9 * sc, ry - 56 * sc);
  ctx.stroke();
  const blink = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(g.time * 3.2));
  ctx.fillStyle = `rgba(255,94,91,${blink.toFixed(3)})`;
  ctx.beginPath();
  ctx.arc(ax, ry - 67 * sc, 3.4 * sc, 0, TAU);
  ctx.fill();
}

/* ---------------- items ---------------- */

function drawItem(ctx: CanvasRenderingContext2D, it: Item, sc: number) {
  ctx.save();
  ctx.translate(it.x, it.y);
  ctx.rotate(it.rot * (it.type === "fish" || it.type === "golden" ? 0.25 : 1));

  switch (it.type) {
    case "fish":
      drawFish(ctx, sc, "#ffb703", "#fb8500", false);
      break;
    case "golden":
      ctx.shadowColor = "#ffd166";
      ctx.shadowBlur = 18 * sc;
      drawFish(ctx, sc * 1.12, "#fff3b0", "#ffd166", true);
      ctx.shadowBlur = 0;
      drawSparkle(ctx, -14 * sc, -18 * sc, 5 * sc, it.t * 3);
      drawSparkle(ctx, 16 * sc, 10 * sc, 3.6 * sc, -it.t * 2.4);
      break;
    case "yarn": {
      const r = 15 * sc;
      ctx.fillStyle = "#ff5e5b";
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = "#ff8fa3";
      ctx.lineWidth = 2.4 * sc;
      for (let i = -1; i <= 1; i++) {
        ctx.beginPath();
        ctx.arc(i * 4 * sc, 0, r * 0.72, -1.2, 1.9);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.moveTo(10 * sc, 11 * sc);
      ctx.quadraticCurveTo(20 * sc, 18 * sc, 17 * sc, 26 * sc);
      ctx.stroke();
      ctx.fillStyle = "rgba(255,255,255,0.35)";
      ctx.beginPath();
      ctx.arc(-5 * sc, -6 * sc, 3.4 * sc, 0, TAU);
      ctx.fill();
      break;
    }
    case "cucumber": {
      const cw = 46 * sc;
      const chh = 18 * sc;
      ctx.fillStyle = "#63b845";
      ctx.beginPath();
      ctx.roundRect(-cw / 2, -chh / 2, cw, chh, chh / 2);
      ctx.fill();
      ctx.fillStyle = "#47922e";
      for (let i = -1; i <= 1; i++) {
        ctx.beginPath();
        ctx.roundRect(i * 12 * sc - 2.5 * sc, -chh / 2 + 3 * sc, 5 * sc, chh - 6 * sc, 2.5 * sc);
        ctx.fill();
      }
      ctx.fillStyle = "#8fd46f";
      ctx.beginPath();
      ctx.arc(-cw / 2 + 4 * sc, 0, 3 * sc, 0, TAU);
      ctx.arc(cw / 2 - 4 * sc, 0, 3 * sc, 0, TAU);
      ctx.fill();
      break;
    }
    case "drop": {
      const s2 = sc;
      ctx.fillStyle = "#4cc9f0";
      ctx.beginPath();
      ctx.moveTo(0, -15 * s2);
      ctx.bezierCurveTo(8 * s2, -4 * s2, 11 * s2, 2 * s2, 11 * s2, 6 * s2);
      ctx.arc(0, 6 * s2, 11 * s2, 0, Math.PI);
      ctx.bezierCurveTo(-11 * s2, 2 * s2, -8 * s2, -4 * s2, 0, -15 * s2);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,0.65)";
      ctx.beginPath();
      ctx.ellipse(-4 * s2, 4 * s2, 2.4 * s2, 4.4 * s2, 0.4, 0, TAU);
      ctx.fill();
      break;
    }
  }
  ctx.restore();
}

function drawFish(
  ctx: CanvasRenderingContext2D,
  sc: number,
  body: string,
  accent: string,
  golden: boolean
) {
  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.moveTo(-16 * sc, 0);
  ctx.lineTo(-30 * sc, -11 * sc);
  ctx.lineTo(-30 * sc, 11 * sc);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.ellipse(0, 0, 20 * sc, 11 * sc, 0, 0, TAU);
  ctx.fill();

  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.moveTo(-2 * sc, -10 * sc);
  ctx.lineTo(6 * sc, -16 * sc);
  ctx.lineTo(9 * sc, -8 * sc);
  ctx.closePath();
  ctx.fill();

  if (!golden) {
    ctx.strokeStyle = accent;
    ctx.lineWidth = 2.4 * sc;
    ctx.beginPath();
    ctx.arc(-2 * sc, 0, 9 * sc, -1.1, 1.1);
    ctx.stroke();
  }

  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.arc(11 * sc, -3 * sc, 3.2 * sc, 0, TAU);
  ctx.fill();
  ctx.fillStyle = "#0b1026";
  ctx.beginPath();
  ctx.arc(12 * sc, -3 * sc, 1.7 * sc, 0, TAU);
  ctx.fill();
}

function drawSparkle(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  rot: number
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  for (let k = 0; k < 4; k++) {
    const a = (k * Math.PI) / 2;
    ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    ctx.lineTo(Math.cos(a + Math.PI / 4) * r * 0.36, Math.sin(a + Math.PI / 4) * r * 0.36);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/* ---------------- the cat ---------------- */

function drawCat(ctx: CanvasRenderingContext2D, g: Game) {
  const c = g.cat;
  const sc = scaleOf(g.h);
  const ry = roofLine(g.h);
  const t = g.time;

  ctx.save();
  ctx.translate(c.x, ry);

  // shadow
  ctx.fillStyle = "rgba(0,0,0,0.35)";
  ctx.beginPath();
  ctx.ellipse(0, 4 * sc, 44 * sc, 9 * sc, 0, 0, TAU);
  ctx.fill();

  const flicker = c.hitT > 0 && Math.sin(t * 32) > 0.15;
  if (flicker) ctx.globalAlpha = 0.45;

  const lean = Math.max(-0.2, Math.min(0.2, c.vx / 2600));
  ctx.rotate(lean);

  const sq = c.mouthT / 0.28;
  ctx.scale(1 + sq * 0.06, 1 - sq * 0.05);

  // frenzy aura
  if (g.frenzyT > 0) {
    const pulse = 0.5 + 0.5 * Math.sin(t * 6);
    const grd = ctx.createRadialGradient(0, -60 * sc, 8 * sc, 0, -60 * sc, 100 * sc);
    grd.addColorStop(0, `rgba(255,209,102,${(0.26 + pulse * 0.1).toFixed(3)})`);
    grd.addColorStop(1, "rgba(255,209,102,0)");
    ctx.fillStyle = grd;
    ctx.fillRect(-105 * sc, -175 * sc, 210 * sc, 190 * sc);
  }

  const orange = "#f59e42";
  const dark = "#dd8227";

  // tail
  const sway = Math.sin(t * 5 + c.x * 0.01) * 11 * sc;
  ctx.strokeStyle = "#e8862e";
  ctx.lineWidth = 11 * sc;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(-30 * sc, -32 * sc);
  ctx.quadraticCurveTo(-62 * sc, -40 * sc + sway * 0.4, -60 * sc + sway * 0.3, -80 * sc + sway);
  ctx.stroke();
  ctx.fillStyle = "#c96a12";
  ctx.beginPath();
  ctx.arc(-60 * sc + sway * 0.3, -82 * sc + sway, 5.5 * sc, 0, TAU);
  ctx.fill();

  // legs
  const moving = Math.abs(c.vx) > 30;
  const step = moving ? Math.sin(c.runPhase) * 4 * sc : 0;
  ctx.fillStyle = orange;
  for (const [lx, off] of [
    [-22, 1],
    [-9, -1],
    [9, 1],
    [22, -1],
  ] as [number, number][]) {
    const lo = moving ? off * step : 0;
    ctx.beginPath();
    ctx.roundRect((lx - 6) * sc, -16 * sc + Math.max(0, lo), 12 * sc, 16 * sc - Math.max(0, lo), 5 * sc);
    ctx.fill();
  }

  // body
  ctx.fillStyle = orange;
  ctx.beginPath();
  ctx.ellipse(0, -44 * sc, 36 * sc, 33 * sc, 0, 0, TAU);
  ctx.fill();

  // back stripes
  ctx.strokeStyle = dark;
  ctx.lineWidth = 5.5 * sc;
  ctx.lineCap = "round";
  for (let i = 0; i < 3; i++) {
    const sx = (-16 + i * 13) * sc;
    ctx.beginPath();
    ctx.moveTo(sx, -72 * sc);
    ctx.quadraticCurveTo(sx + 5 * sc, -56 * sc, sx, -44 * sc);
    ctx.stroke();
  }

  // belly
  ctx.fillStyle = "#ffdfae";
  ctx.beginPath();
  ctx.ellipse(c.facing * 9 * sc, -38 * sc, 17 * sc, 20 * sc, 0, 0, TAU);
  ctx.fill();

  // head
  const hx = c.facing * 9 * sc;
  const hy = -90 * sc;
  const hr = 27 * sc;

  // ears
  for (const side of [-1, 1]) {
    ctx.fillStyle = orange;
    ctx.beginPath();
    ctx.moveTo(hx + side * 24 * sc, hy - 8 * sc);
    ctx.lineTo(hx + side * 17 * sc, hy - 37 * sc);
    ctx.lineTo(hx + side * 2 * sc, hy - 21 * sc);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#ff9db0";
    ctx.beginPath();
    ctx.moveTo(hx + side * 20 * sc, hy - 12 * sc);
    ctx.lineTo(hx + side * 16 * sc, hy - 30 * sc);
    ctx.lineTo(hx + side * 7 * sc, hy - 20 * sc);
    ctx.closePath();
    ctx.fill();
  }

  ctx.fillStyle = orange;
  ctx.beginPath();
  ctx.arc(hx, hy, hr, 0, TAU);
  ctx.fill();

  // forehead stripes
  ctx.strokeStyle = dark;
  ctx.lineWidth = 4 * sc;
  for (const off of [-7, 0, 7]) {
    ctx.beginPath();
    ctx.moveTo(hx + off * sc, hy - 26 * sc);
    ctx.lineTo(hx + off * sc, hy - 16 * sc);
    ctx.stroke();
  }

  // collar + tag
  ctx.strokeStyle = "#2ec4b6";
  ctx.lineWidth = 6 * sc;
  ctx.beginPath();
  ctx.ellipse(hx, hy + 18 * sc, 17 * sc, 8 * sc, 0, 0.15, Math.PI - 0.15);
  ctx.stroke();
  ctx.fillStyle = "#ffd166";
  ctx.beginPath();
  ctx.arc(hx, hy + 27 * sc, 4 * sc, 0, TAU);
  ctx.fill();

  // eyes
  const eyeY = hy - 3 * sc;
  if (c.blinkT > 0) {
    ctx.strokeStyle = "#26160a";
    ctx.lineWidth = 2.4 * sc;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(hx + side * 11 * sc - 5 * sc, eyeY);
      ctx.lineTo(hx + side * 11 * sc + 5 * sc, eyeY);
      ctx.stroke();
    }
  } else {
    for (const side of [-1, 1]) {
      const ex = hx + side * 11 * sc;
      ctx.fillStyle = g.frenzyT > 0 ? "#ffe08a" : "#cdea4a";
      ctx.beginPath();
      ctx.ellipse(ex, eyeY, 6.4 * sc, 7.4 * sc, 0, 0, TAU);
      ctx.fill();
      ctx.fillStyle = "#1c1207";
      ctx.beginPath();
      ctx.ellipse(ex + c.facing * 1.4 * sc, eyeY, 2 * sc, 5.6 * sc, 0, 0, TAU);
      ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,0.9)";
      ctx.beginPath();
      ctx.arc(ex - 1.8 * sc, eyeY - 2.6 * sc, 1.4 * sc, 0, TAU);
      ctx.fill();
    }
  }

  // nose + mouth
  ctx.fillStyle = "#ff7d92";
  ctx.beginPath();
  ctx.moveTo(hx - 3.4 * sc, hy + 6 * sc);
  ctx.lineTo(hx + 3.4 * sc, hy + 6 * sc);
  ctx.lineTo(hx, hy + 10 * sc);
  ctx.closePath();
  ctx.fill();

  if (c.mouthT > 0) {
    const open = c.mouthT / 0.28;
    ctx.fillStyle = "#5b2b20";
    ctx.beginPath();
    ctx.ellipse(hx, hy + 15 * sc, 6.4 * sc, 6.4 * sc * open, 0, 0, TAU);
    ctx.fill();
    ctx.fillStyle = "#ff8fa3";
    ctx.beginPath();
    ctx.ellipse(hx, hy + 17.5 * sc, 3.6 * sc, 3 * sc * open, 0, 0, TAU);
    ctx.fill();
  } else {
    ctx.strokeStyle = "#a34d1e";
    ctx.lineWidth = 1.7 * sc;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(hx + side * 3.4 * sc, hy + 11 * sc, 3.6 * sc, 0.15, Math.PI - 0.5);
      ctx.stroke();
    }
  }

  // whiskers
  ctx.strokeStyle = "rgba(255,255,255,0.6)";
  ctx.lineWidth = 1.3 * sc;
  for (const side of [-1, 1]) {
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.moveTo(hx + side * 16 * sc, hy + 7 * sc + i * 3.4 * sc);
      ctx.lineTo(hx + side * 40 * sc, hy + 4 * sc + i * 6.5 * sc);
      ctx.stroke();
    }
  }

  ctx.restore();
}

/* ---------------- fx ---------------- */

function drawParticles(ctx: CanvasRenderingContext2D, g: Game) {
  for (const p of g.parts) {
    const a = Math.max(0, Math.min(1, p.life / p.max));
    ctx.globalAlpha = a;
    ctx.fillStyle = p.color;
    if (p.shape === "dot") {
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * (0.5 + a * 0.5), 0, TAU);
      ctx.fill();
    } else if (p.shape === "spark") {
      ctx.strokeStyle = p.color;
      ctx.lineWidth = Math.max(1, p.size * 0.55);
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x - p.vx * 0.035, p.y - p.vy * 0.035);
      ctx.stroke();
    } else {
      drawSparkle(ctx, p.x, p.y, p.size * 1.5 * a + 1, p.life * 5);
    }
  }
  ctx.globalAlpha = 1;
}

function drawPopups(ctx: CanvasRenderingContext2D, g: Game, sc: number) {
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  for (const p of g.pops) {
    const a = Math.max(0, Math.min(1, (p.life / p.max) * 1.8));
    const size = p.size * Math.max(0.75, sc);
    ctx.font = `${size}px Bungee, sans-serif`;
    ctx.globalAlpha = a;
    ctx.lineWidth = 5;
    ctx.lineJoin = "round";
    ctx.strokeStyle = "rgba(6,10,26,0.85)";
    ctx.strokeText(p.text, p.x, p.y);
    ctx.fillStyle = p.color;
    ctx.fillText(p.text, p.x, p.y);
  }
  ctx.globalAlpha = 1;
}

function drawVignette(ctx: CanvasRenderingContext2D, w: number, h: number) {
  const grd = ctx.createRadialGradient(
    w / 2,
    h * 0.45,
    Math.min(w, h) * 0.42,
    w / 2,
    h * 0.5,
    Math.max(w, h) * 0.78
  );
  grd.addColorStop(0, "rgba(3,6,18,0)");
  grd.addColorStop(1, "rgba(3,6,18,0.5)");
  ctx.fillStyle = grd;
  ctx.fillRect(0, 0, w, h);
}
