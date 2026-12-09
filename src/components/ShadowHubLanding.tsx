import React, { useState } from 'react';
import { Lock, Monitor, Headphones, RefreshCw } from './LucideIcons';

interface ShadowHubLandingProps {
  onEnterShadowTech: () => void;
  onEnterShadowDen: () => void;
  onOpenAdminLogin: () => void;
}

const HUB_ARTWORK_PATH = '/assets/aistudio/3_b52da690.webp';

export default function ShadowHubLanding({
  onEnterShadowTech,
  onEnterShadowDen,
  onOpenAdminLogin,
}: ShadowHubLandingProps) {
  const [imgSrc, setImgSrc] = useState(HUB_ARTWORK_PATH);
  const [retried, setRetried] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);

  const handleImgError = () => {
    if (!retried) {
      setRetried(true);
      setImgSrc(`${HUB_ARTWORK_PATH}?v=${Date.now()}`);
    } else {
      setImgFailed(true);
    }
  };

  return (
    <div className="relative w-full h-screen supports-[height:100dvh]:h-[100dvh] bg-[#020512] text-white overflow-hidden flex items-center justify-center select-none">
      {/* Ambient edge backdrop for tall portrait mobile viewports */}
      {!imgFailed && (
        <img
          src={imgSrc}
          alt=""
          aria-hidden="true"
          draggable={false}
          className="pointer-events-none portrait:block landscape:hidden absolute inset-0 w-full h-full object-cover opacity-35 blur-2xl scale-110 select-none"
        />
      )}

      {/* Discreet Top-Right Admin Access */}
      <div className="absolute top-3 right-3 sm:top-4 sm:right-4 z-30">
        <button
          type="button"
          onClick={onOpenAdminLogin}
          className="p-2 rounded-lg bg-black/55 hover:bg-purple-500/25 border border-white/15 hover:border-purple-400/60 text-slate-300 hover:text-purple-100 transition-all cursor-pointer backdrop-blur-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
          title="Admin Login"
          aria-label="Admin Login"
        >
          <Lock size={14} />
        </button>
      </div>

      {/* Stage fills 100% edge-to-edge on desktop/laptop/landscape screens, and fits width cleanly on portrait phones */}
      <div className="relative z-10 w-full landscape:h-full portrait:aspect-[1672/941] portrait:max-h-full overflow-hidden">
        {!imgFailed ? (
          <img
            src={imgSrc}
            alt="Shadow Hub — Choose where you want to go: Shadow Tech or Shadow Den"
            draggable={false}
            onError={handleImgError}
            className="w-full h-full object-fill block select-none pointer-events-none"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center gap-6 px-6 bg-gradient-to-b from-[#040a1f] via-[#020512] to-[#0a041c]">
            <div className="text-center space-y-1.5">
              <h1 className="text-2xl sm:text-4xl font-black tracking-widest uppercase">
                SHADOW <span className="text-cyan-400">HUB</span>
              </h1>
              <p className="text-xs sm:text-sm tracking-[0.2em] uppercase text-slate-300">
                Choose Where You Want To Go
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 w-full max-w-3xl">
              <button
                type="button"
                onClick={onEnterShadowTech}
                className="p-6 rounded-2xl border border-cyan-400/50 bg-[#051229]/85 hover:bg-[#081d40] text-left transition-all cursor-pointer shadow-[0_0_25px_rgba(34,211,238,0.2)]"
              >
                <Monitor className="w-7 h-7 text-cyan-400 mb-3" />
                <div className="text-lg font-black uppercase text-white">SHADOW <span className="text-cyan-400">TECH</span></div>
                <div className="text-xs text-slate-300 mt-1">PC Build • Repair • Optimize • Systems</div>
              </button>
              <button
                type="button"
                onClick={onEnterShadowDen}
                className="p-6 rounded-2xl border border-fuchsia-400/50 bg-[#150829]/85 hover:bg-[#230e42] text-left transition-all cursor-pointer shadow-[0_0_25px_rgba(217,70,239,0.2)]"
              >
                <Headphones className="w-7 h-7 text-fuchsia-400 mb-3" />
                <div className="text-lg font-black uppercase text-white">SHADOW <span className="text-fuchsia-400">DEN</span></div>
                <div className="text-xs text-slate-300 mt-1">Music • Anime • Games • Personal</div>
              </button>
            </div>
            <button
              type="button"
              onClick={() => {
                setImgFailed(false);
                setRetried(false);
                setImgSrc(`${HUB_ARTWORK_PATH}?v=${Date.now()}`);
              }}
              className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-white cursor-pointer"
            >
              <RefreshCw size={12} />
              <span>Retry artwork</span>
            </button>
          </div>
        )}

        {!imgFailed && (
          <>
            {/* Interactive Hotspot 1: Left Card — SHADOW TECH (with >> button) */}
            <button
              type="button"
              id="enter-shadow-tech-btn"
              onClick={onEnterShadowTech}
              aria-label="Enter Shadow Tech — PC Build, Repair, Optimize, Systems"
              title="Enter Shadow Tech"
              style={{
                left: '1.8%',
                top: '36.5%',
                width: '47.4%',
                height: '47.6%',
              }}
              className="absolute z-20 rounded-[28px] cursor-pointer bg-transparent hover:bg-cyan-400/[0.06] hover:shadow-[inset_0_0_32px_rgba(34,211,238,0.22),0_0_28px_rgba(34,211,238,0.28)] active:scale-[0.992] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 transition-all duration-200"
            />

            {/* Interactive Hotspot 2: Right Card — SHADOW DEN (with >> button) */}
            <button
              type="button"
              id="enter-shadow-den-btn"
              onClick={onEnterShadowDen}
              aria-label="Enter Shadow Den — Music, Anime, Games, Personal"
              title="Enter Shadow Den"
              style={{
                left: '50.8%',
                top: '36.5%',
                width: '47.4%',
                height: '47.6%',
              }}
              className="absolute z-20 rounded-[28px] cursor-pointer bg-transparent hover:bg-fuchsia-400/[0.06] hover:shadow-[inset_0_0_32px_rgba(217,70,239,0.22),0_0_28px_rgba(217,70,239,0.28)] active:scale-[0.992] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fuchsia-300 transition-all duration-200"
            />
          </>
        )}
      </div>
    </div>
  );
}
