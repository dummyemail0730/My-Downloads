import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Music,
  Image as ImageIcon,
  ChevronRight,
  Home,
  X,
  Maximize2,
} from './LucideIcons';
import MusicView from './MusicView';
import AnimeView from './AnimeView';
import StoryView from './StoryView';

import shadowMasterAtomic from '../assets/images/shadow_master_atomic_1779279129608.webp';
import shadowOnThrone from '../assets/images/shadow_on_throne_1781612271107.webp';
import shadowGardenCharacters from '../assets/images/shadow_garden_characters_1780189909589.webp';
import cyberDesktopSetup from '../assets/images/cyber_desktop_setup_bg_1781612930975.webp';
import auroraVoidSanctuary from '../assets/images/aurora_void_sanctuary_1782197036617.webp';
import deltaBeastBlade from '../assets/images/delta_beast_blade_1782196956033.webp';
import yukimeFoxGod from '../assets/images/yukime_fox_god_1782197021212.webp';
import shadowViolinRooftop from '../assets/images/shadow_violin_rooftop_1782196626236.webp';
import shadowClockTower from '../assets/images/shadow_clock_tower_1779250710506.webp';
import shadowReadingGrimoire from '../assets/images/shadow_reading_grimoire_1781612288711.webp';
import lawlessCitySkyline from '../assets/images/lawless_city_skyline_1782197000218.webp';

const SHADOW_DEN_HERO_ART = '/assets/aistudio/image_aac3722f.webp';
const SHADOW_DEN_HOME_ART = '/assets/aistudio/Neon_Night_Anime_UI_Lounge_42939dd1.webp';
const SHADOW_DEN_MUSIC_ART = '/assets/aistudio/Moonlit_Neon_Music_Player_97efdb63.webp';
const SHADOW_DEN_ANIME_HEADER_ART = '/assets/aistudio/image_a4dd55e6.webp';
const SHADOW_DEN_STORY_ART = '/assets/aistudio/10_9db41aaf.webp';
const SIGHCO_UNDER_CREATION_MODAL_ART = '/assets/aistudio/image_c17da801.webp';
const SHADOW_DEN_ABOUT_ART = '/assets/aistudio/12_db58a9a4.png';

interface ShadowDenPortalProps {
  onBackToHub: () => void;
  onGoToShadowTech: () => void;
  isAdmin?: boolean;
}

type DenDestination = 'home' | 'media' | 'story' | 'gallery' | 'about';
type MediaMode = 'music' | 'anime';
type GalleryFilter = 'ALL' | 'CHARACTERS' | 'SETUPS';

interface GalleryItem {
  id: string;
  title: string;
  category: 'CHARACTERS' | 'SETUPS';
  src: string;
  isHeroSvgCrop?: boolean;
}

const GALLERY_ITEMS: GalleryItem[] = [
  {
    id: 'den-battlestation',
    title: 'Midnight Sanctuary Setup',
    category: 'SETUPS',
    src: SHADOW_DEN_HERO_ART,
    isHeroSvgCrop: true,
  },
  {
    id: 'cyber-rig',
    title: 'Neon Multi-Monitor Rig',
    category: 'SETUPS',
    src: cyberDesktopSetup,
  },
  {
    id: 'shadow-throne',
    title: 'Shadow Upon the Throne',
    category: 'CHARACTERS',
    src: shadowOnThrone,
  },
  {
    id: 'shadow-atomic',
    title: 'I Am Atomic — Overdrive',
    category: 'CHARACTERS',
    src: shadowMasterAtomic,
  },
  {
    id: 'shadow-garden',
    title: 'Seven Shades Assembly',
    category: 'CHARACTERS',
    src: shadowGardenCharacters,
  },
  {
    id: 'shadow-violin',
    title: 'Moonlight Nocturne Violin',
    category: 'CHARACTERS',
    src: shadowViolinRooftop,
  },
  {
    id: 'aurora-sanctuary',
    title: 'Aurora Void Sanctuary',
    category: 'CHARACTERS',
    src: auroraVoidSanctuary,
  },
  {
    id: 'delta-beast',
    title: 'Delta — Feral Blade',
    category: 'CHARACTERS',
    src: deltaBeastBlade,
  },
  {
    id: 'yukime-fox',
    title: 'Yukime — Spirit Fox',
    category: 'CHARACTERS',
    src: yukimeFoxGod,
  },
  {
    id: 'shadow-grimoire',
    title: 'Archive of the Shadow',
    category: 'CHARACTERS',
    src: shadowReadingGrimoire,
  },
  {
    id: 'clock-tower',
    title: 'Clocktower Storm Watch',
    category: 'SETUPS',
    src: shadowClockTower,
  },
  {
    id: 'lawless-skyline',
    title: 'Crimson District Skyline',
    category: 'SETUPS',
    src: lawlessCitySkyline,
  },
];

