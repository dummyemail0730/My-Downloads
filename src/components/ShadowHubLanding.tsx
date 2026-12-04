import React, { useEffect, useRef, useState } from 'react';
import { Lock } from 'lucide-react';

interface ShadowHubLandingProps {
  onEnterShadowTech: () => void;
  onEnterShadowDen: () => void;
  onOpenAdminLogin: () => void;
}

const HUB_ARTWORK_PATH = '/assets/shadow-hub-homepage.jpg';
const ARTWORK_WIDTH = 1672;
const ARTWORK_HEIGHT = 941;

export default function ShadowHubLanding({
  onEnterShadowTech,
  onEnterShadowDen,
  onOpenAdminLogin,
}: ShadowHubLandingProps) {
  const mainRef = useRef<HTMLElement>(null);
  const [viewport, setViewport] = useState(() => ({
    width: typeof window === 'undefined' ? ARTWORK_WIDTH : window.innerWidth,
    height: typeof window === 'undefined' ? ARTWORK_HEIGHT : window.innerHeight,
  }));
  const [artworkSize, setArtworkSize] = useState({
    width: ARTWORK_WIDTH,
    height: ARTWORK_HEIGHT,
  });

  useEffect(() => {
    const element = mainRef.current;
    if (!element) return;

    const updateViewport = () => {
      const { width, height } = element.getBoundingClientRect();
      if (width > 0 && height > 0) setViewport({ width, height });
    };

    updateViewport();
    const observer = new ResizeObserver(updateViewport);
    observer.observe(element);
    window.visualViewport?.addEventListener('resize', updateViewport);
    window.addEventListener('resize', updateViewport);

    return () => {
      observer.disconnect();
      window.visualViewport?.removeEventListener('resize', updateViewport);
      window.removeEventListener('resize', updateViewport);
    };
  }, []);

  const scale = Math.min(
    viewport.width / artworkSize.width,
    viewport.height / artworkSize.height,
  );
  const imageWidth = artworkSize.width * scale;
  const imageHeight = artworkSize.height * scale;
  const offsetX = (viewport.width - imageWidth) / 2;
  const offsetY = (viewport.height - imageHeight) / 2;

  const imageBounds = {
    left: `${(offsetX / viewport.width) * 100}%`,
    top: `${(offsetY / viewport.height) * 100}%`,
    width: `${(imageWidth / viewport.width) * 100}%`,
    height: `${(imageHeight / viewport.height) * 100}%`,
  };

  const hotspot = (x: number, y: number, width: number, height: number) => {
    const artworkX = (x / ARTWORK_WIDTH) * artworkSize.width;
    const artworkY = (y / ARTWORK_HEIGHT) * artworkSize.height;
    const artworkHotspotWidth = (width / ARTWORK_WIDTH) * artworkSize.width;
    const artworkHotspotHeight = (height / ARTWORK_HEIGHT) * artworkSize.height;

    return {
      left: `${((offsetX + artworkX * scale) / viewport.width) * 100}%`,
      top: `${((offsetY + artworkY * scale) / viewport.height) * 100}%`,
      width: `${(artworkHotspotWidth * scale / viewport.width) * 100}%`,
      height: `${(artworkHotspotHeight * scale / viewport.height) * 100}%`,
    };
  };

  const updateArtworkSize = (image: HTMLImageElement) => {
    if (!image.naturalWidth || !image.naturalHeight) return;
    setArtworkSize({
      width: image.naturalWidth,
      height: image.naturalHeight,
    });
  };

  return (
    <main
      ref={mainRef}
      className="fixed inset-0 z-0 h-screen w-screen overflow-hidden bg-[#020710] text-white"
      style={{ height: '100dvh', width: '100vw' }}
    >
      <img
        src={HUB_ARTWORK_PATH}
        alt=""
        aria-hidden="true"
        className="absolute inset-0 h-full w-full scale-110 select-none object-cover opacity-50 blur-2xl"
        draggable={false}
      />
      <div className="absolute inset-0 bg-[#020710]/35" aria-hidden="true" />

      <img
        src={HUB_ARTWORK_PATH}
        alt="Shadow Hub portal selection screen"
        className="absolute select-none"
        style={imageBounds}
        onLoad={(event) => updateArtworkSize(event.currentTarget)}
        draggable={false}
      />

      <button
        type="button"
        onClick={onEnterShadowTech}
        aria-label="Enter Shadow Tech"
        className="absolute z-10 rounded-[3vw] bg-transparent transition-colors duration-200 hover:bg-cyan-300/[0.08] focus-visible:bg-cyan-300/10 focus-visible:outline focus-visible:outline-4 focus-visible:outline-cyan-200"
        style={hotspot(62, 340, 758, 454)}
      />

      <button
        type="button"
        onClick={onEnterShadowDen}
        aria-label="Enter Shadow Den"
        className="absolute z-10 rounded-[3vw] bg-transparent transition-colors duration-200 hover:bg-fuchsia-300/[0.08] focus-visible:bg-fuchsia-300/10 focus-visible:outline focus-visible:outline-4 focus-visible:outline-fuchsia-200"
        style={hotspot(850, 340, 764, 454)}
      />

      <button
        type="button"
        onClick={onOpenAdminLogin}
        aria-label="Admin login"
        title="Admin login"
        className="absolute z-20 rounded-md bg-transparent transition-colors hover:bg-cyan-100/10 focus-visible:outline focus-visible:outline-4 focus-visible:outline-cyan-200"
        style={hotspot(1564, 8, 82, 70)}
      />

      <nav
        className="absolute inset-x-0 z-20 grid grid-cols-2 gap-3 px-4 md:hidden"
        style={{ bottom: 'max(16px, env(safe-area-inset-bottom))' }}
        aria-label="Shadow Hub portals"
      >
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
