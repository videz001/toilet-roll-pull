// Next, React
import { FC, useState } from 'react';
import pkg from '../../../package.json';
import React from 'react';

// ❌ DO NOT EDIT ANYTHING ABOVE THIS LINE

export const HomeView: FC = () => {
  return (
    <div className="flex min-h-screen flex-col bg-black text-white">
      {/* HEADER – fake Scrolly feed tabs */}
      <header className="flex items-center justify-center border-b border-white/10 py-3">
        <div className="flex items-center gap-2 rounded-full bg-white/5 px-2 py-1 text-[11px]">
          <button className="rounded-full bg-slate-900 px-3 py-1 font-semibold text-white">
            Feed
          </button>
          <button className="rounded-full px-3 py-1 text-slate-400">
            Casino
          </button>
          <button className="rounded-full px-3 py-1 text-slate-400">
            Kids
          </button>
        </div>
      </header>

      {/* MAIN – central game area (phone frame) */}
      <main className="flex flex-1 items-center justify-center px-4 py-3">
        <div className="relative aspect-[9/16] w-full max-w-sm overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-b from-slate-900 via-slate-950 to-slate-900 shadow-[0_0_40px_rgba(56,189,248,0.35)]">
          {/* Fake “feed card” top bar inside the phone */}
          <div className="flex items-center justify-between px-3 py-2 text-[10px] text-slate-400">
            <span className="rounded-full bg-white/5 px-2 py-1 text-[9px] uppercase tracking-wide">
              Scrolly Game
            </span>
            <span className="text-[9px] opacity-70">#NoCodeJam</span>
          </div>

          {/* The game lives INSIDE this phone frame */}
          <div className="flex h-[calc(100%-26px)] flex-col items-center justify-start px-3 pb-3 pt-1">
            <GameSandbox />
          </div>
        </div>
      </main>

      {/* FOOTER – tiny version text */}
      <footer className="flex h-5 items-center justify-center border-t border-white/10 px-2 text-[9px] text-slate-500">
        <span>Scrolly · v{pkg.version}</span>
      </footer>
    </div>
  );
};

// ✅ THIS IS THE ONLY PART YOU EDIT FOR THE JAM
// Replace this entire GameSandbox component with the one AI generates.
// Keep the name `GameSandbox` and the `FC` type.

