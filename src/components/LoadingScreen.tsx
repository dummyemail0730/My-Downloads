import { useState, useEffect, useRef } from 'react';

const TECH_LOADING_SCREEN_ART = '/assets/aistudio/Compact_Shadow_Tech_Loading_Screen_clean.png';

function MatrixRain() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const chars =
      '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZｱｲｳｴｵｶｷｸｹｺｻｼｽｾｿﾀﾁﾂﾃﾄﾅﾆﾇﾈﾉﾊﾋﾌﾍﾎﾏﾐﾑﾒﾓﾔﾕﾖﾗﾘﾙﾚﾛﾜｦﾝ';
    const charArr = chars.split('');
    const fontSize = 14;

    let columns = 0;
    let drops: number[] = [];
    let speeds: number[] = [];
    let particles: { x: number; y: number; r: number; vy: number; vx: number; alpha: number }[] = [];

    const resizeCanvas = () => {
      const parentWidth = canvas.parentElement?.clientWidth || window.innerWidth;
      const parentHeight = canvas.parentElement?.clientHeight || window.innerHeight;
      canvas.width = parentWidth;
      canvas.height = parentHeight;

      const newColumns = Math.ceil(parentWidth / (fontSize - 1));
      if (newColumns !== columns) {
        drops = Array.from({ length: newColumns }, (_, i) =>
          i < drops.length ? drops[i] : Math.random() * -(parentHeight / fontSize)
        );
        speeds = Array.from({ length: newColumns }, (_, i) =>
          i < speeds.length ? speeds[i] : 0.65 + Math.random() * 0.6
        );
        columns = newColumns;
      }

      particles = Array.from({ length: 42 }, () => ({
        x: Math.random() * parentWidth,
        y: Math.random() * parentHeight,
        r: 1 + Math.random() * 2,
        vy: -0.4 - Math.random() * 1.1,
        vx: (Math.random() - 0.5) * 0.35,
        alpha: 0.35 + Math.random() * 0.65,
      }));
    };

    resizeCanvas();

    const resizeObserver = new ResizeObserver(() => {
      resizeCanvas();
    });
    if (canvas.parentElement) {
      resizeObserver.observe(canvas.parentElement);
    }

    const handleResize = () => {
      resizeCanvas();
    };
    window.addEventListener('resize', handleResize);

    let animationFrameId: number;
    let lastTime = 0;
    const fps = 26;
    const interval = 1000 / fps;

    const draw = (timestamp: number) => {
      animationFrameId = requestAnimationFrame(draw);

      if (!lastTime) lastTime = timestamp;
      const elapsed = timestamp - lastTime;

      if (elapsed > interval) {
        lastTime = timestamp - (elapsed % interval);

        ctx.fillStyle = 'rgba(0, 3, 12, 0.14)';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        ctx.font = `bold ${fontSize}px monospace`;

        for (let i = 0; i < drops.length; i++) {
          const char = charArr[Math.floor(Math.random() * charArr.length)];
          const x = i * (fontSize - 1);
          const y = drops[i] * fontSize;

          if (y > 0) {
            const isHead = Math.random() > 0.9;
            ctx.shadowBlur = isHead ? 10 : 4;
            ctx.shadowColor = isHead ? '#e0f7ff' : '#00b4ff';
            ctx.fillStyle = isHead ? '#e8fbff' : '#00c8ff';
            ctx.fillText(char, x, y);
          }

          drops[i] += speeds[i] || 0.85;

          if (y > canvas.height) {
            if (Math.random() > 0.965 || y > canvas.height + 120) {
              drops[i] = -Math.random() * 12;
              speeds[i] = 0.65 + Math.random() * 0.6;
            }
          }
        }

        // Animated glowing energy particles rising around edges
        ctx.shadowBlur = 12;
        ctx.shadowColor = '#38bdf8';
        for (let p = 0; p < particles.length; p++) {
          const pt = particles[p];
          pt.x += pt.vx;
          pt.y += pt.vy;
          if (pt.y < -10) {
            pt.y = canvas.height + 10;
            pt.x = Math.random() * canvas.width;
          }
          ctx.fillStyle = `rgba(125, 211, 252, ${pt.alpha})`;
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.shadowBlur = 0;
      }
    };

    animationFrameId = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener('resize', handleResize);
      resizeObserver.disconnect();
    };
  }, []);

  return <canvas ref={canvasRef} className="w-full h-full block bg-transparent" />;
}