export const SHADOW_DEN_PRELOAD_URLS: string[] = [
  SHADOW_DEN_HOME_ART,
  SHADOW_DEN_MUSIC_ART,
  SHADOW_DEN_ANIME_HEADER_ART,
  SHADOW_DEN_STORY_ART,
  SIGHCO_UNDER_CREATION_MODAL_ART,
  SHADOW_DEN_ABOUT_ART,
  SHADOW_DEN_HERO_ART,
  ...GALLERY_ITEMS.map((item) => item.src).filter((src) => src !== SHADOW_DEN_HERO_ART),
];

export default function ShadowDenPortal({
  onBackToHub,
  onGoToShadowTech,
  isAdmin = false,
}: ShadowDenPortalProps) {
  const [activeDestination, setActiveDestination] = useState<DenDestination>('home');
  const [mediaMode, setMediaMode] = useState<MediaMode>('music');
  const [galleryFilter, setGalleryFilter] = useState<GalleryFilter>('ALL');
  const [lightboxItem, setLightboxItem] = useState<GalleryItem | null>(null);
  const [denHomeSrc, setDenHomeSrc] = useState(SHADOW_DEN_HOME_ART);
  const [denHomeRetried, setDenHomeRetried] = useState(false);
  const [denHomeFailed, setDenHomeFailed] = useState(false);

  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && lightboxItem) {
        setLightboxItem(null);
      }
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [lightboxItem]);

  const openMediaDestination = (mode: MediaMode) => {
    setMediaMode(mode);
    setActiveDestination('media');
  };

  const filteredGallery =
    galleryFilter === 'ALL'
      ? GALLERY_ITEMS
      : GALLERY_ITEMS.filter((item) => item.category === galleryFilter);

  const hideOuterHeader =
    activeDestination === 'home' ||
    activeDestination === 'media' ||
    activeDestination === 'story' ||
    activeDestination === 'about';

  return (
    <div
      className={`w-full bg-[#070412] text-white flex flex-col relative overflow-x-hidden ${
        hideOuterHeader
          ? 'h-screen supports-[height:100dvh]:h-[100dvh] overflow-hidden'
          : 'min-h-screen'
      }`}
    >
      {/* Persistent Top Navigation Header (hidden on full-image Home & Music views which include their own navigation) */}
      {!hideOuterHeader && (
      <header className="sticky top-0 z-40 w-full bg-[#040717]/95 backdrop-blur-md border-b border-cyan-500/20 shadow-[0_4px_24px_rgba(0,0,0,0.5)] shrink-0">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-3">
          {/* Left: Back to Hub / Den Home pill switcher */}
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onBackToHub}
              className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#14082e]/90 hover:bg-[#1e0d42] border border-purple-500/55 text-purple-100 text-[11px] font-bold tracking-wider uppercase transition-all cursor-pointer whitespace-nowrap shadow-[0_0_16px_rgba(147,51,234,0.28)]"
            >
              <Home className="w-3.5 h-3.5 text-purple-300" />
              <span className="hidden sm:inline">HOME</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveDestination('home')}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-[#06112b]/90 hover:bg-[#0b1b40] border border-cyan-400/45 text-slate-100 text-[11px] font-bold tracking-wider uppercase transition-all cursor-pointer whitespace-nowrap shadow-[0_0_14px_rgba(34,211,238,0.18)]"
            >
              <Home className="w-3.5 h-3.5 text-slate-200" />
              <span>DEN HOME</span>
            </button>
          </div>

          {/* Center: Destination Tabs Pill */}
          <nav className="hidden md:flex items-center gap-1 bg-[#06091b]/95 px-1.5 py-1 rounded-full border border-purple-500/35 shadow-[0_0_24px_rgba(139,92,246,0.18)]">
            <button
              type="button"
              onClick={() => setActiveDestination('home')}
              className={`px-4 py-1.5 rounded-full text-xs font-medium tracking-wide transition-all cursor-pointer whitespace-nowrap ${
                activeDestination === 'home'
                  ? 'bg-gradient-to-r from-[#8b2cf5] via-[#b418eb] to-[#d916ef] text-white font-semibold shadow-[0_0_20px_rgba(217,70,239,0.65)]'
                  : 'text-slate-300 hover:text-white hover:bg-white/5'
              }`}
            >
              Home
            </button>
            <button
              type="button"
              onClick={() => openMediaDestination('music')}
              className={`px-5 py-1.5 rounded-full text-xs font-medium tracking-wide transition-all cursor-pointer whitespace-nowrap ${
                activeDestination === 'media' && mediaMode === 'music'
                  ? 'bg-gradient-to-r from-[#8b2cf5] via-[#b418eb] to-[#d916ef] text-white font-semibold shadow-[0_0_20px_rgba(217,70,239,0.65)]'
                  : 'text-slate-300 hover:text-white hover:bg-white/5'
              }`}
            >
              Music
            </button>
            <button
              type="button"
              onClick={() => openMediaDestination('anime')}
              className={`px-4 py-1.5 rounded-full text-xs font-medium tracking-wide transition-all cursor-pointer whitespace-nowrap ${
                activeDestination === 'media' && mediaMode === 'anime'
                  ? 'bg-gradient-to-r from-[#8b2cf5] via-[#b418eb] to-[#d916ef] text-white font-semibold shadow-[0_0_20px_rgba(217,70,239,0.65)]'
                  : 'text-slate-300 hover:text-white hover:bg-white/5'
              }`}
            >
              Anime Video
            </button>
            <button
              type="button"
              onClick={() => setActiveDestination('story')}
              className={`px-4 py-1.5 rounded-full text-xs font-medium tracking-wide transition-all cursor-pointer whitespace-nowrap ${
                activeDestination === 'story'
                  ? 'bg-gradient-to-r from-[#8b2cf5] via-[#b418eb] to-[#d916ef] text-white font-semibold shadow-[0_0_20px_rgba(217,70,239,0.65)]'
                  : 'text-slate-300 hover:text-white hover:bg-white/5'
              }`}
            >
              Story
            </button>
            <button
              type="button"
              onClick={() => setActiveDestination('gallery')}
              className={`px-4 py-1.5 rounded-full text-xs font-medium tracking-wide transition-all cursor-pointer whitespace-nowrap ${
                activeDestination === 'gallery'
                  ? 'bg-gradient-to-r from-[#8b2cf5] via-[#b418eb] to-[#d916ef] text-white font-semibold shadow-[0_0_20px_rgba(217,70,239,0.65)]'
                  : 'text-slate-300 hover:text-white hover:bg-white/5'
              }`}
            >
              Gallery
            </button>
            <button
              type="button"
              onClick={() => setActiveDestination('about')}
              className={`px-4 py-1.5 rounded-full text-xs font-medium tracking-wide transition-all cursor-pointer whitespace-nowrap ${
                activeDestination === 'about'
                  ? 'bg-gradient-to-r from-[#8b2cf5] via-[#b418eb] to-[#d916ef] text-white font-semibold shadow-[0_0_20px_rgba(217,70,239,0.65)]'
                  : 'text-slate-300 hover:text-white hover:bg-white/5'
              }`}
            >
              About Me
            </button>
          </nav>

          {/* Right: Switch to Shadow Tech & Wordmark */}
          <div className="flex items-center gap-3.5 shrink-0">
            <button
              type="button"
              onClick={onGoToShadowTech}
              className="hidden sm:inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-[#061830]/90 hover:bg-[#092447] border border-cyan-400/55 text-cyan-200 text-[11px] font-bold tracking-wider uppercase transition-all cursor-pointer whitespace-nowrap shadow-[0_0_16px_rgba(34,211,238,0.22)]"
            >
              <span>SHADOW TECH</span>
              <ChevronRight className="w-3.5 h-3.5 text-cyan-300" />
            </button>
            <div
              className="text-base sm:text-lg font-black italic uppercase tracking-wider whitespace-nowrap"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              <span className="text-white">SHADOW</span>{' '}
              <span className="text-[#e821ff] drop-shadow-[0_0_10px_rgba(232,33,255,0.45)]">
                DEN
              </span>
            </div>
          </div>
        </div>

        {/* Mobile Destination Links Row */}
        <nav className="flex md:hidden items-center gap-1.5 px-4 pb-2.5 overflow-x-auto no-scrollbar border-t border-cyan-500/15 pt-2">
          <button
            type="button"
            onClick={() => setActiveDestination('home')}
            className={`px-3 py-1.5 rounded-full text-[11px] font-bold tracking-wide transition-all cursor-pointer whitespace-nowrap shrink-0 ${
              activeDestination === 'home'
                ? 'bg-gradient-to-r from-[#8b2cf5] to-[#d916ef] text-white'
                : 'text-slate-300 hover:text-white bg-white/5'
            }`}
          >
            Home
          </button>
          <button
            type="button"
            onClick={() => openMediaDestination('music')}
            className={`px-3 py-1.5 rounded-full text-[11px] font-bold tracking-wide transition-all cursor-pointer whitespace-nowrap shrink-0 ${
              activeDestination === 'media' && mediaMode === 'music'
                ? 'bg-gradient-to-r from-[#8b2cf5] to-[#d916ef] text-white'
                : 'text-slate-300 hover:text-white bg-white/5'
            }`}
          >
            Music
          </button>
          <button
            type="button"
            onClick={() => openMediaDestination('anime')}
            className={`px-3 py-1.5 rounded-full text-[11px] font-bold tracking-wide transition-all cursor-pointer whitespace-nowrap shrink-0 ${
              activeDestination === 'media' && mediaMode === 'anime'
                ? 'bg-gradient-to-r from-[#8b2cf5] to-[#d916ef] text-white'
                : 'text-slate-300 hover:text-white bg-white/5'
            }`}
          >
            Anime Video
          </button>
          <button
            type="button"
            onClick={() => setActiveDestination('story')}
            className={`px-3 py-1.5 rounded-full text-[11px] font-bold tracking-wide transition-all cursor-pointer whitespace-nowrap shrink-0 ${
              activeDestination === 'story'
                ? 'bg-gradient-to-r from-[#8b2cf5] to-[#d916ef] text-white'
                : 'text-slate-300 hover:text-white bg-white/5'
            }`}
          >
            Story
          </button>
          <button
            type="button"
            onClick={() => setActiveDestination('gallery')}
            className={`px-3 py-1.5 rounded-full text-[11px] font-bold tracking-wide transition-all cursor-pointer whitespace-nowrap shrink-0 ${
              activeDestination === 'gallery'
                ? 'bg-gradient-to-r from-[#8b2cf5] to-[#d916ef] text-white'
                : 'text-slate-300 hover:text-white bg-white/5'
            }`}
          >
            Gallery
          </button>
          <button
            type="button"
            onClick={() => setActiveDestination('about')}
            className={`px-3 py-1.5 rounded-full text-[11px] font-bold tracking-wide transition-all cursor-pointer whitespace-nowrap shrink-0 ${
              activeDestination === 'about'
                ? 'bg-gradient-to-r from-[#8b2cf5] to-[#d916ef] text-white'
                : 'text-slate-300 hover:text-white bg-white/5'
            }`}
          >
            About Me
          </button>
          <button
            type="button"
            onClick={onGoToShadowTech}
            className="sm:hidden inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-cyan-950/60 border border-cyan-500/40 text-cyan-200 text-[11px] font-bold tracking-wide transition-all cursor-pointer whitespace-nowrap shrink-0"
          >
            <span>Shadow Tech</span>
            <ChevronRight className="w-3 h-3" />
          </button>
        </nav>
      </header>
      )}

      {/* ================================================================== */}
      {/* DESTINATION 0: SHADOW DEN HOME PAGE (100% Image 2 + Hotspots)      */}
      {/* ================================================================== */}
      {activeDestination === 'home' && (
        <main className="flex-1 min-h-0 w-full relative overflow-hidden bg-[#040717] flex items-center justify-center">
          {/* Ambient blurred backdrop shown only on tall portrait screens */}
          {!denHomeFailed && (
            <img
              src={denHomeSrc}
              alt=""
              aria-hidden="true"
              className="hidden portrait:block absolute inset-0 w-full h-full object-cover scale-110 blur-2xl opacity-45 pointer-events-none select-none"
            />
          )}

          {/* Responsive stage: edge-to-edge on landscape, proportional 1792:784 on portrait */}
          <div className="relative w-full landscape:h-full portrait:aspect-[1792/784] portrait:max-h-full overflow-hidden">
            {!denHomeFailed ? (
              <img
                src={denHomeSrc}
                alt="Shadow Den — Music, Anime, Story, and About Me"
                onError={() => {
                  if (!denHomeRetried) {
                    setDenHomeRetried(true);
                    setDenHomeSrc(`${SHADOW_DEN_HOME_ART}?v=${Date.now()}`);
                  } else {
                    setDenHomeFailed(true);
                  }
                }}
                className="w-full h-full object-fill block select-none pointer-events-none"
                draggable={false}
              />
            ) : (
              <div className="w-full h-full flex flex-col justify-between p-6 sm:p-10 bg-gradient-to-br from-[#060920] via-[#040717] to-[#17092b] text-white">
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-fuchsia-500/25 pb-4">
                  <div className="text-xl sm:text-2xl font-black uppercase tracking-wider">
                    SHADOW <span className="text-fuchsia-400">DEN</span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-xs font-bold uppercase">
                    <button type="button" onClick={onBackToHub} className="px-3.5 py-2 rounded-lg border border-cyan-400/40 bg-cyan-950/50 hover:bg-cyan-900/60 cursor-pointer">
                      Home (Shadow Hub)
                    </button>
                    <button type="button" onClick={() => openMediaDestination('music')} className="px-3.5 py-2 rounded-lg border border-cyan-400/40 bg-cyan-950/50 hover:bg-cyan-900/60 cursor-pointer">
                      Music
                    </button>
                    <button type="button" onClick={() => openMediaDestination('anime')} className="px-3.5 py-2 rounded-lg border border-fuchsia-400/40 bg-fuchsia-950/50 hover:bg-fuchsia-900/60 cursor-pointer">
                      Anime
                    </button>
                    <button type="button" onClick={() => setActiveDestination('story')} className="px-3.5 py-2 rounded-lg border border-cyan-400/40 bg-cyan-950/50 hover:bg-cyan-900/60 cursor-pointer">
                      Story
                    </button>
                    <button type="button" onClick={() => setActiveDestination('about')} className="px-3.5 py-2 rounded-lg border border-violet-400/40 bg-violet-950/50 hover:bg-violet-900/60 cursor-pointer">
                      About Me
                    </button>
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 my-auto py-4">
                  <button type="button" onClick={() => openMediaDestination('music')} className="p-5 rounded-2xl border border-cyan-400/40 bg-[#08132e]/85 hover:bg-[#0d1f47] text-left cursor-pointer">
                    <div className="text-lg font-black uppercase">Music</div>
                    <div className="text-xs text-slate-300 mt-1">Explore tracks, playlists, and sound experiences.</div>
                  </button>
                  <button type="button" onClick={() => openMediaDestination('anime')} className="p-5 rounded-2xl border border-fuchsia-400/40 bg-[#1a0b2e]/85 hover:bg-[#2a124a] text-left cursor-pointer">
                    <div className="text-lg font-black uppercase">Anime</div>
                    <div className="text-xs text-slate-300 mt-1">Discover series, updates, and recommendations.</div>
                  </button>
                  <button type="button" onClick={() => setActiveDestination('story')} className="p-5 rounded-2xl border border-cyan-400/40 bg-[#08132e]/85 hover:bg-[#0d1f47] text-left cursor-pointer">
                    <div className="text-lg font-black uppercase">Story</div>
                    <div className="text-xs text-slate-300 mt-1">Read my novel, e-book, and personal writings.</div>
                  </button>
                  <button type="button" onClick={() => setActiveDestination('about')} className="p-5 rounded-2xl border border-violet-400/40 bg-[#130c2b]/85 hover:bg-[#1e1445] text-left cursor-pointer">
                    <div className="text-lg font-black uppercase">About Me</div>
                    <div className="text-xs text-slate-300 mt-1">Get to know me, my interests, and what this space is about.</div>
                  </button>
                </div>
              </div>
            )}

            {!denHomeFailed && (
              <>
            {/* Top Nav Link Hotspots (HOME | MUSIC | ANIME | STORY | ABOUT ME) */}
            <button
              type="button"
              onClick={onBackToHub}
              aria-label="Home — Go to Shadow Hub"
              title="Home — Shadow Hub"
              className="absolute rounded-lg cursor-pointer transition-all duration-200 hover:bg-cyan-400/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
              style={{ left: '26.5%', top: '1.5%', width: '11.5%', height: '8.7%' }}
            />
            <button
              type="button"
              onClick={() => openMediaDestination('music')}
              aria-label="Music"
              title="Music"
              className="absolute rounded-lg cursor-pointer transition-all duration-200 hover:bg-cyan-400/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
              style={{ left: '39.8%', top: '1.5%', width: '12.4%', height: '8.7%' }}
            />

            <button
              type="button"
              onClick={() => openMediaDestination('anime')}
              aria-label="Anime"
              title="Anime"
              className="absolute rounded-lg cursor-pointer transition-all duration-200 hover:bg-fuchsia-400/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fuchsia-400"
              style={{ left: '54.2%', top: '1.5%', width: '12.9%', height: '8.7%' }}
            />

            <button
              type="button"
              onClick={() => setActiveDestination('story')}
              aria-label="Story"
              title="Story"
              className="absolute rounded-lg cursor-pointer transition-all duration-200 hover:bg-cyan-400/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
              style={{ left: '69.1%', top: '1.5%', width: '12.7%', height: '8.7%' }}
            />

            <button
              type="button"
              onClick={() => setActiveDestination('about')}
              aria-label="About Me"
              title="About Me"
              className="absolute rounded-lg cursor-pointer transition-all duration-200 hover:bg-violet-400/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400"
              style={{ left: '83.8%', top: '1.5%', width: '13.5%', height: '8.7%' }}
            />

            {/* Interactive Card Hotspots: MUSIC, ANIME, STORY, ABOUT ME */}
            <button
              type="button"
              onClick={() => openMediaDestination('music')}
              aria-label="Open Music Player"
              title="Music"
              className="absolute rounded-2xl cursor-pointer transition-all duration-200 hover:bg-cyan-400/10 hover:shadow-[0_0_28px_rgba(34,211,238,0.4),inset_0_0_20px_rgba(34,211,238,0.18)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
              style={{
                left: '35.4%',
                top: '32.9%',
                width: '14.3%',
                height: '43.8%',
              }}
            />

            <button
              type="button"
              onClick={() => openMediaDestination('anime')}
              aria-label="Open Anime Video Player"
              title="Anime"
              className="absolute rounded-2xl cursor-pointer transition-all duration-200 hover:bg-fuchsia-400/10 hover:shadow-[0_0_28px_rgba(217,70,239,0.4),inset_0_0_20px_rgba(217,70,239,0.18)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fuchsia-400"
              style={{
                left: '50.7%',
                top: '32.9%',
                width: '14.5%',
                height: '43.8%',
              }}
            />

            <button
              type="button"
              onClick={() => setActiveDestination('story')}
              aria-label="Open Story Archive"
              title="Story"
              className="absolute rounded-2xl cursor-pointer transition-all duration-200 hover:bg-cyan-400/10 hover:shadow-[0_0_28px_rgba(34,211,238,0.4),inset_0_0_20px_rgba(34,211,238,0.18)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
              style={{
                left: '66.2%',
                top: '32.9%',
                width: '14.6%',
                height: '43.8%',
              }}
            />

            <button
              type="button"
              onClick={() => setActiveDestination('about')}
              aria-label="Open About Me"
              title="About Me"
              className="absolute rounded-2xl cursor-pointer transition-all duration-200 hover:bg-violet-400/10 hover:shadow-[0_0_28px_rgba(167,139,250,0.4),inset_0_0_20px_rgba(167,139,250,0.18)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400"
              style={{
                left: '81.9%',
                top: '32.9%',
                width: '15.9%',
                height: '43.8%',
              }}
            />
              </>
            )}
          </div>
        </main>
      )}

      {/* ================================================================== */}
      {/* DESTINATION 0B: STORY (Novel, E-Book & Personal Writings)          */}
      {/* ================================================================== */}
      {activeDestination === 'story' && (
        <StoryView
          isAdmin={isAdmin}
          onGoHome={() => setActiveDestination('home')}
        />
      )}

      {/* ================================================================== */}
      {/* DESTINATION 1: MUSIC PLAYER / ANIME VIDEO                          */}
      {/* ================================================================== */}
      {activeDestination === 'media' && (
        <main className="flex-1 flex flex-col bg-[#030616] min-h-0 overflow-hidden">
          {mediaMode === 'music' ? (
            <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
              <MusicView
                isAdmin={isAdmin}
                onGoHome={() => setActiveDestination('home')}
                onGoAnime={() => openMediaDestination('anime')}
                onGoAbout={() => setActiveDestination('about')}
                onBackToHub={onBackToHub}
              />
            </div>
          ) : (
            <>
              <div className="relative shrink-0 w-full bg-[#030616] overflow-hidden">
                <div className="relative w-full aspect-[2172/106] overflow-hidden select-none">
                  <svg
                    viewBox="0 108 2172 106"
                    className="w-full h-full block pointer-events-none select-none"
                    preserveAspectRatio="none"
                    aria-label="Shadow Den Anime Video Header"
                    role="img"
                  >
                    <image
                      href={SHADOW_DEN_ANIME_HEADER_ART}
                      x="0"
                      y="0"
                      width="2172"
                      height="724"
                      preserveAspectRatio="none"
                    />
                  </svg>

                  <button
                    type="button"
                    onClick={() => setActiveDestination('home')}
                    aria-label="Return to Shadow Den Home"
                    title="Home"
                    className="absolute cursor-pointer transition-all duration-150 hover:bg-cyan-400/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
                    style={{
                      left: '31.5%',
                      top: '0%',
                      width: '15.0%',
                      height: '100%',
                    }}
                  />

                  <button
                    type="button"
                    onClick={() => openMediaDestination('anime')}
                    aria-label="Anime Video"
                    title="Anime Video"
                    aria-current="page"
                    className="absolute cursor-pointer transition-all duration-150 hover:bg-fuchsia-400/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fuchsia-400"
                    style={{
                      left: '48.5%',
                      top: '0%',
                      width: '23.0%',
                      height: '100%',
                    }}
                  />
                </div>
              </div>

              <div className="flex-1 flex flex-col min-h-0 overflow-y-auto no-scrollbar">
                <AnimeView isAdmin={isAdmin} />
              </div>
            </>
          )}
        </main>
      )}

      {/* ================================================================== */}
      {/* DESTINATION 2: GALLERY                                             */}
      {/* ================================================================== */}
      {activeDestination === 'gallery' && (
        <main className="flex-1 max-w-[1380px] w-full mx-auto px-4 sm:px-8 py-8 sm:py-10">
          <div className="flex flex-wrap items-end justify-between gap-4 mb-8 pb-6 border-b border-fuchsia-500/20">
            <div>
              <span className="text-xs font-bold uppercase tracking-widest text-fuchsia-400">
                Shadow Den // Visual Archive
              </span>
              <h1
                className="text-3xl sm:text-4xl font-black italic uppercase tracking-wide text-white mt-1"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                Shadow <span className="text-fuchsia-400">Gallery</span>
              </h1>
            </div>

            <div className="inline-flex items-center gap-1.5 bg-white/[0.04] p-1 rounded-xl border border-white/10">
              {(['ALL', 'CHARACTERS', 'SETUPS'] as GalleryFilter[]).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setGalleryFilter(tab)}
                  className={`px-4 py-1.5 rounded-lg text-xs font-bold uppercase tracking-wider transition-all cursor-pointer ${
                    galleryFilter === tab
                      ? 'bg-fuchsia-600 text-white shadow-[0_0_12px_rgba(217,70,239,0.45)]'
                      : 'text-slate-300 hover:text-white hover:bg-white/5'
                  }`}
                >
                  {tab === 'ALL' ? 'All' : tab === 'CHARACTERS' ? 'Anime & Shadow' : 'Setups'}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredGallery.map((item) => (
              <motion.button
                key={item.id}
                type="button"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                onClick={() => setLightboxItem(item)}
                className="group text-left rounded-2xl overflow-hidden bg-[#110824] border border-fuchsia-500/25 hover:border-fuchsia-400/80 shadow-lg hover:shadow-[0_0_30px_rgba(217,70,239,0.25)] transition-all cursor-pointer"
              >
                <div className="relative aspect-[16/10] w-full overflow-hidden bg-black">
                  {item.isHeroSvgCrop ? (
                    <svg
                      viewBox="56 18 648 340"
                      preserveAspectRatio="xMidYMid slice"
                      className="w-full h-full group-hover:scale-105 transition-transform duration-500"
                    >
                      <image href={item.src} x="0" y="0" width="849" height="418" />
                    </svg>
                  ) : (
                    <img
                      src={item.src}
                      alt={item.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0b0518] via-transparent to-transparent opacity-80" />
                  <div className="absolute top-3 right-3 w-8 h-8 rounded-lg bg-black/60 border border-white/15 flex items-center justify-center text-white opacity-0 group-hover:opacity-100 transition-opacity">
                    <Maximize2 className="w-4 h-4" />
                  </div>
                </div>
                <div className="px-5 py-4 flex items-center justify-between gap-2">
                  <div>
                    <h2 className="text-sm font-bold text-white">{item.title}</h2>
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-fuchsia-300/80">
                      {item.category === 'SETUPS' ? 'Battlestation & Environment' : 'Character Showcase'}
                    </span>
                  </div>
                  <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-fuchsia-300 transition-colors" />
                </div>
              </motion.button>
            ))}
          </div>

          {/* Fullscreen Lightbox */}
          <AnimatePresence>
            {lightboxItem && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setLightboxItem(null)}
                className="fixed inset-0 z-50 bg-black/92 backdrop-blur-md flex items-center justify-center p-4 sm:p-8"
              >
                <motion.div
                  initial={{ scale: 0.94, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0.94, opacity: 0 }}
                  onClick={(e) => e.stopPropagation()}
                  className="relative max-w-5xl w-full rounded-2xl overflow-hidden bg-[#0e071d] border border-fuchsia-500/40 shadow-[0_0_60px_rgba(217,70,239,0.35)]"
                >
                  <button
                    type="button"
                    onClick={() => setLightboxItem(null)}
                    className="absolute top-4 right-4 z-20 p-2 rounded-xl bg-black/75 hover:bg-fuchsia-600 border border-white/20 text-white transition-colors cursor-pointer"
                    aria-label="Close Lightbox"
                  >
                    <X className="w-5 h-5" />
                  </button>
                  <div className="w-full max-h-[78vh] bg-black flex items-center justify-center overflow-hidden">
                    {lightboxItem.isHeroSvgCrop ? (
                      <svg
                        viewBox="56 18 648 340"
                        preserveAspectRatio="xMidYMid meet"
                        className="w-full h-full max-h-[78vh]"
                      >
                        <image href={lightboxItem.src} x="0" y="0" width="849" height="418" />
                      </svg>
                    ) : (
                      <img
                        src={lightboxItem.src}
                        alt={lightboxItem.title}
                        className="w-full h-full max-h-[78vh] object-contain"
                      />
                    )}
                  </div>
                  <div className="px-6 py-4 flex items-center justify-between border-t border-fuchsia-500/20">
                    <span className="text-base font-bold text-white">{lightboxItem.title}</span>
                    <span className="text-xs font-semibold uppercase tracking-wider text-fuchsia-300">
                      {lightboxItem.category}
                    </span>
                  </div>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>
        </main>
      )}

      {/* ================================================================== */}
      {/* DESTINATION 3: ABOUT ME (Exact Moody_Shadow_Tech_About_Page Image) */}
      {/* ================================================================== */}
      {activeDestination === 'about' && (
        <main className="flex-1 min-h-0 w-full relative overflow-hidden bg-[#040717] flex items-center justify-center">
          {/* Ambient blurred backdrop shown only on tall portrait screens */}
          <img
            src={SHADOW_DEN_ABOUT_ART}
            alt=""
            aria-hidden="true"
            className="hidden portrait:block absolute inset-0 w-full h-full object-cover scale-110 blur-2xl opacity-45 pointer-events-none select-none"
          />

          {/* Responsive stage: edge-to-edge on landscape, proportional 1536:914 on portrait */}
          <div className="relative w-full landscape:h-full portrait:aspect-[1536/914] portrait:max-h-full overflow-hidden">
            <img
              src={SHADOW_DEN_ABOUT_ART}
              alt="About Me — Adrian Gabionza"
              className="w-full h-full object-fill block select-none pointer-events-none"
              draggable={false}
            />

            {/* Top Nav Hotspots (HOME | ABOUT ME) */}
            <button
              type="button"
              onClick={() => setActiveDestination('home')}
              aria-label="Home — Return to Shadow Den"
              title="Home"
              className="absolute rounded-lg cursor-pointer transition-all duration-150 hover:bg-cyan-400/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
              style={{ left: '34.0%', top: '0.8%', width: '17.0%', height: '9.2%' }}
            />
            <button
              type="button"
              onClick={() => setActiveDestination('about')}
              aria-label="About Me"
              title="About Me"
              aria-current="page"
              className="absolute rounded-lg cursor-pointer transition-all duration-150 hover:bg-cyan-400/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
              style={{ left: '66.5%', top: '0.8%', width: '20.0%', height: '9.2%' }}
            />
          </div>
        </main>
      )}
    </div>
  );
}
