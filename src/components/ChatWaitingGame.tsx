import React, { useEffect, useRef, useState, useCallback } from 'react';
import { X } from './LucideIcons';

interface ChatWaitingGameProps {
  hasUnreadReply: boolean;
  isWaitingForReply?: boolean;
  onClose: () => void;
}

type GamePhase = 'idle' | 'playing' | 'gameover';

interface Obstacle {
  x: number;
  width: number;
  height: number;
  variant: 'single' | 'tall' | 'double';
}

interface Cloud {
  x: number;
  yRatio: number;
  scale: number;
  speed: number;
}

interface Pebble {
  x: number;
  yOffset: number;
  width: number;
}

const HIGH_SCORE_STORAGE_KEY = 'shadow_waiting_game_high_score';

const readSavedHighScore = (): number => {
  try {
    const raw = localStorage.getItem(HIGH_SCORE_STORAGE_KEY);
    const parsed = raw ? parseInt(raw, 10) : 0;
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
  } catch {
    return 0;
  }
};

const formatScore = (value: number): string => {
  const clamped = Math.max(0, Math.min(99999, Math.floor(value)));
  return clamped.toString().padStart(5, '0');
};

export default function ChatWaitingGame({
  hasUnreadReply,
  isWaitingForReply = false,
  onClose,
}: ChatWaitingGameProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [phase, setPhase] = useState<GamePhase>('idle');
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState<number>(() => readSavedHighScore());

  const phaseRef = useRef<GamePhase>('idle');
  const scoreRef = useRef<number>(0);
  const highScoreRef = useRef<number>(highScore);

  const stateRef = useRef({
    dragonY: 0, // Height above ground (>= 0)
    dragonVy: 0,
    runCycle: 0,
    speed: 205,
    distance: 0,
    spawnCooldown: 0.9,
    obstacles: [] as Obstacle[],
    clouds: [
      { x: 92, yRatio: 0.25, scale: 1.0, speed: 18 },
      { x: 208, yRatio: 0.19, scale: 0.92, speed: 14 },
      { x: 308, yRatio: 0.31, scale: 0.88, speed: 20 },
    ] as Cloud[],
    pebbles: Array.from({ length: 9 }, (_, i) => ({
      x: i * 44 + 16,
      yOffset: (i % 3) * 4 + 6,
      width: i % 2 === 0 ? 4 : 3,
    })) as Pebble[],
  });

  const resetWorld = useCallback(() => {
    const s = stateRef.current;
    s.dragonY = 0;
    s.dragonVy = 0;
    s.runCycle = 0;
    s.speed = 205;
    s.distance = 0;
    s.spawnCooldown = 0.75;
    s.obstacles = [
      {
        x: 265,
        width: 14,
        height: 30,
        variant: 'single',
      },
    ];
    scoreRef.current = 0;
    setScore(0);
  }, []);

  // Initialize first preview obstacle cleanly
  useEffect(() => {
    resetWorld();
  }, [resetWorld]);

  const triggerAction = useCallback(() => {
    const s = stateRef.current;
    if (phaseRef.current === 'idle') {
      phaseRef.current = 'playing';
      setPhase('playing');
      s.dragonVy = 365;
      s.dragonY = 1;
      return;
    }

    if (phaseRef.current === 'gameover') {
      resetWorld();
      phaseRef.current = 'playing';
      setPhase('playing');
      s.dragonVy = 365;
      s.dragonY = 1;
      return;
    }

    // Playing: jump if grounded (or slight coyote tolerance <= 3px)
    if (s.dragonY <= 3) {
      s.dragonVy = 365;
    }
  }, [resetWorld]);

  // Global Space / ArrowUp handler — ignores active text inputs so visitors can still chat normally
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code !== 'Space' && e.code !== 'ArrowUp') return;

      const active = document.activeElement as HTMLElement | null;
      if (
        active &&
        (active.tagName === 'INPUT' ||
          active.tagName === 'TEXTAREA' ||
          active.isContentEditable)
      ) {
        return;
      }

      e.preventDefault();
      e.stopPropagation();
      triggerAction();
    };

    window.addEventListener('keydown', handleKeyDown, { passive: false });
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [triggerAction]);

  // Main render + physics loop
  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let logicalWidth = 340;
    let logicalHeight = 175;
    let dpr = Math.min(window.devicePixelRatio || 1, 2.5);

    const syncCanvasSize = () => {
      const rect = container.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        logicalWidth = rect.width;
        logicalHeight = rect.height;
        dpr = Math.min(window.devicePixelRatio || 1, 2.5);
        canvas.width = Math.round(logicalWidth * dpr);
        canvas.height = Math.round(logicalHeight * dpr);
      }
    };

    syncCanvasSize();
    const resizeObserver =
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(syncCanvasSize) : null;
    resizeObserver?.observe(container);

    const drawPixelCloud = (x: number, y: number, scale: number) => {
      const unit = 3.2 * scale;
      ctx.fillStyle = '#383b42';
      // 3-tier retro cloud silhouette matching screenshot
      ctx.fillRect(Math.round(x - unit * 1.3), Math.round(y), Math.round(unit * 2.6), Math.round(unit));
      ctx.fillRect(Math.round(x - unit * 2.4), Math.round(y + unit * 0.9), Math.round(unit * 4.8), Math.round(unit));
      ctx.fillRect(Math.round(x - unit * 3.4), Math.round(y + unit * 1.8), Math.round(unit * 6.8), Math.round(unit * 1.1));
    };

    const drawServerObstacle = (obs: Obstacle, groundY: number) => {
      const drawSinglePillar = (px: number, pw: number, ph: number) => {
        const py = groundY - ph;
        // Pillar body
        ctx.fillStyle = '#8b8e94';
        ctx.fillRect(Math.round(px), Math.round(py), Math.round(pw), Math.round(ph));

        // Subtle side highlight
        ctx.fillStyle = '#a0a4ab';
        ctx.fillRect(Math.round(px), Math.round(py), 2, Math.round(ph));

        // Subtle right shadow
        ctx.fillStyle = '#6c7078';
        ctx.fillRect(Math.round(px + pw - 2), Math.round(py), 2, Math.round(ph));

        // Top glowing periwinkle-blue indicator strip (matching reference screenshot)
        ctx.fillStyle = '#8cb4ff';
        ctx.fillRect(Math.round(px + 2.5), Math.round(py + 2.5), Math.max(4, Math.round(pw - 5)), 2.5);
      };

      if (obs.variant === 'double') {
        const halfW = (obs.width - 3) / 2;
        drawSinglePillar(obs.x, halfW, obs.height);
        drawSinglePillar(obs.x + halfW + 3, halfW, Math.max(22, obs.height - 5));
      } else {
        drawSinglePillar(obs.x, obs.width, obs.height);
      }
    };

    const drawRainbowDragon = (
      x: number,
      groundY: number,
      jumpY: number,
      runCycle: number,
      isDead: boolean
    ) => {
      const baseY = groundY - jumpY;

      // Ground shadow shrinks as dragon jumps higher
      const shadowScale = Math.max(0.35, 1 - jumpY / 95);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
      ctx.beginPath();
      ctx.ellipse(x + 15, groundY + 1.5, 12 * shadowScale, 2.2 * shadowScale, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.save();
      const bounce = jumpY === 0 && !isDead ? Math.sin(runCycle * 2) * 1.1 : 0;
      ctx.translate(x, baseY + bounce);

      const legSwing = jumpY > 2 ? 2.5 : Math.sin(runCycle) * 3.2;

      // Tail curving smoothly to the left (rainbow yellow -> orange -> green)
      const tailGrad = ctx.createLinearGradient(0, -14, 14, -4);
      tailGrad.addColorStop(0, '#ffcf33');
      tailGrad.addColorStop(0.55, '#9ee838');
      tailGrad.addColorStop(1, '#26d6b4');
      ctx.fillStyle = tailGrad;
      ctx.beginPath();
      ctx.moveTo(11, -10);
      ctx.quadraticCurveTo(2, -11, 2, -21);
      ctx.quadraticCurveTo(5, -16, 12, -15);
      ctx.closePath();
      ctx.fill();

      // Tail dorsal spikes
      ctx.fillStyle = '#ff6b2b';
      ctx.beginPath();
      ctx.moveTo(2, -21);
      ctx.lineTo(0, -23.5);
      ctx.lineTo(5, -19.5);
      ctx.closePath();
      ctx.fill();

      // Cute rainbow wing (back)
      const wingFlap = jumpY > 2 ? Math.sin(runCycle * 1.4) * 2.2 - 1.5 : Math.sin(runCycle * 0.7) * 0.9;
      const wingGrad = ctx.createLinearGradient(5, -24, 15, -13);
      wingGrad.addColorStop(0, '#ff4757');
      wingGrad.addColorStop(0.45, '#ffbe2e');
      wingGrad.addColorStop(1, '#20b6ff');
      ctx.fillStyle = wingGrad;
      ctx.beginPath();
      ctx.moveTo(11, -16);
      ctx.lineTo(3, -24 + wingFlap);
      ctx.lineTo(8, -20 + wingFlap * 0.6);
      ctx.lineTo(5, -14 + wingFlap * 0.4);
      ctx.lineTo(13, -12);
      ctx.closePath();
      ctx.fill();

      // Back leg
      ctx.fillStyle = '#25c46e';
      ctx.beginPath();
      ctx.roundRect(10 - legSwing * 0.5, -7, 4.5, 7, 2);
      ctx.fill();

      // Chubby body with rainbow sheen
      const bodyGrad = ctx.createLinearGradient(8, -22, 24, -2);
      bodyGrad.addColorStop(0, '#12c2ff');
      bodyGrad.addColorStop(0.45, '#25e4a8');
      bodyGrad.addColorStop(0.8, '#c8f035');
      bodyGrad.addColorStop(1, '#ffb82e');
      ctx.fillStyle = bodyGrad;
      ctx.beginPath();
      ctx.ellipse(16.5, -12, 7.6, 8.2, -0.1, 0, Math.PI * 2);
      ctx.fill();

      // Front belly highlight
      const bellyGrad = ctx.createLinearGradient(17, -17, 23, -5);
      bellyGrad.addColorStop(0, '#7df9ff');
      bellyGrad.addColorStop(0.6, '#b7ff66');
      bellyGrad.addColorStop(1, '#ffe55c');
      ctx.fillStyle = bellyGrad;
      ctx.beginPath();
      ctx.ellipse(19.6, -11.5, 3.8, 5.6, 0.05, 0, Math.PI * 2);
      ctx.fill();

      // Front leg
      ctx.fillStyle = '#a3e635';
      ctx.beginPath();
      ctx.roundRect(17 + legSwing * 0.5, -6.8, 4.6, 6.8, 2);
      ctx.fill();

      // Tiny arm reaching forward
      ctx.fillStyle = '#22d3ee';
      ctx.beginPath();
      ctx.roundRect(21, -14.5, 4.6, 3.2, 1.5);
      ctx.fill();

      // Rainbow head crest spikes
      const crestColors = ['#ff3b6b', '#ff7b29', '#ffd12e'];
      crestColors.forEach((c, idx) => {
        ctx.fillStyle = c;
        const cx = 13.5 + idx * 3.1;
        const cy = -32.5 - (idx === 1 ? 2.2 : 0.4);
        ctx.beginPath();
        ctx.moveTo(cx - 2.3, -29.5);
        ctx.lineTo(cx, cy);
        ctx.lineTo(cx + 2.3, -29.5);
        ctx.closePath();
        ctx.fill();
      });

      // Rounded cute dragon head (gradient from magenta-orange back crest to cyan snout)
      const headGrad = ctx.createRadialGradient(21, -24, 2, 17, -25, 13);
      headGrad.addColorStop(0, '#38e8ff');
      headGrad.addColorStop(0.55, '#00aaff');
      headGrad.addColorStop(1, '#6366f1');
      ctx.fillStyle = headGrad;
      ctx.beginPath();
      ctx.ellipse(18.5, -24, 8.7, 7.6, -0.05, 0, Math.PI * 2);
      ctx.fill();

      // Snout bump
      ctx.fillStyle = '#2fe0ff';
      ctx.beginPath();
      ctx.ellipse(25.2, -22.8, 3.6, 3.1, 0, 0, Math.PI * 2);
      ctx.fill();

      // Cute eye
      if (isDead) {
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(20, -26.5);
        ctx.lineTo(23.5, -23.5);
        ctx.moveTo(23.5, -26.5);
        ctx.lineTo(20, -23.5);
        ctx.stroke();
      } else {
        ctx.fillStyle = '#090d16';
        ctx.beginPath();
        ctx.ellipse(21.8, -24.8, 2.2, 2.5, 0, 0, Math.PI * 2);
        ctx.fill();

        // Eye sparkle
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(22.4, -25.7, 0.85, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    };

    let lastTime = performance.now();
    let rafId = 0;

    const frame = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      const s = stateRef.current;
      const groundY = Math.round(logicalHeight * 0.8);
      const dragonX = 34;

      if (phaseRef.current === 'playing') {
        // Gradually ramp horizontal speed
        s.speed = Math.min(390, 205 + scoreRef.current * 0.14);
        s.distance += s.speed * dt;
        s.runCycle += dt * 16;

        const nextScore = Math.floor(s.distance / 14);
        if (nextScore !== scoreRef.current) {
          scoreRef.current = nextScore;
          setScore(nextScore);
          if (nextScore > highScoreRef.current) {
            highScoreRef.current = nextScore;
            setHighScore(nextScore);
            try {
              localStorage.setItem(HIGH_SCORE_STORAGE_KEY, String(nextScore));
            } catch {}
          }
        }

        // Jump physics
        if (s.dragonY > 0 || s.dragonVy !== 0) {
          s.dragonY += s.dragonVy * dt;
          s.dragonVy -= 1050 * dt;
          if (s.dragonY <= 0) {
            s.dragonY = 0;
            s.dragonVy = 0;
          }
        }

        // Clouds drift
        for (const cloud of s.clouds) {
          cloud.x -= cloud.speed * dt;
          if (cloud.x < -30) {
            cloud.x = logicalWidth + 28 + Math.random() * 25;
          }
        }

        // Ground surface ticks
        for (const p of s.pebbles) {
          p.x -= s.speed * dt;
          if (p.x < -10) {
            p.x = logicalWidth + Math.random() * 22;
          }
        }

        // Obstacles move & spawn
        s.spawnCooldown -= dt;
        if (s.spawnCooldown <= 0) {
          const roll = Math.random();
          const variant: Obstacle['variant'] =
            scoreRef.current > 180 && roll > 0.72
              ? 'double'
              : roll > 0.45
                ? 'tall'
                : 'single';
          const width = variant === 'double' ? 24 : variant === 'tall' ? 14 : 13;
          const height = variant === 'tall' ? 35 : variant === 'double' ? 31 : 27;

          s.obstacles.push({
            x: logicalWidth + 18,
            width,
            height,
            variant,
          });

          const minGapSec = Math.max(0.68, 1.15 - (s.speed - 205) / 520);
          s.spawnCooldown = minGapSec + Math.random() * 0.7;
        }

        for (let i = s.obstacles.length - 1; i >= 0; i--) {
          const obs = s.obstacles[i];
          obs.x -= s.speed * dt;

          // Forgiving hitbox check
          const dragonBox = {
            left: dragonX + 9,
            right: dragonX + 23,
            bottom: groundY - s.dragonY - 2,
            top: groundY - s.dragonY - 27,
          };
          const obsBox = {
            left: obs.x + 2,
            right: obs.x + obs.width - 2,
            top: groundY - obs.height + 3,
            bottom: groundY,
          };

          const hit =
            dragonBox.right > obsBox.left &&
            dragonBox.left < obsBox.right &&
            dragonBox.bottom > obsBox.top &&
            dragonBox.top < obsBox.bottom;

          if (hit) {
            phaseRef.current = 'gameover';
            setPhase('gameover');
            break;
          }

          if (obs.x + obs.width < -20) {
            s.obstacles.splice(i, 1);
          }
        }
      } else if (phaseRef.current === 'idle') {
        // Gentle ambient cloud drift while waiting to jump
        for (const cloud of s.clouds) {
          cloud.x -= cloud.speed * 0.25 * dt;
          if (cloud.x < -30) {
            cloud.x = logicalWidth + 24;
          }
        }
      }

      // Draw frame
      ctx.save();
      ctx.scale(dpr, dpr);

      // Dark charcoal arena matching screenshot (#1b1b1e)
      ctx.fillStyle = '#1b1b1e';
      ctx.fillRect(0, 0, logicalWidth, logicalHeight);

      // Subtle bottom cyan/rainbow ambient floor glow matching card footer
      const floorGlow = ctx.createLinearGradient(0, groundY, logicalWidth, logicalHeight);
      floorGlow.addColorStop(0, 'rgba(34, 211, 238, 0.04)');
      floorGlow.addColorStop(0.5, 'rgba(168, 85, 247, 0.05)');
      floorGlow.addColorStop(1, 'rgba(34, 211, 238, 0.04)');
      ctx.fillStyle = floorGlow;
      ctx.fillRect(0, groundY, logicalWidth, logicalHeight - groundY);

      // Clouds
      for (const cloud of s.clouds) {
        drawPixelCloud(cloud.x, Math.round(logicalHeight * cloud.yRatio), cloud.scale);
      }

      // Ground horizon line
      ctx.strokeStyle = '#36383f';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, groundY + 0.5);
      ctx.lineTo(logicalWidth, groundY + 0.5);
      ctx.stroke();

      // Surface pebbles / ticks
      ctx.fillStyle = '#474a54';
      for (const p of s.pebbles) {
        ctx.fillRect(Math.round(p.x), groundY + p.yOffset, p.width, 1);
      }

      // Obstacles
      for (const obs of s.obstacles) {
        drawServerObstacle(obs, groundY);
      }

      // Rainbow baby dragon
      drawRainbowDragon(
        dragonX,
        groundY,
        s.dragonY,
        s.runCycle,
        phaseRef.current === 'gameover'
      );

      ctx.restore();

      rafId = window.requestAnimationFrame(frame);
    };

    rafId = window.requestAnimationFrame(frame);

    return () => {
      window.cancelAnimationFrame(rafId);
      resizeObserver?.disconnect();
    };
  }, []);

  return (
    <div
      className="w-full h-full rounded-xl bg-[#1b1b1e] border border-cyan-400/35 shadow-[inset_0_0_18px_rgba(8,145,178,0.14)] flex flex-col overflow-hidden select-none"
      onClick={(e) => {
        e.stopPropagation();
        triggerAction();
      }}
    >
      {/* Top Game Bar (matches Working... | 00000 | X layout) */}
      <div
        className="flex items-center justify-between px-3 py-2 border-b border-white/5 bg-[#1b1b1e]/95 shrink-0"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2 min-w-0">
          {hasUnreadReply ? (
            <button
              type="button"
              onClick={onClose}
              className="px-2 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/50 text-emerald-300 text-[10px] font-semibold tracking-wide hover:bg-emerald-500/30 transition-colors cursor-pointer animate-pulse truncate"
            >
              Shadow replied — view chat
            </button>
          ) : (
            <span className="text-[11.5px] font-medium text-slate-200 tracking-tight truncate">
              {isWaitingForReply ? 'Waiting for Shadow...' : 'Working...'}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          {highScore > 0 && (
            <span className="font-mono text-[10px] text-slate-400 tabular-nums" title="Best score">
              HI {formatScore(highScore)}
            </span>
          )}
          <span className="font-mono text-[12px] font-semibold text-slate-100 tabular-nums tracking-wider">
            {formatScore(score)}
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Back to chat"
            title="Back to chat"
            className="p-0.5 rounded text-slate-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X size={14} />
          </button>
        </div>
      </div>

      {/* Interactive Game Arena */}
      <div
        ref={containerRef}
        className="relative flex-1 w-full h-full cursor-pointer overflow-hidden"
      >
        <canvas ref={canvasRef} className="w-full h-full block" />

        {phase === 'idle' && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <div className="px-4 py-1.5 rounded-full border border-white/15 bg-black/30 text-[11px] font-medium text-slate-300 shadow-sm backdrop-blur-[1px]">
              Press Space or click to jump
            </div>
          </div>
        )}

        {phase === 'gameover' && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/45 backdrop-blur-[1px] gap-2">
            <div className="text-[11px] font-bold uppercase tracking-[0.2em] text-cyan-300 font-mono">
              Game Over
            </div>
            <div className="px-4 py-1.5 rounded-full border border-cyan-400/40 bg-[#0d1526]/90 text-[11px] font-medium text-slate-100 shadow-md">
              Press Space or click to retry
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
