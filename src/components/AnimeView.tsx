import React, { useState, useEffect, useRef, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Play, Tv, ExternalLink, ArrowLeft, RefreshCw, Download, ChevronLeft, ChevronRight, X, Maximize2, Minimize2 } from './LucideIcons';
import { getDownloadCount, incrementDownloadCount } from '../utils/downloadTracker';
import { hasStrictAdminAuthority } from '../firebase';

import shadowOnRoof from '../assets/images/shadow_on_roof_1779250618867.webp';
import shadowAura from '../assets/images/shadow_mysterious_aura_1779250659900.webp';
import shadowBlade from '../assets/images/shadow_dark_blade_1779250640689.webp';
import shadowMoonRain from '../assets/images/shadow_moon_rain_1779250676888.webp';
import shadowElectricity from '../assets/images/shadow_neon_electricity_1779250694461.webp';
import shadowClockTower from '../assets/images/shadow_clock_tower_1779250710506.webp';

// Import newly available unique character and action backgrounds
import shadowOnThrone from '../assets/images/shadow_on_throne_1781612271107.webp';
import shadowReadingGrimoire from '../assets/images/shadow_reading_grimoire_1781612288711.webp';
import shadowDivingMoon from '../assets/images/shadow_diving_moon_1781612308237.webp';
import shadowControllingStrings from '../assets/images/shadow_controlling_strings_1781612325928.webp';
import shadowRooftopSword from '../assets/images/shadow_rooftop_sword_1782197321011.webp';
import shadowRunicMastermind from '../assets/images/shadow_runic_mastermind_1782197344532.webp';
import elizabethBloodQueen from '../assets/images/elizabeth_blood_queen_1782196938058.webp';
import deltaBeastBlade from '../assets/images/delta_beast_blade_1782196956033.webp';
import epsilonPipeOrgan from '../assets/images/epsilon_pipe_organ_1782196970673.webp';
import johnSmithStrings from '../assets/images/john_smith_strings_1782196983941.webp';
import lawlessCitySkyline from '../assets/images/lawless_city_skyline_1782197000218.webp';
import yukimeFoxGod from '../assets/images/yukime_fox_god_1782197021212.webp';
import auroraVoidSanctuary from '../assets/images/aurora_void_sanctuary_1782197036617.webp';
import epsilonDynamicWhips from '../assets/images/epsilon_dynamic_whips_1782197579460.webp';
import zetaPredatorCrouch from '../assets/images/zeta_predator_crouch_1782197596342.webp';
import gammaElegantDeflect from '../assets/images/gamma_elegant_deflect_1782197611834.webp';

import shadowSoloBg from '../assets/images/shadow_solo_bg_1780190187431.webp';
import alphaSoloBg from '../assets/images/alpha_solo_bg_1780190207110.webp';
import betaSoloBg from '../assets/images/beta_solo_bg_1780190226477.webp';
import gammaSoloBg from '../assets/images/gamma_solo_bg_1780190246677.webp';
import deltaSoloBg from '../assets/images/delta_solo_bg_1780190266500.webp';
import epsilonSoloBg from '../assets/images/epsilon_solo_bg_1780190286312.webp';
import zetaSoloBg from '../assets/images/zeta_solo_bg_1780190306077.webp';
import shadowGardenCharacters from '../assets/images/shadow_garden_characters_1780189909589.webp';
import shadowMasterAtomic from '../assets/images/shadow_master_atomic_1779279129608.webp';
import shadowBackground from '../assets/images/shadow_background_1779198051469.webp';
import shadowTechMagic from '../assets/images/shadow_tech_magic_1780090755590.webp';

