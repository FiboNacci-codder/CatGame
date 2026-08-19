// Tiny WebAudio synth for game feedback. No assets, all procedural.

export type SfxName =
  | "catch"
  | "golden"
  | "bad"
  | "miss"
  | "level"
  | "over"
  | "start"
  | "click";

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let muted = false;

function ac(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!ctx) {
    const AC =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.5;
    master.connect(ctx.destination);
  }
  if (ctx.state === "suspended") void ctx.resume();
  return ctx;
}

export function initAudio() {
  ac();
}

export function setMuted(m: boolean) {
  muted = m;
  if (ctx && master) {
    master.gain.setTargetAtTime(m ? 0 : 0.5, ctx.currentTime, 0.02);
  }
}

function tone(
  f0: number,
  f1: number,
  dur: number,
  type: OscillatorType,
  vol: number,
  delay = 0
) {
  const c = ac();
  if (!c || !master || muted) return;
  const t0 = c.currentTime + delay;
  const osc = c.createOscillator();
  const gn = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(Math.max(1, f0), t0);
  osc.frequency.exponentialRampToValueAtTime(Math.max(1, f1), t0 + dur);
  gn.gain.setValueAtTime(0.0001, t0);
  gn.gain.linearRampToValueAtTime(vol, t0 + 0.01);
  gn.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gn);
  gn.connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.03);
}

export function playSfx(name: SfxName, arg = 0) {
  switch (name) {
    case "catch": {
      const f = 430 * Math.pow(1.05, Math.min(arg, 24));
      tone(f, f * 1.55, 0.09, "square", 0.15);
      tone(f * 2, f * 2.3, 0.07, "triangle", 0.08, 0.02);
      break;
    }
    case "golden":
      [660, 880, 1175, 1568].forEach((f, i) =>
        tone(f, f * 1.18, 0.12, "square", 0.13, i * 0.055)
      );
      break;
    case "bad":
      tone(170, 52, 0.28, "sawtooth", 0.2);
      tone(95, 38, 0.3, "square", 0.13, 0.02);
      break;
    case "miss":
      tone(250, 150, 0.11, "sine", 0.09);
      break;
    case "level":
      [523, 659, 784, 1046].forEach((f, i) =>
        tone(f, f, 0.11, "triangle", 0.15, i * 0.065)
      );
      break;
    case "over":
      [392, 311, 247, 175].forEach((f, i) =>
        tone(f, f * 0.9, 0.24, "sawtooth", 0.14, i * 0.17)
      );
      break;
    case "start":
      [392, 523, 659, 784].forEach((f, i) =>
        tone(f, f, 0.09, "square", 0.11, i * 0.055)
      );
      break;
    case "click":
      tone(660, 520, 0.055, "square", 0.09);
      break;
  }
}
