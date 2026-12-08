import React, { useEffect, useRef, useState } from 'react';
import { loadMusicLibraryFromFirestore } from '../firebase';
import { SHADOW_DEN_PRELOAD_URLS } from './ShadowDenPortal';

const LOADING_SCREEN_ART =
  '/assets/aistudio/exec-1f3ada82-2ba1-474a-bee2-a52eb2aa0df1_edfe32b3.webp';

interface ShadowDenLoadingScreenProps {
  onComplete: () => void;
}

export default function ShadowDenLoadingScreen({ onComplete }: ShadowDenLoadingScreenProps) {
  const [displayProgress, setDisplayProgress] = useState(0);
  const completedRef = useRef(false);
  const realProgressRef = useRef(0);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  useEffect(() => {
    let cancelled = false;
    const totalTasks = SHADOW_DEN_PRELOAD_URLS.length + 1;
    let completedTasks = 0;

    const advanceRealProgress = () => {
      if (cancelled) return;
      completedTasks += 1;
      realProgressRef.current = Math.min(100, Math.round((completedTasks / totalTasks) * 100));
    };

    SHADOW_DEN_PRELOAD_URLS.forEach((src) => {
      const img = new Image();
      img.onload = () => {
        if (typeof img.decode === 'function') {
          img.decode().catch(() => {}).finally(advanceRealProgress);
        } else {
          advanceRealProgress();
        }
      };
      img.onerror = advanceRealProgress;
      img.src = src;
    });

    (async () => {
      try {
        const fsLib = await loadMusicLibraryFromFirestore().catch(() => null);
        if (fsLib && Array.isArray(fsLib.tracks) && fsLib.tracks.length > 0) {
          localStorage.setItem('shadow_gdrive_tracks', JSON.stringify(fsLib.tracks));
          if (Array.isArray(fsLib.playlists) && fsLib.playlists.length > 0) {
            localStorage.setItem('shadow_music_playlists', JSON.stringify(fsLib.playlists));
          }
        } else {
          const res = await fetch('/api/music/library').catch(() => null);
          if (res && res.ok) {
            const data = await res.json().catch(() => null);
            if (data && Array.isArray(data.tracks) && data.tracks.length > 0) {
              localStorage.setItem('shadow_gdrive_tracks', JSON.stringify(data.tracks));
              if (Array.isArray(data.playlists) && data.playlists.length > 0) {
                localStorage.setItem('shadow_music_playlists', JSON.stringify(data.playlists));
              }
            }
          }
        }
      } catch (_) {}
      advanceRealProgress();
    })();

    const safetyTimer = window.setTimeout(() => {
      if (!cancelled) {
        realProgressRef.current = 100;
      }
    }, 14500);

    return () => {
      cancelled = true;
      window.clearTimeout(safetyTimer);
    };
  }, []);

  useEffect(() => {
    const startTime = performance.now();
    const minDurationMs = 14700;
    let rafId: number;

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const timeProgress = Math.min(100, (elapsed / minDurationMs) * 100);
      const actual = realProgressRef.current;

      const target =
        actual >= 100
          ? timeProgress
          : Math.min(timeProgress, Math.max(actual, (elapsed / minDurationMs) * 90));

      setDisplayProgress((prev) => {
        const next = Math.min(100, Math.max(prev, Math.round(target)));
        if (next >= 100 && actual >= 100 && !completedRef.current) {
          completedRef.current = true;
          window.setTimeout(() => onCompleteRef.current(), 300);
        }
        return next;
      });

      if (!completedRef.current) {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

  // Exact inner progress track geometry for exec-1f3ada82...png (1743x902):
  // Fill runs x=532..1148 (width 616) leaving right cap x=1154..1228 dark for {displayProgress}%
  const maxBarWidth = 616;
  const currentBarWidth = (displayProgress / 100) * maxBarWidth;

  return (
    <div className="fixed inset-0 z-50 w-full h-screen supports-[height:100dvh]:h-[100dvh] bg-[#040012] flex items-center justify-center overflow-hidden select-none">
      {/* Ambient blurred backdrop for portrait mobile screens */}
      <img
        src={LOADING_SCREEN_ART}
        alt=""
        aria-hidden="true"
        draggable={false}
        className="pointer-events-none portrait:block landscape:hidden absolute inset-0 w-full h-full object-cover opacity-35 blur-2xl scale-110 select-none"
      />

      <div className="relative w-full landscape:h-full portrait:aspect-[1743/902] portrait:max-h-full overflow-hidden">
        <svg
          viewBox="0 0 1743 902"
          preserveAspectRatio="none"
          className="w-full h-full block"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={displayProgress}
          aria-label={`Loading Shadow Den ${displayProgress}%`}
        >
          <defs>
            <clipPath id="shadowDenTrackClipV2">
              <polygon points="541,558 1216,558 1229,572 1216,586 541,586 528,572" />
            </clipPath>

            <linearGradient id="shadowDenBarGradientV2" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#7c3aed" />
              <stop offset="40%" stopColor="#a855f7" />
              <stop offset="82%" stopColor="#e879f9" />
              <stop offset="100%" stopColor="#fdf4ff" />
            </linearGradient>

            <filter id="shadowDenBarGlowV2" x="-10%" y="-60%" width="120%" height="220%">
              <feGaussianBlur stdDeviation="3.5" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* Exact Image 2 Artwork */}
          <image
            href={LOADING_SCREEN_ART}
            x="0"
            y="0"
            width="1743"
            height="902"
            preserveAspectRatio="none"
          />

          {/* Mask static track interior & baked "11%" area cleanly */}
          <polygon
            points="540,557 1217,557 1231,572 1217,587 540,587 526,572"
            fill="#070118"
          />

          {/* Live Animated Neon Purple-Violet Progress Fill */}
          <g clipPath="url(#shadowDenTrackClipV2)">
            {currentBarWidth > 0 && (
              <polygon
                points={`541,558 ${541 + currentBarWidth},558 ${525 + currentBarWidth},586 528,586`}
                fill="url(#shadowDenBarGradientV2)"
                filter="url(#shadowDenBarGlowV2)"
              />
            )}
            {displayProgress > 1 && displayProgress < 100 && (
              <line
                x1={541 + currentBarWidth}
                y1={558}
                x2={525 + currentBarWidth}
                y2={586}
                stroke="#ffffff"
                strokeWidth="3"
                strokeOpacity="0.9"
                filter="url(#shadowDenBarGlowV2)"
              />
            )}
          </g>

          {/* Live Dynamic Percentage Counter inside right cap */}
          <text
            x="1188"
            y="579"
            textAnchor="middle"
            fill="#f5f3ff"
            fontSize="21"
            fontWeight="700"
            fontFamily="ui-sans-serif, system-ui, -apple-system, sans-serif"
            style={{ letterSpacing: '0.03em' }}
          >
            {displayProgress}%
          </text>
        </svg>
      </div>
    </div>
  );
}
