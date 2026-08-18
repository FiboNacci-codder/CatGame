import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  buildScenery,
  createGame,
  hudOf,
  startRun,
  toMenu,
  togglePause,
  update,
} from "./game/engine";
import type { Game, HudData, Phase } from "./game/engine";
import { render } from "./game/render";
import { initAudio, playSfx, setMuted } from "./game/audio";

/* ================= inline SVG icons (no emoji, no assets) ================= */

const PawIcon = ({ className = "" }: { className?: string }) => (
  <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden>
    <ellipse cx="12" cy="15.5" rx="5.8" ry="4.8" />
    <circle cx="5.2" cy="10.8" r="2.3" />
    <circle cx="9.8" cy="6.6" r="2.4" />
    <circle cx="14.2" cy="6.6" r="2.4" />
    <circle cx="18.8" cy="10.8" r="2.3" />
  </svg>
);

const FishIcon = ({
  body = "#ffb703",
  accent = "#fb8500",
  className = "",
}: {
  body?: string;
  accent?: string;
  className?: string;
}) => (
  <svg viewBox="0 0 32 24" className={className} aria-hidden>
    <path d="M10 12 L2 5.5 V18.5 Z" fill={accent} />
    <ellipse cx="18" cy="12" rx="11" ry="6.8" fill={body} />
    <path d="M16 5.5 L21 2.5 L22.5 6 Z" fill={accent} />
    <circle cx="23.5" cy="10" r="1.7" fill="#0b1026" />
  </svg>
);

const YarnIcon = ({ className = "" }: { className?: string }) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden>
    <circle cx="12" cy="11" r="8" fill="#ff5e5b" />
    <path
      d="M6 8 Q12 5 18 8 M5.5 12 Q12 8.5 18.5 12 M7 15.5 Q12 12.5 17 15.5"
      stroke="#ff8fa3"
      strokeWidth="1.7"
      fill="none"
      strokeLinecap="round"
    />
    <path d="M16 17 Q21 19 20 22" stroke="#ff8fa3" strokeWidth="1.7" fill="none" strokeLinecap="round" />
  </svg>
);

const CucumberIcon = ({ className = "" }: { className?: string }) => (
  <svg viewBox="0 0 32 24" className={className} aria-hidden>
    <rect x="3" y="7" width="26" height="10" rx="5" fill="#63b845" />
    <rect x="9" y="9" width="3" height="6" rx="1.5" fill="#47922e" />
    <rect x="14.5" y="9" width="3" height="6" rx="1.5" fill="#47922e" />
    <rect x="20" y="9" width="3" height="6" rx="1.5" fill="#47922e" />
  </svg>
);

const DropIcon = ({ className = "" }: { className?: string }) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden>
    <path
      d="M12 2.5 C15 7 18.5 10 18.5 14 A6.5 6.5 0 0 1 5.5 14 C5.5 10 9 7 12 2.5 Z"
      fill="#4cc9f0"
    />
    <ellipse cx="9.5" cy="13.5" rx="1.6" ry="2.6" fill="rgba(255,255,255,0.7)" transform="rotate(18 9.5 13.5)" />
  </svg>
);

const Chevron = ({ dir, className = "" }: { dir: "l" | "r"; className?: string }) => (
  <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    {dir === "l" ? <polyline points="14.5 5 7.5 12 14.5 19" /> : <polyline points="9.5 5 16.5 12 9.5 19" />}
  </svg>
);

const PauseIcon = ({ className = "" }: { className?: string }) => (
  <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden>
    <rect x="6" y="4.5" width="4.4" height="15" rx="1" />
    <rect x="13.6" y="4.5" width="4.4" height="15" rx="1" />
  </svg>
);

const SoundIcon = ({ muted, className = "" }: { muted: boolean; className?: string }) => (
  <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d="M4 9.5 H7.5 L12.5 5 V19 L7.5 14.5 H4 Z" fill="currentColor" stroke="none" />
    {muted ? (
      <>
        <line x1="16" y1="9.5" x2="21" y2="14.5" />
        <line x1="21" y1="9.5" x2="16" y2="14.5" />
      </>
    ) : (
      <>
        <path d="M15.5 9 A4.2 4.2 0 0 1 15.5 15" />
        <path d="M18 6.5 A8 8 0 0 1 18 17.5" />
      </>
    )}
  </svg>
);

