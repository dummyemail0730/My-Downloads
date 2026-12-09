import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  X,
  Download,
  ExternalLink,
  ShieldCheck,
  Sparkles,
  Check,
} from './LucideIcons';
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
    box: { left: '19.9%', top: '39.4%', width: '26.8%', height: '23.7%' },
  },
  {
    id: '3',
    title: 'MICROSOFT OFFICE',
    subtitle: 'Productivity Suite',
    category: 'Productivity Suite',
    link: 'https://drive.google.com/file/d/1JOkYke7BPH_i8A6biBkw3hclsnAwFrOv/view?usp=sharing',
    type: 'software',
    box: { left: '46.4%', top: '39.4%', width: '26.6%', height: '23.7%' },
  },
  {
    id: '4',
    title: 'OMNI SCRIPT',
    subtitle: 'Scripting & Automation',
    category: 'Scripting & Automation',
    link: 'https://github.com/topics/omniscript',
    type: 'software',
    box: { left: '72.9%', top: '39.4%', width: '25.5%', height: '23.7%' },
  },
  {
    id: '5',
    title: 'AETHER CMS',
    subtitle: 'Content Management',
    category: 'Content Management',
    link: 'https://github.com/topics/headless-cms',
    type: 'software',
    box: { left: '19.9%', top: '64.9%', width: '26.8%', height: '24.6%' },
  },
  {
    id: '2',
    title: 'GS. WINDOWS 10 ISO',
    subtitle: 'Operating System',
    category: 'Operating System',
    link: 'https://drive.google.com/file/d/1-eZazHgsDtT0xAW94L2woWfK4sbFPC71/view?usp=sharing',
    type: 'software',
    box: { left: '46.4%', top: '64.9%', width: '26.6%', height: '24.6%' },
  },
  {
    id: '6',
    title: 'ADOBE PHOTOSHOP',
    subtitle: 'Creative Software',
    category: 'Creative Software',
    link: 'https://drive.google.com/drive/my-drive',
    type: 'software',
    box: { left: '72.9%', top: '64.9%', width: '25.5%', height: '24.6%' },
  },
];

const TOOL_CARD_SLOTS: ArsenalItem[] = [
  {
    id: 'utorrent-web',
    title: 'UTORRENT WEB',
    subtitle: 'Torrent Client (Web UI)',
    category: 'Torrent Client',
    link: 'https://www.utorrent.com/web/',
    type: 'tool',
    box: { left: '19.9%', top: '39.2%', width: '26.8%', height: '23.7%' },
  },
  {
    id: '1',
    title: 'TECHNICAL TOOLKIT',
    subtitle: 'System & Maintenance Tools',
    category: 'Maintenance',
    link: 'https://drive.google.com/file/d/1JPS3xKOMEzrKTg0Ux0JZDe3TJoHtnBxY/view?usp=sharing',
    type: 'tool',
    box: { left: '46.4%', top: '39.2%', width: '26.6%', height: '23.7%' },
  },
  {
    id: '4',
    title: 'CPU-Z',
    subtitle: 'System Information',
    category: 'Diagnostics',
    link: 'https://www.cpuid.com/softwares/cpu-z.html',
    type: 'tool',
    box: { left: '72.9%', top: '39.2%', width: '25.5%', height: '23.7%' },
  },
  {
    id: '3',
    title: 'DDU',
    subtitle: 'Display Driver Uninstaller',
    category: 'Driver Utility',
    link: 'https://www.wagnardsoft.com/display-driver-uninstaller-ddu',
    type: 'tool',
    box: { left: '19.9%', top: '64.8%', width: '26.8%', height: '24.6%' },
  },
  {
    id: '6',
    title: 'RUFUS',
    subtitle: 'Bootable USB Creator',
    category: 'Bootable USB',
    link: 'https://rufus.ie/en/',
    type: 'tool',
    box: { left: '46.4%', top: '64.8%', width: '26.6%', height: '24.6%' },
  },
  {
    id: '7',
    title: 'MEMTEST86',
    subtitle: 'Memory Diagnostic Tool',
    category: 'Diagnostics',
    link: 'https://www.memtest86.com/',
    type: 'tool',
    box: { left: '72.9%', top: '64.8%', width: '25.5%', height: '24.6%' },
  },
];

