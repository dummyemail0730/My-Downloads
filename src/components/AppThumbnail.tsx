import React, { useEffect, useState } from 'react';
import { resolveAppThumbnail } from '../utils/appThumbnails';

interface AppThumbnailProps {
  item: {
    id: string;
    title: string;
    subtitle?: string;
    category?: string;
    link?: string;
    image?: string;
    type: 'software' | 'tool';
  };
  variant?: 'hero' | 'badge';
  className?: string;
}

export default function AppThumbnail({
  item,
  variant = 'hero',
  className = '',
}: AppThumbnailProps) {
  const resolved = resolveAppThumbnail(item);

  const initialStage: 0 | 1 | 2 =
    variant === 'badge'
      ? resolved.officialLogoSrc
        ? 1
        : resolved.isArtworkHero
          ? 0
          : 2
      : 0;

  const [stage, setStage] = useState<0 | 1 | 2>(initialStage);

  useEffect(() => {
    setStage(initialStage);
  }, [item.id, item.title, item.link, item.image, variant]);

  const currentSrc =
    stage === 0
      ? resolved.primarySrc
      : stage === 1 && resolved.officialLogoSrc
        ? resolved.officialLogoSrc
        : resolved.fallbackSvgSrc;

  const handleError = () => {
    setStage((prev) => {
      if (prev === 0 && resolved.officialLogoSrc) return 1;
      return 2;
    });
  };

  const isContainLogo =
    stage === 1 || (stage === 0 && !resolved.isArtworkHero);

  if (variant === 'badge') {
    return (
      <div
        className={`relative overflow-hidden rounded-lg bg-[#051230] border border-cyan-400/45 flex items-center justify-center shrink-0 ${className}`}
      >
        <img
          src={currentSrc}
          alt={`${item.title} logo`}
          referrerPolicy="no-referrer"
          draggable={false}
          onError={handleError}
          className={`w-full h-full select-none pointer-events-none ${
            isContainLogo ? 'object-contain p-1.5' : 'object-cover'
          }`}
        />
      </div>
    );
  }

  return (
    <div
      className={`relative overflow-hidden bg-[#040e27] flex items-center justify-center ${className}`}
    >
      {isContainLogo && (
        <div
          aria-hidden="true"
          style={{
            background: `radial-gradient(circle at 55% 48%, ${resolved.primaryColor}33 0%, ${resolved.secondaryColor}18 48%, transparent 78%)`,
          }}
          className="absolute inset-0 pointer-events-none"
        />
      )}
      <img
        src={currentSrc}
        alt={`${item.title} thumbnail`}
        referrerPolicy="no-referrer"
        draggable={false}
        onError={handleError}
        className={`w-full h-full select-none pointer-events-none transition-transform duration-300 group-hover:scale-[1.04] ${
          isContainLogo ? 'object-contain p-2.5 drop-shadow-[0_4px_14px_rgba(34,211,238,0.3)]' : 'object-cover'
        }`}
      />
    </div>
  );
}
