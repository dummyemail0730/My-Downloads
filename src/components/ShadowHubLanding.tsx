import React from 'react';
import { Lock } from 'lucide-react';

interface ShadowHubLandingProps {
  onEnterShadowTech: () => void;
  onEnterShadowDen: () => void;
  onOpenAdminLogin: () => void;
}

const HUB_ARTWORK_PATH = '/assets/shadow-hub-homepage.jpg';

export default function ShadowHubLanding({
  onEnterShadowTech,
  onEnterShadowDen,
  onOpenAdminLogin,
}: ShadowHubLandingProps) {
  return (
    <main className="relative flex min-h-screen w-full flex-col items-center justify-start overflow-x-hidden bg-[#020710] text-white lg:justify-center">
      <div
        className="relative mx-auto flex-none overflow-hidden"
        style={{ width: 'min(100vw, 177.68vh)', aspectRatio: '1672 / 941' }}
      >
        <img
          src={HUB_ARTWORK_PATH}
          alt="Shadow Hub portal selection screen"
          className="absolute inset-0 h-full w-full select-none object-fill"
          draggable={false}
        />

        <button
          type="button"
          onClick={onEnterShadowTech}
          aria-label="Enter Shadow Tech"
          className="absolute z-10 rounded-[3vw] bg-transparent transition-colors duration-200 hover:bg-cyan-300/[0.08] focus-visible:bg-cyan-300/10 focus-visible:outline focus-visible:outline-4 focus-visible:outline-cyan-200"
          style={{ left: '3.4%', top: '35.4%', width: '45.9%', height: '50%' }}
        />

        <button
          type="button"
          onClick={onEnterShadowDen}
          aria-label="Enter Shadow Den"
          className="absolute z-10 rounded-[3vw] bg-transparent transition-colors duration-200 hover:bg-fuchsia-300/[0.08] focus-visible:bg-fuchsia-300/10 focus-visible:outline focus-visible:outline-4 focus-visible:outline-fuchsia-200"
          style={{ left: '50.7%', top: '35.4%', width: '45.9%', height: '50%' }}
        />

        <button
          type="button"
          onClick={onOpenAdminLogin}
          aria-label="Admin login"
          title="Admin login"
          className="absolute z-20 rounded-md bg-transparent transition-colors hover:bg-cyan-100/10 focus-visible:outline focus-visible:outline-4 focus-visible:outline-cyan-200"
          style={{ left: '93.8%', top: '0.8%', width: '5.2%', height: '7.5%' }}
        />
      </div>

      <nav className="grid w-full max-w-md grid-cols-2 gap-3 p-4 sm:hidden" aria-label="Shadow Hub portals">
        <button
          type="button"
          onClick={onEnterShadowTech}
          className="rounded-xl border border-cyan-300/70 bg-slate-950/90 px-3 py-3 text-sm font-bold uppercase tracking-wider text-cyan-100 shadow-[0_0_18px_rgba(34,211,238,0.24)]"
        >
          Shadow Tech
        </button>
        <button
          type="button"
          onClick={onEnterShadowDen}
          className="rounded-xl border border-fuchsia-300/70 bg-slate-950/90 px-3 py-3 text-sm font-bold uppercase tracking-wider text-fuchsia-100 shadow-[0_0_18px_rgba(217,70,239,0.24)]"
        >
          Shadow Den
        </button>
      </nav>
    </main>
  );
}
