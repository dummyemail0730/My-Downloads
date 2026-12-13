import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  X,
  Download,
  ExternalLink,
  ShieldCheck,
} from './LucideIcons';
import AppThumbnail from './AppThumbnail';
import { PROJECTS as STATIC_PROJECTS, TOOLS as STATIC_TOOLS } from '../constants';
import { Project, Tool } from '../types';
import { getDownloadCount, incrementDownloadCount } from '../utils/downloadTracker';

export type ArsenalTab = 'SOFTWARE' | 'TOOLS';

interface ArsenalItem {
  id: string;
  title: string;
  subtitle: string;
  category: string;
  link: string;
  image?: string;
  type: 'software' | 'tool';
  box?: { left: string; top: string; width: string; height: string };
}

interface TechArsenalViewProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  onBack: () => void;
  onShowOwnerClick: () => void;
  isGuestMode: boolean;
  firebaseAdminConnected: boolean;
  isSyncingFirebaseAdmin: boolean;
  onSyncFirebaseAdmin: () => Promise<void>;
}

const SOFTWARE_CARD_SLOTS: ArsenalItem[] = [
  {
    id: '1',
    title: 'GS. WINDOWS 11 ISO',
    subtitle: 'Operating System',
    category: 'Operating System',
    link: 'https://drive.google.com/file/d/1JPS3xKOMEzrKTg0Ux0JZDe3TJoHtnBxY/view?usp=sharing',
    type: 'software',
    box: { left: '0.8%', top: '2.8%', width: '32.2%', height: '43.8%' },
  },
  {
    id: '3',
    title: 'MICROSOFT OFFICE',
    subtitle: 'Productivity Suite',
    category: 'Productivity Suite',
    link: 'https://drive.google.com/file/d/1JOkYke7BPH_i8A6biBkw3hclsnAwFrOv/view?usp=sharing',
    type: 'software',
    box: { left: '34.0%', top: '2.8%', width: '32.0%', height: '43.8%' },
  },
  {
    id: '4',
    title: 'OMNI SCRIPT',
    subtitle: 'Scripting & Automation',
    category: 'Scripting & Automation',
    link: 'https://github.com/topics/omniscript',
    type: 'software',
    box: { left: '67.0%', top: '2.8%', width: '32.1%', height: '43.8%' },
  },
  {
    id: '5',
    title: 'AETHER CMS',
    subtitle: 'Content Management',
    category: 'Content Management',
    link: 'https://github.com/topics/headless-cms',
    type: 'software',
    box: { left: '0.8%', top: '50.2%', width: '32.2%', height: '44.6%' },
  },
  {
    id: '2',
    title: 'GS. WINDOWS 10 ISO',
    subtitle: 'Operating System',
    category: 'Operating System',
    link: 'https://drive.google.com/file/d/1-eZazHgsDtT0xAW94L2woWfK4sbFPC71/view?usp=sharing',
    type: 'software',
    box: { left: '34.0%', top: '50.2%', width: '32.0%', height: '44.6%' },
  },
  {
    id: '6',
    title: 'ADOBE PHOTOSHOP',
    subtitle: 'Creative Software',
    category: 'Creative Software',
    link: 'https://drive.google.com/drive/my-drive',
    type: 'software',
    box: { left: '67.0%', top: '50.2%', width: '32.1%', height: '44.6%' },
  },
];

const TOOL_CARD_SLOTS: ArsenalItem[] = [
  {
    id: 'utorrent-web',
    title: 'uTorrent Web',
    subtitle: 'Torrent Client (Web UI)',
    category: 'Torrent Client',
    link: 'https://www.utorrent.com/web/',
    type: 'tool',
    box: { left: '34.1%', top: '32.6%', width: '20.9%', height: '22.3%' },
  },
  {
    id: '1',
    title: 'Technical Toolkit',
    subtitle: 'System & Maintenance Tools',
    category: 'Maintenance',
    link: 'https://drive.google.com/file/d/1JPS3xKOMEzrKTg0Ux0JZDe3TJoHtnBxY/view?usp=sharing',
    type: 'tool',
    box: { left: '56.0%', top: '32.6%', width: '20.9%', height: '22.3%' },
  },
  {
    id: '4',
    title: 'CPU-Z',
    subtitle: 'System Information',
    category: 'Diagnostics',
    link: 'https://www.cpuid.com/softwares/cpu-z.html',
    type: 'tool',
    box: { left: '78.0%', top: '32.6%', width: '20.9%', height: '22.3%' },
  },
  {
    id: '3',
    title: 'DDU',
    subtitle: 'Display Driver Uninstaller',
    category: 'Driver Utility',
    link: 'https://www.wagnardsoft.com/display-driver-uninstaller-ddu',
    type: 'tool',
    box: { left: '34.1%', top: '56.5%', width: '20.9%', height: '22.1%' },
  },
  {
    id: '6',
    title: 'Rufus',
    subtitle: 'Bootable USB Creator',
    category: 'Bootable USB',
    link: 'https://rufus.ie/en/',
    type: 'tool',
    box: { left: '56.0%', top: '56.5%', width: '20.9%', height: '22.1%' },
  },
  {
    id: '7',
    title: 'MemTest86',
    subtitle: 'Memory Diagnostic Tool',
    category: 'Diagnostics',
    link: 'https://www.memtest86.com/',
    type: 'tool',
    box: { left: '78.0%', top: '56.5%', width: '20.9%', height: '22.1%' },
  },
];