interface LoadingScreenProps {
  onComplete: () => void;
  isAudioAllowed: boolean;
}

export default function LoadingScreen({ onComplete, isAudioAllowed }: LoadingScreenProps) {
  const [progress, setProgress] = useState(0);
  const [smoothProgress, setSmoothProgress] = useState(0);
  const [isMuted, setIsMuted] = useState(!isAudioAllowed);
  const [hasInteracted, setHasInteracted] = useState(isAudioAllowed);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  useEffect(() => {
    if (!isAudioAllowed) {
      setIsMuted(true);
      return;
    }

    const enableAudio = () => {
      setIsMuted(false);
      setHasInteracted(true);
    };

    setIsMuted(false);

    window.addEventListener('click', enableAudio, { once: true });
    window.addEventListener('keydown', enableAudio, { once: true });
    window.addEventListener('touchstart', enableAudio, { once: true });

    return () => {
      window.removeEventListener('click', enableAudio);
      window.removeEventListener('keydown', enableAudio);
      window.removeEventListener('touchstart', enableAudio);
    };
  }, [isAudioAllowed]);

  useEffect(() => {
    // Smooth 60fps progression from 0% to 100% over 14.7s + 0.3s completion hold = 15 seconds total
    const startTime = performance.now();
    const rampDurationMs = 14700;
    let rafId = 0;
    let completeTimer: number | null = null;
    let finished = false;

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const pct = Math.min(100, (elapsed / rampDurationMs) * 100);
      setSmoothProgress(pct);
      setProgress(Math.min(100, Math.round(pct)));

      if (pct >= 100) {
        if (!finished) {
          finished = true;
          completeTimer = window.setTimeout(() => {
            onCompleteRef.current();
          }, 300);
        }
        return;
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      if (completeTimer !== null) {
        window.clearTimeout(completeTimer);
      }
    };
  }, []);

  // Exact inner progress track geometry for Compact_Shadow_Tech_Loading_Screen_01df9dd8.png (1842x854):
  // Top edge y=550 (x=595..1174), bottom edge y=568 (x=582..1156)
  const maxBarWidth = 580;
  const currentBarWidth = (smoothProgress / 100) * maxBarWidth;

  return (
    <div
      onClick={() => {
        if (isAudioAllowed) {
          setIsMuted(false);
          setHasInteracted(true);
        }
      }}
      className="fixed inset-0 z-50 w-full h-full bg-[#010510] overflow-hidden select-none cursor-pointer"
    >
      <div className="relative w-full h-full overflow-hidden">
        <img
          src={TECH_LOADING_SCREEN_ART}
          alt="Shadow Tech Loading"
          referrerPolicy="no-referrer"
          draggable={false}
          className="absolute inset-0 w-full h-full object-fill block select-none pointer-events-none"
        />

        {/* Animated Neon Progress Bar & Live % Counter aligned to exact 1842x854 coordinates */}
        <svg
          viewBox="0 0 1842 854"
          preserveAspectRatio="none"
          className="absolute inset-0 w-full h-full block pointer-events-none"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={progress}
          aria-label={`Loading Shadow Tech ${progress}%`}
        >
          <defs>
            <clipPath id="shadowTechMainBarClip">
              <polygon points="594,550 1174,550 1156,568 582,568" />
            </clipPath>

            <linearGradient id="shadowTechMainBarGrad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#0284c7" />
              <stop offset="45%" stopColor="#0ea5e9" />
              <stop offset="85%" stopColor="#67e8f9" />
              <stop offset="100%" stopColor="#e0faff" />
            </linearGradient>

            <filter id="shadowTechMainBarGlow" x="-10%" y="-60%" width="120%" height="220%">
              <feGaussianBlur stdDeviation="3.5" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* Mask ONLY the static track interior & baked "7%" readout */}
          <polygon points="593,549 1175,549 1157,569 581,569" fill="#010717" />
          <polygon points="1183,550 1254,550 1264,559 1254,568 1163,568 1173,559" fill="#000613" />

          {/* Live Animated Slanted Cyan Neon Bar */}
          <g clipPath="url(#shadowTechMainBarClip)">
            {currentBarWidth > 0 && (
              <polygon
                points={`594,550 ${594 + currentBarWidth},550 ${576 + currentBarWidth},568 582,568`}
                fill="url(#shadowTechMainBarGrad)"
                filter="url(#shadowTechMainBarGlow)"
              />
            )}
            {smoothProgress > 0.5 && smoothProgress < 100 && (
              <line
                x1={594 + currentBarWidth}
                y1={550}
                x2={576 + currentBarWidth}
                y2={568}
                stroke="#ffffff"
                strokeWidth="2.8"
                strokeOpacity="0.92"
                filter="url(#shadowTechMainBarGlow)"
              />
            )}
          </g>

          {/* Live Dynamic Percentage Counter inside Hexagonal Cap */}
          <text
            x="1214"
            y="565"
            textAnchor="middle"
            fill="#e0f7ff"
            fontSize="16"
            fontWeight="700"
            fontFamily="ui-sans-serif, system-ui, -apple-system, sans-serif"
            style={{ letterSpacing: '0.03em' }}
          >
            {progress}%
          </text>
        </svg>

        {/* Live Animated Matrix Digital Rain & Glowing Particles around outer edges */}
        <div
          className="absolute inset-0 pointer-events-none z-10 opacity-85"
          style={{
            mixBlendMode: 'screen',
            WebkitMaskImage:
              'radial-gradient(ellipse 36% 64% at 50% 48%, rgba(0,0,0,0.03) 0%, rgba(0,0,0,0.22) 56%, rgba(0,0,0,0.96) 100%)',
            maskImage:
              'radial-gradient(ellipse 36% 64% at 50% 48%, rgba(0,0,0,0.03) 0%, rgba(0,0,0,0.22) 56%, rgba(0,0,0,0.96) 100%)',
          }}
        >
          <MatrixRain />
        </div>

        {/* Interactive Hotspot over the top-right "SHADOW Tech - HIGHEST ACTIVE" badge */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setHasInteracted(true);
            setIsMuted((prev) => !prev);
          }}
          style={{ left: '67.48%', top: '1.52%', width: '30.89%', height: '7.85%' }}
          className={`absolute z-20 cursor-pointer transition-colors rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 flex items-center justify-center ${
            isMuted
              ? 'bg-[#010918]/92 border border-cyan-400/45 text-cyan-100'
              : 'bg-transparent hover:bg-cyan-400/10 text-transparent'
          }`}
          aria-label={isMuted ? 'Unmute background song' : 'Mute background song'}
          title={isMuted ? 'Unmute Shadow Theme' : 'Mute Shadow Theme'}
        >
          {isMuted && (
            <span className="text-[11px] font-mono uppercase tracking-[0.16em] font-bold text-cyan-200 whitespace-nowrap">
              🔇 SHADOW THEME: MUTED
            </span>
          )}
        </button>
      </div>

      {/* Hidden YouTube Theme Audio Stream ("HIGHEST" OST) */}
      {!isMuted && (
        <iframe
          key={hasInteracted ? 'interacted' : 'initial'}
          src="https://www.youtube.com/embed/T9MLjIsfUOU?autoplay=1&mute=0&playlist=T9MLjIsfUOU&loop=1&controls=0&showinfo=0&disablekb=1&modestbranding=1"
          allow="autoplay; encrypted-media"
          title="Shadow Theme OST"
          style={{
            position: 'fixed',
            width: '320px',
            height: '240px',
            top: '-2000px',
            left: '-2000px',
            pointerEvents: 'none',
            opacity: 0.001,
            zIndex: -9999,
          }}
        />
      )}
    </div>
  );
}