/* ================= tiny HUD atoms ================= */

const LegendRow = ({
  icon,
  name,
  desc,
  value,
  valueClass,
}: {
  icon: ReactNode;
  name: string;
  desc: string;
  value: string;
  valueClass: string;
}) => (
  <div className="flex items-center gap-3 py-2">
    <span className="w-9 shrink-0">{icon}</span>
    <span className="min-w-0">
      <span className="block text-[13px] font-black tracking-wide leading-tight">{name}</span>
      <span className="block text-[11px] font-semibold text-dim leading-tight">{desc}</span>
    </span>
    <span className={`ml-auto font-display text-[13px] shrink-0 ${valueClass}`}>{value}</span>
  </div>
);

interface FinalStats {
  caught: number;
  missed: number;
  maxCombo: number;
  newBest: boolean;
}

const INITIAL_HUD: HudData = {
  score: 0,
  best: 0,
  lives: 9,
  level: 1,
  combo: 0,
  mult: 1,
  comboT: 0,
  frenzy: false,
};

/* ================= main component ================= */

export default function App() {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const gameRef = useRef<Game | null>(null);
  const hudKeyRef = useRef("");

  const [phase, setPhase] = useState<Phase>("menu");
  const [hud, setHud] = useState<HudData>(INITIAL_HUD);
  const [muted, setMutedUI] = useState(false);
  const [stats, setStats] = useState<FinalStats>({ caught: 0, missed: 0, maxCombo: 0, newBest: false });

  /* ------- actions (ref-based, safe inside listeners) ------- */
  const doStart = () => {
    const g = gameRef.current;
    if (!g) return;
    initAudio();
    playSfx("start");
    startRun(g);
  };
  const doPauseToggle = () => {
    const g = gameRef.current;
    if (!g) return;
    if (g.phase === "playing" || g.phase === "paused") {
      playSfx("click");
      togglePause(g);
    }
  };
  const doMenu = () => {
    const g = gameRef.current;
    if (!g) return;
    playSfx("click");
    toMenu(g);
  };
  const doMute = () => {
    const next = !muted;
    setMuted(next);
    setMutedUI(next);
    if (!next) playSfx("click");
  };

  /* ------- engine boot ------- */
  useEffect(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    if (!wrap || !canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    if (document.fonts) void document.fonts.load('16px "Bungee"');

    const onPhaseChange = (p: Phase) => {
      setPhase(p);
      const g = gameRef.current;
      if (g && p === "gameover") {
        setStats({ caught: g.caught, missed: g.missed, maxCombo: g.maxCombo, newBest: g.newBest });
      }
    };

    const rect = wrap.getBoundingClientRect();
    const g = createGame(rect.width, rect.height, onPhaseChange, (n, a) => playSfx(n, a));
    gameRef.current = g;

    const fit = () => {
      const r = wrap.getBoundingClientRect();
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.max(1, Math.round(r.width * dpr));
      canvas.height = Math.max(1, Math.round(r.height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.w = r.width;
      g.h = r.height;
      g.cat.x = Math.min(Math.max(g.cat.x, 46), r.width - 46);
      if (g.phase === "menu") g.cat.x = r.width / 2;
      buildScenery(g);
    };
    fit();

    let raf = 0;
    let last = performance.now();
    const loop = (now: number) => {
      const dt = Math.min(1 / 30, (now - last) / 1000);
      last = now;
      update(g, dt);
      render(ctx, g);
      const hd = hudOf(g);
      const key = `${hd.score}|${hd.best}|${hd.lives}|${hd.level}|${hd.combo}|${hd.mult}|${Math.round(hd.comboT * 20)}|${hd.frenzy}`;
      if (key !== hudKeyRef.current) {
        hudKeyRef.current = key;
        setHud(hd);
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);

    const onKey = (e: KeyboardEvent) => {
      const game = gameRef.current;
      if (!game) return;
      const k = e.key;
      if (k === "ArrowLeft" || k === "ArrowRight" || k === "ArrowUp" || k === "ArrowDown" || k === " ") {
        e.preventDefault();
      }
      if (k === "ArrowLeft" || k === "a" || k === "A") game.input.left = e.type === "keydown";
      if (k === "ArrowRight" || k === "d" || k === "D") game.input.right = e.type === "keydown";
      if (e.type === "keydown" && !e.repeat) {
        if (k === " " || k === "Enter") {
          if (game.phase === "menu" || game.phase === "gameover") doStart();
        } else if (k === "p" || k === "P" || k === "Escape") {
          doPauseToggle();
        } else if (k === "m" || k === "M") {
          doMuteRef();
        }
      }
    };
    const doMuteRef = () => {
      setMutedUI((m) => {
        const next = !m;
        setMuted(next);
        return next;
      });
    };

    const onVis = () => {
      const game = gameRef.current;
      if (document.hidden && game && game.phase === "playing") togglePause(game);
    };

    window.addEventListener("keydown", onKey);
    window.addEventListener("keyup", onKey);
    window.addEventListener("resize", fit);
    document.addEventListener("visibilitychange", onVis);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("keyup", onKey);
      window.removeEventListener("resize", fit);
      document.removeEventListener("visibilitychange", onVis);
      gameRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const press = (dir: "left" | "right", v: boolean) => () => {
    const g = gameRef.current;
    if (g) g.input[dir] = v;
  };

  const inGame = phase !== "menu";

  return (
    <div ref={wrapRef} className="relative h-full w-full overflow-hidden bg-night-900">
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />

      {/* ============================ HUD ============================ */}
      {inGame && (
        <div className="pointer-events-none absolute inset-0 z-10">
          {/* top-left: score + combo */}
          <div className="absolute left-3 top-3 md:left-5 md:top-5 flex flex-col items-start gap-2">
            <div className="hud-panel px-4 py-2.5">
              <div className="hud-label">SCORE</div>
              <div
                key={hud.score}
                className="anim-pop font-display text-[26px] leading-none text-gold md:text-[34px]"
              >
                {hud.score}
              </div>
            </div>
            {hud.frenzy && (
              <div
                className="hud-chip anim-frenzy"
                style={{ background: "#ffd166", color: "#241203", borderColor: "transparent" }}
              >
                FRENZY ×2
              </div>
            )}
            {hud.combo >= 2 && (
              <div key={hud.combo} className="hud-chip anim-chip w-fit">
                <span className="text-marm">×{hud.mult}</span> COMBO {hud.combo}
                <span className="mt-1 block h-[3px] w-full bg-night-900">
                  <span
                    className="block h-full bg-marm transition-[width] duration-100 ease-linear"
                    style={{ width: `${Math.round(hud.comboT * 100)}%` }}
                  />
                </span>
              </div>
            )}
          </div>

          {/* top-right: best, level, lives, buttons */}
          <div className="absolute right-3 top-3 md:right-5 md:top-5 flex flex-col items-end gap-2">
            <div className="flex items-start gap-2">
              <div className="hud-panel px-3.5 py-2 text-right">
                <div className="hud-label">BEST</div>
                <div className="font-display text-[15px] leading-tight text-tealc md:text-[18px]">
                  {hud.best}
                </div>
              </div>
              <div className="hud-panel px-3.5 py-2 text-right">
                <div className="hud-label">LEVEL</div>
                <div className="font-display text-[15px] leading-tight text-ink md:text-[18px]">
                  {hud.level}
                </div>
              </div>
            </div>
            <div className="hud-panel flex max-w-[190px] flex-wrap justify-end gap-[5px] px-3 py-2.5">
              {Array.from({ length: 9 }).map((_, i) => (
                <PawIcon
                  key={i}
                  className={`h-[15px] w-[15px] ${i < hud.lives ? "text-marm" : "text-line opacity-60"}`}
                />
              ))}
            </div>
            <div className="pointer-events-auto flex gap-2">
              <button className="btn-icon" onClick={doPauseToggle} aria-label="Pause">
                <PauseIcon className="h-4 w-4" />
              </button>
              <button className="btn-icon" onClick={doMute} aria-label="Toggle sound">
                <SoundIcon muted={muted} className="h-4.5 w-4.5" />
              </button>
            </div>
          </div>

          {/* bottom hint */}
          <div className="fine-only absolute bottom-3 left-1/2 -translate-x-1/2 text-[10px] font-extrabold tracking-[0.24em] text-dim/70">
            ← → MOVE&ensp;·&ensp;P PAUSE&ensp;·&ensp;M SOUND
          </div>

          {/* touch controls */}
          {phase === "playing" && (
            <>
              <button
                className="touch-btn touch-only absolute bottom-6 left-5"
                onPointerDown={press("left", true)}
                onPointerUp={press("left", false)}
                onPointerLeave={press("left", false)}
                onPointerCancel={press("left", false)}
                onContextMenu={(e) => e.preventDefault()}
                aria-label="Move left"
              >
                <Chevron dir="l" className="h-9 w-9" />
              </button>
              <button
                className="touch-btn touch-only absolute bottom-6 right-5"
                onPointerDown={press("right", true)}
                onPointerUp={press("right", false)}
                onPointerLeave={press("right", false)}
                onPointerCancel={press("right", false)}
                onContextMenu={(e) => e.preventDefault()}
                aria-label="Move right"
              >
                <Chevron dir="r" className="h-9 w-9" />
              </button>
            </>
          )}
        </div>
      )}

      {/* ============================ START ============================ */}
      {phase === "menu" && (
        <div
          className="absolute inset-0 z-20 overflow-y-auto"
          style={{
            background:
              "linear-gradient(100deg, rgba(5,9,26,0.88) 0%, rgba(5,9,26,0.55) 48%, rgba(5,9,26,0.2) 100%)",
          }}
          onClick={doStart}
        >
          <div className="flex min-h-full items-center">
            <div className="mx-auto grid w-full max-w-6xl items-center gap-10 px-6 py-10 md:px-12 lg:grid-cols-[1.15fr_0.85fr]">
              {/* left: identity */}
              <div className="anim-fade-up">
                <div className="hud-chip w-fit" style={{ color: "#ff5e5b", borderColor: "#a3221f" }}>
                  ROOFTOP ARCADE
                </div>
                <h1 className="font-display mt-5 leading-[0.88]">
                  <span className="title-shadow-orange block text-[19vw] text-marm lg:text-[104px]">
                    WHISKER
                  </span>
                  <span className="title-shadow-teal block pl-[0.55em] text-[19vw] text-tealc lg:pl-14 lg:text-[104px]">
                    DASH
                  </span>
                </h1>
                <p className="mt-5 max-w-md text-[15px] font-bold leading-relaxed text-dim md:text-base">
                  A midnight snack-catching frenzy above the sleeping city. Slide left and
                  right, stack combos, and guard your nine lives from cucumbers and cold rain.
                </p>
                <div className="mt-7 flex flex-wrap items-center gap-4">
                  <button className="btn-arcade text-[17px]" onClick={doStart}>
                    START THE HUNT
                    <span className="keycap" style={{ background: "#00000022", borderColor: "#00000033" }}>
                      SPACE
                    </span>
                  </button>
                  {hud.best > 0 && (
                    <div className="hud-chip anim-float" style={{ color: "#ffd166" }}>
                      BEST {hud.best}
                    </div>
                  )}
                </div>
                <div className="fine-only mt-5 flex items-center gap-2 text-[12px] font-bold text-dim">
                  <span className="keycap">←</span>
                  <span className="keycap">→</span>
                  <span className="ml-1">move the cat</span>
                  <span className="mx-2 text-line">|</span>
                  <span className="keycap">P</span>
                  <span className="ml-1">pause</span>
                </div>
              </div>

              {/* right: how to play */}
              <div className="panel anim-fade-up px-6 py-5 md:px-7" style={{ animationDelay: "90ms" }}>
                <div className="font-display flex items-center justify-between text-[14px] tracking-wide text-ink">
                  HOW TO PLAY
                  <PawIcon className="h-5 w-5 text-marm" />
                </div>
                <div className="mt-1 h-[2px] w-full bg-gradient-to-r from-marm via-coral to-transparent" />
                <div className="mt-3 divide-y divide-line/40">
                  <LegendRow
                    icon={<FishIcon className="w-9" />}
                    name="FISH"
                    desc="Fresh from the market stalls"
                    value="+10"
                    valueClass="text-gold"
                  />
                  <LegendRow
                    icon={<YarnIcon className="w-8" />}
                    name="YARN BALL"
                    desc="A classic for a reason"
                    value="+25"
                    valueClass="text-[#ff8fa3]"
                  />
                  <LegendRow
                    icon={<FishIcon body="#fff3b0" accent="#ffd166" className="w-9 drop-shadow-[0_0_8px_rgba(255,209,102,0.8)]" />}
                    name="GOLDEN FISH"
                    desc="Rare — triggers FRENZY ×2"
                    value="+100"
                    valueClass="text-gold"
                  />
                  <LegendRow
                    icon={<CucumberIcon className="w-9" />}
                    name="CUCUMBER"
                    desc="Cats fear it. Don't touch."
                    value="−1 LIFE"
                    valueClass="text-coral"
                  />
                  <LegendRow
                    icon={<DropIcon className="w-7" />}
                    name="RAIN DROP"
                    desc="Cats hate water. Obviously."
                    value="−1 LIFE"
                    valueClass="text-coral"
                  />
                </div>
                <p className="mt-4 text-[11.5px] font-bold leading-relaxed text-dim">
                  Chain catches within 3 seconds to build a combo — multiplier up to{" "}
                  <span className="text-marm">×5</span>. Every{" "}
                  <span className="text-tealc">350 points</span> the rooftop gets faster.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ============================ PAUSE ============================ */}
      {phase === "paused" && (
        <div className="absolute inset-0 z-20 flex items-center justify-center bg-[rgba(5,8,22,0.66)] px-4">
          <div className="panel anim-pop px-10 py-9 text-center md:px-14">
            <div className="hud-label">INTERMISSION</div>
            <h2 className="font-display title-shadow-teal mt-2 text-4xl text-tealc md:text-5xl">
              PAUSED
            </h2>
            <p className="mt-3 text-sm font-bold text-dim">The fish hang frozen in mid-air.</p>
            <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
              <button className="btn-arcade" onClick={doPauseToggle}>
                RESUME
                <span className="keycap" style={{ background: "#00000022", borderColor: "#00000033" }}>
                  P
                </span>
              </button>
              <button className="btn-ghost" onClick={doMenu}>
                QUIT TO ROOF
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ============================ GAME OVER ============================ */}
      {phase === "gameover" && (
        <div className="absolute inset-0 z-20 flex items-center justify-center bg-[rgba(5,8,22,0.72)] px-4">
          <div className="panel anim-pop relative w-full max-w-lg px-7 py-9 text-center md:px-12">
            {stats.newBest && (
              <div
                className="anim-badge font-display absolute -top-4 right-6 bg-gold px-3.5 py-1.5 text-[12px] text-night-900"
                style={{
                  clipPath:
                    "polygon(0 0, calc(100% - 8px) 0, 100% 8px, 100% 100%, 8px 100%, 0 calc(100% - 8px))",
                }}
              >
                NEW BEST!
              </div>
            )}
            <div className="hud-label">GAME OVER</div>
            <h2 className="font-display title-shadow-coral mt-2 text-[32px] leading-none text-coral md:text-[44px]">
              NINE LIVES SPENT
            </h2>

            <div className="mt-7">
              <div className="hud-label">FINAL SCORE</div>
              <div className="font-display mt-1 text-[56px] leading-none text-gold md:text-[72px]">
                {hud.score}
              </div>
              <div className="mt-2 text-[12px] font-extrabold tracking-[0.18em] text-dim">
                BEST {hud.best}
              </div>
            </div>

            <div className="mt-7 grid grid-cols-3 gap-2">
              {[
                { label: "CAUGHT", value: stats.caught, cls: "text-marm" },
                { label: "TOP COMBO", value: `×${stats.maxCombo}`, cls: "text-tealc" },
                { label: "DROPPED", value: stats.missed, cls: "text-coral" },
              ].map((s) => (
                <div key={s.label} className="hud-panel px-2 py-3">
                  <div className={`font-display text-[20px] leading-none ${s.cls}`}>{s.value}</div>
                  <div className="hud-label mt-1.5">{s.label}</div>
                </div>
              ))}
            </div>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <button className="btn-arcade btn-coral" onClick={doStart}>
                HUNT AGAIN
                <span className="keycap" style={{ background: "#00000022", borderColor: "#00000033" }}>
                  SPACE
                </span>
              </button>
              <button className="btn-ghost" onClick={doMenu}>
                MENU
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