const ARSENAL_IMAGE = '/assets/aistudio/14_8fb57c60.png';
const SOFTWARE_GRID_THUMBNAIL = '/assets/aistudio/Neon_Software_Thumbnail_Grid_e94f3f8b.png';

export default function TechArsenalView({
  activeTab,
  setActiveTab,
  onBack,
  onShowOwnerClick: _onShowOwnerClick,
  isGuestMode,
  firebaseAdminConnected,
  isSyncingFirebaseAdmin,
  onSyncFirebaseAdmin,
}: TechArsenalViewProps) {
  const currentTab: ArsenalTab = activeTab === 'SOFTWARE' ? 'SOFTWARE' : 'TOOLS';

  const [searchQuery, setSearchQuery] = useState('');
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const [viewMode, setViewMode] = useState<'GRID' | 'LIST'>('GRID');
  const [, setDownloadSyncTick] = useState(0);
  const [customProjects, setCustomProjects] = useState<Project[]>([]);
  const [customTools, setCustomTools] = useState<Tool[]>([]);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const [arsenalImgSrc, setArsenalImgSrc] = useState(ARSENAL_IMAGE);
  const [arsenalRetried, setArsenalRetried] = useState(false);

  // Preload exact UI images immediately
  useEffect(() => {
    [ARSENAL_IMAGE, SOFTWARE_GRID_THUMBNAIL].forEach((src) => {
      const img = new Image();
      img.src = src;
    });
  }, []);

  // Load any admin-updated links/items from localStorage so dynamic edits stay live
  useEffect(() => {
    const syncLocal = () => {
      try {
        const sp = localStorage.getItem('custom_projects');
        setCustomProjects(sp ? JSON.parse(sp) : []);
      } catch {
        setCustomProjects([]);
      }
      try {
        const st = localStorage.getItem('custom_tools');
        setCustomTools(st ? JSON.parse(st) : []);
      } catch {
        setCustomTools([]);
      }
    };
    const onDownloadSync = () => setDownloadSyncTick((n) => n + 1);
    syncLocal();
    window.addEventListener('shadow_sync_update', syncLocal);
    window.addEventListener('shadow_download_sync', onDownloadSync);
    return () => {
      window.removeEventListener('shadow_sync_update', syncLocal);
      window.removeEventListener('shadow_download_sync', onDownloadSync);
    };
  }, []);

  // Reset search cleanly when switching between Software and Tools
  const switchTab = (next: ArsenalTab) => {
    setActiveTab(next);
    setSearchQuery('');
  };

  // Merge card slots with any admin overrides from customProjects / customTools / STATIC_*
  const resolvedSoftwareItems = useMemo<ArsenalItem[]>(() => {
    const merged = SOFTWARE_CARD_SLOTS.map((slot) => {
      const staticMatch = STATIC_PROJECTS.find((p) => p.id === slot.id);
      const customMatch = customProjects.find(
        (p) =>
          p.id === slot.id ||
          (p.title &&
            p.title.toLowerCase().replace(/[^a-z0-9]/g, '') ===
              slot.title.toLowerCase().replace(/[^a-z0-9]/g, ''))
      );
      return {
        ...slot,
        image: customMatch?.image || staticMatch?.image,
        link: customMatch?.link || staticMatch?.link || slot.link,
      };
    });

    const knownTitles = new Set(merged.map((m) => m.title.toLowerCase().replace(/[^a-z0-9]/g, '')));
    const knownIds = new Set(merged.map((m) => m.id));
    for (const p of customProjects) {
      if (!p || !p.title) continue;
      const norm = p.title.toLowerCase().replace(/[^a-z0-9]/g, '');
      if (!knownIds.has(p.id) && !knownTitles.has(norm)) {
        merged.push({
          id: p.id,
          title: p.title.toUpperCase(),
          subtitle: p.description || 'Custom Software',
          category: p.tags?.[0] || 'Custom',
          link: p.link || 'https://drive.google.com/drive/my-drive',
          image: p.image,
          type: 'software',
        });
      }
    }
    return merged;
  }, [customProjects]);

  const resolvedToolItems = useMemo<ArsenalItem[]>(() => {
    const merged = TOOL_CARD_SLOTS.map((slot) => {
      const staticMatch = STATIC_TOOLS.find((t) => t.id === slot.id);
      const customMatch = customTools.find(
        (t) =>
          t.id === slot.id ||
          (t.name &&
            t.name.toLowerCase().replace(/[^a-z0-9]/g, '') ===
              slot.title.toLowerCase().replace(/[^a-z0-9]/g, ''))
      );
      return {
        ...slot,
        image: customMatch?.image || staticMatch?.image,
        link: customMatch?.link || staticMatch?.link || slot.link,
      };
    });

    const knownTitles = new Set(merged.map((m) => m.title.toLowerCase().replace(/[^a-z0-9]/g, '')));
    const knownIds = new Set(merged.map((m) => m.id));
    for (const t of customTools) {
      if (!t || !t.name) continue;
      const norm = t.name.toLowerCase().replace(/[^a-z0-9]/g, '');
      if (!knownIds.has(t.id) && !knownTitles.has(norm)) {
        merged.push({
          id: t.id,
          title: t.name.toUpperCase(),
          subtitle: t.description || 'System Tool',
          category: t.category || 'Utility',
          link: t.link || 'https://drive.google.com/drive/my-drive',
          image: t.image,
          type: 'tool',
        });
      }
    }
    return merged;
  }, [customTools]);

  const activeItems = currentTab === 'SOFTWARE' ? resolvedSoftwareItems : resolvedToolItems;

  const displayedItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return activeItems;
    return activeItems.filter(
      (item) =>
        item.title.toLowerCase().includes(q) ||
        item.subtitle.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q)
    );
  }, [activeItems, searchQuery]);

  const isSearchOrListMode =
    searchQuery.trim() !== '' || viewMode === 'LIST' || activeItems.length > 6;

  const handleLaunchItem = (item: ArsenalItem) => {
    incrementDownloadCount(item.type, item.id, item.title);
    if (typeof window !== 'undefined' && (window as any).logUserMovement) {
      (window as any).logUserMovement(
        'action',
        `Downloaded "${item.title}" from ${item.type === 'software' ? 'Software Archive' : 'Maintenance Tools'}`
      );
    }
    if (typeof window !== 'undefined' && (window as any).triggerRedirectLoader) {
      (window as any).triggerRedirectLoader(item.link, item.title);
    }
  };

  return (
    <div className="w-full h-screen supports-[height:100dvh]:h-[100dvh] bg-[#000311] relative overflow-hidden select-none flex items-center justify-center">
      <div className="relative w-full landscape:h-full portrait:aspect-[1535/864] portrait:max-h-full overflow-hidden">
        {/* Background UI Artwork (100% /assets/aistudio/14_8fb57c60.png) */}
        <img
          src={arsenalImgSrc}
          alt="Tech Arsenal — Essential Utilities & System Tools"
          referrerPolicy="no-referrer"
          draggable={false}
          onError={() => {
            if (!arsenalRetried) {
              setArsenalRetried(true);
              setArsenalImgSrc(`${ARSENAL_IMAGE}?v=${Date.now()}`);
            }
          }}
          className="absolute inset-0 w-full h-full object-fill block select-none pointer-events-none"
        />

        {/* Top Nav Hotspot: HOME */}
        <button
          type="button"
          onClick={onBack}
          aria-label="Home — Return to Shadow Tech"
          title="Home"
          style={{ left: '40.8%', top: '0.6%', width: '10.8%', height: '6.8%' }}
          className="absolute z-20 cursor-pointer bg-transparent hover:bg-cyan-400/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 rounded-xl transition-colors"
        />

        {/* Top Nav Hotspot: TECH ARSENAL */}
        <button
          type="button"
          onClick={() => {
            setSearchQuery('');
            setViewMode('GRID');
          }}
          aria-label="Tech Arsenal"
          title="Tech Arsenal"
          aria-current="page"
          style={{ left: '57.0%', top: '0.6%', width: '18.2%', height: '6.8%' }}
          className="absolute z-20 cursor-pointer bg-transparent hover:bg-cyan-400/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 rounded-xl transition-colors"
        />

        {/* Admin Controls Overlay (only shown when signed in as Admin, leaving Guest UI 100% untouched) */}
        {!isGuestMode && (
          <div
            style={{ right: '1.5%', top: '1.5%' }}
            className="absolute z-20 flex items-center gap-2 flex-wrap"
          >
            <div className="px-2.5 py-1 bg-emerald-950/85 border border-emerald-500/55 rounded-full flex items-center gap-1.5 text-[10px] font-mono text-emerald-200 font-bold shadow-[0_0_12px_rgba(16,185,129,0.25)]">
              <ShieldCheck size={12} className="text-emerald-400" />
              <span>ADMIN // MASTER</span>
            </div>
            {firebaseAdminConnected ? (
              <span className="px-2.5 py-1 bg-purple-950/85 border border-purple-500/55 rounded-full text-[10px] font-mono text-purple-200 font-bold">
                FIREBASE SYNC: ACTIVE
              </span>
            ) : (
              <button
                type="button"
                disabled={isSyncingFirebaseAdmin}
                onClick={onSyncFirebaseAdmin}
                className="px-2.5 py-1 bg-amber-950/85 hover:bg-amber-900/90 border border-amber-500/60 rounded-full text-[10px] font-mono text-amber-200 font-bold cursor-pointer transition-colors"
                title="Sign in with your Admin Google account to permanently save all website changes to Firebase"
              >
                {isSyncingFirebaseAdmin ? 'SIGNING IN...' : 'SYNC FIREBASE ADMIN'}
              </button>
            )}
          </div>
        )}

        {/* Toolbar: Search Box ("Search tools...") */}
        <div
          style={{ left: '33.2%', top: '24.3%', width: '20.5%', height: '6.0%' }}
          onClick={() => searchInputRef.current?.focus()}
          className="absolute z-20 flex items-center cursor-text rounded-xl"
        >
          <div
            className={`ml-[14%] mr-[4%] flex-1 h-[74%] rounded-lg flex items-center px-2 transition-colors ${
              isSearchFocused || searchQuery ? 'bg-[#020a1f]' : 'bg-transparent'
            }`}
          >
            <input
              ref={searchInputRef}
              type="text"
              value={searchQuery}
              onFocus={() => setIsSearchFocused(true)}
              onBlur={() => setIsSearchFocused(false)}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={
                isSearchFocused
                  ? currentTab === 'SOFTWARE'
                    ? 'Search software...'
                    : 'Search tools...'
                  : ''
              }
              aria-label={currentTab === 'SOFTWARE' ? 'Search software' : 'Search tools'}
              className="w-full h-full bg-transparent text-xs md:text-sm text-cyan-50 placeholder:text-slate-400/80 focus:outline-none font-sans"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setSearchQuery('');
                }}
                aria-label="Clear search"
                className="p-1 text-cyan-300/80 hover:text-white cursor-pointer"
              >
                <X size={13} />
              </button>
            )}
          </div>
        </div>

        {/* Toolbar: Software Button Hotspot */}
        <button
          type="button"
          onClick={() => switchTab('SOFTWARE')}
          aria-label="Software"
          aria-pressed={currentTab === 'SOFTWARE'}
          title="Software Library"
          style={{ left: '55.4%', top: '23.4%', width: '15.6%', height: '7.4%' }}
          className={`absolute z-20 cursor-pointer rounded-xl transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 ${
            currentTab === 'SOFTWARE'
              ? 'bg-cyan-400/10 ring-2 ring-cyan-300/90 shadow-[0_0_22px_rgba(34,211,238,0.55)] backdrop-brightness-115 backdrop-saturate-125'
              : 'bg-[#010514]/30 backdrop-brightness-[0.62] backdrop-saturate-[0.72] hover:bg-[#010514]/15 hover:backdrop-brightness-[0.82]'
          }`}
        />

        {/* Toolbar: Tools Button Hotspot */}
        <button
          type="button"
          onClick={() => switchTab('TOOLS')}
          aria-label="Tools"
          aria-pressed={currentTab === 'TOOLS'}
          title="System Tools"
          style={{ left: '71.7%', top: '23.9%', width: '15.4%', height: '6.8%' }}
          className={`absolute z-20 cursor-pointer rounded-xl transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-300 ${
            currentTab === 'TOOLS'
              ? 'bg-purple-400/15 ring-2 ring-purple-300/90 shadow-[0_0_22px_rgba(192,132,252,0.55)] backdrop-brightness-125 backdrop-saturate-125'
              : 'bg-[#010514]/25 backdrop-brightness-[0.65] backdrop-saturate-[0.75] hover:bg-[#010514]/15 hover:backdrop-brightness-[0.85]'
          }`}
        />

        {/* Toolbar: Grid / List View Toggle Buttons */}
        <button
          type="button"
          onClick={() => setViewMode('GRID')}
          aria-label="Grid View"
          title="Grid View"
          style={{ left: '88.8%', top: '24.3%', width: '4.8%', height: '6.0%' }}
          className={`absolute z-20 cursor-pointer rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 ${
            viewMode === 'GRID' ? 'bg-transparent hover:bg-cyan-400/10' : 'bg-[#03091a]/60 hover:bg-cyan-400/15'
          }`}
        />
        <button
          type="button"
          onClick={() => setViewMode('LIST')}
          aria-label="List View"
          title="List View"
          style={{ left: '93.6%', top: '24.3%', width: '4.8%', height: '6.0%' }}
          className={`absolute z-20 cursor-pointer rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 ${
            viewMode === 'LIST'
              ? 'ring-2 ring-cyan-400/80 bg-cyan-500/20'
              : 'bg-transparent hover:bg-cyan-400/10'
          }`}
        />

        {/* Cards Region:
            Default Tools + Grid preserves the 6 baked Tool cards on 14_8fb57c60.png with clickable hotspots.
            Default Software + Grid renders Neon_Software_Thumbnail_Grid_e94f3f8b.png in the exact 6-card region with clickable hotspots.
            Active Search or List View renders filterable interactive results inside the same grid bounds. */}
        {!isSearchOrListMode && currentTab === 'TOOLS' ? (
          <>
            {resolvedToolItems.slice(0, 6).map((item) =>
              item.box ? (
                <button
                  key={`tool-${item.id}`}
                  type="button"
                  onClick={() => handleLaunchItem(item)}
                  aria-label={`Download ${item.title}`}
                  title={`${item.title} — ${item.subtitle}`}
                  style={item.box}
                  className="absolute z-20 cursor-pointer rounded-2xl bg-transparent hover:bg-cyan-400/[0.07] hover:ring-1 hover:ring-cyan-300/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 transition-all"
                />
              ) : null
            )}
          </>
        ) : !isSearchOrListMode && currentTab === 'SOFTWARE' ? (
          <div
            style={{ left: '33.6%', top: '31.9%', width: '65.7%', height: '47.4%' }}
            className="absolute z-20 bg-[#01071a] overflow-hidden"
          >
            <img
              src={SOFTWARE_GRID_THUMBNAIL}
              alt="Software Library"
              referrerPolicy="no-referrer"
              draggable={false}
              className="w-full h-full object-fill block select-none pointer-events-none"
            />
            {resolvedSoftwareItems.slice(0, 6).map((item) =>
              item.box ? (
                <button
                  key={`software-${item.id}`}
                  type="button"
                  onClick={() => handleLaunchItem(item)}
                  aria-label={`Download ${item.title}`}
                  title={`${item.title} — ${item.subtitle}`}
                  style={item.box}
                  className="absolute z-10 cursor-pointer rounded-xl bg-transparent hover:bg-cyan-400/[0.07] hover:ring-1 hover:ring-cyan-300/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 transition-all"
                />
              ) : null
            )}
          </div>
        ) : (
          <div
            style={{ left: '33.8%', top: '32.2%', width: '65.5%', height: '46.8%' }}
            className="absolute z-20 bg-[#01071a]/95 rounded-2xl p-2 overflow-y-auto no-scrollbar"
          >
            {displayedItems.length === 0 ? (
              <div className="w-full h-full flex flex-col items-center justify-center text-center text-slate-400 font-mono text-xs gap-2">
                <p>No matching {currentTab === 'SOFTWARE' ? 'software' : 'tools'} found.</p>
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="text-[10px] uppercase tracking-wider px-2.5 py-1 rounded-lg bg-cyan-950/70 hover:bg-cyan-900 border border-cyan-400/40 text-cyan-200 cursor-pointer"
                >
                  Clear Search
                </button>
              </div>
            ) : viewMode === 'LIST' ? (
              <div className="space-y-2">
                {displayedItems.map((item, idx) => {
                  const count = getDownloadCount(item.type, item.id, item.title);
                  const isPurple = idx % 3 === 2;
                  return (
                    <button
                      key={`${item.type}-${item.id}`}
                      type="button"
                      onClick={() => handleLaunchItem(item)}
                      className={`w-full px-4 py-2.5 rounded-xl bg-[#040f29]/95 hover:bg-[#071940] border flex items-center justify-between gap-4 text-left transition-all cursor-pointer group ${
                        isPurple
                          ? 'border-purple-400/50 hover:border-purple-300'
                          : 'border-cyan-400/50 hover:border-cyan-300'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <AppThumbnail
                          item={item}
                          variant="hero"
                          className={`w-20 h-12 sm:w-24 sm:h-13 rounded-lg border shrink-0 ${
                            isPurple ? 'border-purple-400/50' : 'border-cyan-400/50'
                          }`}
                        />
                        <div className="min-w-0">
                          <div className="text-sm font-black tracking-wide text-white group-hover:text-cyan-200 truncate">
                            {item.title}
                          </div>
                          <div className="text-[11px] text-slate-300 truncate">
                            {item.subtitle} · {item.category}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="px-2.5 py-1 rounded-lg bg-[#0b102b] border border-purple-400/50 text-slate-100 font-mono text-xs font-bold flex items-center gap-1.5">
                          <Download size={12} className="text-cyan-300" />
                          {count}
                        </span>
                        <ExternalLink size={14} className="text-cyan-300/80 group-hover:text-white" />
                      </div>
                    </button>
                  );
                })}
              </div>
            ) : (
              <div
                className={`grid grid-cols-3 gap-2.5 ${
                  displayedItems.length > 6 ? 'auto-rows-[48%]' : 'grid-rows-2 h-full'
                }`}
              >
                {displayedItems.map((item, idx) => {
                  const count = getDownloadCount(item.type, item.id, item.title);
                  const isPurple = idx % 3 === 2;
                  return (
                    <button
                      key={`${item.type}-${item.id}`}
                      type="button"
                      onClick={() => handleLaunchItem(item)}
                      className={`relative p-3 sm:p-3.5 rounded-xl bg-[#030b22] hover:brightness-110 border-2 flex flex-col justify-between text-left transition-all cursor-pointer group overflow-hidden ${
                        isPurple
                          ? 'border-purple-400/80 shadow-[0_0_16px_rgba(168,85,247,0.22)] hover:border-purple-300'
                          : 'border-cyan-400/80 shadow-[0_0_16px_rgba(34,211,238,0.22)] hover:border-cyan-300'
                      }`}
                    >
                      {/* High-res software/product thumbnail seamlessly blended into dark-navy card */}
                      <div className="pointer-events-none absolute right-0 top-0 w-[72%] h-[82%] overflow-hidden">
                        <AppThumbnail item={item} variant="hero" className="w-full h-full" />
                        <div className="absolute inset-0 bg-gradient-to-r from-[#030b22] via-[#030b22]/55 to-transparent" />
                        <div className="absolute inset-0 bg-gradient-to-t from-[#030b22] via-[#030b22]/30 to-transparent" />
                      </div>

                      {/* Top-left official app badge thumbnail */}
                      <AppThumbnail
                        item={item}
                        variant="badge"
                        className={`relative z-10 w-8 h-8 sm:w-9 sm:h-9 shadow-md ${
                          isPurple ? 'border-purple-400/60' : 'border-cyan-400/60'
                        }`}
                      />

                      <div className="relative z-10 mt-auto min-w-0 pt-2">
                        <div className="text-xs sm:text-sm font-black italic tracking-wide text-white group-hover:text-cyan-200 truncate drop-shadow-[0_1px_4px_rgba(0,0,0,0.85)]">
                          {item.title}
                        </div>
                        <div className="flex items-end justify-between gap-2 mt-1">
                          <span className="text-[10px] sm:text-[11px] text-slate-200 truncate flex items-center gap-1 drop-shadow-[0_1px_3px_rgba(0,0,0,0.9)]">
                            <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 shrink-0" />
                            <span className="truncate">{item.subtitle}</span>
                          </span>
                          <span className="px-2 py-0.5 rounded-md bg-[#0b0e28]/95 border border-purple-400/65 text-white font-mono text-[10px] font-bold flex items-center gap-1 shrink-0">
                            <Download size={10} className="text-slate-200" />
                            {count}
                          </span>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