function getEmbedUrl(url: string, title?: string) {
  if (!url) return '';
  
  // Google Drive url mapping
  if (url.includes('drive.google.com') || url.includes('docs.google.com')) {
    const fileIdMatch = url.match(/\/file\/d\/([^/]+)/) || 
                        url.match(/[?&]id=([^&]+)/) || 
                        url.match(/\/d\/([^/]+)/);
    if (fileIdMatch && fileIdMatch[1]) {
      return `https://drive.google.com/file/d/${fileIdMatch[1]}/preview`;
    }
  }
  
  // YouTube normal video mapping
  if (url.includes('youtube.com') || url.includes('youtu.be')) {
    let videoId = '';
    if (url.includes('youtu.be/')) {
      videoId = url.split('youtu.be/')[1]?.split(/[?#]/)[0] || '';
    } else if (url.includes('v=')) {
      videoId = url.split('v=')[1]?.split('&')[0] || '';
    } else if (url.includes('embed/')) {
      videoId = url.split('embed/')[1]?.split(/[?#]/)[0] || '';
    }
    
    if (videoId) {
      return `https://www.youtube.com/embed/${videoId}?autoplay=1&rel=0`;
    }
  }

  // No arbitrary YouTube fallbacks or promotional trailers
  return '';
}

const isGoogleDriveUrl = (url: string) => {
  if (!url) return false;
  const lower = url.toLowerCase().trim();
  return lower.includes('drive.google.com') || lower.includes('docs.google.com');
};

const getGoogleDriveId = (url: string) => {
  if (!url) return '';
  const fileIdMatch = url.match(/\/file\/d\/([^/]+)/) || 
                      url.match(/[?&]id=([^&]+)/) || 
                      url.match(/\/d\/([^/]+)/);
  return fileIdMatch ? fileIdMatch[1] : '';
};

const isDirectVideo = (url: string) => {
  if (!url) return false;
  if (isGoogleDriveUrl(url)) return false; // Use the Google Drive iframe preview player for 100% video format compatibility (including .mkv files)
  const lower = url.toLowerCase().trim();
  return lower.endsWith('.mp4') || 
         lower.endsWith('.webm') || 
         lower.endsWith('.ogg') || 
         lower.endsWith('.mov') ||
         lower.includes('/api/video') ||
         lower.includes('video');
};

const isEmbeddable = (url: string) => {
  if (!url) return false;
  const lower = url.toLowerCase().trim();
  // Only play YouTube URLs in the general iframe player block, everything else has specific handlers or external portal views
  return lower.includes('youtube.com') || lower.includes('youtu.be');
};

const getNormalizedSeason = (anime: any): 'S1' | 'S2' | 'MOVIE' => {
  if (anime.season) {
    const s = anime.season.toUpperCase();
    if (s.includes('SEASON 1') || s.includes('S1')) return 'S1';
    if (s.includes('SEASON 2') || s.includes('S2')) return 'S2';
    if (s.includes('MOVIE') || s.includes('THEATRIC') || s.includes('LOST ECHOES')) return 'MOVIE';
  }
  const title = (anime.title || '').toLowerCase();
  const protocol = (anime.protocol || '').toLowerCase();
  const description = (anime.description || '').toLowerCase();
  
  if (description.includes('season 1') || description.includes('s1')) {
    return 'S1';
  }
  if (description.includes('season 2') || description.includes('s2')) {
    return 'S2';
  }
  
  if (title.includes('season 1') || title.includes('s1') || protocol.includes('s1') || title.includes('episode 1')) {
    return 'S1';
  }
  if (title.includes('season 2') || title.includes('s2') || protocol.includes('s2') || (title.includes('episode 2') && !/episode 2\d/.test(title))) {
    return 'S2';
  }
  if (title.includes('movie') || protocol.includes('movie') || title.includes('echoes')) {
    return 'MOVIE';
  }
  return 'S1'; // fallback
};

interface GoogleDrivePlayerProps {
  driveId: string;
  title: string;
  key?: string;
  mode?: 'gdrive' | 'proxy';
  onFallback?: () => void;
}

function GoogleDrivePlayer({ driveId, title, mode = 'gdrive', onFallback }: GoogleDrivePlayerProps) {
  const [useIframe, setUseIframe] = useState<boolean>(mode === 'gdrive');
  const videoUrl = `/api/video-proxy?id=${driveId}`;
  const iframeUrl = `https://drive.google.com/file/d/${driveId}/preview?autoplay=1&vq=hd720`;

  useEffect(() => {
    setUseIframe(mode === 'gdrive');
  }, [mode, driveId]);

  return (
    <div className="relative w-full h-full bg-black flex flex-col justify-center items-center overflow-hidden">
      <div className="relative w-full h-full flex items-center justify-center">
        {!useIframe ? (
          <video
            src={videoUrl}
            controls
            autoPlay
            playsInline
            onError={() => {
              console.log("Direct video streaming fallback initiated due to error.");
              setUseIframe(true);
              if (onFallback) {
                onFallback();
              }
            }}
            className="w-full h-full object-cover animate-fade-in"
            referrerPolicy="no-referrer"
          />
        ) : (
          <iframe
            src={iframeUrl}
            title={title}
            className="w-full h-full border-0 animate-fade-in"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            allowFullScreen
            referrerPolicy="no-referrer-when-downgrade"
          />
        )}
        
        <div className="absolute top-3 left-3 z-35 flex items-center gap-1.5 flex-wrap">
          <span className="px-2 py-0.5 bg-rose-950/85 border border-rose-500/30 rounded text-[9px] text-rose-400 font-mono font-bold tracking-wider uppercase">
            {!useIframe ? 'PREMIUM DIRECT STREAM' : 'SECURE EMBEDDED PLAYER'}
          </span>
          <a
            href={`https://drive.google.com/file/d/${driveId}/view`}
            target="_blank"
            rel="noopener noreferrer"
            className="px-2.5 py-0.5 bg-rose-600 hover:bg-rose-500 rounded text-[9px] text-white font-mono font-bold uppercase transition-all flex items-center gap-1 cursor-pointer hover:scale-105 active:scale-95 shadow-[0_0_12px_rgba(244,63,94,0.35)]"
          >
            <span>OPEN NATIVE TAB ↗</span>
          </a>
        </div>

        <div className="absolute bottom-3 right-3 z-30">
          <div className="text-[8px] sm:text-[9px] font-mono text-neutral-400 bg-neutral-950/90 border border-neutral-800 rounded px-2.5 py-1 text-center max-w-[280px] leading-tight shadow-md">
            {!useIframe ? (
              <span>⚡ Hyper-stream protocol active. Zero buffer direct play.</span>
            ) : (
              <span>⚠️ Browser blocking cookies? Click <span className="text-rose-400 font-bold">OPEN NATIVE TAB</span> to play securely.</span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

const getEpisodeStreamLink = (url: string, defaultVideo: string) => {
  if (!url) return defaultVideo;
  const lower = url.toLowerCase().trim();
  // If it's a known installer/archive/zip/executable or generic Google Drive URL, return the direct stream backup
  if (
    lower.includes('msoffice') || 
    lower.includes('office') || 
    lower.includes('windows') || 
    lower.includes('win10') || 
    lower.includes('ezazhgs') ||
    lower.endsWith('.iso') ||
    lower.endsWith('.zip') ||
    lower.endsWith('.rar') ||
    lower.endsWith('.exe') ||
    lower === 'https://drive.google.com' || 
    lower === 'https://drive.google.com/' || 
    lower === 'https://drive.google.com/drive' ||
    lower === 'https://drive.google.com/drive/my-drive' ||
    (lower.includes('drive.google.com') && !getGoogleDriveId(lower))
  ) {
    return defaultVideo;
  }
  return url;
};

export default function AnimeView({ isAdmin = false }: { isAdmin?: boolean }) {
  const [activeVideo, setActiveVideo] = useState<any | null>(null);
  const [inlineLinkInput, setInlineLinkInput] = useState('');
  const [selectedTab, setSelectedTab] = useState<'S1' | 'S2' | 'MOVIE'>('S1');
  const [playerMode, setPlayerMode] = useState<'gdrive' | 'proxy'>('gdrive');
  const [isMaximized, setIsMaximized] = useState(false);
  const playerModalRef = useRef<HTMLDivElement>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [watchHistory, setWatchHistory] = useState<{ id: string; updatedAt: number; progressPct: number }[]>(() => {
    try {
      const raw = localStorage.getItem('shadow_anime_watch_history');
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });
  const [dismissedCwIds, setDismissedCwIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem('shadow_anime_cw_dismissed');
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    if (activeVideo) {
      const season = getNormalizedSeason(activeVideo);
      if (season === 'S2') {
        setPlayerMode('proxy');
      } else {
        setPlayerMode('gdrive');
      }
    } else {
      setIsMaximized(false);
      if (document.fullscreenElement) {
        document.exitFullscreen().catch(() => {});
      }
    }
  }, [activeVideo?.id]);

  useEffect(() => {
    const onFullscreenChange = () => {
      if (!document.fullscreenElement) {
        setIsMaximized(false);
      }
    };
    document.addEventListener('fullscreenchange', onFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', onFullscreenChange);
  }, []);

  const toggleMaximizePlayer = async () => {
    const next = !isMaximized;
    setIsMaximized(next);
    const container = playerModalRef.current;
    if (!container) return;
    try {
      if (next && !document.fullscreenElement && container.requestFullscreen) {
        await container.requestFullscreen();
      } else if (!next && document.fullscreenElement) {
        await document.exitFullscreen();
      }
    } catch {
      // Fallback gracefully to full-viewport CSS sizing inside iframe
    }
  };

  const loadAnime = () => {
    const saved = localStorage.getItem('custom_anime');
    let loaded = [];
    try {
      loaded = saved ? JSON.parse(saved) : [];
    } catch (e) {}

    // Self-healing: restore original Google Drive links if they were mutated to generic Sintel sample fallbacks or Windows 10 recovery ISO links
    const cleanMutatedLink = (title: string, currentLink: string, itemSeason?: string) => {
      const lowerLink = (currentLink || '').toLowerCase();
      if (
        !lowerLink || 
        lowerLink.includes('sample') || 
        lowerLink.includes('sintel') || 
        lowerLink.includes('tearsofsteel') || 
        lowerLink.includes('gtv-videos-bucket') ||
        lowerLink.includes('ezazhgs')
      ) {
        const lowerTitle = (title || '').toLowerCase().trim();
        const isS2 = 
          (itemSeason && (itemSeason.toUpperCase().includes('SEASON 2') || itemSeason.toUpperCase().includes('S2'))) ||
          lowerTitle.includes('season 2') || 
          lowerTitle.includes('s2') ||
          false;

        // Extremely robust regex helpers to match episode numbers (ep2, ep 2, episode2, episode 2, etc.)
        const matchEp = (epNum: number) => {
          const regex = new RegExp(`\\b(episode|ep)\\s*${epNum}\\b`, 'i');
          return regex.test(lowerTitle);
        };

        if (isS2) {
          if (matchEp(12)) return 'https://drive.google.com/file/d/13n1GtCSLb54oJCAfLQYou_-JApa2FR0d/view?usp=sharing';
          if (matchEp(11)) return 'https://drive.google.com/file/d/1ZYzQGgdLZFQ_psT0eOXiEj8Jrb8HNWnB/view?usp=sharing';
          if (matchEp(10)) return 'https://drive.google.com/file/d/1a15iOwyxblUJg_buG3Y7oM-okeQ4H7lV/view?usp=sharing';
          if (matchEp(9)) return 'https://drive.google.com/file/d/12g5iCTOnxpAVKsSeYm34eTQXiJXVln9b/view?usp=sharing';
          if (matchEp(8)) return 'https://drive.google.com/file/d/15L9Owf5kM4MdvAWxCAns9kZf1bnYzi6_/view?usp=sharing';
          if (matchEp(7)) return 'https://drive.google.com/file/d/1PfwEK9R349RLK7G9hauUQ4nI6AqOv4Qj/view?usp=sharing';
          if (matchEp(6)) return 'https://drive.google.com/file/d/1qhr4oIxgYizhDcWTPD_7z2fJDyxP2O7L/view?usp=sharing';
          if (matchEp(5)) return 'https://drive.google.com/file/d/1p4hoog_1jZ58bqpXzfc7SEo7ueNyPGlk/view?usp=sharing';
          if (matchEp(4)) return 'https://drive.google.com/file/d/1VpsEqqTfGSdB2XEVOzDC5teIhRdNmZ-C/view?usp=sharing';
          if (matchEp(3)) return 'https://drive.google.com/file/d/1wi5qyUCo0qm6QrxYbbu-keFrqTmMYFP2/view?usp=sharing';
          if (matchEp(2)) return 'https://drive.google.com/file/d/1F-8ASSeSZoCTGfU4pNBWoHQ7skPfow72/view?usp=sharing';
          if (matchEp(1)) return 'https://drive.google.com/file/d/1s-qUZGHPFSEBe8sxsEJlDMoVkpGEon5W/view?usp=sharing';
        }
      }
      return currentLink;
    };

    let isHealed = false;
    loaded = loaded.map((item: any) => {
      const originalLink = item.link || '';
      const cleaned = cleanMutatedLink(item.title, originalLink, item.season);
      if (cleaned !== originalLink) {
        isHealed = true;
        return { ...item, link: cleaned };
      }
      return item;
    });

    if (isHealed && isAdmin && hasStrictAdminAuthority()) {
      localStorage.setItem('custom_anime', JSON.stringify(loaded));
      setTimeout(() => {
        window.dispatchEvent(new Event('shadow_sync_update'));
      }, 100);
    }

    const adminLink = localStorage.getItem('admin_console_link') || 'https://drive.google.com';

    const defaultAnime = [
      {
        id: 'default-anime-movie',
        title: 'Xado: Lost Echoes',
        season: 'THEATRIC MOVIE',
        description: 'Cinematic teaser sequence. Experience the legendary saga of the shadow arts.',
        protocol: 'MOVIE TEASER',
        link: getEpisodeStreamLink(adminLink, 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/TearsOfSteel.mp4'),
        image: shadowMoonRain
      }
    ];

    const normalizeTitle = (title: string) => {
      if (!title) return '';
      return title
        .toLowerCase()
        .trim()
        .replace(/\.(mp4|mkv|avi|webm|mov|ogg)$/i, '')
        .replace(/[^a-z0-9]/g, '');
    };

    // Map loaded custom anime and fallback images/details dynamically
    const customList = loaded.map((item: any, idx: number) => {
      const fallbackImages = [shadowBlade, shadowAura, shadowElectricity];
      
      const matchedDefault = defaultAnime.find(
        def => normalizeTitle(def.title) === normalizeTitle(item.title)
      );

      const resolvedDefaultLink = matchedDefault?.id === 'default-anime-s2' 
        ? 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/Sintel.mp4' 
        : (matchedDefault?.id === 'default-anime-movie' ? 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/TearsOfSteel.mp4' : 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/Sintel.mp4');

      return {
        id: item.id || `custom-anime-${idx}`,
        title: matchedDefault ? matchedDefault.title : item.title,
        description: item.description || matchedDefault?.description || '',
        protocol: item.protocol || matchedDefault?.protocol || 'EXT LINK',
        link: getEpisodeStreamLink(item.link || adminLink, resolvedDefaultLink),
        downloadLink: item.link || adminLink,
        image: item.image || matchedDefault?.image || null,
        season: item.season || matchedDefault?.season || ''
      };
    }).filter((item: any) => normalizeTitle(item.title) !== 'xadoepisode1');

    // Merge default list while filtering duplicates by title
    return [
      ...customList,
      ...defaultAnime.filter(def => !customList.some((l: any) => normalizeTitle(l.title) === normalizeTitle(def.title))).map(def => ({
        ...def,
        downloadLink: def.link || adminLink
      }))
    ];
  };

  const [animeList, setAnimeList] = useState<any[]>(loadAnime);
  const [downloadSync, setDownloadSync] = useState(0);

  useEffect(() => {
    const handleSync = () => {
      setAnimeList(loadAnime());
    };
    const handleDownloadSync = () => {
      setDownloadSync(prev => prev + 1);
    };
    window.addEventListener('shadow_sync_update', handleSync);
    window.addEventListener('shadow_download_sync', handleDownloadSync);
    return () => {
      window.removeEventListener('shadow_sync_update', handleSync);
      window.removeEventListener('shadow_download_sync', handleDownloadSync);
    };
  }, []);

  const handleUpdateEpisodeLink = (episodeId: string, newLink: string) => {
    const cleanLink = newLink.trim();
    const updated = animeList.map(item => {
      if (item.id === episodeId) {
        return { ...item, link: cleanLink };
      }
      return item;
    });
    setAnimeList(updated);

    // Only verified Admin persists permanent catalog edits to Firestore/localStorage
    if (isAdmin && hasStrictAdminAuthority()) {
      localStorage.setItem('custom_anime', JSON.stringify(updated));
    }

    // Update active player preview state
    if (activeVideo && activeVideo.id === episodeId) {
      setActiveVideo((prev: any) => prev ? ({ ...prev, link: cleanLink }) : null);
    }
    setInlineLinkInput('');
  };



  const isPlayableAnime = (anime: any) => {
    const url = (anime.link || '').trim();
    if (!url) return false;
    const isGenericDrive = url === 'https://drive.google.com' ||
      url === 'https://drive.google.com/' ||
      url === 'https://drive.google.com/drive' ||
      url === 'https://drive.google.com/drive/my-drive';
    if (isGenericDrive) return false;
    if (isGoogleDriveUrl(url) && !getGoogleDriveId(url)) return false;
    return true;
  };

  const s1ImagePool = [
    shadowOnThrone,
    shadowReadingGrimoire,
    shadowDivingMoon,
    shadowControllingStrings,
    shadowOnRoof,
    alphaSoloBg,
    shadowClockTower,
    betaSoloBg,
    shadowElectricity,
    gammaSoloBg,
    shadowMasterAtomic,
    deltaSoloBg,
    shadowMoonRain,
    epsilonSoloBg,
    shadowGardenCharacters,
    zetaSoloBg,
    shadowAura,
    shadowTechMagic,
    shadowBlade,
    shadowSoloBg,
    shadowBackground,
  ];

  const s2ImagePool = [
    elizabethBloodQueen,
    deltaBeastBlade,
    epsilonPipeOrgan,
    johnSmithStrings,
    shadowRooftopSword,
    shadowRunicMastermind,
    lawlessCitySkyline,
    yukimeFoxGod,
    auroraVoidSanctuary,
    epsilonDynamicWhips,
    zetaPredatorCrouch,
    gammaElegantDeflect,
    deltaSoloBg,
    shadowAura,
    shadowTechMagic,
    shadowBlade,
    shadowSoloBg,
    shadowBackground,
  ];

  const allPlayableAnime = useMemo(() => {
    return animeList
      .filter(isPlayableAnime)
      .sort((a, b) => (a.title || '').localeCompare(b.title || '', undefined, { numeric: true, sensitivity: 'base' }));
  }, [animeList]);

  const episodeImageMap = useMemo(() => {
    const map = new Map<string, string>();
    const assignSeasonImages = (items: any[], pool: string[]) => {
      const assigned: string[] = [];
      items.forEach((anime, idx) => {
        let chosen = anime.image;
        if (!chosen) {
          chosen = pool[idx % pool.length];
        }
        const prev1 = idx >= 1 ? assigned[idx - 1] : null;
        const prev2 = idx >= 2 ? assigned[idx - 2] : null;
        const prev3 = idx >= 3 ? assigned[idx - 3] : null;
        if (chosen === prev1 || chosen === prev2 || chosen === prev3) {
          const altIndex = (idx + 1) % pool.length;
          for (let attempt = 0; attempt < pool.length; attempt++) {
            const candidate = pool[(altIndex + attempt) % pool.length];
            if (candidate !== prev1 && candidate !== prev2 && candidate !== prev3) {
              chosen = candidate;
              break;
            }
          }
        }
        assigned.push(chosen);
        map.set(anime.id, chosen);
      });
    };

    assignSeasonImages(allPlayableAnime.filter((a) => getNormalizedSeason(a) === 'S1'), s1ImagePool);
    assignSeasonImages(allPlayableAnime.filter((a) => getNormalizedSeason(a) === 'S2'), s2ImagePool);
    assignSeasonImages(allPlayableAnime.filter((a) => getNormalizedSeason(a) === 'MOVIE'), s1ImagePool);
    return map;
  }, [allPlayableAnime]);

  const seasonCounts = useMemo(() => ({
    S1: allPlayableAnime.filter((a) => getNormalizedSeason(a) === 'S1').length,
    S2: allPlayableAnime.filter((a) => getNormalizedSeason(a) === 'S2').length,
    MOVIE: allPlayableAnime.filter((a) => getNormalizedSeason(a) === 'MOVIE').length,
  }), [allPlayableAnime]);

  const filteredAnimeList = useMemo(() => {
    return allPlayableAnime.filter((anime) => getNormalizedSeason(anime) === selectedTab);
  }, [allPlayableAnime, selectedTab]);

  useEffect(() => {
    setCurrentPage(1);
  }, [selectedTab]);

  const ITEMS_PER_PAGE = 8;
  const totalPages = Math.max(1, Math.ceil(filteredAnimeList.length / ITEMS_PER_PAGE));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedAnimeList = useMemo(() => {
    const start = (safePage - 1) * ITEMS_PER_PAGE;
    return filteredAnimeList.slice(start, start + ITEMS_PER_PAGE);
  }, [filteredAnimeList, safePage]);

  const getEpisodeMeta = (anime: any) => {
    const season = getNormalizedSeason(anime);
    const totalInSeason = seasonCounts[season] || 1;
    const match = (anime.title || '').match(/(?:episode|ep)\s*(\d+)/i);
    const epNumber = match ? parseInt(match[1], 10) : null;
    const seasonLabel = season === 'S1' ? 'Season 1' : season === 'S2' ? 'Season 2' : 'Movie';
    const shortSeason = season === 'S1' ? 'S1' : season === 'S2' ? 'S2' : 'Movie';
    const epBadge = season === 'MOVIE'
      ? 'TEASER'
      : epNumber
        ? `EP ${epNumber} / ${totalInSeason}`
        : `${shortSeason}`;
    return { season, seasonLabel, shortSeason, epNumber, epBadge, totalInSeason };
  };

  const continueWatchingItems = useMemo(() => {
    const historyIds = watchHistory.map((h) => h.id);
    const ordered: { anime: any; progressPct: number }[] = [];

    for (const h of watchHistory) {
      if (dismissedCwIds.includes(h.id)) continue;
      const found = allPlayableAnime.find((a) => a.id === h.id);
      if (found) ordered.push({ anime: found, progressPct: h.progressPct });
    }

    if (ordered.length < 5) {
      for (const anime of allPlayableAnime) {
        if (ordered.length >= 6) break;
        if (dismissedCwIds.includes(anime.id) || historyIds.includes(anime.id)) continue;
        ordered.push({ anime, progressPct: 0 });
      }
    }

    return ordered;
  }, [allPlayableAnime, watchHistory, dismissedCwIds]);

  const topEpisodes = useMemo(() => {
    return [...allPlayableAnime]
      .sort((a, b) => {
        const diff = getDownloadCount('anime', b.id, b.title) - getDownloadCount('anime', a.id, a.title);
        if (diff !== 0) return diff;
        return (a.title || '').localeCompare(b.title || '', undefined, { numeric: true, sensitivity: 'base' });
      })
      .slice(0, 6);
  }, [allPlayableAnime, downloadSync]);

  const handleOpenEpisode = (anime: any) => {
    const adminLink = localStorage.getItem('admin_console_link') || 'https://drive.google.com';
    const targetLink = anime.link || adminLink;
    setActiveVideo({
      ...anime,
      link: targetLink,
    });

    setWatchHistory((prev) => {
      const next = [
        { id: anime.id, updatedAt: Date.now(), progressPct: 32 },
        ...prev.filter((item) => item.id !== anime.id),
      ].slice(0, 12);
      try {
        localStorage.setItem('shadow_anime_watch_history', JSON.stringify(next));
      } catch {}
      return next;
    });

    if (dismissedCwIds.includes(anime.id)) {
      setDismissedCwIds((prev) => {
        const next = prev.filter((id) => id !== anime.id);
        try {
          localStorage.setItem('shadow_anime_cw_dismissed', JSON.stringify(next));
        } catch {}
        return next;
      });
    }
  };

  const handleDismissContinueWatching = (e: React.MouseEvent, animeId: string) => {
    e.stopPropagation();
    setDismissedCwIds((prev) => {
      const next = prev.includes(animeId) ? prev : [...prev, animeId];
      try {
        localStorage.setItem('shadow_anime_cw_dismissed', JSON.stringify(next));
      } catch {}
      return next;
    });
    setWatchHistory((prev) => {
      const next = prev.filter((item) => item.id !== animeId);
      try {
        localStorage.setItem('shadow_anime_watch_history', JSON.stringify(next));
      } catch {}
      return next;
    });
  };

  const handleDownloadClick = (e: React.MouseEvent, anime: any) => {
    e.preventDefault();
    e.stopPropagation();
    const adminLink = localStorage.getItem('admin_console_link') || 'https://drive.google.com';
    const targetLink = anime.link || adminLink;
    const downloadTargetLink = anime.downloadLink || targetLink;

    incrementDownloadCount('anime', anime.id, anime.title);
    setDownloadSync((prev) => prev + 1);
    if (typeof window !== 'undefined' && (window as any).logUserMovement) {
      (window as any).logUserMovement('action', `Downloaded "${anime.title}" from Anime Catalog`);
    }

    let finalDownloadLink = downloadTargetLink;
    const driveId = getGoogleDriveId(downloadTargetLink);
    if (driveId) {
      finalDownloadLink = `https://drive.google.com/uc?export=download&id=${driveId}`;
    } else if (isDirectVideo(downloadTargetLink)) {
      finalDownloadLink = adminLink;
    }

    if (typeof window !== 'undefined' && (window as any).triggerRedirectLoader) {
      (window as any).triggerRedirectLoader(finalDownloadLink, anime.title);
    } else {
      window.open(finalDownloadLink, '_blank', 'noopener,noreferrer');
    }
  };

  return (
    <div className="flex-1 bg-[#0b0b0f] text-white">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-8">
        {/* CONTINUE WATCHING HORIZONTAL SHELF */}
        {continueWatchingItems.length > 0 && (
          <section aria-labelledby="continue-watching-heading">
            <div className="flex items-center justify-between mb-3.5">
              <h2
                id="continue-watching-heading"
                className="text-lg sm:text-xl font-bold tracking-tight text-white"
              >
                Continue Watching
              </h2>
            </div>

            <div className="flex gap-4 overflow-x-auto pb-2 no-scrollbar snap-x snap-mandatory">
              {continueWatchingItems.map(({ anime, progressPct }) => {
                const thumb = episodeImageMap.get(anime.id) || shadowBackground;
                const meta = getEpisodeMeta(anime);
                return (
                  <div
                    key={`cw-${anime.id}`}
                    onClick={() => handleOpenEpisode(anime)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        handleOpenEpisode(anime);
                      }
                    }}
                    className="group w-[250px] sm:w-[275px] shrink-0 snap-start cursor-pointer focus:outline-none"
                  >
                    <div className="relative aspect-video rounded-xl overflow-hidden bg-[#141419] border border-white/[0.06] group-hover:border-[#c4b5fd]/50 transition-colors duration-200">
                      <img
                        src={thumb}
                        alt={anime.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        referrerPolicy="no-referrer"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/15 to-transparent" />

                      {/* Dismiss button */}
                      <button
                        type="button"
                        onClick={(e) => handleDismissContinueWatching(e, anime.id)}
                        title="Remove from Continue Watching"
                        aria-label={`Remove ${anime.title} from Continue Watching`}
                        className="absolute top-2.5 right-2.5 w-7 h-7 rounded-full bg-black/75 hover:bg-black text-neutral-200 hover:text-white flex items-center justify-center opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity duration-150 cursor-pointer z-10"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>

                      {/* Center circular Play trigger */}
                      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                        <div className="w-11 h-11 rounded-full bg-white text-[#0b0b0f] shadow-lg flex items-center justify-center opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 scale-90 group-hover:scale-100 transition-all duration-200">
                          <Play className="w-5 h-5 fill-current ml-0.5" />
                        </div>
                      </div>

                      {/* Bottom badges matching reference layout */}
                      <div className="absolute bottom-2.5 inset-x-2.5 flex items-center justify-between gap-2 pointer-events-none">
                        <span className="px-2 py-0.5 rounded-md bg-black/80 backdrop-blur-sm text-[11px] font-bold text-white tabular-nums">
                          {meta.epBadge}
                        </span>
                        <span className="px-2 py-0.5 rounded-md bg-black/80 backdrop-blur-sm text-[11px] font-medium text-neutral-300 tabular-nums">
                          {meta.shortSeason}
                        </span>
                      </div>

                      {progressPct > 0 && (
                        <div className="absolute inset-x-0 bottom-0 h-[3px] bg-white/15">
                          <div
                            className="h-full bg-[#c4b5fd]"
                            style={{ width: `${progressPct}%` }}
                          />
                        </div>
                      )}
                    </div>

                    <div className="mt-2 px-0.5">
                      <h3 className="text-[13px] font-semibold text-neutral-100 group-hover:text-[#c4b5fd] transition-colors truncate">
                        {anime.title}
                      </h3>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* MAIN 2-COLUMN SPLIT: LATEST EPISODES + TOP EPISODES SIDEBAR */}
        <div className="grid grid-cols-1 xl:grid-cols-[1fr_340px] gap-6 items-start">
          {/* LEFT: LATEST EPISODES GRID */}
          <section aria-labelledby="latest-episodes-heading" className="min-w-0">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <h2
                id="latest-episodes-heading"
                className="text-lg sm:text-xl font-bold tracking-tight text-white"
              >
                Latest Episodes
              </h2>

              <div className="flex flex-wrap items-center gap-2.5">
                {/* Segmented Season Filter matching Image 1's Sub/Dub pill */}
                <div className="inline-flex items-center p-1 rounded-full bg-[#141419] border border-white/[0.08]">
                  {[
                    { id: 'S1' as const, label: 'Season 1', count: seasonCounts.S1 },
                    { id: 'S2' as const, label: 'Season 2', count: seasonCounts.S2 },
                    { id: 'MOVIE' as const, label: 'Movie', count: seasonCounts.MOVIE },
                  ].map((tab) => {
                    const isActive = selectedTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setSelectedTab(tab.id)}
                        className={`px-3 py-1 rounded-full text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 tabular-nums ${
                          isActive
                            ? 'bg-[#c4b5fd] text-[#0b0b0f]'
                            : 'text-neutral-400 hover:text-white'
                        }`}
                      >
                        {tab.label} ({tab.count})
                      </button>
                    );
                  })}
                </div>

                {/* Pagination Pill */}
                <div className="inline-flex items-center gap-1 px-1.5 py-1 rounded-full bg-[#141419] border border-white/[0.08] text-xs font-medium text-neutral-300 tabular-nums">
                  <button
                    type="button"
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    disabled={safePage <= 1}
                    aria-label="Previous page"
                    className="w-6 h-6 rounded-full flex items-center justify-center hover:bg-white/10 disabled:opacity-35 disabled:pointer-events-none transition-colors cursor-pointer"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                  </button>
                  <span className="px-1.5 min-w-[36px] text-center">
                    {safePage}/{totalPages}
                  </span>
                  <button
                    type="button"
                    onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                    disabled={safePage >= totalPages}
                    aria-label="Next page"
                    className="w-6 h-6 rounded-full flex items-center justify-center hover:bg-white/10 disabled:opacity-35 disabled:pointer-events-none transition-colors cursor-pointer"
                  >
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>

            {filteredAnimeList.length === 0 ? (
              <div className="rounded-2xl bg-[#121217] border border-white/[0.06] p-12 flex flex-col items-center justify-center text-center">
                <div className="w-12 h-12 rounded-xl bg-white/[0.04] border border-white/10 flex items-center justify-center text-neutral-400 mb-3">
                  <Tv className="w-5 h-5" />
                </div>
                <p className="text-sm font-semibold text-white">No episodes available</p>
                <p className="text-xs text-neutral-400 mt-1">
                  Switch seasons or add a video using Google Picker.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                {paginatedAnimeList.map((anime, idx) => {
                  const poster = episodeImageMap.get(anime.id) || shadowBackground;
                  const meta = getEpisodeMeta(anime);
                  const dlCount = getDownloadCount('anime', anime.id, anime.title);

                  return (
                    <motion.div
                      key={anime.id}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.2, delay: idx * 0.03 }}
                      onClick={() => handleOpenEpisode(anime)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          handleOpenEpisode(anime);
                        }
                      }}
                      className="group relative aspect-[3/4] rounded-xl overflow-hidden bg-[#121217] border border-white/[0.06] hover:border-[#c4b5fd]/45 transition-all duration-200 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#c4b5fd]"
                    >
                      <img
                        src={poster}
                        alt={anime.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        referrerPolicy="no-referrer"
                      />

                      <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/35 to-black/10" />

                      {/* Top-right compact Download action */}
                      <button
                        type="button"
                        onClick={(e) => handleDownloadClick(e, anime)}
                        title="Download episode"
                        className="absolute top-2.5 right-2.5 z-10 inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-black/75 hover:bg-[#c4b5fd] text-neutral-200 hover:text-[#0b0b0f] backdrop-blur-sm border border-white/10 text-[11px] font-semibold tabular-nums transition-colors cursor-pointer"
                      >
                        <Download className="w-3 h-3" />
                        <span>{dlCount}</span>
                      </button>

                      {/* Center Play affordance on hover */}
                      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                        <div className="w-11 h-11 rounded-full bg-white text-[#0b0b0f] shadow-xl flex items-center justify-center opacity-0 group-hover:opacity-100 scale-90 group-hover:scale-100 transition-all duration-200">
                          <Play className="w-5 h-5 fill-current ml-0.5" />
                        </div>
                      </div>

                      {/* Bottom Episode Info */}
                      <div className="absolute inset-x-0 bottom-0 p-3.5 z-10">
                        <h3 className="text-sm font-bold text-white group-hover:text-[#c4b5fd] transition-colors leading-snug line-clamp-2">
                          {anime.title}
                        </h3>
                        <div className="mt-1 flex items-center gap-1.5 text-xs text-neutral-300/90 tabular-nums">
                          <span>{meta.epNumber ? `EP ${meta.epNumber}` : meta.epBadge}</span>
                          <span aria-hidden="true">·</span>
                          <span>{meta.seasonLabel}</span>
                        </div>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            )}
          </section>

          {/* RIGHT SIDEBAR: TOP EPISODES PANEL */}
          <aside
            aria-labelledby="top-episodes-heading"
            className="bg-[#121217] border border-white/[0.06] rounded-2xl p-4"
          >
            <div className="flex items-center gap-1.5 mb-3.5 px-0.5">
              <ChevronRight className="w-4 h-4 text-neutral-400 shrink-0" />
              <h2
                id="top-episodes-heading"
                className="text-sm font-extrabold uppercase tracking-wider text-white"
              >
                Top Episodes
              </h2>
            </div>

            <div className="space-y-2.5">
              {topEpisodes.map((anime) => {
                const thumb = episodeImageMap.get(anime.id) || shadowBackground;
                const meta = getEpisodeMeta(anime);
                const dlCount = getDownloadCount('anime', anime.id, anime.title);

                return (
                  <div
                    key={`top-${anime.id}`}
                    onClick={() => handleOpenEpisode(anime)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        handleOpenEpisode(anime);
                      }
                    }}
                    className="group flex items-center gap-3 p-2 rounded-xl bg-[#18181f] hover:bg-[#20202a] transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#c4b5fd]"
                  >
                    <div className="w-14 h-[72px] rounded-lg overflow-hidden shrink-0 bg-[#0e0e13] relative">
                      <img
                        src={thumb}
                        alt={anime.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        referrerPolicy="no-referrer"
                      />
                    </div>

                    <div className="flex-1 min-w-0">
                      <h3 className="text-[13px] font-bold text-white group-hover:text-[#c4b5fd] transition-colors leading-snug line-clamp-2">
                        {anime.title}
                      </h3>
                      <div className="mt-1.5 flex items-center gap-2 text-[11px] text-neutral-400 tabular-nums">
                        <span>{meta.shortSeason}</span>
                        <span aria-hidden="true">·</span>
                        <span>{meta.epNumber ? `EP ${meta.epNumber}` : 'Movie'}</span>
                        <span aria-hidden="true">·</span>
                        <span className="inline-flex items-center gap-1 text-neutral-300">
                          <Download className="w-3 h-3" />
                          {dlCount}
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={(e) => handleDownloadClick(e, anime)}
                      title="Download episode"
                      aria-label={`Download ${anime.title}`}
                      className="w-8 h-8 rounded-lg flex items-center justify-center text-neutral-400 hover:text-[#0b0b0f] hover:bg-[#c4b5fd] opacity-80 group-hover:opacity-100 transition-colors shrink-0 cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>
          </aside>
        </div>
      </div>

      {/* Dynamic In-App Video Player Overlay Modal (Rose-themed for Anime View) */}
      <AnimatePresence>
        {activeVideo && (
          <div className={`fixed inset-0 z-[120] flex items-center justify-center ${isMaximized ? 'p-0' : 'p-4 sm:p-6 md:p-10'}`}>
            {/* Backdrop with motion fade */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setActiveVideo(null)}
              className="absolute inset-0 bg-neutral-950/95 backdrop-blur-md cursor-pointer"
            />

            {/* Tactical Decrypted Frame container */}
            <motion.div
              ref={playerModalRef}
              initial={{ opacity: 0, scale: 0.95, y: 30 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 30 }}
              transition={{ type: "spring", duration: 0.5, bounce: 0.15 }}
              style={isMaximized ? undefined : {
                boxShadow: `0 0 50px rgba(244, 63, 94, 0.25)`
              }}
              className={`relative flex flex-col z-10 animate-fade-in ${
                isMaximized
                  ? 'w-screen h-screen max-w-none max-h-none rounded-none border-0 bg-black overflow-hidden'
                  : 'w-full max-w-4xl max-h-[92vh] bg-neutral-900/90 rounded-2xl border border-neutral-800 overflow-y-auto'
              }`}
            >
              {/* Header bar */}
              <div className="flex items-center justify-between px-4 py-3 border-b border-neutral-800 bg-neutral-950/90 backdrop-blur font-mono text-[9px] tracking-wide shrink-0">
                <div className="flex items-center gap-3 min-w-0">
                  <span className="text-rose-400 font-black tracking-widest uppercase bg-rose-950/40 px-2 py-0.5 rounded border border-rose-500/10 shrink-0">
                    {activeVideo.protocol || 'ANIME MODULE'}
                  </span>
                  <span className="hidden sm:inline text-neutral-700">|</span>
                  <span className="text-neutral-200 font-sans font-bold truncate max-w-xs sm:max-w-md">
                    {activeVideo.title}
                  </span>
                </div>
                
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={toggleMaximizePlayer}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-neutral-800/80 hover:bg-neutral-700 border border-white/10 text-neutral-200 hover:text-white rounded-xl text-[9px] font-extrabold uppercase transition-all tracking-wider cursor-pointer"
                    title={isMaximized ? 'Exit full screen' : 'Fit to full screen'}
                  >
                    {isMaximized ? <Minimize2 size={11} /> : <Maximize2 size={11} />}
                    <span>{isMaximized ? 'RESTORE' : 'MAXIMIZE'}</span>
                  </button>

                  <button
                    onClick={() => setActiveVideo(null)}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-rose-950/60 hover:bg-rose-900 border border-rose-500/30 text-rose-300 hover:text-white rounded-xl text-[9px] font-extrabold uppercase transition-all tracking-wider cursor-pointer group"
                  >
                    <ArrowLeft size={11} className="group-hover:-translate-x-0.5 transition-transform" />
                    <span>BACK</span>
                  </button>
                </div>
              </div>

              {/* Tactical Mode Selector Tabs for Non-direct Links */}
              {!isMaximized && activeVideo.link && !isDirectVideo(activeVideo.link) && (
                <div className="flex flex-col sm:flex-row border-b border-neutral-800 bg-neutral-950 font-mono text-[9px] tracking-wider shrink-0 p-1.5 gap-1.5">
                  <button
                    onClick={() => setPlayerMode('gdrive')}
                    className={`flex-1 py-2 px-3 text-center transition-all flex items-center justify-center gap-1.5 uppercase font-extrabold rounded-lg border cursor-pointer active:scale-95 ${
                      playerMode === 'gdrive'
                        ? 'bg-rose-950/50 text-white border-rose-500/50 shadow-[0_0_10px_rgba(244,63,94,0.2)]'
                        : 'border-neutral-800 hover:border-rose-500/30 bg-neutral-900/60 text-neutral-400 hover:text-rose-300'
                    }`}
                  >
                    <Tv size={12} />
                    <span>Google Drive Player</span>
                  </button>
                  <button
                    onClick={() => setPlayerMode('proxy')}
                    className={`flex-1 py-2 px-3 text-center border font-extrabold rounded-lg transition-all flex items-center justify-center gap-1.5 uppercase cursor-pointer active:scale-95 ${
                      playerMode === 'proxy'
                        ? 'bg-purple-950/50 text-white border-purple-500/50 shadow-[0_0_10px_rgba(168,85,247,0.25)]'
                        : 'border-neutral-800 hover:border-purple-500/50 bg-neutral-900/60 text-neutral-400 hover:text-purple-300'
                    }`}
                  >
                    <RefreshCw size={11} className={playerMode === 'proxy' ? "animate-spin [animation-duration:6s]" : ""} />
                    <span>Switch to Instant High-Speed Direct Stream</span>
                  </button>
                </div>
              )}

              {/* Responsive Video Frame */}
              <div className={`relative w-full bg-black flex items-center justify-center overflow-hidden ${isMaximized ? 'flex-1 min-h-0' : 'aspect-video'}`}>
                {activeVideo.link ? (
                  isDirectVideo(activeVideo.link) ? (
                    <video
                      src={activeVideo.link}
                      controls
                      autoPlay
                      playsInline
                      className="w-full h-full object-cover col-span-full"
                      referrerPolicy="no-referrer"
                    />
                  ) : isGoogleDriveUrl(activeVideo.link) ? (
                    (() => {
                      const driveId = getGoogleDriveId(activeVideo.link);
                      if (driveId) {
                        return (
                          <GoogleDrivePlayer
                            key={driveId}
                            driveId={driveId}
                            title={activeVideo.title}
                            mode={playerMode}
                            onFallback={() => setPlayerMode('gdrive')}
                          />
                        );
                      } else {
                        return (
                          <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center relative overflow-hidden bg-neutral-950 animate-fade-in">
                            {activeVideo.image && (
                              <div className="absolute inset-0 z-0 select-none pointer-events-none">
                                <img 
                                  src={activeVideo.image} 
                                  alt="" 
                                  className="w-full h-full object-cover filter brightness-[0.12] blur-[6px]"
                                  referrerPolicy="no-referrer"
                                />
                                <div className="absolute inset-0 bg-neutral-950/85" />
                              </div>
                            )}
                            <div className="relative z-10 max-w-sm w-full space-y-4 flex flex-col items-center">
                              <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-rose-950/40 border border-rose-500/25 rounded text-[9px] text-rose-400 font-extrabold tracking-widest uppercase mb-1 font-mono">
                                <Tv size={10} />
                                <span>STREAM CONFIGURATION PORTAL</span>
                              </div>
                              <div className="space-y-1">
                                <h4 className="text-sm md:text-base font-black uppercase text-white tracking-tight font-mono">
                                  {activeVideo.title}
                                </h4>
                                <p className="text-[10px] md:text-xs text-neutral-400 font-medium leading-relaxed max-w-xs mx-auto">
                                  Paste your specific Google Drive share link (with sharing set to "Anyone with the link can view") or direct video URL below to stream, or test immediately using our demo module.
                                </p>
                              </div>

                              {/* INLINE LINK PORTAL */}
                              <div className="w-full space-y-3 pt-2">
                                <div className="flex gap-2">
                                  <input
                                    type="text"
                                    placeholder="Paste Google Drive link / direct MP4..."
                                    value={inlineLinkInput}
                                    onChange={(e) => setInlineLinkInput(e.target.value)}
                                    className="flex-1 bg-neutral-900/90 border border-neutral-800 focus:border-rose-500/60 rounded-xl px-3 py-2 text-xs text-neutral-100 font-mono focus:outline-none placeholder-neutral-600 focus:ring-1 focus:ring-rose-500/20"
                                  />
                                  <button
                                    onClick={() => {
                                      if (inlineLinkInput.trim()) {
                                        handleUpdateEpisodeLink(activeVideo.id, inlineLinkInput);
                                      }
                                    }}
                                    className="bg-rose-600 hover:bg-rose-500 text-white text-[10px] font-black px-4 py-2 rounded-xl font-mono tracking-widest transition-all uppercase cursor-pointer shrink-0 active:scale-95"
                                  >
                                    STREAM
                                  </button>
                                </div>
                                
                                <div className="flex flex-col gap-2 pt-1">
                                  <button
                                    onClick={() => handleUpdateEpisodeLink(activeVideo.id, 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/Sintel.mp4')}
                                    className="bg-rose-950/20 hover:bg-rose-950/40 text-rose-400 hover:text-rose-300 border border-rose-500/30 text-[10px] font-bold tracking-wider font-mono px-4 py-2.5 rounded-xl transition-all uppercase cursor-pointer flex items-center justify-center gap-1.5 active:scale-95 shadow-[0_0_15px_rgba(244,63,94,0.1)] hover:shadow-[0_0_20px_rgba(244,63,94,0.2)]"
                                  >
                                    <span>⚡ PLAY SAMPLE STREAM (AUTOPLAYS INSTANTLY)</span>
                                  </button>
                                  
                                  <a
                                    href={activeVideo.link}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-neutral-500 hover:text-neutral-400 text-[8px] font-mono uppercase tracking-widest flex items-center justify-center gap-1 mt-1.5 transition-colors"
                                  >
                                    <span>Browse configured workspace link</span>
                                    <ExternalLink size={8} />
                                  </a>
                                </div>
                              </div>
                            </div>
                          </div>
                        );
                      }
                    })()
                  ) : isEmbeddable(activeVideo.link) ? (
                    <div className="relative w-full h-full">
                      <iframe
                        src={getEmbedUrl(activeVideo.link, activeVideo.title)}
                        title={activeVideo.title}
                        className="w-full h-full border-0 animate-fade-in"
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                        allowFullScreen
                        referrerPolicy="no-referrer-when-downgrade"
                      />
                    </div>
                  ) : (
                    <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center relative overflow-hidden bg-neutral-950">
                      {activeVideo.image && (
                        <div className="absolute inset-0 z-0 select-none pointer-events-none">
                          <img 
                            src={activeVideo.image} 
                            alt="" 
                            className="w-full h-full object-cover filter brightness-[0.12] blur-[6px]"
                            referrerPolicy="no-referrer"
                          />
                          <div className="absolute inset-0 bg-neutral-950/85" />
                        </div>
                      )}
                      <div className="relative z-10 max-w-md space-y-4 flex flex-col items-center">
                        <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-rose-950/40 border border-rose-500/25 rounded text-[9px] text-rose-400 font-black tracking-widest uppercase mb-1">
                          <ExternalLink size={10} />
                          <span>SECURE EXTERNAL PORTAL</span>
                        </div>
                        <div className="space-y-1">
                          <h4 className="text-sm md:text-base font-black uppercase text-white tracking-tight">
                            OFFICIAL STREAM PORTAL REQUIRED
                          </h4>
                          <p className="text-[10px] md:text-xs text-neutral-400 font-semibold leading-relaxed">
                            Due to iframe boundary restrictions imposed by official anime channels, this stream must be opened in its safe native player tab.
                          </p>
                        </div>
                        <a
                          href={activeVideo.link}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-rose-600 to-rose-700 hover:from-rose-500 hover:to-rose-600 text-white rounded-xl font-mono text-[10px] sm:text-xs font-black uppercase tracking-[0.2em] transition-all duration-300 shadow-[0_0_20px_rgba(244,63,94,0.3)] hover:shadow-[0_0_30px_rgba(244,63,94,0.5)] border border-rose-500/30 active:scale-95 cursor-pointer font-bold"
                        >
                          <span>LAUNCH EXTERNAL PLAYER</span>
                          <ExternalLink size={13} className="text-white" />
                        </a>
                        <span className="text-[8px] font-mono text-neutral-600 uppercase tracking-widest block pt-1">
                          // HOST: {(() => {
                            try {
                              return new URL(activeVideo.link).hostname.toUpperCase();
                            } catch (e) {
                              return 'EXTERNAL';
                            }
                          })()}
                        </span>
                      </div>
                    </div>
                  )
                ) : (
                  <div className="text-center p-6 space-y-4 font-mono">
                    <div className="text-rose-400 font-bold">SOURCE TRANSMISSION ENCRYPTED / OFFLINE</div>
                    <div className="text-xs text-neutral-500">Provide an active external or file link to initiate streams.</div>
                  </div>
                )}
              </div>

              {/* Bottom details / specifications block */}
              {!isMaximized && (
                <div className="p-4 bg-neutral-950/70 border-t border-neutral-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-left font-sans">
                  <div className="space-y-1 max-w-xl">
                    <h4 className="text-xs font-black text-white uppercase font-mono tracking-tight sm:hidden">
                      {activeVideo.title}
                    </h4>
                  </div>

                  <div className="flex items-center gap-2 w-full sm:w-auto font-mono text-[9px] uppercase tracking-wider shrink-0 mt-1 sm:mt-0">
                    <button
                      onClick={() => setActiveVideo(null)}
                      className="w-full sm:w-auto text-center px-4 py-2 bg-gradient-to-r from-rose-600 to-rose-700 hover:from-rose-500 hover:to-rose-600 text-white font-extrabold rounded-xl transition-all cursor-pointer flex items-center justify-center gap-1.5 group/btn"
                    >
                      <ArrowLeft size={11} className="group-hover/btn:-translate-x-0.5 transition-transform" strokeWidth={3} />
                      <span>BACK TO DIRECTORY</span>
                    </button>
                  </div>
                </div>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