const GameSandbox: FC = () => {
  const [status, setStatus] = React.useState<"ready" | "playing" | "roundWon" | "over">("ready");
  const [score, setScore] = React.useState(0);
  const [round, setRound] = React.useState(1);
  const [target, setTarget] = React.useState(12);
  const [pulled, setPulled] = React.useState(0);
  const [timeLeftMs, setTimeLeftMs] = React.useState(7000);
  const [lastOutcome, setLastOutcome] = React.useState<"WIN" | "TIME" | "OVERPULL" | null>(null);

  const [rollW, setRollW] = React.useState(142);
  const [tearSeed, setTearSeed] = React.useState(0);
  const [tearFalling, setTearFalling] = React.useState(false);

  const startYRef = React.useRef<number | null>(null);
  const gestureConsumedRef = React.useRef(false);
  const tickRef = React.useRef<number | null>(null);
  const overlayTimerRef = React.useRef<number | null>(null);
  const cardRef = React.useRef<HTMLDivElement | null>(null);

  const FROG_IMG = "https://i.ibb.co/YBWZ63hn/toilet-fwog.png";
  const ROLL_FIXED_IMG = "https://i.ibb.co/kgXLNNbq/main.png";
  const ROLL_EXT_IMG = "https://i.ibb.co/dsvcpfSg/roll.png";

  const ROLL_SCALE = 0.5; // ✅ shrink both roll images by 50%

  const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n));

  const newTarget = (r: number) => {
    const min = 8;
    const max = 24;
    const bias = clamp(Math.floor((r - 1) * 0.7), 0, 8);
    const t = min + Math.floor(Math.random() * (max - min + 1));
    return clamp(t + bias, min, max + 8);
  };

  const roundTimeMs = (r: number) => {
    const base = 7600;
    const dec = Math.floor((r - 1) * 300);
    return clamp(base - dec, 4200, 7600);
  };

  const clearOverlayTimers = () => {
    if (overlayTimerRef.current) {
      window.clearTimeout(overlayTimerRef.current);
      overlayTimerRef.current = null;
    }
  };

  const stopTick = () => {
    if (tickRef.current) {
      window.clearInterval(tickRef.current);
      tickRef.current = null;
    }
  };

  // Tune roll width for iPhone 14 Pro Max (430px CSS width) + clamp to card width
  React.useEffect(() => {
    const compute = () => {
      const vw = typeof window !== "undefined" ? window.innerWidth : 390;
      const isIphone14ProMaxLike = vw >= 420 && vw <= 450;
      const base = isIphone14ProMaxLike ? 158 : vw >= 390 ? 148 : 136;

      const cardW = cardRef.current?.clientWidth ?? 360;
      const maxAllowed = Math.floor(cardW * 0.46);
      const tuned = clamp(base, 120, clamp(maxAllowed, 132, 186));
      setRollW(tuned);
    };

    compute();
    window.addEventListener("resize", compute);
    return () => window.removeEventListener("resize", compute);
  }, []);

  const hardReset = React.useCallback(() => {
    stopTick();
    clearOverlayTimers();
    setTearFalling(false);
    setTearSeed(0);

    setStatus("ready");
    setScore(0);
    setRound(1);
    const t = newTarget(1);
    setTarget(t);
    setPulled(0);
    setTimeLeftMs(roundTimeMs(1));
    setLastOutcome(null);
  }, []);

  const begin = React.useCallback(() => {
    stopTick();
    clearOverlayTimers();
    setTearFalling(false);
    setTearSeed(0);

    const r = 1;
    const t = newTarget(r);
    setRound(r);
    setScore(0);
    setTarget(t);
    setPulled(0);
    setLastOutcome(null);

    setStatus("playing");
    setTimeLeftMs(roundTimeMs(r));
  }, []);

  const nextRound = React.useCallback(() => {
    stopTick();
    clearOverlayTimers();
    setTearFalling(false);
    setTearSeed(0);

    const r = round + 1;
    const t = newTarget(r);
    setRound(r);
    setTarget(t);
    setPulled(0);
    setLastOutcome(null);

    setStatus("playing");
    setTimeLeftMs(roundTimeMs(r));
  }, [round]);

  const gameOver = React.useCallback((reason: "TIME" | "OVERPULL") => {
    setStatus("over");
    setLastOutcome(reason);
  }, []);

  const winRound = React.useCallback(() => {
    setStatus("roundWon");
    setLastOutcome("WIN");
    setScore((s) => s + 1);
  }, []);

  React.useEffect(() => {
    if (status !== "playing") {
      stopTick();
      return;
    }

    const startedAt = Date.now();
    const initial = timeLeftMs;

    tickRef.current = window.setInterval(() => {
      const elapsed = Date.now() - startedAt;
      const left = Math.max(0, initial - elapsed);
      setTimeLeftMs(left);
      if (left <= 0) {
        stopTick();
        gameOver("TIME");
      }
    }, 50);

    return () => stopTick();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status]);

  // Tiny tear animation on OVERPULL
  React.useEffect(() => {
    if (status !== "over" || lastOutcome !== "OVERPULL") return;

    clearOverlayTimers();
    const seed = Date.now();
    setTearSeed(seed);
    setTearFalling(false);

    overlayTimerRef.current = window.setTimeout(() => {
      setTearFalling(true);
      overlayTimerRef.current = window.setTimeout(() => {
        setTearSeed(0);
        setTearFalling(false);
        overlayTimerRef.current = null;
      }, 520);
    }, 30);

    return () => clearOverlayTimers();
  }, [status, lastOutcome]);

  const pullOnce = React.useCallback(() => {
    if (status !== "playing") return;

    setPulled((p) => {
      const next = p + 1;

      if (next === target) {
        winRound();
      } else if (next > target) {
        gameOver("OVERPULL");
      }

      return next;
    });
  }, [status, target, winRound, gameOver]);

  const onPointerDown = (e: any) => {
    if (status !== "playing") return;
    gestureConsumedRef.current = false;
    const y = typeof e?.clientY === "number" ? e.clientY : (e?.touches?.[0]?.clientY ?? null);
    startYRef.current = typeof y === "number" ? y : null;
  };

  const onPointerMove = (e: any) => {
    if (status !== "playing") return;
    if (gestureConsumedRef.current) return;
    const y = typeof e?.clientY === "number" ? e.clientY : (e?.touches?.[0]?.clientY ?? null);
    const startY = startYRef.current;
    if (typeof y !== "number" || typeof startY !== "number") return;

    const dy = y - startY;
    if (dy > 28) {
      gestureConsumedRef.current = true;
      pullOnce();
      startYRef.current = y;
      gestureConsumedRef.current = false;
    }
  };

  const onPointerUp = () => {
    startYRef.current = null;
    gestureConsumedRef.current = false;
  };

  const timeBarPct = (() => {
    const total = roundTimeMs(round);
    return clamp((timeLeftMs / total) * 100, 0, 100);
  })();

  // FRAME: cap paper stack so it never escapes the phone card
  const FRAME_H = 320;
  const SHEET_OVERLAP = 14; // ✅ tightened a bit to look better at 50% scale
  const SHEET_H_EST = 34;
  const maxVisibleByFrame = clamp(Math.floor((FRAME_H - 110) / Math.max(6, SHEET_H_EST - SHEET_OVERLAP)), 3, 14);

  const visibleSheets = Math.min(pulled, maxVisibleByFrame);
  const overflowSheets = Math.max(0, pulled - visibleSheets);

  const startBtn = (
    <button
      type="button"
      onClick={begin}
      className="w-full rounded-2xl border border-emerald-200/20 bg-emerald-300/10 px-5 py-3 text-sm font-extrabold text-white shadow-lg active:scale-[0.99] transition-transform"
    >
      Start
    </button>
  );

  const showTopResetOverlay = status === "roundWon" || status === "over";
  const showWinOverlay = status === "ready";
  const showEndOverlay = status === "roundWon" || status === "over";

  const sagRatio = clamp(pulled / Math.max(1, target), 0, 1.35);
  const sagPx = Math.round(2 + sagRatio * 10);
  const sagRot = (sagRatio * 1.6).toFixed(2);
  const sagSkew = (-sagRatio * 1.0).toFixed(2);

  const endBg = status === "roundWon" ? "bg-emerald-950" : "bg-rose-950";
  const endCardBg = status === "roundWon" ? "bg-emerald-900 border-emerald-300/20" : "bg-rose-900 border-rose-300/20";
  const endSub =
    status === "roundWon"
      ? `Perfect pull! You matched ${target}.`
      : lastOutcome === "OVERPULL"
      ? "You pulled too many sheets."
      : "Time ran out.";

  const rollWidthPx = rollW * ROLL_SCALE;

  return (
    <div className="w-full flex items-center justify-center py-6">
      <div className="w-full max-w-[380px]">
        <div
          ref={cardRef}
          className="relative mx-auto aspect-[9/16] w-full overflow-hidden rounded-[28px] border border-white/10 bg-gradient-to-b from-emerald-950 via-emerald-900 to-emerald-950 shadow-2xl"
        >
          {/* subtle pattern */}
          <div className="pointer-events-none absolute inset-0 opacity-25">
            <div className="absolute -top-24 -left-24 h-56 w-56 rounded-full bg-white/10 blur-2xl" />
            <div className="absolute -bottom-24 -right-24 h-56 w-56 rounded-full bg-white/10 blur-2xl" />
          </div>

          {/* TOP OVERLAY RESET */}
          {showTopResetOverlay && (
            <div className="absolute left-0 right-0 top-3 z-30 flex justify-center px-4">
              <div className="rounded-2xl border border-white/15 bg-black/30 px-3 py-2 backdrop-blur">
                <button
                  type="button"
                  onClick={hardReset}
                  className="rounded-2xl border border-white/15 bg-white/10 px-5 py-2.5 text-sm font-extrabold text-white shadow-lg backdrop-blur active:scale-[0.99] transition-transform"
                >
                  Reset
                </button>
              </div>
            </div>
          )}

          {/* header */}
          <div className="relative z-10 p-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-lg font-black text-white leading-tight">Toilet Roll Pull</div>
                <div className="mt-1 text-xs text-white/70">
                  {status === "ready"
                    ? "Pull exact number of sheets to WIN, press Start to play."
                    : status === "playing"
                    ? "Pull fast — but don’t over-pull!"
                    : status === "roundWon"
                    ? "Round cleared!"
                    : "Game over."}
                </div>
              </div>

              <div className="rounded-2xl border border-white/10 bg-white/5 px-3 py-2 text-right backdrop-blur">
                <div className="text-[10px] font-semibold text-white/60">SCORE</div>
                <div className="text-xl font-black text-white">{score}</div>
                <div className="mt-1 text-[10px] font-semibold text-white/60">ROUND {round}</div>
              </div>
            </div>

            {/* time bar */}
            <div className="mt-3">
              <div className="flex items-center justify-between text-[11px] font-semibold text-white/70">
                <span>
                  Target: <span className="text-white font-black">{target}</span>
                </span>
                <span>
                  Pulled: <span className="text-white font-black">{pulled}</span>
                </span>
              </div>
              <div className="mt-2 h-3 w-full overflow-hidden rounded-full border border-white/10 bg-black/20">
                <div className="h-full rounded-full bg-white/70 transition-[width] duration-75" style={{ width: `${timeBarPct}%` }} />
              </div>
            </div>
          </div>

          {/* main play area */}
          <div className="relative z-10 flex h-[calc(100%-140px)] flex-col items-center justify-between px-4 pb-4">
            <div className="w-full flex-1 mt-3">
              <div className="h-full w-full rounded-[26px] border border-white/10 bg-white/5 backdrop-blur p-4 flex flex-col items-center justify-start">
                <div className="text-xs font-semibold text-white/70">Swipe down / tap the roll</div>

                {/* GAMEPLAY FRAME */}
                <div
                  className="relative mt-3 w-full max-w-[290px] rounded-[22px] border border-white/10 bg-black/10 p-3 overflow-hidden"
                  style={{ height: FRAME_H }}
                  onClick={pullOnce}
                  onPointerDown={onPointerDown}
                  onPointerMove={onPointerMove}
                  onPointerUp={onPointerUp}
                  onPointerCancel={onPointerUp}
                >
                  <div className="relative flex h-full flex-col items-center justify-start" style={{ touchAction: "none" }}>
                    <div className="relative">
                      <img
                        src={ROLL_FIXED_IMG}
                        alt="Toilet paper roll"
                        className={[
                          "select-none",
                          status === "playing" ? "drop-shadow-[0_10px_18px_rgba(0,0,0,0.35)]" : "opacity-90",
                        ].join(" ")}
                        style={{ width: rollWidthPx, height: "auto" }}
                        draggable={false}
                      />
                      {status === "playing" && (
                        <div className="pointer-events-none absolute -right-2 -top-2 rounded-full border border-white/15 bg-white/10 px-2 py-1 text-[10px] font-black text-white/90 backdrop-blur">
                          ↓
                        </div>
                      )}

                      {tearSeed !== 0 && (
                        <div
                          key={tearSeed}
                          className={[
                            "pointer-events-none absolute left-1/2 top-[46px] -translate-x-1/2",
                            "transition-all duration-500 ease-out",
                            tearFalling ? "opacity-0 translate-y-10 rotate-12" : "opacity-100 translate-y-0 rotate-0",
                          ].join(" ")}
                        >
                          <div className="rounded-xl border border-white/15 bg-white/10 px-2 py-1 text-[10px] font-black text-white/90 backdrop-blur shadow-lg">
                            tear!
                          </div>
                          <div className="mx-auto mt-1 h-2 w-2 rounded-sm bg-white/70 rotate-12 shadow" />
                        </div>
                      )}
                    </div>

                    <div
                      className="relative mt-1 w-full flex-1 overflow-hidden"
                      style={{
                        maskImage: "linear-gradient(to bottom, black 85%, transparent 100%)",
                        WebkitMaskImage: "linear-gradient(to bottom, black 85%, transparent 100%)",
                      }}
                    >
                      <div
                        className="absolute left-0 right-0 top-0 flex flex-col items-center origin-top transition-transform duration-200"
                        style={{ transform: `translateY(${sagPx}px) rotate(${sagRot}deg) skewX(${sagSkew}deg)` }}
                      >
                        {pulled === 0 ? (
                          <div className="mt-3 text-xs font-semibold text-white/55">No sheets yet</div>
                        ) : (
                          <>
                            {Array.from({ length: visibleSheets }).map((_, i) => (
                              <img
                                key={`sheet-${i}`}
                                src={ROLL_EXT_IMG}
                                alt="Toilet paper extension"
                                className="select-none -mt-[10px] drop-shadow-[0_8px_14px_rgba(0,0,0,0.35)]"
                                style={{
                                  width: rollWidthPx,
                                  height: "auto",
                                  transform: `translateX(${Math.sin((i + 1) * 0.9) * (0.6 + sagRatio * 0.9)}px)`,
                                }}
                                draggable={false}
                              />
                            ))}
                            {overflowSheets > 0 && (
                              <div className="mt-2 rounded-full border border-white/10 bg-white/10 px-3 py-1 text-[11px] font-black text-white/90 backdrop-blur">
                                +{overflowSheets} more
                              </div>
                            )}
                          </>
                        )}
                      </div>
                    </div>

                    <div className="pointer-events-none absolute bottom-0 left-0 right-0 h-16 bg-gradient-to-t from-emerald-950/70 to-transparent" />
                  </div>

                  {/* START OVERLAY */}
                  {showWinOverlay && (
                    <div className="absolute inset-0 z-20 flex items-center justify-center rounded-[22px] bg-emerald-950">
                      <div className="mx-5 w-full max-w-[260px] rounded-3xl border border-emerald-300/20 bg-emerald-900 px-4 py-4 text-center shadow-2xl">
                        <div className="flex items-center justify-center gap-3">
                          <div className="h-12 w-12 overflow-hidden rounded-2xl border border-emerald-200/20 bg-emerald-800">
                            <img src={FROG_IMG} alt="Main character" className="h-full w-full object-cover" draggable={false} />
                          </div>
                          <div className="text-left">
                            <div className="text-[11px] font-semibold text-emerald-100/80">WIN CONDITION</div>
                            <div className="text-base font-black text-white leading-tight">Pull exactly {target} sheets</div>
                          </div>
                        </div>

                        <div className="mt-3 text-xs font-semibold text-emerald-100/80">
                          Tap / swipe down the roll fast. Over-pull = instant GAMEOVER.
                        </div>

                        <div className="mt-4">{startBtn}</div>
                      </div>
                    </div>
                  )}

                  {/* END OVERLAY (WIN / GAMEOVER) with frog icon */}
                  {showEndOverlay && (
                    <div className={["absolute inset-0 z-20 flex items-center justify-center rounded-[22px]", endBg].join(" ")}>
                      <div className={["mx-5 w-full max-w-[270px] rounded-3xl border px-4 py-4 text-center shadow-2xl", endCardBg].join(" ")}>
                        <div className="flex items-center justify-center gap-3">
                          <div className="h-10 w-10 overflow-hidden rounded-2xl border border-white/15 bg-white/10">
                            <img src={FROG_IMG} alt="Main character" className="h-full w-full object-cover" draggable={false} />
                          </div>
                          <div className="text-2xl font-black text-white">{status === "roundWon" ? "WIN 💎✋" : "GAMEOVER 🧻✋"}</div>
                        </div>

                        <div className="mt-2 text-xs font-semibold text-white/80">{endSub}</div>

                        <div className="mt-4 flex items-center justify-center">
                          {status === "roundWon" ? (
                            <button
                              type="button"
                              onClick={nextRound}
                              className="rounded-2xl border border-white/15 bg-white/10 px-5 py-3 text-sm font-extrabold text-white shadow-lg active:scale-[0.99] transition-transform"
                            >
                              Next Round
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={begin}
                              className="rounded-2xl border border-white/15 bg-white/10 px-5 py-3 text-sm font-extrabold text-white shadow-lg active:scale-[0.99] transition-transform"
                            >
                              Restart
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                <div className="mt-3 w-full max-w-[320px] rounded-2xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white/80">
                  <span className="font-black text-white">Tip:</span>{" "}
                  <span className="text-white/80">Tap rapidly for speed, or swipe down repeatedly. Don’t exceed the target.</span>
                </div>
              </div>
            </div>

            <div className="mt-3 text-[10px] font-semibold text-white/50">
              {status === "playing"
                ? "Pull exactly the target before the timer hits zero."
                : status === "ready"
                ? "Read the win condition overlay, then press Start."
                : status === "roundWon"
                ? "WIN overlay shown."
                : "GAMEOVER overlay shown."}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
