import { useState, useEffect, useRef } from 'react';

const TECH_LOADING_SCREEN_ART = '/assets/aistudio/ShadowTech_v2_loading_clean.webp';

function MatrixRain() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const chars =
      '012345678928710827ABCDEF0189ｱｲｳｴｵｶｷｸｹｺｻｼｽｾｿﾀﾁﾂﾃﾄﾅﾆﾇﾈﾉ';
    const charArr = chars.split('');
    const fontSize = 13;

    let columns = 0;
    let drops: number[] = [];
    let speeds: number[] = [];
    let particles: { x: number; y: number; r: number; vy: number; vx: number; alpha: number }[] = [];

    const resizeCanvas = () => {
      const parentWidth = canvas.parentElement?.clientWidth || window.innerWidth;
      const parentHeight = canvas.parentElement?.clientHeight || window.innerHeight;
      canvas.width = parentWidth;
      canvas.height = parentHeight;

      const newColumns = Math.ceil(parentWidth / (fontSize + 1));
      if (newColumns !== columns) {
        drops = Array.from({ length: newColumns }, (_, i) =>
          i < drops.length ? drops[i] : Math.random() * -(parentHeight / fontSize)
        );
        speeds = Array.from({ length: newColumns }, (_, i) =>
          i < speeds.length ? speeds[i] : 0.55 + Math.random() * 0.65
        );
        columns = newColumns;
      }

      particles = Array.from({ length: 48 }, () => ({
        x: Math.random() * parentWidth,
        y: Math.random() * parentHeight,
        r: 0.9 + Math.random() * 1.8,
        vy: -0.35 - Math.random() * 1.0,
        vx: (Math.random() - 0.5) * 0.3,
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
    const fps = 28;
    const interval = 1000 / fps;

    const draw = (timestamp: number) => {
      animationFrameId = requestAnimationFrame(draw);

      if (!lastTime) lastTime = timestamp;
      const elapsed = timestamp - lastTime;

      if (elapsed > interval) {
        lastTime = timestamp - (elapsed % interval);

        ctx.fillStyle = 'rgba(1, 5, 16, 0.16)';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        ctx.font = `bold ${fontSize}px monospace`;

        for (let i = 0; i < drops.length; i++) {
          const char = charArr[Math.floor(Math.random() * charArr.length)];
          const x = i * (fontSize + 1);
          const y = drops[i] * fontSize;

          if (y > 0) {
            const isHead = Math.random() > 0.88;
            ctx.shadowBlur = isHead ? 10 : 4;
            ctx.shadowColor = isHead ? '#e0faff' : '#0284c7';
            ctx.fillStyle = isHead ? '#e8fbff' : '#0ea5e9';
            ctx.fillText(char, x, y);
          }

          drops[i] += speeds[i] || 0.8;

          if (y > canvas.height) {
            if (Math.random() > 0.96 || y > canvas.height + 100) {
              drops[i] = -Math.random() * 14;
              speeds[i] = 0.55 + Math.random() * 0.65;
            }
          }
        }

        // Animated glowing cyber energy particles
        ctx.shadowBlur = 10;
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

const PROGRESS_SEGMENTS = Array.from({ length: 14 }, (_, idx) => {
  const startX = 394 + idx * 54.5;
  return {
    idx,
    x: startX,
    width: 47,
  };
});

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

  // Exact inner progress track geometry for 1672x941 loading artwork:
  // Fill spans x=384..1160 (width 776), keeping right cap x=1168..1290 dark for crisp {progress}% readout
  const maxBarWidth = 776;
  const currentBarWidth = (smoothProgress / 100) * maxBarWidth;

  return (
    <div
      onClick={() => {
        if (isAudioAllowed) {
          setIsMuted(false);
          setHasInteracted(true);
        }
      }}
      className="fixed inset-0 z-50 w-full h-screen supports-[height:100dvh]:h-[100dvh] bg-[#010510] flex items-center justify-center overflow-hidden select-none cursor-pointer"
    >
      {/* Ambient blurred backdrop for portrait mobile screens */}
      <img
        src="/assets/aistudio/exec-2fa463bc-50d1-431d-9330-6363bf3fd0e2_e9238b8a.webp"
        alt=""
        aria-hidden="true"
        draggable={false}
        className="pointer-events-none portrait:block landscape:hidden absolute inset-0 w-full h-full object-cover opacity-30 blur-2xl scale-110 select-none"
      />

      <div className="relative w-full landscape:h-full portrait:aspect-[1672/941] portrait:max-h-full overflow-hidden">
        {/* Layer 1: Live Animated Dynamic Matrix Rain & Particles behind the transparent HUD sky */}
        <div className="absolute inset-0 z-0 pointer-events-none bg-[#010512]">
          <MatrixRain />
        </div>

        {/* Layer 2: Cleaned HUD & Character Foreground Artwork (sky pockets transparent) */}
        <img
          src={TECH_LOADING_SCREEN_ART}
          alt="Shadow Tech Loading"
          referrerPolicy="no-referrer"
          draggable={false}
          className="relative z-10 w-full h-full object-fill block select-none pointer-events-none"
        />

        {/* Layer 3: Animated Segmented Neon Progress Bar & Live % Counter + Hood Crest Cap */}
        <svg
          viewBox="0 0 1672 941"
          preserveAspectRatio="none"
          className="absolute inset-0 z-20 w-full h-full block pointer-events-none"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={progress}
          aria-label={`Loading Shadow Tech ${progress}%`}
        >
          <defs>
            <clipPath id="shadowTechV2BarInnerClip">
              <polygon points="396,642 1277,642 1294,658 1276,674 398,674 385,658" />
            </clipPath>

            <clipPath id="shadowTechV2FillWidthClip">
              <rect x="382" y="638" width={currentBarWidth} height="40" />
            </clipPath>

            <clipPath id="hoodCrestOverBarClip">
              <polygon points="790,625 882,625 868,642 855,660 836,684 817,660 804,642" />
            </clipPath>

            <linearGradient id="shadowTechV2BarGrad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#06f6ff" />
              <stop offset="28%" stopColor="#0ea5e9" />
              <stop offset="58%" stopColor="#2563eb" />
              <stop offset="85%" stopColor="#38bdf8" />
              <stop offset="100%" stopColor="#e0faff" />
            </linearGradient>

            <filter id="shadowTechV2BarGlow" x="-8%" y="-60%" width="116%" height="220%">
              <feGaussianBlur stdDeviation="3" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* Mask static bar interior & static "82%" readout */}
          <polygon points="395,641 1278,641 1295,658 1277,675 397,675 384,658" fill="#010715" />

          {/* Live Animated 14-Segment Slanted Neon Cyan Progress Fill */}
          <g clipPath="url(#shadowTechV2BarInnerClip)">
            <g clipPath="url(#shadowTechV2FillWidthClip)" filter="url(#shadowTechV2BarGlow)">
              {PROGRESS_SEGMENTS.map((seg) => (
                <polygon
                  key={seg.idx}
                  points={`${seg.x + 12},642 ${seg.x + seg.width + 12},642 ${seg.x + seg.width},674 ${seg.x},674`}
                  fill="url(#shadowTechV2BarGrad)"
                />
              ))}
            </g>

            {/* Bright leading edge glint */}
            {smoothProgress > 0.5 && smoothProgress < 100 && (
              <line
                x1={390 + currentBarWidth}
                y1={642}
                x2={378 + currentBarWidth}
                y2={674}
                stroke="#ffffff"
                strokeWidth="3.2"
                strokeOpacity="0.95"
                filter="url(#shadowTechV2BarGlow)"
              />
            )}
          </g>

          {/* Center Hood Crest point sitting cleanly IN FRONT of the progress bar */}
          <image
            href={TECH_LOADING_SCREEN_ART}
            x="0"
            y="0"
            width="1672"
            height="941"
            preserveAspectRatio="none"
            clipPath="url(#hoodCrestOverBarClip)"
          />

          {/* Live Dynamic Percentage Counter inside dark right cap */}
          <text
            x="1222"
            y="667"
            textAnchor="middle"
            fill="#f0f9ff"
            fontSize="29"
            fontWeight="800"
            fontFamily="ui-sans-serif, system-ui, -apple-system, sans-serif"
            style={{ letterSpacing: '0.02em' }}
          >
            {progress}%
          </text>
        </svg>

        {/* Interactive Hotspot over top-right "v2.0.0 | SECURE LOAD" badge to toggle soundtrack */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setHasInteracted(true);
            setIsMuted((prev) => !prev);
          }}
          style={{ left: '80.0%', top: '1.4%', width: '17.6%', height: '4.9%' }}
          className={`absolute z-30 cursor-pointer transition-colors rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 flex items-center justify-center ${
            isMuted
              ? 'bg-[#010918]/92 border border-cyan-400/45 text-cyan-100'
              : 'bg-transparent hover:bg-cyan-400/10 text-transparent'
          }`}
          aria-label={isMuted ? 'Unmute background song' : 'Mute background song'}
          title={isMuted ? 'Unmute Shadow Theme' : 'Mute Shadow Theme'}
        >
          {isMuted && (
            <span className="text-[10px] font-mono uppercase tracking-[0.14em] font-bold text-cyan-200 whitespace-nowrap">
              🔇 THEME MUTED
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