const SOFTWARE_IMAGE = '/assets/aistudio/Neon_Digital_Archive_Software_Library_fbf841b1.webp';
const TOOLS_IMAGE = '/assets/aistudio/Neon_Tools_Tech_Arsenal_Dashboard_3dd71422.webp';

export default function TechArsenalView({
  activeTab,
  setActiveTab,
  onBack,
  onShowOwnerClick,
  isGuestMode,
  firebaseAdminConnected,
  isSyncingFirebaseAdmin,
  onSyncFirebaseAdmin,
}: TechArsenalViewProps) {
  const currentTab: ArsenalTab = activeTab === 'TOOLS' ? 'TOOLS' : 'SOFTWARE';

  const [searchQuery, setSearchQuery] = useState('');
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [sortBy, setSortBy] = useState<'DEFAULT' | 'NEWEST' | 'POPULAR' | 'ALPHA'>('DEFAULT');
  const [viewMode, setViewMode] = useState<'GRID' | 'LIST'>('GRID');
  const [openMenu, setOpenMenu] = useState<'FILTER' | 'SORT' | null>(null);
  const [, setDownloadSyncTick] = useState(0);
  const [customProjects, setCustomProjects] = useState<Project[]>([]);
  const [customTools, setCustomTools] = useState<Tool[]>([]);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const [softwareImgSrc, setSoftwareImgSrc] = useState(SOFTWARE_IMAGE);
  const [toolsImgSrc, setToolsImgSrc] = useState(TOOLS_IMAGE);
  const [softwareRetried, setSoftwareRetried] = useState(false);
  const [toolsRetried, setToolsRetried] = useState(false);

  // Preload both exact UI images immediately
  useEffect(() => {
    [SOFTWARE_IMAGE, TOOLS_IMAGE].forEach((src) => {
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

  // Reset toolbar filter/search cleanly when switching between Software and Tools
  const switchTab = (next: ArsenalTab) => {
    setActiveTab(next);
    setSearchQuery('');
    setSelectedCategory('ALL');
    setSortBy('DEFAULT');
    setOpenMenu(null);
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
        link: customMatch?.link || staticMatch?.link || slot.link,
      };
    });

    // Include any extra custom projects added by admin for search/list views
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
          type: 'tool',
        });
      }
    }
    return merged;
  }, [customTools]);

  const activeItems = currentTab === 'SOFTWARE' ? resolvedSoftwareItems : resolvedToolItems;

  const categoryOptions = useMemo(() => {
    const unique = Array.from(new Set(activeItems.map((item) => item.category)));
    return ['ALL', ...unique];
  }, [activeItems]);

  const isFilteredOrListMode =
    searchQuery.trim() !== '' ||
    selectedCategory !== 'ALL' ||
    sortBy !== 'DEFAULT' ||
    viewMode === 'LIST';

  const displayedItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    let list = activeItems.filter((item) => {
      if (selectedCategory !== 'ALL' && item.category !== selectedCategory) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.subtitle.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q)
      );
    });

    if (sortBy === 'ALPHA') {
      list = [...list].sort((a, b) => a.title.localeCompare(b.title));
    } else if (sortBy === 'POPULAR') {
      list = [...list].sort(
        (a, b) =>
          getDownloadCount(b.type, b.id, b.title) - getDownloadCount(a.type, a.id, a.title)
      );
    } else if (sortBy === 'NEWEST') {
      list = [...list].reverse();
    }
    return list;
  }, [activeItems, searchQuery, selectedCategory, sortBy]);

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
    <div
      className="w-full h-screen supports-[height:100dvh]:h-[100dvh] bg-[#000311] relative overflow-hidden select-none flex items-center justify-center"
      onClick={() => {
        if (openMenu) setOpenMenu(null);
      }}
    >
      <div className="relative w-full landscape:h-full portrait:aspect-[1672/941] portrait:max-h-full overflow-hidden">
      {/* Layer 1: Software Tab Image (100% preserved design) */}
      <img
        src={softwareImgSrc}
        alt="Tech Arsenal Software Library"
        referrerPolicy="no-referrer"
        draggable={false}
        onError={() => {
          if (!softwareRetried) {
            setSoftwareRetried(true);
            setSoftwareImgSrc(`${SOFTWARE_IMAGE}?v=${Date.now()}`);
          }
        }}
        className={`absolute inset-0 w-full h-full object-fill block select-none pointer-events-none transition-opacity duration-200 ${
          currentTab === 'SOFTWARE' ? 'opacity-100' : 'opacity-0'
        }`}
      />

      {/* Layer 2: Tools Tab Image (100% preserved design) */}
      <img
        src={toolsImgSrc}
        alt="Tech Arsenal Tools Dashboard"
        referrerPolicy="no-referrer"
        draggable={false}
        onError={() => {
          if (!toolsRetried) {
            setToolsRetried(true);
            setToolsImgSrc(`${TOOLS_IMAGE}?v=${Date.now()}`);
          }
        }}
        className={`absolute inset-0 w-full h-full object-fill block select-none pointer-events-none transition-opacity duration-200 ${
          currentTab === 'TOOLS' ? 'opacity-100' : 'opacity-0'
        }`}
      />

      {/* Seamless SVG Typography Alignment Overlay (1672x941 exact coordinate match):
          Updates "DIGITAL ARCHIVE" -> "TECH ARSENAL" and "DIGITAL ARCHIVE // 2026 EDITION" -> "TECH ARSENAL // 2026 EDITION" */}
      <svg
        viewBox="0 0 1672 941"
        preserveAspectRatio="none"
        className="absolute inset-0 w-full h-full pointer-events-none z-10"
        aria-hidden="true"
      >
        {/* Mask baked "DIGITAL ARCHIVE" title on Software tab and unify "TECH ARSENAL" styling */}
        <rect x="112" y="21" width="256" height="32" fill="#000311" />
        <text
          x="116"
          y="48"
          fill="#ffffff"
          fontFamily="Inter, 'Segoe UI', system-ui, sans-serif"
          fontWeight="900"
          fontSize="29"
          letterSpacing="0.8"
        >
          TECH ARSENAL
        </text>

        {/* Mask baked "DIGITAL ARCHIVE // 2026 EDITION" subtitle on both tabs */}
        <rect x="112" y="55" width="256" height="23" fill="#000311" />
        <text
          x="117"
          y="71"
          fill="#8ca3c7"
          fontFamily="'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace"
          fontWeight="600"
          fontSize="11.8"
          letterSpacing="1.35"
        >
          TECH ARSENAL // 2026 EDITION
        </text>

        {/* If Admin Mode is active, cover native Guest badge background cleanly for Admin badge */}
        {!isGuestMode && <rect x="366" y="21" width="236" height="46" fill="#000311" />}
      </svg>

      {/* Top-left Folder Icon Link (EverythingMoe) */}
      <a
        href="https://everythingmoe.com/"
        target="_blank"
        rel="noopener noreferrer"
        title="Open EverythingMoe"
        aria-label="Open EverythingMoe"
        style={{ left: '1.8%', top: '2.0%', width: '4.1%', height: '6.3%' }}
        className="absolute z-20 cursor-pointer rounded-xl bg-transparent hover:bg-cyan-400/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 transition-colors"
      />

      {/* Admin Controls Overlay (only shown when signed in as Admin, leaving Guest UI 100% untouched) */}
      {!isGuestMode && (
        <div
          style={{ left: '22.0%', top: '2.6%' }}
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

      {/* Top-right RETURN HOME Hotspot */}
      <button
        type="button"
        onClick={onBack}
        aria-label="Return Home"
        title="Return Home"
        style={{ left: '83.7%', top: '2.6%', width: '14.8%', height: '7.5%' }}
        className="absolute z-20 cursor-pointer bg-transparent hover:bg-cyan-400/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 rounded-xl transition-colors"
      />

      {/* Sidebar: SOFTWARE Tab Hotspot */}
      <button
        type="button"
        onClick={() => switchTab('SOFTWARE')}
        aria-label="Software Tab"
        aria-pressed={currentTab === 'SOFTWARE'}
        title="Software Library"
        style={{ left: '1.2%', top: '27.1%', width: '16.2%', height: '7.2%' }}
        className="absolute z-20 cursor-pointer bg-transparent hover:bg-cyan-400/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 rounded-xl transition-colors"
      />

      {/* Sidebar: TOOLS Tab Hotspot */}
      <button
        type="button"
        onClick={() => switchTab('TOOLS')}
        aria-label="Tools Tab"
        aria-pressed={currentTab === 'TOOLS'}
        title="Tools Dashboard"
        style={{ left: '1.2%', top: '34.5%', width: '16.2%', height: '7.2%' }}
        className="absolute z-20 cursor-pointer bg-transparent hover:bg-cyan-400/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 rounded-xl transition-colors"
      />

      {/* Sidebar: OWNER CONTACT INFO Hotspot */}
      <button
        type="button"
        onClick={onShowOwnerClick}
        aria-label="Owner Contact Info"
        title="Owner Contact Info"
        style={{ left: '1.5%', top: '80.2%', width: '15.5%', height: '6.3%' }}
        className="absolute z-20 cursor-pointer bg-transparent hover:bg-cyan-400/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 rounded-xl transition-colors"
      />

      {/* Toolbar: Search Box */}
      <div
        style={{ left: '20.2%', top: '30.4%', width: '36.2%', height: '5.7%' }}
        onClick={() => searchInputRef.current?.focus()}
        className="absolute z-20 flex items-center cursor-text rounded-xl"
      >
        <div
          className={`ml-[10.5%] mr-[2.5%] flex-1 h-[76%] rounded-lg flex items-center px-2 transition-colors ${
            isSearchFocused || searchQuery ? 'bg-[#000719]' : 'bg-transparent'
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

      {/* Toolbar: Category Filter Dropdown */}
      <div
        style={{ left: '58.1%', top: '30.4%', width: '13.9%', height: '5.7%' }}
        className="absolute z-30"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={() => setOpenMenu((m) => (m === 'FILTER' ? null : 'FILTER'))}
          aria-label="Filter category"
          title="Filter category"
          className="w-full h-full cursor-pointer rounded-xl bg-transparent hover:bg-cyan-400/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 transition-colors relative flex items-center"
        >
          {selectedCategory !== 'ALL' && (
            <span className="ml-[24%] mr-[18%] flex-1 truncate bg-[#030513] px-1.5 py-0.5 text-[11px] font-semibold text-cyan-100 text-left rounded">
              {selectedCategory}
            </span>
          )}
        </button>

        {openMenu === 'FILTER' && (
          <div className="mt-1.5 w-full min-w-[180px] bg-[#040d21]/95 border border-cyan-500/45 rounded-xl shadow-[0_8px_30px_rgba(0,0,0,0.85)] backdrop-blur-md py-1.5 z-50">
            {categoryOptions.map((cat) => {
              const label =
                cat === 'ALL' ? (currentTab === 'SOFTWARE' ? 'All Software' : 'All Tools') : cat;
              const active = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => {
                    setSelectedCategory(cat);
                    setOpenMenu(null);
                  }}
                  className={`w-full px-3 py-1.5 text-left text-xs flex items-center justify-between transition-colors cursor-pointer ${
                    active
                      ? 'bg-cyan-500/20 text-cyan-200 font-bold'
                      : 'text-slate-200 hover:bg-cyan-500/10 hover:text-white'
                  }`}
                >
                  <span className="truncate">{label}</span>
                  {active && <Check size={12} className="text-cyan-400 shrink-0" />}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Toolbar: Sort Dropdown */}
      <div
        style={{ left: '73.6%', top: '30.4%', width: '14.1%', height: '5.7%' }}
        className="absolute z-30"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={() => setOpenMenu((m) => (m === 'SORT' ? null : 'SORT'))}
          aria-label="Sort items"
          title="Sort items"
          className="w-full h-full cursor-pointer rounded-xl bg-transparent hover:bg-cyan-400/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 transition-colors relative flex items-center"
        >
          {sortBy !== 'DEFAULT' && (
            <span className="ml-[22%] mr-[18%] flex-1 truncate bg-[#0b1021] px-1.5 py-0.5 text-[11px] font-semibold text-cyan-100 text-left rounded">
              {sortBy === 'NEWEST'
                ? 'Newest First'
                : sortBy === 'POPULAR'
                ? 'Most Downloaded'
                : 'A - Z'}
            </span>
          )}
        </button>

        {openMenu === 'SORT' && (
          <div className="mt-1.5 w-full min-w-[175px] bg-[#040d21]/95 border border-cyan-500/45 rounded-xl shadow-[0_8px_30px_rgba(0,0,0,0.85)] backdrop-blur-md py-1.5 z-50">
            {[
              { id: 'DEFAULT', label: 'Default View' },
              { id: 'NEWEST', label: 'Newest First' },
              { id: 'POPULAR', label: 'Most Downloaded' },
              { id: 'ALPHA', label: 'Alphabetical (A-Z)' },
            ].map((opt) => {
              const active = sortBy === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    setSortBy(opt.id as any);
                    setOpenMenu(null);
                  }}
                  className={`w-full px-3 py-1.5 text-left text-xs flex items-center justify-between transition-colors cursor-pointer ${
                    active
                      ? 'bg-cyan-500/20 text-cyan-200 font-bold'
                      : 'text-slate-200 hover:bg-cyan-500/10 hover:text-white'
                  }`}
                >
                  <span>{opt.label}</span>
                  {active && <Check size={12} className="text-cyan-400 shrink-0" />}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Toolbar: Grid / List Toggle Buttons */}
      <button
        type="button"
        onClick={() => setViewMode('GRID')}
        aria-label="Grid View"
        title="Grid View"
        style={{ left: '90.5%', top: '29.6%', width: '3.9%', height: '7.2%' }}
        className={`absolute z-20 cursor-pointer rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 ${
          viewMode === 'GRID' ? 'bg-transparent hover:bg-cyan-400/10' : 'bg-[#03091a]/60 hover:bg-cyan-400/15'
        }`}
      />
      <button
        type="button"
        onClick={() => setViewMode('LIST')}
        aria-label="List View"
        title="List View"
        style={{ left: '94.4%', top: '29.6%', width: '3.9%', height: '7.2%' }}
        className={`absolute z-20 cursor-pointer rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 ${
          viewMode === 'LIST'
            ? 'ring-2 ring-cyan-400/80 bg-cyan-500/20'
            : 'bg-transparent hover:bg-cyan-400/10'
        }`}
      />

      {/* Cards Region:
          Default Grid state preserves 100% of the exact neon cards from the image with direct clickable hotspots.
          Active Search / Filter / Sort / List mode renders crisp interactive cards inside the exact grid bounds. */}
      {!isFilteredOrListMode ? (
        <>
          {(currentTab === 'SOFTWARE' ? resolvedSoftwareItems : resolvedToolItems)
            .slice(0, 6)
            .map((item) =>
              item.box ? (
                <button
                  key={`${currentTab}-${item.id}`}
                  type="button"
                  onClick={() => handleLaunchItem(item)}
                  aria-label={`Download ${item.title}`}
                  title={`${item.title} — ${item.subtitle}`}
                  style={item.box}
                  className="absolute z-20 cursor-pointer rounded-2xl bg-transparent hover:bg-cyan-400/[0.06] hover:ring-1 hover:ring-cyan-300/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 transition-all"
                />
              ) : null
            )}
        </>
      ) : (
        <div
          style={{ left: '19.8%', top: '39.0%', width: '78.8%', height: '51.5%' }}
          className="absolute z-20 bg-[#000414]/95 rounded-2xl border border-cyan-500/30 p-3 overflow-y-auto no-scrollbar backdrop-blur-sm"
        >
          <div className="flex items-center justify-between mb-2.5 px-1">
            <span className="text-[11px] font-mono uppercase tracking-widest text-cyan-300 font-bold flex items-center gap-1.5">
              <Sparkles size={12} className="text-cyan-400" />
              {displayedItems.length} {currentTab === 'SOFTWARE' ? 'Software' : 'Tool'} Result
              {displayedItems.length === 1 ? '' : 's'}
            </span>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setSelectedCategory('ALL');
                setSortBy('DEFAULT');
                setViewMode('GRID');
              }}
              className="text-[10px] font-mono uppercase tracking-wider px-2.5 py-1 rounded-lg bg-cyan-950/60 hover:bg-cyan-900/70 border border-cyan-400/40 text-cyan-200 cursor-pointer transition-colors"
            >
              Reset View
            </button>
          </div>

          {displayedItems.length === 0 ? (
            <div className="h-[78%] flex flex-col items-center justify-center text-center text-slate-400 font-mono text-xs">
              <p>No matching {currentTab === 'SOFTWARE' ? 'software' : 'tools'} found.</p>
            </div>
          ) : viewMode === 'LIST' ? (
            <div className="space-y-2">
              {displayedItems.map((item) => {
                const count = getDownloadCount(item.type, item.id, item.title);
                return (
                  <button
                    key={`${item.type}-${item.id}`}
                    type="button"
                    onClick={() => handleLaunchItem(item)}
                    className="w-full px-4 py-2.5 rounded-xl bg-[#031029]/90 hover:bg-[#051a3f] border border-cyan-500/35 hover:border-cyan-400 flex items-center justify-between gap-4 text-left transition-all cursor-pointer group"
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-black uppercase tracking-wide text-white group-hover:text-cyan-300 truncate">
                        {item.title}
                      </div>
                      <div className="text-[11px] text-slate-400 truncate">
                        {item.subtitle} · {item.category}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="px-2.5 py-1 rounded-lg bg-cyan-950/70 border border-cyan-400/40 text-cyan-200 font-mono text-xs font-bold flex items-center gap-1.5">
                        <Download size={12} />
                        {count}
                      </span>
                      <ExternalLink size={14} className="text-cyan-400/70 group-hover:text-cyan-300" />
                    </div>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {displayedItems.map((item) => {
                const count = getDownloadCount(item.type, item.id, item.title);
                return (
                  <button
                    key={`${item.type}-${item.id}`}
                    type="button"
                    onClick={() => handleLaunchItem(item)}
                    className="p-4 rounded-2xl bg-[#031029]/90 hover:bg-[#061c42] border border-cyan-500/40 hover:border-cyan-300 flex flex-col justify-between text-left min-h-[118px] transition-all cursor-pointer group shadow-[0_0_20px_rgba(34,211,238,0.1)]"
                  >
                    <div>
                      <div className="text-sm font-black uppercase tracking-wide text-white group-hover:text-cyan-300 truncate">
                        {item.title}
                      </div>
                      <div className="text-xs text-slate-400 mt-1 truncate">{item.subtitle}</div>
                    </div>
                    <div className="mt-3 flex items-center justify-between">
                      <span className="text-[10px] font-mono uppercase tracking-wider text-cyan-300/80">
                        {item.category}
                      </span>
                      <span className="px-2.5 py-1 rounded-lg bg-cyan-950/70 border border-cyan-400/45 text-cyan-200 font-mono text-xs font-bold flex items-center gap-1.5">
                        <Download size={12} />
                        {count}
                      </span>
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
