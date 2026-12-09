import React, { useState, useEffect, useRef, FormEvent } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ChevronRight, ChevronLeft, ChevronDown, ArrowRight, ArrowLeft, FolderOpen, BookOpen, ExternalLink, X, Link as LinkIcon, CheckCircle, Activity, Sparkles, Lock, Unlock, ShieldAlert, Trash2, Pencil, Check, Send, Wrench, Smile, User, Music, Volume2, VolumeX, Plus, Play, Pause, SkipForward, SkipBack, MessageSquare, Heart, Cpu, ShieldCheck, Wallet, Copy, QrCode, Smartphone, Calendar, Clock, Binary, Key, Database, Search, Download, Settings, Monitor, Rocket, Phone, Tag, FileText, Loader2, AlertTriangle } from './LucideIcons';
import shadowBg from '../assets/images/shadow_master_atomic_1779279129608.webp';
import shadowChibiAvatar from '../assets/images/shadow_eminence_chibi_1779532936009.webp';
import shadowChibiSticker from '../assets/images/shadow_chibi_avatar_1779438320279.webp';
import shadowChibiNoText from '../assets/images/shadow_logo_chibi_no_text_1779533339114.webp';
import alphaChibi from '../assets/images/alpha_solo_bg_1780190207110.webp';
import betaChibi from '../assets/images/beta_solo_bg_1780190226477.webp';
import gammaChibi from '../assets/images/gamma_solo_bg_1780190246677.webp';
import deltaChibi from '../assets/images/delta_solo_bg_1780190266500.webp';
import epsilonChibi from '../assets/images/epsilon_solo_bg_1780190286312.webp';
import zetaChibi from '../assets/images/zeta_solo_bg_1780190306077.webp';
import shadowClockTower from '../assets/images/shadow_clock_tower_1779250710506.webp';
import shadowGardenLogo from '../assets/images/shadow_garden_logo_1779199904393.webp';
import shadowMysteriousAura from '../assets/images/shadow_mysterious_aura_1779250659900.webp';
import shadowDarkBlade from '../assets/images/shadow_dark_blade_1779250640689.webp';
import shadowTechMagic from '../assets/images/shadow_tech_magic_1780090755590.webp';
import shadowComputerServicesLogo from '../assets/images/shadow_computer_services_logo_1779535416403.webp';
import shadowLogoLarge from '../assets/images/shadow_logo_chibi_computer_services_large_1779534088917.webp';
import systemRecoveryBg from '../assets/images/system_recovery_bg_1779205058378.webp';
import hardwareBackground from '../assets/images/hardware_background_1779204942117.webp';
import computerSoftwareBg from '../assets/images/computer_software_bg_1781345966685.webp';
import { PROJECTS as STATIC_PROJECTS, TOOLS as STATIC_TOOLS } from '../constants';
import { onAuthStateChanged } from 'firebase/auth';
import { googleSignIn } from '../lib/googleAuth';
import {
  auth,
  isFirebaseAdminUser,
  hasStrictAdminAuthority,
  getAdminIdToken,
  syncPublicCatalogToFirestore,
  syncPrivateGlobalConfigsToFirestore,
  flushAllLocalCatalogAndConfigsToFirestore,
} from '../firebase';

const SHADOW_SERVICES = [
  {
    id: 'system-repair',
    title: 'System Repair',
    description: "Fix, diagnose, and restore your PC's performance.",
    details: [
      'Blue Screen (BSOD) Troubleshooting',
      'Boot Failure & Startup Recovery',
      'MBR to GPT Partition Conversion',
      'BIOS Update & Secure Boot Issues',
    ],
  },
  {
    id: 'hardware-setup',
    title: 'Hardware & Setup Assistance',
    description: 'Build, upgrade, and optimize your PC setup.',
    details: [
      'PC Build Planning & Component Compatibility',
      'GPU, RAM & NVMe SSD Upgrade Assistance',
      'Driver Setup & Peripheral Configuration',
      'BIOS & Thermal Airflow Optimization',
    ],
  },
  {
    id: 'optimization',
    title: 'Optimization',
    description: 'Maximize performance, speed, and system stability.',
    details: [
      'Clean Format / Reformat Setup',
      'O.S. Cloning & Drive Migration',
      'System Speed & Startup Optimization',
      'Password Removal & Recovery Access',
    ],
  },
  {
    id: 'data-management',
    title: 'Data Management',
    description: 'Backup, transfer, and organize your important data.',
    details: [
      'Lost & Deleted File Recovery',
      'System & Personal Files Backup',
      'Corrupted Drive & Partition Rescue',
      'Safe Data Transfer Before Reformat',
    ],
  },
] as const;

const APPOINTMENT_TOPICS = [
  'General Tech Consultation',
  'Hardware Assembly & Upgrades',
  'Performance Troubleshooting & Diagnostics',
  'OS & Software Optimization',
  'Other Support Topic',
] as const;

const APPOINTMENT_TIME_SLOTS = [
  '09:00 AM',
  '10:00 AM',
  '11:00 AM',
  '12:00 PM',
  '01:00 PM',
  '02:00 PM',
  '03:00 PM',
  '04:00 PM',
  '05:00 PM',
  '06:00 PM',
  '07:00 PM',
  '08:00 PM',
] as const;

const formatAppointmentDateDisplay = (isoDate: string): string => {
  if (!isoDate) return '';
  const parts = isoDate.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return isoDate;
  const [year, month, day] = parts;
  const dt = new Date(year, month - 1, day);
  if (Number.isNaN(dt.getTime())) return isoDate;
  return dt.toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
};




export default function ShadowProject({ 
  onEnter, 
  hasPlayed, 
  onShowShadowLore, 
  isAudioAllowed = false, 
  onLogout, 
  onSupportClick,
  generatedGuestPasscode,
  setGeneratedGuestPasscode,
  generatedGuestPasscodeDuration = 90,
  setGeneratedGuestPasscodeDuration,
  isAdmin = false,
  autoOpenAppointment = false,
  onAppointmentOpened,
  initialActiveTab,
  onToggleChat,
}: { 
  onEnter: () => void; 
  hasPlayed?: boolean; 
  onShowShadowLore: () => void; 
  isAudioAllowed?: boolean; 
  onLogout?: () => void; 
  onSupportClick?: () => void;
  generatedGuestPasscode?: string | null;
  setGeneratedGuestPasscode?: (code: string | null) => void;
  generatedGuestPasscodeDuration?: number;
  setGeneratedGuestPasscodeDuration?: (duration: number) => void;
  isAdmin?: boolean;
  autoOpenAppointment?: boolean;
  onAppointmentOpened?: () => void;
  initialActiveTab?: 'uplink' | 'linked' | 'tutorials' | 'history';
  onToggleChat?: () => void;
}) {
  const skip = hasPlayed;

  const handleItemLinkClick = (e: React.MouseEvent, url: string, name: string) => {
    e.preventDefault();
    if (typeof window !== 'undefined' && (window as any).triggerRedirectLoader) {
      (window as any).triggerRedirectLoader(url, name);
    } else {
      window.open(url, '_blank', 'noopener,noreferrer');
    }
  };
  
  // Hero artwork retry/fallback state so failed/cached HTML image responses never break the page
  const [techHeroSrc, setTechHeroSrc] = useState('/assets/aistudio/5_57ef3403.webp');
  const [techHeroRetried, setTechHeroRetried] = useState(false);
  const [techHeroFailed, setTechHeroFailed] = useState(false);

  // Custom Google Drive / File link state
  const [consoleLink, setConsoleLink] = useState(() => {
    return localStorage.getItem('admin_console_link') || 'https://drive.google.com';
  });

  // Soundtrack Control states
  const STATIC_PLAYLIST = [
    { id: '1zUW4zza5mVJYG2DETaSEHVPUq26mLPqT', name: 'Our Garden Theme', desc: 'Custom requested page background track', type: 'drive' as const },
    { id: 'ATHTNyLK2TM', name: 'School Life', desc: 'Main soundtrack of this page', type: 'youtube' as const },
    { id: 'T9MLjIsfUOU', name: 'Xado Theme Orchestral', desc: 'Pre-load soundtrack frequency', type: 'youtube' as const },
    { id: '9iQVgj4z-I4', name: 'Shadow Garden Lofi Chill', desc: 'Background ambiance of the shadows', type: 'youtube' as const }
  ];

  const [customTracks, setCustomTracks] = useState<Array<{ id: string; name: string; desc: string; type?: 'youtube' | 'drive' }>>(() => {
    const saved = localStorage.getItem('shadow_custom_tracks_data');
    return saved ? JSON.parse(saved) : [];
  });

  const playlist = [...STATIC_PLAYLIST, ...customTracks];

  const [currentTrackIndex, setCurrentTrackIndex] = useState(0);

  // Reset active soundtrack to "School Life" (index 0) on load/reload and play instantly
  useEffect(() => {
    localStorage.setItem('shadow_soundtrack_active_index', '0');
    setCurrentTrackIndex(0);
    setLocalAudioActive(true);
    setIsPlaying(true);
  }, []);

  // Play state. If audio initially allowed, auto-play. Otherwise wait for user interaction or trigger on play click.
  const [isPlaying, setIsPlaying] = useState(isAudioAllowed);
  const [isSounddeckExpanded, setIsSounddeckExpanded] = useState(false);
  const [soundtrackInput, setSoundtrackInput] = useState('');
  const [localAudioActive, setLocalAudioActive] = useState(isAudioAllowed);

  // Sync state if parent allows audio later
  useEffect(() => {
    if (isAudioAllowed) {
      setLocalAudioActive(true);
      setIsPlaying(true);
    }
  }, [isAudioAllowed]);

  // Sync console link when sync event fires from background poll
  useEffect(() => {
    const handleSync = () => {
      setConsoleLink(localStorage.getItem('admin_console_link') || 'https://drive.google.com');
    };
    window.addEventListener('shadow_sync_update', handleSync);
    return () => window.removeEventListener('shadow_sync_update', handleSync);
  }, []);

  const activeTrack = playlist[currentTrackIndex] || playlist[0] || STATIC_PLAYLIST[0];

  const handleNextTrack = () => {
    const nextIdx = (currentTrackIndex + 1) % playlist.length;
    setCurrentTrackIndex(nextIdx);
    localStorage.setItem('shadow_soundtrack_active_index', String(nextIdx));
    setLocalAudioActive(true);
    setIsPlaying(true);
  };

  const handlePrevTrack = () => {
    const prevIdx = (currentTrackIndex - 1 + playlist.length) % playlist.length;
    setCurrentTrackIndex(prevIdx);
    localStorage.setItem('shadow_soundtrack_active_index', String(prevIdx));
    setLocalAudioActive(true);
    setIsPlaying(true);
  };

  const handleSelectTrack = (idx: number) => {
    setCurrentTrackIndex(idx);
    localStorage.setItem('shadow_soundtrack_active_index', String(idx));
    setLocalAudioActive(true);
    setIsPlaying(true);
  };

  const parseYoutubeId = (urlOrId: string) => {
    const trimmed = urlOrId.trim();
    if (!trimmed) return null;
    if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) {
      return trimmed;
    }
    try {
      const match = trimmed.match(/(?:v=|embed\/|youtu\.be\/|\/v\/|y\/|watch\?v=)([a-zA-Z0-9_-]{11})/);
      if (match && match[1]) {
        return match[1];
      }
    } catch (e) {
      console.error(e);
    }
    return null;
  };

  const parseMediaUrl = (urlOrId: string): { id: string; type: 'youtube' | 'drive' } | null => {
    const trimmed = urlOrId.trim();
    if (!trimmed) return null;

    // Check if it's a Google Drive link or file ID (Drive file IDs are usually 25 to 50 characters long)
    if (trimmed.includes('drive.google.com') || trimmed.includes('docs.google.com')) {
      const driveMatch = trimmed.match(/\/d\/([a-zA-Z0-9_-]{25,50})/);
      if (driveMatch && driveMatch[1]) {
        return { id: driveMatch[1], type: 'drive' };
      }
      const idMatch = trimmed.match(/id=([a-zA-Z0-9_-]{25,50})/);
      if (idMatch && idMatch[1]) {
        return { id: idMatch[1], type: 'drive' };
      }
    }

    // Direct Google Drive ID patterns
    if (/^[a-zA-Z0-9_-]{25,45}$/.test(trimmed)) {
      return { id: trimmed, type: 'drive' };
    }

    // Check YouTube ID directly
    if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) {
      return { id: trimmed, type: 'youtube' };
    }

    // Regex check for youtube urls
    const ytId = parseYoutubeId(trimmed);
    if (ytId) {
      return { id: ytId, type: 'youtube' };
    }

    return null;
  };

  const handleInjectTrack = (e: FormEvent) => {
    e.preventDefault();
    const media = parseMediaUrl(soundtrackInput);
    if (!media) {
      alert("UNABLE TO RESOLVE COG-LINK URL // Re-evaluate YouTube or Google Drive details.");
      return;
    }

    setTrackInputPayload(soundtrackInput);
    setIsInjectingTrack(true);
    setInjectingTrackProgress(0);
  };

  const handlePurgeTrack = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const updated = customTracks.filter(t => t.id !== id);
    setCustomTracks(updated);
    localStorage.setItem('shadow_custom_tracks_data', JSON.stringify(updated));
    
    // Calculate new index
    if (activeTrack.id === id) {
      setCurrentTrackIndex(0);
      localStorage.setItem('shadow_soundtrack_active_index', '0');
    } else {
      const remainingTracks = [...STATIC_PLAYLIST, ...updated];
      const newIdx = remainingTracks.findIndex(t => t.id === activeTrack.id);
      if (newIdx !== -1) {
        setCurrentTrackIndex(newIdx);
        localStorage.setItem('shadow_soundtrack_active_index', String(newIdx));
      } else {
        setCurrentTrackIndex(0);
        localStorage.setItem('shadow_soundtrack_active_index', '0');
      }
    }
  };
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItemId, setEditingItemId] = useState<{ id: string; type: string } | null>(null);
  const [editLinkValue, setEditLinkValue] = useState('');
  const [editNameValue, setEditNameValue] = useState('');
  const [editDescValue, setEditDescValue] = useState('');
  const [editProtocolValue, setEditProtocolValue] = useState('G: DRIVE');
  const [editCategoryValue, setEditCategoryValue] = useState('SOFTWARE');
  
  // High-fidelity Admin Console Form States (Pre-populated matching user's reference image!)
  const [gameTitle, setGameTitle] = useState('');
  const [category, setCategory] = useState('SOFTWARE');
  const [description, setDescription] = useState('');
  const [gameFile, setGameFile] = useState('');
  const [linkType, setLinkType] = useState('G: DRIVE'); // GITHUB | FB | EXT
  const [successStatus, setSuccessStatus] = useState<string | null>(null);
  const [animeSeason, setAnimeSeason] = useState('SEASON 1');
  const [editAnimeSeason, setEditAnimeSeason] = useState('SEASON 1');

  // Google Drive Accounts dropdown list - strictly Primary G-Drive, Secondary G-Drive Mirror and Tertiary G-Drive
  const driveAccounts = [
    { name: 'PRIMARY G-DRIVE // MAIN CLOUD', url: 'https://drive.google.com/file/d/1JPS3xKOMEzrKTg0Ux0JZDe3TJoHtnBxY/view?usp=sharing' },
    { name: 'SECONDARY G-DRIVE // CLOUD MIRROR', url: 'https://drive.google.com/file/d/1JOkYke7BPH_i8A6biBkw3hclsnAwFrOv/view?usp=sharing' },
    { name: 'TERTIARY G-DRIVE // RECOVERY MIRROR', url: 'https://drive.google.com/file/d/1-eZazHgsDtT0xAW94L2woWfK4sbFPC71/view?usp=sharing' },
  ];
  const [selectedDriveUrl, setSelectedDriveUrl] = useState<string>('');

  const [syncVersion, setSyncVersion] = useState(0);

  useEffect(() => {
    const handleSync = () => {
      setSyncVersion(v => v + 1);
    };
    window.addEventListener('shadow_sync_update', handleSync);
    return () => window.removeEventListener('shadow_sync_update', handleSync);
  }, []);

  const [activityLogs, setActivityLogs] = useState<Array<{ id: string; type: string; text: string; date: string; user?: string }>>([]);
  const [selectedUserLog, setSelectedUserLog] = useState<string | null>(null);
  useEffect(() => {
    try {
      const saved = localStorage.getItem('shadow_user_movements');
      if (saved) {
        const parsed = JSON.parse(saved);
        const filtered = Array.isArray(parsed)
          ? parsed.filter((log: any) => !(log.text && log.text.toLowerCase().includes('kgab0730')))
          : [];
        setActivityLogs(filtered);
      } else {
        setActivityLogs([]);
      }
    } catch (e) {
      console.error(e);
      setActivityLogs([]);
    }
  }, [syncVersion]);

  useEffect(() => {
    try {
      const savedSuggestions = localStorage.getItem('shadow_suggestions');
      if (savedSuggestions) {
        setSuggestions(JSON.parse(savedSuggestions));
      } else {
        setSuggestions([]);
      }
    } catch (e) {
      console.error("Sync error for suggestions:", e);
    }

    try {
      const savedAppointments = localStorage.getItem('shadow_appointments');
      if (savedAppointments) {
        const parsed = JSON.parse(savedAppointments);
        if (Array.isArray(parsed)) {
          setAppointments(parsed.map((item: any) => ({
            id: item.id || 'ap-' + Math.random(),
            name: item.name || 'Anonymous',
            contact: item.contact || item.email || 'N/A',
            specs: item.specs || item.location || 'N/A',
            problem: item.problem || item.purpose || 'N/A',
            description: item.description || item.purpose || 'No additional explanation provided.',
            furtherDetails: item.furtherDetails || '',
            date: item.date || '2026-05-28',
            status: item.status || 'PENDING'
          })));
        } else {
          setAppointments([]);
        }
      } else {
        setAppointments([]);
      }
    } catch (e) {
      console.error("Sync error for appointments:", e);
      setAppointments([]);
    }

    try {
      const savedShouts = localStorage.getItem('shadow_shout_outs_v3');
      if (savedShouts) {
        setShouts(JSON.parse(savedShouts));
      } else {
        setShouts([]);
      }
    } catch (e) {
      console.error("Sync error for shouts:", e);
    }

    try {
      const savedTutorials = localStorage.getItem('shadow_master_tutorials');
      if (savedTutorials) {
        setTutorials(JSON.parse(savedTutorials));
      } else {
        setTutorials([]);
      }
    } catch (e) {
      console.error("Sync error for tutorials:", e);
    }
  }, [syncVersion]);

  // Decryption Passcode states
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [passwordInput, setPasswordInput] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [isAuthenticated, setIsAuthenticated] = useState(() => {
    return isAdmin === true;
  });

  useEffect(() => {
    if (isAdmin) {
      setIsAuthenticated(true);
    }
  }, [isAdmin]);

  const [isFirebaseAdmin, setIsFirebaseAdmin] = useState<boolean>(() => isFirebaseAdminUser());
  const [isLinkingFirebaseAdmin, setIsLinkingFirebaseAdmin] = useState<boolean>(false);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      setIsFirebaseAdmin(isFirebaseAdminUser(user));
    });
    return () => unsub();
  }, []);

  const persistAdminConfigs = async (patch: Record<string, any>): Promise<boolean> => {
    if (!hasStrictAdminAuthority()) {
      return false;
    }

    const publicKeys = [
      'admin_console_link',
      'custom_projects',
      'custom_anime',
      'custom_games',
      'shadow_master_tutorials',
      'custom_tools',
      'deleted_item_ids',
    ];
    const publicPatch: Record<string, any> = {};
    for (const k of publicKeys) {
      if (k in patch) publicPatch[k] = patch[k];
    }

    const tasks: Promise<any>[] = [];
    if (Object.keys(publicPatch).length > 0) {
      tasks.push(syncPublicCatalogToFirestore(publicPatch));
    }
    tasks.push(syncPrivateGlobalConfigsToFirestore(patch));

    const idToken = await getAdminIdToken();
    if (idToken) {
      tasks.push(
        fetch('/api/configs', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${idToken}`,
          },
          body: JSON.stringify(patch),
        })
      );
    }

    try {
      await Promise.all(tasks);
      return true;
    } catch (err) {
      console.error('Admin persistence sync error:', err);
      return false;
    }
  };

  // Security Lockout and Authentication State trackers
  const [passwordAttempts, setPasswordAttempts] = useState(() => {
    const saved = localStorage.getItem('shadow_admin_password_attempts');
    return saved ? parseInt(saved, 10) : 0;
  });
  const [lockoutUntil, setLockoutUntil] = useState<number | null>(() => {
    const saved = localStorage.getItem('shadow_admin_lockout_until');
    return saved ? parseInt(saved, 10) : null;
  });
  const [currentTime, setCurrentTime] = useState(Date.now());

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (lockoutUntil && lockoutUntil > currentTime) {
      interval = setInterval(() => {
        const now = Date.now();
        setCurrentTime(now);
        if (now >= lockoutUntil) {
          // Lockout naturally expired
          setLockoutUntil(null);
          localStorage.removeItem('shadow_admin_lockout_until');
          setPasswordAttempts(0);
          localStorage.removeItem('shadow_admin_password_attempts');
        }
      }, 1000);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [lockoutUntil, currentTime]);

  // Tab dynamic state
  const [activeTab, setActiveTab ] = useState<'uplink' | 'linked' | 'tutorials' | 'history'>('uplink');
  const [activeTabLoggedFirst, setActiveTabLoggedFirst] = useState(false);
  useEffect(() => {
    if (!activeTabLoggedFirst) {
      setActiveTabLoggedFirst(true);
      return;
    }
    if ((window as any).logUserMovement) {
      (window as any).logUserMovement('navigation', `Switched console tab to: "${activeTab.toUpperCase()}"`);
    }
  }, [activeTab]);

  const [showLinkedSearch, setShowLinkedSearch] = useState(false);
  const [linkedSearchQuery, setLinkedSearchQuery] = useState('');
  const [unlinkTrigger, setUnlinkTrigger] = useState(0);
  const [viewingChatUser, setViewingChatUser] = useState<string | null>(null);
  const [isAdminSuggestionsOpen, setIsAdminSuggestionsOpen] = useState(false);
  const [isAdminAppointmentsOpen, setIsAdminAppointmentsOpen] = useState(false);
  const [isAdminKeysOpen, setIsAdminKeysOpen] = useState(false);
  const [isCustomDurationPopupOpen, setIsCustomDurationPopupOpen] = useState(false);
  const [tempDuration, setTempDuration] = useState<string>('90');

  // --- USER DATA BACKEND STORAGE PERSISTENCE ---
  const [isSavingHistory, setIsSavingHistory] = useState(false);
  const [saveHistoryProgress, setSaveHistoryProgress] = useState(0);
  const [saveHistorySuccess, setSaveHistorySuccess] = useState(false);
  const [saveHistoryError, setSaveHistoryError] = useState<string | null>(null);

  const handleSaveUserHistory = async () => {
    if (!hasStrictAdminAuthority()) {
      setIsSavingHistory(false);
      setSaveHistorySuccess(false);
      setSaveHistoryError('Admin Google Sign-In required. Click "LINK FIREBASE ADMIN" in the header above to save permanently.');
      return;
    }

    if ((window as any).logUserMovement) {
      (window as any).logUserMovement('action', 'Initiated secure permanent Firebase synchronization protocol');
    }

    setIsSavingHistory(true);
    setSaveHistoryProgress(10);
    setSaveHistorySuccess(false);
    setSaveHistoryError(null);

    const interval = setInterval(() => {
      setSaveHistoryProgress(prev => {
        if (prev >= 90) {
          clearInterval(interval);
          return 90;
        }
        return prev + 12;
      });
    }, 150);

    const payload = {
      admin_console_link: localStorage.getItem('admin_console_link') || consoleLink,
      user_suggestions: suggestions,
      user_appointments: appointments,
      user_shout_outs: shouts,
      user_activity_logs: JSON.parse(localStorage.getItem('shadow_user_movements') || '[]')
    };

    try {
      const ok = await persistAdminConfigs(payload);
      clearInterval(interval);
      if (!ok) {
        throw new Error('Firebase Admin authorization required for permanent write.');
      }
      setSaveHistoryProgress(100);
      if ((window as any).logUserMovement) {
        (window as any).logUserMovement('action', 'Completed permanent Firebase configuration database lock');
      }
      setTimeout(() => {
        setIsSavingHistory(false);
        setSaveHistorySuccess(true);
        window.dispatchEvent(new Event('shadow_sync_update'));
      }, 450);
    } catch (err: any) {
      clearInterval(interval);
      setIsSavingHistory(false);
      setSaveHistoryError(err.message || 'Failed to commit admin files to Firebase');
    }
  };

  const handleDeleteSpecificUser = (userToDelete: string) => {
    try {
      const existingStr = localStorage.getItem('shadow_user_movements');
      if (!existingStr) return;
      const logs = JSON.parse(existingStr);
      if (!Array.isArray(logs)) return;
      
      const updated = logs.filter((log: any) => {
        let logUser = log.user;
        if (!logUser && log.text) {
          const match = /\[(?:User|USER)\s*(\d+)\]/i.exec(log.text);
          if (match) logUser = 'User ' + match[1];
        }
        if (!logUser) return true;
        const numPart = logUser.replace(/\D/g, '');
        const formattedLogUser = 'User ' + numPart.padStart(2, '0');
        return formattedLogUser !== userToDelete;
      });

      localStorage.setItem('shadow_user_movements', JSON.stringify(updated));
      
      const payload = {
        admin_console_link: localStorage.getItem('admin_console_link') || consoleLink,
        user_suggestions: suggestions,
        user_appointments: appointments,
        user_shout_outs: shouts,
        user_activity_logs: updated
      };
      
      persistAdminConfigs(payload).catch(err => console.error("Error syncing after user deletion:", err));

      if (selectedUserLog === userToDelete) {
        setSelectedUserLog(null);
      }
      window.dispatchEvent(new Event('shadow_sync_update'));
    } catch (error) {
      console.error("Failed to delete user logs:", error);
    }
  };

  const handleDeleteAllHistory = () => {
    if (!window.confirm("Are you sure you want to permanently delete ALL user history logs?")) {
      return;
    }
    try {
      localStorage.setItem('shadow_user_movements', JSON.stringify([]));
      
      const payload = {
        admin_console_link: localStorage.getItem('admin_console_link') || consoleLink,
        user_suggestions: suggestions,
        user_appointments: appointments,
        user_shout_outs: shouts,
        user_activity_logs: []
      };
      
      persistAdminConfigs(payload).catch(err => console.error("Error syncing after purging all logs:", err));

      setSelectedUserLog(null);
      window.dispatchEvent(new Event('shadow_sync_update'));
    } catch (error) {
      console.error("Failed to purge all history:", error);
    }
  };

  // --- TUTORIALS STATE ---
  const [tutorials, setTutorials] = useState<Array<{ id: string; title: string; category: string; description: string; url: string; system?: boolean }>>(() => {
    const saved = localStorage.getItem('shadow_master_tutorials');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        return [];
      }
    }
    return [];
  });

  const [newTutorialTitle, setNewTutorialTitle] = useState('');
  const [newTutorialCategory, setNewTutorialCategory] = useState('CPU/POWER');
  const [newTutorialDesc, setNewTutorialDesc] = useState('');
  const [newTutorialUrl, setNewTutorialUrl] = useState('');
  const [isAddingTutorial, setIsAddingTutorial] = useState(false);



  // --- APPOINTMENTS STATE ---
  const [isAppointmentModalOpen, setIsAppointmentModalOpen] = useState(false);

  useEffect(() => {
    if (autoOpenAppointment) {
      setIsAppointmentModalOpen(true);
      setAptStep(1);
      onAppointmentOpened?.();
    }
  }, [autoOpenAppointment]);

  const [isFiledAppointmentsDropdownOpen, setIsFiledAppointmentsDropdownOpen] = useState(false);
  const [isSubmittingAppointment, setIsSubmittingAppointment] = useState(false);
  const [showAppointmentSuccess, setShowAppointmentSuccess] = useState(false);
  const [appointmentToSubmit, setAppointmentToSubmit] = useState<{ id: string; name: string; contact: string; preferredDate?: string; preferredTime?: string; specs: string; problem: string; description: string; furtherDetails?: string; date: string; status: string } | null>(null);

  const [aptName, setAptName] = useState('');
  const [aptContact, setAptContact] = useState('');
  const [aptDate, setAptDate] = useState('');
  const [aptTime, setAptTime] = useState('');
  const [aptSpecs, setAptSpecs] = useState('');
  const [aptCpu, setAptCpu] = useState('Intel Core i7-13700K');
  const [aptCpuBrand, setAptCpuBrand] = useState<'Intel' | 'AMD'>('Intel');
  const [aptMobo, setAptMobo] = useState('ASUS ROG Series');
  const [aptGpu, setAptGpu] = useState('NVIDIA GeForce RTX 4070');
  const [aptRam, setAptRam] = useState('16GB DDR5');
  const [aptStep, setAptStep] = useState(1);
  const [aptProblem, setAptProblem] = useState<string>(APPOINTMENT_TOPICS[0]);
  const [aptExplain, setAptExplain] = useState('');
  const [aptFurther, setAptFurther] = useState('');
  const [isTopicMenuOpen, setIsTopicMenuOpen] = useState(false);
  const [isTimeMenuOpen, setIsTimeMenuOpen] = useState(false);
  const [showAppointmentCloseConfirm, setShowAppointmentCloseConfirm] = useState(false);
  const [appointmentValidationError, setAppointmentValidationError] = useState<string | null>(null);
  const appointmentSubmitLockRef = useRef(false);
  const aptDateInputRef = useRef<HTMLInputElement | null>(null);

  // --- SUGGESTIONS STATE ---
  const [isSuggestionModalOpen, setIsSuggestionModalOpen] = useState(false);
  const [isSuggestionMinimized, setIsSuggestionMinimized] = useState(false);
  const [isShoutBoxOpen, setIsShoutBoxOpen] = useState(false);
  const [shoutAssetTab, setShoutAssetTab] = useState<'emojis' | 'stickers'>('emojis');
  const [shoutSuccessCountdown, setShoutSuccessCountdown] = useState<number | null>(null);
  const [isSendingSuggestion, setIsSendingSuggestion] = useState(false);
  const [suggestionSuccessMessage, setSuggestionSuccessMessage] = useState<string | null>(null);
  const [suggestionDebugError, setSuggestionDebugError] = useState<{
    status?: number;
    statusText?: string;
    responseText?: string;
    errorMessage?: string;
    timestamp: string;
  } | null>(null);

  // --- ADDITIONAL SIMULATOR STATES ---
  const [isSendingUplink, setIsSendingUplink] = useState(false);
  const [sendingUplinkProgress, setSendingUplinkProgress] = useState(0);
  const [uplinkToSubmit, setUplinkToSubmit] = useState<{ gameTitle: string; category: string; description: string; linkType: string; gameFile: string; season?: string } | null>(null);

  const [isPostingShout, setIsPostingShout] = useState(false);
  const [postingShoutProgress, setPostingShoutProgress] = useState(0);
  const [shoutPayload, setShoutPayload] = useState<{ text: string; nameToUse: string; avatars: string[]; backgrounds: string[] } | null>(null);

  const [isInjectingTrack, setIsInjectingTrack] = useState(false);
  const [injectingTrackProgress, setInjectingTrackProgress] = useState(0);
  const [trackInputPayload, setTrackInputPayload] = useState<string>('');

  const [isDecryptingKey, setIsDecryptingKey] = useState(false);
  const [decryptingKeyProgress, setDecryptingKeyProgress] = useState(0);
  const [pendingDecryptPayload, setPendingDecryptPayload] = useState<{ normalizedInput: string } | null>(null);

  const [isVerifyingDelete, setIsVerifyingDelete] = useState(false);
  const [verifyingDeleteProgress, setVerifyingDeleteProgress] = useState(0);
  const [pendingDeletePayload, setPendingDeletePayload] = useState<{ normalizedInput: string } | null>(null);

  const [isEnteringArchive, setIsEnteringArchive] = useState(false);
  const [enteringArchiveProgress, setEnteringArchiveProgress] = useState(1);

  const [isAccessingTutorials, setIsAccessingTutorials] = useState(false);
  const [accessingTutorialsProgress, setAccessingTutorialsProgress] = useState(1);
  const [hoveredServiceId, setHoveredServiceId] = useState<string | null>(null);
  const [tappedServiceId, setTappedServiceId] = useState<string | null>(null);
  const lastServicePointerTypeRef = useRef<string>('mouse');

  const isTouchServiceInteraction = () => {
    if (lastServicePointerTypeRef.current === 'touch' || lastServicePointerTypeRef.current === 'pen') {
      return true;
    }
    if (typeof window !== 'undefined' && window.matchMedia('(hover: none), (pointer: coarse)').matches) {
      return true;
    }
    return false;
  };

  useEffect(() => {
    if (!tappedServiceId) return;

    const handlePointerDown = (e: PointerEvent) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest('[data-service-card-trigger="true"]')) return;
      if (target?.closest('[data-service-mobile-panel="true"]')) return;
      setTappedServiceId(null);
    };

    document.addEventListener('pointerdown', handlePointerDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
    };
  }, [tappedServiceId]);

  const [shouts, setShouts] = useState<Array<{
    id: string;
    name: string;
    message: string;
    time: string;
    timestamp: number;
    avatar: string;
    avatarBg: string;
    likes: number;
    likedByUser?: boolean;
  }>>(() => {
    const saved = localStorage.getItem('shadow_shout_outs_v3');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        console.error(e);
      }
    }
    return [];
  });

  const [suggestions, setSuggestions] = useState<Array<{ id: string; text: string; date: string; category: string; status: string; attachment?: { name: string; size: number; type: string; dataUrl?: string } }>>(() => {
    const saved = localStorage.getItem('shadow_suggestions');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        console.error(e);
      }
    }
    return [];
  });

  const [appointments, setAppointments] = useState<Array<{ id: string; name: string; contact: string; specs: string; problem: string; description: string; furtherDetails?: string; date: string; status: string }>>(() => {
    const saved = localStorage.getItem('shadow_appointments');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (parsed && parsed.length > 0) {
          return parsed.map((item: any) => ({
            id: item.id || 'ap-' + Math.random(),
            name: item.name || 'Anonymous',
            contact: item.contact || item.email || 'N/A',
            specs: item.specs || item.location || 'N/A',
            problem: item.problem || item.purpose || 'N/A',
            description: item.description || item.purpose || 'No additional explanation provided.',
            furtherDetails: item.furtherDetails || '',
            date: item.date || '2026-05-28',
            status: item.status || 'PENDING'
          }));
        }
        return parsed;
      } catch (e) {
        console.error(e);
      }
    }
    return [];
  });

  const [newSuggestionText, setNewSuggestionText] = useState('');
  const [isSuggestionInputFocused, setIsSuggestionInputFocused] = useState(false);
  const suggestionTextareaRef = useRef<HTMLInputElement>(null);
  const suggestionFileInputRef = useRef<HTMLInputElement>(null);
  const [suggestionAttachment, setSuggestionAttachment] = useState<{ file: File; name: string; size: number; type: string; dataUrl?: string } | null>(null);
  const [newSuggestionCategory, setNewSuggestionCategory] = useState('SYSTEM');
  const [newSuggestionStatus, setNewSuggestionStatus] = useState('NEW');

  // Sustain/Donation section states
  const [copiedAddressLanding, setCopiedAddressLanding] = useState<string | null>(null);
  const [hardwareBoostLanding, setHardwareBoostLanding] = useState<number>(74);
  const [isGcashModalOpenLanding, setIsGcashModalOpenLanding] = useState(false);
  const [copiedFieldLanding, setCopiedFieldLanding] = useState<string | null>(null);

  // Suggestion deletion security authentication
  const [deleteItemId, setDeleteItemId] = useState<string | null>(null);
  const [showDeletePasswordModal, setShowDeletePasswordModal] = useState(false);
  const [deletePasswordInput, setDeletePasswordInput] = useState('');
  const [deletePasswordError, setDeletePasswordError] = useState('');

  // Shoutout deletion security authentication
  const [deleteShoutId, setDeleteShoutId] = useState<string | null>(null);
  const [showDeleteShoutPasswordModal, setShowDeleteShoutPasswordModal] = useState(false);
  const [deleteShoutPasswordInput, setDeleteShoutPasswordInput] = useState('');
  const [deleteShoutPasswordError, setDeleteShoutPasswordError] = useState('');
  const [isVerifyingDeleteShout, setIsVerifyingDeleteShout] = useState(false);
  const [verifyingDeleteShoutProgress, setVerifyingDeleteShoutProgress] = useState(0);
  const [pendingDeleteShoutPayload, setPendingDeleteShoutPayload] = useState<{ normalizedInput: string } | null>(null);

  // Interactive Shadow Chibi Chat Room States
  const [chatMessages, setChatMessages] = useState<Array<{ id: string; text: string; sender: 'user' | 'shadow'; time: string }>>([
    { id: 'm1', text: "Oy kumusta tol! Ako nga pala si Shadow, yung assistant ni Cid dito. Chill lang tayo.", sender: 'shadow', time: '11:59 PM' },
    { id: 'm2', text: "Tanong ka lang kahit ano, pre. Pwede Tagalog, Taglish, o English, kahit ano trip mo mapag-usapan!", sender: 'shadow', time: '12:00 AM' }
  ]);
  const [currentChatInput, setCurrentChatInput] = useState('');
  const [isShadowTyping, setIsShadowTyping] = useState(false);
  const [activeWorkspaceSubTab, setActiveWorkspaceSubTab] = useState<'chat' | 'stats'>('chat');

  // Shout Out Box States
  const [shoutMessage, setShoutMessage] = useState('');
  const [shoutName, setShoutName] = useState('');
  const [isNamePromptOpen, setIsNamePromptOpen] = useState(false);
  const [tempName, setTempName] = useState('');

  const [offenseCount, setOffenseCount] = useState<number>(() => {
    const saved = localStorage.getItem('shout_offense_count');
    return saved ? parseInt(saved, 10) : 0;
  });

  const [banUntil, setBanUntil] = useState<number | null>(() => {
    const saved = localStorage.getItem('shout_ban_until');
    return saved ? parseInt(saved, 10) : null;
  });

  const [isCommentingBanned, setIsCommentingBanned] = useState<boolean>(() => {
    const savedBanUntil = localStorage.getItem('shout_ban_until');
    if (savedBanUntil) {
      const until = parseInt(savedBanUntil, 10);
      if (Date.now() < until) {
        return true;
      } else {
        localStorage.removeItem('shout_ban_until');
        localStorage.removeItem('shout_commenting_banned');
        localStorage.setItem('shout_offense_count', '0');
        return false;
      }
    }
    return localStorage.getItem('shout_commenting_banned') === 'true';
  });

  const [banTimeRemaining, setBanTimeRemaining] = useState<string>('');
  const [shoutValidationError, setShoutValidationError] = useState<string | null>(null);
  const [suggestionValidationError, setSuggestionValidationError] = useState<string | null>(null);
  const [nameValidationError, setNameValidationError] = useState<string | null>(null);
  const [warningPopup, setWarningPopup] = useState<{ title: string; message: string; violationNumber: number } | null>(null);
  const [banPasscodeInput, setBanPasscodeInput] = useState<string>('');
  const [banPasscodeError, setBanPasscodeError] = useState<string | null>(null);

  // Suggestions are submitted directly via FormData POST on form submit.

  const resetAppointmentForm = () => {
    setAptName('');
    setAptContact('');
    setAptDate('');
    setAptTime('');
    setAptSpecs('');
    setAptCpu('Intel Core i7-13700K');
    setAptCpuBrand('Intel');
    setAptMobo('ASUS ROG Series');
    setAptGpu('NVIDIA GeForce RTX 4070');
    setAptRam('16GB DDR5');
    setAptStep(1);
    setAptProblem(APPOINTMENT_TOPICS[0]);
    setAptExplain('');
    setAptFurther('');
    setIsTopicMenuOpen(false);
    setIsTimeMenuOpen(false);
    setShowAppointmentCloseConfirm(false);
    setAppointmentValidationError(null);
  };

  const hasUnsavedAppointmentData = () => {
    if (showAppointmentSuccess) return false;
    return Boolean(
      aptName.trim() ||
      aptContact.trim() ||
      aptDate.trim() ||
      aptTime.trim() ||
      aptExplain.trim() ||
      aptStep > 1 ||
      aptProblem !== APPOINTMENT_TOPICS[0]
    );
  };

  const handleRequestCloseAppointmentModal = () => {
    if (isSubmittingAppointment) return;
    if (showAppointmentSuccess) {
      setShowAppointmentSuccess(false);
      setAppointmentToSubmit(null);
      setIsAppointmentModalOpen(false);
      resetAppointmentForm();
      return;
    }
    if (hasUnsavedAppointmentData()) {
      setShowAppointmentCloseConfirm(true);
      return;
    }
    setIsAppointmentModalOpen(false);
    resetAppointmentForm();
  };

  const handleConfirmDiscardAppointment = () => {
    setShowAppointmentCloseConfirm(false);
    setIsAppointmentModalOpen(false);
    resetAppointmentForm();
  };

  useEffect(() => {
    if (!isAppointmentModalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (showAppointmentCloseConfirm) {
          setShowAppointmentCloseConfirm(false);
        } else if (isTopicMenuOpen || isTimeMenuOpen) {
          setIsTopicMenuOpen(false);
          setIsTimeMenuOpen(false);
        } else {
          handleRequestCloseAppointmentModal();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isAppointmentModalOpen, showAppointmentCloseConfirm, isTopicMenuOpen, isTimeMenuOpen, showAppointmentSuccess, isSubmittingAppointment, aptName, aptContact, aptDate, aptTime, aptExplain, aptStep, aptProblem]);

  const validateAppointmentStep = (stepToCheck: number): boolean => {
    if (stepToCheck === 1) {
      const trimmedName = aptName.trim();
      if (trimmedName.length < 2) {
        setAppointmentValidationError('Please enter your Name / Alias to continue.');
        return false;
      }
    } else if (stepToCheck === 2) {
      const trimmedContact = aptContact.trim();
      if (trimmedContact.length < 3) {
        setAppointmentValidationError('Please enter your contact information to continue.');
        return false;
      }
    } else if (stepToCheck === 3) {
      if (!aptDate.trim() && !aptTime.trim()) {
        setAppointmentValidationError('Please select both a preferred date and time slot.');
        return false;
      }
      if (!aptDate.trim()) {
        setAppointmentValidationError('Please select your preferred date.');
        return false;
      }
      if (!aptTime.trim()) {
        setAppointmentValidationError('Please select your preferred time slot.');
        return false;
      }
    } else if (stepToCheck === 4) {
      if (!aptProblem.trim()) {
        setAppointmentValidationError('Please choose a topic / purpose for your session.');
        return false;
      }
    }
    setAppointmentValidationError(null);
    return true;
  };

  const handleNextAppointmentStep = () => {
    if (!validateAppointmentStep(aptStep)) return;
    setIsTopicMenuOpen(false);
    setIsTimeMenuOpen(false);
    setAptStep((prev) => Math.min(6, prev + 1));
  };

  const handleBackAppointmentStep = () => {
    setAppointmentValidationError(null);
    setIsTopicMenuOpen(false);
    setIsTimeMenuOpen(false);
    setAptStep((prev) => Math.max(1, prev - 1));
  };

  const handleSubmitAppointment = async () => {
    if (appointmentSubmitLockRef.current || isSubmittingAppointment) return;
    setAppointmentValidationError(null);

    if (!validateAppointmentStep(1)) {
      setAptStep(1);
      return;
    }
    if (!validateAppointmentStep(2)) {
      setAptStep(2);
      return;
    }
    if (!validateAppointmentStep(3)) {
      setAptStep(3);
      return;
    }
    if (!validateAppointmentStep(4)) {
      setAptStep(4);
      return;
    }

    const name = aptName.trim();
    const contact = aptContact.trim();
    const preferredDate = aptDate.trim();
    const preferredTime = aptTime.trim();
    const formattedSlot = `${formatAppointmentDateDisplay(preferredDate)} at ${preferredTime}`;
    const problem = aptProblem.trim();
    const description = aptExplain.trim();
    const todayStr = new Date().toISOString().substring(0, 10);

    const existingDuplicate = appointments.find(
      (item) =>
        item &&
        item.name.trim().toLowerCase() === name.toLowerCase() &&
        item.contact.trim().toLowerCase() === contact.toLowerCase() &&
        item.specs.trim().toLowerCase() === formattedSlot.toLowerCase() &&
        item.problem.trim().toLowerCase() === problem.toLowerCase() &&
        (item.status || 'PENDING').toUpperCase() === 'PENDING'
    );

    if (existingDuplicate) {
      setAppointmentValidationError('An appointment with these exact details has already been submitted.');
      return;
    }

    appointmentSubmitLockRef.current = true;
    setIsSubmittingAppointment(true);

    const candidatePayload = {
      id: `ap-${Date.now()}`,
      name,
      contact,
      preferredDate,
      preferredTime,
      specs: formattedSlot,
      problem,
      description: description || 'No additional notes provided.',
      furtherDetails: aptFurther.trim() || '',
      date: todayStr,
      status: 'PENDING',
    };

    try {
      const response = await fetch('/api/appointments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(candidatePayload),
      });

      const data = await response.json().catch(() => ({}));

      if (response.status === 409 || data?.duplicate) {
        setAppointmentValidationError(data?.error || 'An appointment with these exact details has already been submitted.');
        return;
      }

      if (!response.ok || !data?.appointment) {
        throw new Error(data?.error || 'Unable to save your appointment right now. Please try again.');
      }

      const savedApt = {
        ...candidatePayload,
        ...data.appointment,
      };

      const updatedAppointments = [savedApt, ...appointments.filter((a) => a.id !== savedApt.id)].slice(0, 200);
      setAppointments(updatedAppointments);
      localStorage.setItem('shadow_appointments', JSON.stringify(updatedAppointments));
      window.dispatchEvent(new Event('shadow_sync_update'));

      if ((window as any).logUserMovement) {
        (window as any).logUserMovement('action', `Booked Appointment for: "${savedApt.name}" slot: "${savedApt.specs}" topic: "${savedApt.problem}"`);
      }

      if (hasStrictAdminAuthority()) {
        persistAdminConfigs({ user_appointments: updatedAppointments }).catch(() => {});
      }

      setAppointmentToSubmit(savedApt);
      resetAppointmentForm();
      setShowAppointmentSuccess(true);
    } catch (err: any) {
      setAppointmentValidationError(err?.message || 'Unable to submit your appointment right now. Please try again.');
    } finally {
      appointmentSubmitLockRef.current = false;
      setIsSubmittingAppointment(false);
    }
  };

  // Uplink sending simulator (5-seconds)
  useEffect(() => {
    if (!isSendingUplink || !uplinkToSubmit) return;

    const startTime = Date.now();
    const duration = 5000;
    
    const interval = setInterval(() => {
      const elapsed = Date.now() - startTime;
      const progress = Math.min(100, Math.floor((elapsed / duration) * 100));
      setSendingUplinkProgress(progress);

      if (elapsed >= duration) {
        clearInterval(interval);
        
        setTimeout(() => {
          const trimTitle = uplinkToSubmit.gameTitle;
          const { category, description, linkType, gameFile, season } = uplinkToSubmit;

          // Search if there is a matching existing item ID and un-blacklist it if matching
          let matchedId: string | null = null;
          if (category === 'SOFTWARE') {
            const saved = localStorage.getItem('custom_projects');
            const projectsList = saved ? JSON.parse(saved) : STATIC_PROJECTS;
            const existingIdx = projectsList.findIndex((p: any) => p.title.toLowerCase() === trimTitle.toLowerCase());
            if (existingIdx !== -1) matchedId = projectsList[existingIdx].id;
          } else if (category === 'ANIME') {
            const saved = localStorage.getItem('custom_anime');
            if (saved) {
              const animeList = JSON.parse(saved);
              const existingIdx = animeList.findIndex((a: any) => a.title.toLowerCase() === trimTitle.toLowerCase());
              if (existingIdx !== -1) matchedId = animeList[existingIdx].id;
            }
          } else if (category === 'GAMES') {
            const saved = localStorage.getItem('custom_games');
            if (saved) {
              const gamesList = JSON.parse(saved);
              const existingIdx = gamesList.findIndex((g: any) => g.title.toLowerCase() === trimTitle.toLowerCase());
              if (existingIdx !== -1) matchedId = gamesList[existingIdx].id;
            }
          } else if (category === 'TUTORIALS') {
            const saved = localStorage.getItem('shadow_master_tutorials');
            if (saved) {
              const tutorialsList = JSON.parse(saved);
              const existingIdx = tutorialsList.findIndex((t: any) => t.title.toLowerCase() === trimTitle.toLowerCase());
              if (existingIdx !== -1) matchedId = tutorialsList[existingIdx].id;
            }
          } else {
            const saved = localStorage.getItem('custom_tools');
            const toolsList = saved ? JSON.parse(saved) : STATIC_TOOLS;
            const existingIdx = toolsList.findIndex((t: any) => t.name.toLowerCase() === trimTitle.toLowerCase());
            if (existingIdx !== -1) matchedId = toolsList[existingIdx].id;
          }

          if (matchedId) {
            const deleted = JSON.parse(localStorage.getItem('deleted_item_ids') || '[]');
            const newDeleted = deleted.filter((dId: string) => dId !== matchedId);
            localStorage.setItem('deleted_item_ids', JSON.stringify(newDeleted));
          }

          if (category === 'SOFTWARE') {
            const saved = localStorage.getItem('custom_projects');
            const projectsList = saved ? JSON.parse(saved) : STATIC_PROJECTS;
            
            const existingIdx = projectsList.findIndex((p: any) => p.title.toLowerCase() === trimTitle.toLowerCase());
            
            const updatedProject = {
              id: existingIdx !== -1 ? projectsList[existingIdx].id : String(Date.now()),
              title: trimTitle,
              description: description,
              tags: [linkType],
              link: gameFile
            };

            let updatedList;
            if (existingIdx !== -1) {
              updatedList = [...projectsList];
              updatedList[existingIdx] = updatedProject;
            } else {
              updatedList = [updatedProject, ...projectsList];
            }

            localStorage.setItem('custom_projects', JSON.stringify(updatedList));
          } else if (category === 'ANIME') {
            const saved = localStorage.getItem('custom_anime');
            let animeList = [];
            try {
              animeList = saved ? JSON.parse(saved) : [];
            } catch (e) {}
            
            const existingIdx = animeList.findIndex((a: any) => a.title.toLowerCase() === trimTitle.toLowerCase());
            
            const updatedAnime = {
              id: existingIdx !== -1 ? animeList[existingIdx].id : String(Date.now()),
              title: trimTitle,
              description: description,
              protocol: linkType,
              link: gameFile,
              season: season || 'SEASON 1'
            };

            let updatedList;
            if (existingIdx !== -1) {
              updatedList = [...animeList];
              updatedList[existingIdx] = updatedAnime;
            } else {
              updatedList = [updatedAnime, ...animeList];
            }

            localStorage.setItem('custom_anime', JSON.stringify(updatedList));
          } else if (category === 'GAMES') {
            const saved = localStorage.getItem('custom_games');
            let gamesList = [];
            try {
              gamesList = saved ? JSON.parse(saved) : [];
            } catch (e) {}
            
            const existingIdx = gamesList.findIndex((g: any) => g.title.toLowerCase() === trimTitle.toLowerCase());
            
            const updatedGame = {
              id: existingIdx !== -1 ? gamesList[existingIdx].id : String(Date.now()),
              title: trimTitle,
              description: description,
              protocol: linkType,
              link: gameFile
            };

            let updatedList;
            if (existingIdx !== -1) {
              updatedList = [...gamesList];
              updatedList[existingIdx] = updatedGame;
            } else {
              updatedList = [updatedGame, ...gamesList];
            }

            localStorage.setItem('custom_games', JSON.stringify(updatedList));
          } else if (category === 'TUTORIALS') {
            const saved = localStorage.getItem('shadow_master_tutorials');
            const tutorialsList = saved ? JSON.parse(saved) : [];
            
            const existingIdx = tutorialsList.findIndex((t: any) => t.title.toLowerCase() === trimTitle.toLowerCase());
            
            const updatedTut = {
              id: existingIdx !== -1 ? tutorialsList[existingIdx].id : `custom-tut-${Date.now()}`,
              title: trimTitle.toUpperCase(),
              category: linkType.toUpperCase() === 'EXT' ? 'MISC GUIDE' : linkType.toUpperCase(),
              description: description || 'Custom resource linked by user profile.',
              url: gameFile
            };

            let updatedList;
            if (existingIdx !== -1) {
              updatedList = [...tutorialsList];
              updatedList[existingIdx] = updatedTut;
            } else {
              updatedList = [updatedTut, ...tutorialsList];
            }

            localStorage.setItem('shadow_master_tutorials', JSON.stringify(updatedList));
            setTutorials(updatedList);
          } else {
            const saved = localStorage.getItem('custom_tools');
            const toolsList = saved ? JSON.parse(saved) : STATIC_TOOLS;
            
            const existingIdx = toolsList.findIndex((t: any) => t.name.toLowerCase() === trimTitle.toLowerCase());

            const updatedTool = {
              id: existingIdx !== -1 ? toolsList[existingIdx].id : String(Date.now()),
              name: trimTitle,
              description: description,
              category: linkType,
              link: gameFile
            };

            let updatedList;
            if (existingIdx !== -1) {
              updatedList = [...toolsList];
              updatedList[existingIdx] = updatedTool;
            } else {
              updatedList = [updatedTool, ...toolsList];
            }

            localStorage.setItem('custom_tools', JSON.stringify(updatedList));
          }

          localStorage.setItem('admin_console_link', gameFile);
          setConsoleLink(gameFile);

          // Synchronize custom admin console link & catalog entries securely under Admin authority
          if (hasStrictAdminAuthority()) {
            persistAdminConfigs({ admin_console_link: gameFile })
              .then((ok) => {
                if (ok && (window as any).logUserMovement) {
                  (window as any).logUserMovement('action', `Updated Admin Console global file link to: "${gameFile}"`);
                }
              })
              .catch(err => console.error('Error synchronizing admin console link:', err));
          }

          // Reset inputs / state
          setGameTitle('');
          setCategory('SOFTWARE');
          setDescription('');
          setGameFile('');
          setSelectedDriveUrl('');
          setUplinkToSubmit(null);
          setIsSendingUplink(false);
          setSendingUplinkProgress(0);

          // Show success message
          setSuccessStatus('PROTOCOL SYNCHRONIZED SUCCESSFULLY');
          setTimeout(() => {
            setSuccessStatus(null);
            setIsModalOpen(false);
          }, 1200);

        }, 500);
      }
    }, 40);

    return () => clearInterval(interval);
  }, [isSendingUplink, uplinkToSubmit]);

  // Shoutout sending simulator (5-seconds)
  useEffect(() => {
    if (!isPostingShout || !shoutPayload) return;

    const startTime = Date.now();
    const duration = 5000;
    
    const interval = setInterval(() => {
      const elapsed = Date.now() - startTime;
      const progress = Math.min(100, Math.floor((elapsed / duration) * 100));
      setPostingShoutProgress(progress);

      if (elapsed >= duration) {
        clearInterval(interval);
        
        setTimeout(() => {
          const { text, nameToUse, avatars, backgrounds } = shoutPayload;

          const randomIdx = Math.floor(Math.random() * avatars.length);
          const randomBgIdx = Math.floor(Math.random() * backgrounds.length);
          
          const newShout = {
            id: `shout-${Date.now()}`,
            name: nameToUse,
            message: text,
            time: 'now',
            timestamp: Date.now(),
            avatar: avatars[randomIdx],
            avatarBg: backgrounds[randomBgIdx],
            likes: 0,
            likedByUser: false
          };

          const updated = [newShout, ...shouts];
          setShouts(updated);
          localStorage.setItem('shadow_shout_outs_v3', JSON.stringify(updated));
          if ((window as any).logUserMovement) {
            (window as any).logUserMovement('action', `Posted Shoutout: "${newShout.name}: ${newShout.message}"`);
          }
          
          // Reset fields
          setShoutMessage('');
          setShoutValidationError(null);
          setIsPostingShout(false);
          setPostingShoutProgress(0);
          setShoutPayload(null);
          setShoutSuccessCountdown(20);
        }, 500);
      }
    }, 40);

    return () => clearInterval(interval);
  }, [isPostingShout, shoutPayload, shouts]);

  // Track injection simulator (5-seconds)
  useEffect(() => {
    if (!isInjectingTrack || !trackInputPayload) return;

    const startTime = Date.now();
    const duration = 5000;
    
    const interval = setInterval(() => {
      const elapsed = Date.now() - startTime;
      const progress = Math.min(100, Math.floor((elapsed / duration) * 100));
      setInjectingTrackProgress(progress);

      if (elapsed >= duration) {
        clearInterval(interval);
        
        setTimeout(() => {
          const media = parseMediaUrl(trackInputPayload);
          if (!media) {
            alert("UNABLE TO RESOLVE COG-LINK URL // Re-evaluate YouTube & Google Drive details.");
            setIsInjectingTrack(false);
            setInjectingTrackProgress(0);
            setTrackInputPayload('');
            return;
          }

          const id = media.id;
          const type = media.type;

          const allCurrent = [...STATIC_PLAYLIST, ...customTracks];
          const matchIdx = allCurrent.findIndex(t => t.id === id);
          if (matchIdx !== -1) {
            setCurrentTrackIndex(matchIdx);
            localStorage.setItem('shadow_soundtrack_active_index', String(matchIdx));
            setLocalAudioActive(true);
            setIsPlaying(true);
            setSoundtrackInput('');
            setIsInjectingTrack(false);
            setInjectingTrackProgress(0);
            setTrackInputPayload('');
            return;
          }

          const newTrack = {
            id,
            name: type === 'drive' ? `User Drive Audio [${id.substring(0, 4)}]` : `User Frequency Audio [${id.substring(0, 4)}]`,
            desc: type === 'drive' ? `Injected Google Drive frequencies: ${id}` : `Injected frequencies: ${id}`,
            type
          };
          const updated = [newTrack, ...customTracks];
          setCustomTracks(updated);
          localStorage.setItem('shadow_custom_tracks_data', JSON.stringify(updated));
          
          const newIdx = STATIC_PLAYLIST.length;
          setCurrentTrackIndex(newIdx);
          localStorage.setItem('shadow_soundtrack_active_index', String(newIdx));
          setLocalAudioActive(true);
          setIsPlaying(true);

          setSoundtrackInput('');
          setIsInjectingTrack(false);
          setInjectingTrackProgress(0);
          setTrackInputPayload('');
        }, 500);
      }
    }, 40);

    return () => clearInterval(interval);
  }, [isInjectingTrack, trackInputPayload, customTracks]);

  // Passcode decryption simulator (5-seconds)
  useEffect(() => {
    if (!isDecryptingKey || !pendingDecryptPayload) return;

    const startTime = Date.now();
    const duration = 5000;

    const interval = setInterval(() => {
      const elapsed = Date.now() - startTime;
      const progress = Math.min(100, Math.floor((elapsed / duration) * 100));
      setDecryptingKeyProgress(progress);

      if (elapsed >= duration) {
        clearInterval(interval);

        setTimeout(async () => {
          const normalizedInput = pendingDecryptPayload.normalizedInput;
          let isMatch = false;

          try {
            const msgBuffer = new TextEncoder().encode(normalizedInput);
            const hashBuffer = await crypto.subtle.digest('SHA-256', msgBuffer);
            const hashArray = Array.from(new Uint8Array(hashBuffer));
            const hashHex = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
            
            if (hashHex === '9811036de8c2a393d542fb081e5107ce7944d2ed3ba7a421812db1c65c7dcd8d') {
              isMatch = true;
            }
          } catch (err) {
            if (btoa(normalizedInput) === 'a2dhYjA3MzA=') {
              isMatch = true;
            }
          }

          if (isMatch) {
            sessionStorage.setItem('is_authorized', 'true');
            sessionStorage.setItem('is_admin_mode', 'true');
            window.dispatchEvent(new Event('shadow_admin_authenticated'));
            setIsAuthenticated(true);
            setShowPasswordModal(false);
            setPasswordError('');
            setPasswordInput('');
            setIsModalOpen(true);
            if (isFirebaseAdminUser()) {
              flushAllLocalCatalogAndConfigsToFirestore().catch(() => {});
            }
            
            // Reset security tracker
            setPasswordAttempts(0);
            setLockoutUntil(null);
            localStorage.removeItem('shadow_admin_password_attempts');
            localStorage.removeItem('shadow_admin_lockout_until');
          } else {
            const nextAttempts = passwordAttempts + 1;
            setPasswordAttempts(nextAttempts);
            localStorage.setItem('shadow_admin_password_attempts', nextAttempts.toString());
            setPasswordInput('');

            if (nextAttempts >= 3) {
              const lockTime = Date.now() + 5 * 60 * 1000; // 5 minutes lockout
              setLockoutUntil(lockTime);
              localStorage.setItem('shadow_admin_lockout_until', lockTime.toString());
              setPasswordError('Too many unsuccessful login attempts. Please try again in 5 minutes.');
            } else {
              const remaining = 3 - nextAttempts;
              setPasswordError(`INVALID DECRYPTION KEY. (attempts remaining: ${remaining}/3)`);
            }
          }

          setIsDecryptingKey(false);
          setDecryptingKeyProgress(0);
          setPendingDecryptPayload(null);
        }, 500);
      }
    }, 40);

    return () => clearInterval(interval);
  }, [isDecryptingKey, pendingDecryptPayload, passwordAttempts]);

  // Deletion passcode verification simulator (5-seconds)
  useEffect(() => {
    if (!isVerifyingDelete || !pendingDeletePayload) return;

    const startTime = Date.now();
    const duration = 5000;

    const interval = setInterval(() => {
      const elapsed = Date.now() - startTime;
      const progress = Math.min(100, Math.floor((elapsed / duration) * 100));
      setVerifyingDeleteProgress(progress);

      if (elapsed >= duration) {
        clearInterval(interval);

        setTimeout(async () => {
          const normalizedInput = pendingDeletePayload.normalizedInput;
          let isMatch = false;

          try {
            const msgBuffer = new TextEncoder().encode(normalizedInput);
            const hashBuffer = await crypto.subtle.digest('SHA-256', msgBuffer);
            const hashArray = Array.from(new Uint8Array(hashBuffer));
            const hashHex = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
            
            if (hashHex === '9811036de8c2a393d542fb081e5107ce7944d2ed3ba7a421812db1c65c7dcd8d') {
              isMatch = true;
            }
          } catch (err) {
            if (btoa(normalizedInput) === 'a2dhYjA3MzA=') {
              isMatch = true;
            }
          }

          if (isMatch) {
            const updated = suggestions.filter(s => s.id !== deleteItemId);
            setSuggestions(updated);
            localStorage.setItem('shadow_suggestions', JSON.stringify(updated));
            persistAdminConfigs({ user_suggestions: updated }).catch(() => {});
            
            setShowDeletePasswordModal(false);
            setDeletePasswordError('');
            setDeletePasswordInput('');
            setDeleteItemId(null);
          } else {
            setDeletePasswordInput('');
            setDeletePasswordError('INVALID PASSWORD. ACCESS TO DELETION TERMINATED.');
          }

          setIsVerifyingDelete(false);
          setVerifyingDeleteProgress(0);
          setPendingDeletePayload(null);
        }, 500);
      }
    }, 40);

    return () => clearInterval(interval);
  }, [isVerifyingDelete, pendingDeletePayload, suggestions, deleteItemId]);

  // Shoutout deletion passcode verification simulator (5-seconds)
  useEffect(() => {
    if (!isVerifyingDeleteShout || !pendingDeleteShoutPayload) return;

    const startTime = Date.now();
    const duration = 5000;

    const interval = setInterval(() => {
      const elapsed = Date.now() - startTime;
      const progress = Math.min(100, Math.floor((elapsed / duration) * 100));
      setVerifyingDeleteShoutProgress(progress);

      if (elapsed >= duration) {
        clearInterval(interval);

        setTimeout(async () => {
          const normalizedInput = pendingDeleteShoutPayload.normalizedInput;
          let isMatch = false;

          try {
            const msgBuffer = new TextEncoder().encode(normalizedInput);
            const hashBuffer = await crypto.subtle.digest('SHA-256', msgBuffer);
            const hashArray = Array.from(new Uint8Array(hashBuffer));
            const hashHex = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
            
            if (hashHex === '9811036de8c2a393d542fb081e5107ce7944d2ed3ba7a421812db1c65c7dcd8d') {
              isMatch = true;
            }
          } catch (err) {
            if (btoa(normalizedInput) === 'a2dhYjA3MzA=') {
              isMatch = true;
            }
          }

          if (isMatch) {
            const updated = shouts.filter(s => s.id !== deleteShoutId);
            setShouts(updated);
            localStorage.setItem('shadow_shout_outs_v3', JSON.stringify(updated));
            persistAdminConfigs({ user_shout_outs: updated }).catch(() => {});
            
            setShowDeleteShoutPasswordModal(false);
            setDeleteShoutPasswordError('');
            setDeleteShoutPasswordInput('');
            setDeleteShoutId(null);
          } else {
            setDeleteShoutPasswordInput('');
            setDeleteShoutPasswordError('INVALID PASSWORD. ACCESS TO DELETION TERMINATED.');
          }

          setIsVerifyingDeleteShout(false);
          setVerifyingDeleteShoutProgress(0);
          setPendingDeleteShoutPayload(null);
        }, 500);
      }
    }, 40);

    return () => clearInterval(interval);
  }, [isVerifyingDeleteShout, pendingDeleteShoutPayload, shouts, deleteShoutId]);

  // Reset shout success countdown when modal closes
  useEffect(() => {
    if (!isShoutBoxOpen) {
      setShoutSuccessCountdown(null);
    }
  }, [isShoutBoxOpen]);

  // Shoutout success 20-second automatic close countdown
  useEffect(() => {
    if (shoutSuccessCountdown === null) return;
    if (!isShoutBoxOpen) {
      setShoutSuccessCountdown(null);
      return;
    }
    if (shoutSuccessCountdown <= 0) {
      setIsShoutBoxOpen(false);
      setShoutSuccessCountdown(null);
      return;
    }
    const timer = setTimeout(() => {
      setShoutSuccessCountdown(prev => (prev !== null ? prev - 1 : null));
    }, 1000);
    return () => clearTimeout(timer);
  }, [shoutSuccessCountdown, isShoutBoxOpen]);

  // Store callbacks in refs to avoid restarting simulator on dependency change
  const onEnterRef = useRef(onEnter);
  const onShowShadowLoreRef = useRef(onShowShadowLore);

  useEffect(() => {
    onEnterRef.current = onEnter;
  }, [onEnter]);

  useEffect(() => {
    onShowShadowLoreRef.current = onShowShadowLore;
  }, [onShowShadowLore]);

  // Entering Archive simulator (5-seconds)
  useEffect(() => {
    if (!isEnteringArchive) return;

    const startTime = Date.now();
    const duration = 5000;
    
    const interval = setInterval(() => {
      const elapsed = Date.now() - startTime;
      const progress = Math.max(1, Math.min(100, Math.floor((elapsed / duration) * 100)));
      setEnteringArchiveProgress(progress);

      if (elapsed >= duration) {
        clearInterval(interval);
        
        setTimeout(() => {
          setIsEnteringArchive(false);
          setEnteringArchiveProgress(1);
          onEnterRef.current();
        }, 300);
      }
    }, 30);

    return () => clearInterval(interval);
  }, [isEnteringArchive]);

  // Accessing Tutorials simulator (5-seconds)
  useEffect(() => {
    if (!isAccessingTutorials) return;

    const startTime = Date.now();
    const duration = 5000;
    
    const interval = setInterval(() => {
      const elapsed = Date.now() - startTime;
      const progress = Math.max(1, Math.min(100, Math.floor((elapsed / duration) * 100)));
      setAccessingTutorialsProgress(progress);

      if (elapsed >= duration) {
        clearInterval(interval);
        
        setTimeout(() => {
          setIsAccessingTutorials(false);
          setAccessingTutorialsProgress(1);
          onShowShadowLoreRef.current();
        }, 300);
      }
    }, 30);

    return () => clearInterval(interval);
  }, [isAccessingTutorials]);

  useEffect(() => {
    if (!isCommentingBanned) return;

    let savedBanUntil = localStorage.getItem('shout_ban_until');
    if (!savedBanUntil) {
      const future = Date.now() + 24 * 60 * 60 * 1000;
      localStorage.setItem('shout_ban_until', future.toString());
      setBanUntil(future);
      savedBanUntil = future.toString();
    }

    const updateCountdown = () => {
      const until = parseInt(localStorage.getItem('shout_ban_until') || '0', 10);
      const remainingMs = until - Date.now();
      if (remainingMs <= 0) {
        setIsCommentingBanned(false);
        setBanUntil(null);
        setOffenseCount(0);
        localStorage.setItem('shout_offense_count', '0');
        localStorage.removeItem('shout_ban_until');
        localStorage.removeItem('shout_commenting_banned');
      } else {
        const hours = Math.floor(remainingMs / (1000 * 60 * 60));
        const minutes = Math.floor((remainingMs % (1000 * 60 * 60)) / (1000 * 60));
        const seconds = Math.floor((remainingMs % (1000 * 60)) / 1000);
        setBanTimeRemaining(`${hours}h ${minutes}m ${seconds}s`);
      }
    };

    updateCountdown();
    const interval = setInterval(updateCountdown, 1000);

    return () => clearInterval(interval);
  }, [isCommentingBanned]);

  const handleLikeShout = (id: string) => {
    const updated = shouts.map(s => {
      if (s.id === id) {
        const liked = !s.likedByUser;
        return {
          ...s,
          likes: liked ? s.likes + 1 : s.likes - 1,
          likedByUser: liked
        };
      }
      return s;
    });
    setShouts(updated);
    localStorage.setItem('shadow_shout_outs_v3', JSON.stringify(updated));
  };

  const checkRestrictionsText = (text: string): boolean => {
    const textLower = text.toLowerCase();
    
    // Convert leetspeak/evasion representations to standard chars
    let normalized = textLower
      .replace(/0/g, 'o')
      .replace(/1/g, 'i')
      .replace(/3/g, 'e')
      .replace(/4/g, 'a')
      .replace(/5/g, 's')
      .replace(/\$/g, 's')
      .replace(/@/g, 'a');

    // Remove any special characters/punctuation/spaces for strict substring checks
    const stripped = normalized.replace(/[^a-z]/g, '');

    const badWords = [
      'fuck', 'shit', 'bitch', 'asshole', 'crap', 'dick', 'pussy', 'bastard', 'puta',
      'gago', 'gaga', 'tarantado', 'ulol', 'ulul', 'pakshet', 'pakyu', 'tangina', 'putangina',
      'fucker', 'bullshit', 'shet', 'kingina', 'kupal', 'damuho', 'lolo mo', 'pwet', 'puke', 'titi',
      'kantot', 'suck', 'cum', 'whore', 'slut', 'tang ina', 'putang ina', 'king ina', 'hayop',
      'tanginanyo', 'tangina nyo', 'tang ina nyo'
    ];
    
    const sexualWords = [
      'sex', 'orgasm', 'porn', 'naked', 'vulgar', 'nude', 'erotic', 'lust', 'penis', 'vagina',
      'sexx', 'hentai', 'milf', 'lewd', 'kantot', 'blowjob', 'clit', 'horny'
    ];
    
    const negativeWords = [
      'hate', 'sucks', 'terrible', 'worst', 'ugly', 'fail', 'stupid', 'trash',
      'garbage', 'useless', 'boring', 'horrible', 'disgusting', 'weak', 'panget', 'pangit',
      'bobo', 'tanga', 'walang kwenta', 'basura', 'corny', 'bulok'
    ];

    // Helper: returns true if any phrase matches
    const containsMatches = (list: string[]): boolean => {
      return list.some(word => {
        const wordLower = word.toLowerCase();
        // 1. Literal word boundary check on the original text
        const regex = new RegExp(`\\b${wordLower.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&')}\\b`, 'i');
        if (regex.test(textLower)) return true;

        // 2. Direct substring check on the original text
        if (textLower.includes(wordLower)) return true;

        // 3. Direct substring check on the leetspeak normalized text (e.g., if "f*ck" gets checked or "f_u_c_k")
        if (normalized.includes(wordLower)) return true;

        // 4. Substring check after stripping all non-alphabetic chars
        const wordStripped = wordLower.replace(/[^a-z]/g, '');
        if (wordStripped && stripped.includes(wordStripped)) return true;

        return false;
      });
    };

    return containsMatches(badWords) || containsMatches(sexualWords) || containsMatches(negativeWords);
  };

  const handlePostShout = (e: FormEvent) => {
    e.preventDefault();
    if (!shoutMessage.trim()) return;

    // Reset error
    setShoutValidationError(null);

    // If banned, prevent posting completely
    if (isCommentingBanned) {
      setShoutValidationError('TRANSMISSION BLOCKED: YOUR POSTING PRIVILEGES HAVE BEEN REVOKED.');
      return;
    }

    const text = shoutMessage.trim();
    const nameToUse = shoutName.trim() || 'Anonymous Operative';

    // 1. Sentence limit check: maximum 3 sentences
    const sentences = text.split(/[.!?]+/).map(s => s.trim()).filter(Boolean);
    if (sentences.length > 3) {
      setShoutValidationError('TRANSMISSION BLOCKED: MESSAGE LIMIT EXCEEDED. MAXIMUM OF 3 SENTENCES ALLOWED.');
      return;
    }

    // 2. Validate both comment and name for profanity, negative words, and sexual words
    if (checkRestrictionsText(text) || checkRestrictionsText(nameToUse)) {
      const nextOffense = offenseCount + 1;
      setOffenseCount(nextOffense);
      localStorage.setItem('shout_offense_count', nextOffense.toString());

      if (nextOffense === 1) {
        setWarningPopup({
          title: "Comment not posted.",
          message: "Your message includes language that violates our community guidelines. Please ensure your future comments are respectful and free of profanity. This is your first warning; please note that we track repeated violations.",
          violationNumber: 1
        });
        setShoutValidationError(
          `Comment not posted.\n\nYour message includes language that violates our community guidelines. Please ensure your future comments are respectful and free of profanity. This is your first warning; please note that we track repeated violations.`
        );
      } else if (nextOffense === 2) {
        setWarningPopup({
          title: "Action Required:",
          message: "Final Warning.\nYour recent comment was flagged for inappropriate language. This is your second violation. Please be advised that one more instance of profanity or disparaging remarks will result in the immediate suspension of your commenting privileges.",
          violationNumber: 2
        });
        setShoutValidationError(
          `Action Required:\n\nFinal Warning.\nYour recent comment was flagged for inappropriate language. This is your second violation. Please be advised that one more instance of profanity or disparaging remarks will result in the immediate suspension of your commenting privileges.`
        );
      } else {
        const banPeriod = 24 * 60 * 60 * 1000; // 24 hours
        const activeBanUntil = Date.now() + banPeriod;
        setBanUntil(activeBanUntil);
        localStorage.setItem('shout_ban_until', activeBanUntil.toString());
        setIsCommentingBanned(true);
        localStorage.setItem('shout_commenting_banned', 'true');
        setWarningPopup({
          title: "Commenting privileges suspended.",
          message: "Due to repeated violations of our community guidelines regarding profanity and harassment, your ability to post comments has been removed. If you believe this is an error, please contact support.",
          violationNumber: 3
        });
        setShoutValidationError(
          `Commenting privileges suspended.\n\nDue to repeated violations of our community guidelines regarding profanity and harassment, your ability to post comments has been removed. If you believe this is an error, please contact support.`
        );
      }
      return;
    }

    const avatars = ['🔮', '👑', '🗡️', '🎩', '🦅', '🐺', '📖', '💸', '🎻', '🖤', '🌌', '☠️', '🍷'];
    const backgrounds = [
      'bg-purple-950/80 border border-purple-500/20 text-purple-400',
      'bg-blue-950/80 border border-blue-500/20 text-blue-400',
      'bg-emerald-950/80 border border-emerald-500/20 text-emerald-400',
      'bg-orange-950/80 border border-orange-500/20 text-orange-400',
      'bg-pink-950/80 border border-pink-500/20 text-pink-400',
      'bg-amber-950/80 border border-amber-500/20 text-amber-500',
    ];

    setShoutPayload({
      text,
      nameToUse,
      avatars,
      backgrounds
    });
    setIsPostingShout(true);
    setPostingShoutProgress(0);
  };

  const getRelativeTime = (timestamp: number) => {
    const diff = Date.now() - timestamp;
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return 'now';
    if (mins < 60) return `${mins}m ago`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return `${hours}h ago`;
    const days = Math.floor(hours / 24);
    return `${days}d ago`;
  };

  const renderMessageWithStickers = (message: string) => {
    if (!message) return null;
    const pattern = /\[Sticker:\s*([^\]]+)\]/g;
    const parts = [];
    let lastIndex = 0;
    let match;
    
    while ((match = pattern.exec(message)) !== null) {
      const matchIndex = match.index;
      const stickerName = match[1].trim();
      
      if (matchIndex > lastIndex) {
        parts.push(message.substring(lastIndex, matchIndex));
      }
      
      let stickerImg = null;
      if (stickerName === 'Cid Chibi') {
        stickerImg = shadowChibiAvatar;
      } else if (stickerName === 'Shadow Crossed Arms') {
        stickerImg = shadowChibiSticker;
      } else if (stickerName === 'Shadow Mask') {
        stickerImg = shadowChibiNoText;
      } else if (stickerName === 'Alpha Chibi') {
        stickerImg = alphaChibi;
      } else if (stickerName === 'Beta Chibi') {
        stickerImg = betaChibi;
      } else if (stickerName === 'Gamma Chibi') {
        stickerImg = gammaChibi;
      } else if (stickerName === 'Delta Chibi') {
        stickerImg = deltaChibi;
      } else if (stickerName === 'Epsilon Chibi') {
        stickerImg = epsilonChibi;
      } else if (stickerName === 'Zeta Chibi') {
        stickerImg = zetaChibi;
      }
      
      if (stickerImg) {
        parts.push(
          <span key={matchIndex} className="inline-block align-middle my-0.5 mx-1 relative group">
            <img 
              src={stickerImg} 
              alt={stickerName} 
              className="w-12 h-12 md:w-16 md:h-16 object-cover rounded-xl border border-purple-500/20 bg-[#1e0f3d]/60 filter drop-shadow-[0_0_8px_rgba(168,85,247,0.35)] transition-transform group-hover:scale-110" 
              referrerPolicy="no-referrer"
            />
          </span>
        );
      } else {
        parts.push(match[0]);
      }
      
      lastIndex = pattern.lastIndex;
    }
    
    if (lastIndex < message.length) {
      parts.push(message.substring(lastIndex));
    }
    
    return parts.length > 0 ? parts : message;
  };

  const chatContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (chatContainerRef.current) {
      chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight;
    }
  }, [chatMessages, isShadowTyping, activeWorkspaceSubTab]);

  const handleAbortTransit = () => {
    // 1. Reset all form input states
    setGameTitle('');
    setCategory('SOFTWARE');
    setDescription('');
    setGameFile('');
    setLinkType('G: DRIVE');
    setSelectedDriveUrl('');
    setSuccessStatus(null);
    
    // 2. Clear all custom entries signed up or configured in localStorage
    localStorage.removeItem('custom_projects');
    localStorage.removeItem('custom_anime');
    localStorage.removeItem('custom_games');
    localStorage.removeItem('custom_tools');
    localStorage.removeItem('admin_console_link');
    
    // Reset core reference link
    setConsoleLink('https://drive.google.com');

    // Sync clear to Firebase & backend permanently under verified Admin authority
    persistAdminConfigs({
      admin_console_link: 'https://drive.google.com',
      custom_projects: [],
      custom_anime: [],
      custom_games: [],
      custom_tools: []
    })
    .then(() => {
      window.dispatchEvent(new Event('shadow_sync_update'));
    })
    .catch(err => console.error(err));

    // 3. Close the admin console and return to the home screen
    setIsModalOpen(false);
    setActiveTab('uplink');
  };

  const getLinkedItems = () => {
    const _dummy = syncVersion; // force dependency-tracking
    // Read from localStorage with fallback to predefined list
    const savedProjects = localStorage.getItem('custom_projects');
    let projectsList = savedProjects ? JSON.parse(savedProjects) : STATIC_PROJECTS;
    if (Array.isArray(projectsList)) {
      projectsList = projectsList.filter((p: any) => {
        const normTitle = p.title?.toLowerCase() || '';
        return !normTitle.includes('episode 16') && !normTitle.includes('episode 18');
      });
    }
    const deletedIds = JSON.parse(localStorage.getItem('deleted_item_ids') || '[]');
    const mergedProjects = projectsList.map((proj: any) => {
      const staticProj = STATIC_PROJECTS.find(p => p.id === proj.id || (p.title && proj.title && p.title.toLowerCase().trim() === proj.title.toLowerCase().trim()));
      if (staticProj) {
        const isDbPlaceholder = proj.description?.includes('database') || proj.tags?.includes('C++');
        return {
          ...staticProj,
          title: proj.title || staticProj.title,
          description: isDbPlaceholder ? staticProj.description : (proj.description || staticProj.description),
          link: proj.link || staticProj.link,
          tags: isDbPlaceholder ? staticProj.tags : (proj.tags || staticProj.tags)
        };
      }
      return proj;
    });
    const linkedProjects = mergedProjects.filter((p: any) => p.link && !deletedIds.includes(p.id));

    const savedTools = localStorage.getItem('custom_tools');
    const toolsList = savedTools ? JSON.parse(savedTools) : STATIC_TOOLS;
    const mergedTools = toolsList.map((tool: any) => {
      const staticTool = STATIC_TOOLS.find(t => t.id === tool.id || (t.name && tool.name && t.name.toLowerCase().trim() === tool.name.toLowerCase().trim()));
      if (staticTool) {
        return {
          ...staticTool,
          description: tool.description || staticTool.description,
          link: tool.link || staticTool.link,
          category: tool.category || staticTool.category
        };
      }
      return tool;
    });
    const linkedTools = mergedTools.filter((t: any) => t.link && !deletedIds.includes(t.id));

    const savedAnime = localStorage.getItem('custom_anime');
    let customAnimeList = [];
    try {
      customAnimeList = savedAnime ? JSON.parse(savedAnime) : [];
    } catch (e) {}

    const savedGames = localStorage.getItem('custom_games');
    let customGamesList = [];
    try {
      customGamesList = savedGames ? JSON.parse(savedGames) : [];
    } catch (e) {}

    const savedTuts = localStorage.getItem('shadow_master_tutorials');
    let customTuts = [];
    try {
      customTuts = savedTuts ? JSON.parse(savedTuts) : [];
    } catch (e) {}

    const rawList = [
      ...linkedProjects.map((p: any) => ({
        id: p.id,
        type: 'SOFTWARE',
        name: p.title,
        description: p.description,
        link: p.link,
        protocol: p.tags?.[0] || 'EXT'
      })),
      ...customAnimeList.map((a: any) => ({
        id: a.id,
        type: 'ANIME',
        name: a.title,
        description: a.description,
        link: a.link,
        protocol: a.protocol || 'EXT',
        season: a.season
      })),
      ...customGamesList.map((g: any) => ({
        id: g.id,
        type: 'GAMES',
        name: g.title,
        description: g.description,
        link: g.link,
        protocol: g.protocol || 'EXT'
      })),
      ...customTuts.map((t: any) => ({
        id: t.id,
        type: 'TUTORIALS',
        name: t.title,
        description: t.description,
        link: t.url || t.link,
        protocol: t.category || 'EXT'
      })),
      ...linkedTools.map((t: any) => ({
        id: t.id,
        type: 'TOOL',
        name: t.name,
        description: t.description,
        link: t.link,
        protocol: t.category || 'EXT'
      }))
    ];

    const filteredRaw = rawList;

    // Deduplicate/merge by type + name
    const deduplicated: any[] = [];
    const seen = new Set<string>();

    for (const item of filteredRaw) {
      if (!item || !item.name) continue;
      const key = `${item.type}_${item.name.trim().toLowerCase()}`;
      if (!seen.has(key)) {
        seen.add(key);
        deduplicated.push(item);
      } else {
        const idx = deduplicated.findIndex(i => `${i.type}_${i.name.trim().toLowerCase()}` === key);
        if (idx !== -1) {
          const existing = deduplicated[idx];
          deduplicated[idx] = {
            ...existing,
            ...item,
            description: (item.description && item.description.length > (existing.description?.length || 0)) ? item.description : existing.description,
            link: (item.link && !item.link.includes('drive.google.com/drive/my-drive') && item.link !== 'https://drive.google.com') ? item.link : existing.link,
          };
        }
      }
    }

    return deduplicated;
  };

  const getFilteredLinkedItems = () => {
    const items = getLinkedItems();
    const filtered = !linkedSearchQuery.trim()
      ? [...items]
      : items.filter(item => {
          const q = linkedSearchQuery.toLowerCase();
          return (
            (item.name || '').toLowerCase().includes(q) || 
            (item.description || '').toLowerCase().includes(q) || 
            (item.type || '').toLowerCase().includes(q) || 
            (item.protocol || '').toLowerCase().includes(q)
          );
        });

    return filtered.sort((a, b) => {
      return (a.name || '').localeCompare(b.name || '', undefined, { numeric: true, sensitivity: 'base' });
    });
  };

  const renderGoogleDriveDiagnostic = (url: string, setUrlValue?: (val: string) => void) => {
    const trimmed = url.trim();
    if (!trimmed) return null;

    const isDrive = trimmed.includes('drive.google.com') || trimmed.includes('docs.google.com');
    if (!isDrive) return null;

    // Detect sharing structure
    const isPublicLooking = trimmed.includes('usp=sharing') || trimmed.includes('/view') || trimmed.includes('/open?id=') || trimmed.includes('export=download');
    
    // Extract file or folder ID
    let type = 'RESOURCE';
    let fileId = '';
    if (trimmed.includes('/file/d/')) {
      type = 'FILE';
      const parts = trimmed.split('/file/d/');
      if (parts[1]) {
        fileId = parts[1].split('/')[0];
      }
    } else if (trimmed.includes('/folders/')) {
      type = 'FOLDER';
      const parts = trimmed.split('/folders/');
      if (parts[1]) {
        fileId = parts[1].split('?')[0].split('/')[0];
      }
    } else if (trimmed.includes('/document/d/')) {
      type = 'DOC';
      const parts = trimmed.split('/document/d/');
      if (parts[1]) {
        fileId = parts[1].split('/')[0];
      }
    } else if (trimmed.includes('/spreadsheets/d/')) {
      type = 'SHEET';
      const parts = trimmed.split('/spreadsheets/d/');
      if (parts[1]) {
        fileId = parts[1].split('/')[0];
      }
    }

    const hasPrivateIndicator = trimmed.includes('/edit');
    const directDlLink = fileId && type === 'FILE' ? `https://docs.google.com/uc?export=download&id=${fileId}` : '';

    return (
      <div className="mt-3.5 p-4 bg-neutral-50 border border-neutral-200 rounded-2xl text-left select-none animate-fadeIn transition-all">
        <div className="flex items-start gap-3">
          <div className="px-1.5 py-0.5 bg-black text-white font-mono text-[8px] font-black rounded uppercase tracking-wider mt-0.5 shrink-0">
            DRIVE ASSIST
          </div>
          <div className="min-w-0 flex-1">
            <span className="text-black font-extrabold uppercase text-[10px] tracking-wide block mb-0.5">
              Google Drive Link Diagnostic
            </span>
            <p className="text-[9px] uppercase tracking-wider text-neutral-600 leading-none font-mono">
              DETECTED STATUS: <strong className="text-black">{type} SHARE LINK ID MATCHED</strong>
            </p>
            
            {/* Checklist items */}
            <div className="mt-3 space-y-2 border-t border-neutral-200 pt-2.5 font-mono text-[9px] uppercase tracking-wider text-[#555a64]">
              {/* Permission check */}
              <div className="flex items-start gap-1.5 text-neutral-700">
                <span className="w-1.5 h-1.5 rounded-full bg-black shrink-0 mt-1" />
                <p className="leading-tight">
                  🔑 <strong>Is Access Public?</strong> Google Drive files are strictly restricted by default. Ensure sharing is switched to <strong className="text-black font-bold">"Anyone with the link"</strong>!
                </p>
              </div>
              
              {/* Guidance checklist */}
              <div className="pl-4 space-y-1 text-neutral-500 font-medium list-none text-[8.5px]">
                <div>• In Drive, click <strong className="text-neutral-700 font-black">"SHARE"</strong> on your driver/utility file.</div>
                <div>• Change access from <strong className="text-neutral-700">"RESTRICTED"</strong> to <strong className="text-neutral-700 font-bold bg-amber-100/50 px-1 py-0.5 rounded border border-amber-200">"ANYONE WITH THE LINK"</strong>.</div>
                <div>• Copy the link and confirm it is pasted here.</div>
              </div>

              {hasPrivateIndicator && (
                <div className="mt-2.5 p-2.5 bg-amber-50 border border-amber-200 rounded-xl text-amber-950 flex items-start gap-1.5">
                  <ShieldAlert size={12} className="shrink-0 mt-0.5 text-amber-600" />
                  <div>
                    <span className="font-extrabold text-[8.5px] block leading-none">⚠️ CONTAINS WORKSPACE EDIT TAG</span>
                    <p className="text-[8px] font-medium leading-normal mt-1 uppercase text-neutral-600">
                      This link contains "/edit" pointing to the file editor. Shared items are best linked using the sharing/viewer link form.
                    </p>
                  </div>
                </div>
              )}

              {/* Direct Download Converter Button */}
              {directDlLink && setUrlValue && trimmed !== directDlLink && (
                <div className="mt-3 pt-1 border-t border-neutral-200">
                   <button
                    type="button"
                    onClick={() => {
                      setUrlValue(directDlLink);
                    }}
                    className="w-full text-center py-1.5 bg-white hover:bg-neutral-100 border border-neutral-300 hover:border-neutral-500 text-black font-black uppercase text-[8px] tracking-widest rounded-lg transition-all cursor-pointer flex items-center justify-center gap-1 shadow-sm font-mono active:scale-[0.98]"
                  >
                    <Sparkles size={9} className="animate-pulse" />
                    CONVERT TO DIRECT DOWNLOAD SYSTEM LINK ⚡
                  </button>
                  <p className="text-[7.5px] text-neutral-400 mt-1 leading-normal text-center font-mono">
                    Bypasses the Google Drive web previewer and downloads the driver package directly!
                  </p>
                </div>
              )}
            </div>

            {/* Test Link Button */}
            <div className="mt-3 flex justify-end">
              <a
                href={trimmed}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 px-2.5 py-1 bg-black hover:bg-neutral-900 text-white hover:text-neutral-200 font-bold uppercase text-[8px] tracking-widest rounded-lg cursor-pointer font-mono shadow-sm transition-colors"
              >
                <ExternalLink size={9} />
                <span>Test Link Open (Bypass Sandbox popup block)</span>
              </a>
            </div>
          </div>
        </div>
      </div>
    );
  };

  const handleUnlink = (id: string, type: string) => {
    // Record the deletion in deleted_item_ids blacklist
    const deleted = JSON.parse(localStorage.getItem('deleted_item_ids') || '[]');
    if (!deleted.includes(id)) {
      deleted.push(id);
      localStorage.setItem('deleted_item_ids', JSON.stringify(deleted));
    }

    if (type === 'SOFTWARE') {
      const saved = localStorage.getItem('custom_projects');
      if (saved) {
        const projectsList = JSON.parse(saved);
        const updatedList = projectsList.filter((p: any) => p.id !== id);
        localStorage.setItem('custom_projects', JSON.stringify(updatedList));
      }
    } else if (type === 'ANIME') {
      const saved = localStorage.getItem('custom_anime');
      if (saved) {
        const animeList = JSON.parse(saved);
        const updatedList = animeList.filter((a: any) => a.id !== id);
        localStorage.setItem('custom_anime', JSON.stringify(updatedList));
      }
    } else if (type === 'GAMES') {
      const saved = localStorage.getItem('custom_games');
      if (saved) {
        const gamesList = JSON.parse(saved);
        const updatedList = gamesList.filter((g: any) => g.id !== id);
        localStorage.setItem('custom_games', JSON.stringify(updatedList));
      }
    } else if (type === 'TUTORIALS') {
      const saved = localStorage.getItem('shadow_master_tutorials');
      if (saved) {
        const tutorialsList = JSON.parse(saved);
        const updatedList = tutorialsList.filter((t: any) => t.id !== id);
        localStorage.setItem('shadow_master_tutorials', JSON.stringify(updatedList));
        setTutorials(updatedList);
      }
    } else {
      const saved = localStorage.getItem('custom_tools');
      if (saved) {
        const toolsList = JSON.parse(saved);
        const updatedList = toolsList.filter((t: any) => t.id !== id);
        localStorage.setItem('custom_tools', JSON.stringify(updatedList));
      }
    }
    setUnlinkTrigger(prev => prev + 1);
    setSuccessStatus('UPLINK DISCONNECTED');
    setTimeout(() => {
      setSuccessStatus(null);
    }, 850);
  };

  const handleSaveLink = (id: string, type: string) => {
    // If the item was previously blacklisted as deleted, remove it upon active save
    const deleted = JSON.parse(localStorage.getItem('deleted_item_ids') || '[]');
    const newDeleted = deleted.filter((dId: string) => dId !== id);
    localStorage.setItem('deleted_item_ids', JSON.stringify(newDeleted));

    const targetType = editCategoryValue.trim().toUpperCase(); // 'SOFTWARE', 'ANIME', 'GAMES', 'TUTORIALS', or 'TOOL'
    const originalType = type.trim().toUpperCase(); // 'SOFTWARE', 'ANIME', 'GAMES', 'TUTORIALS', or 'TOOL'

    if (targetType === originalType) {
      // Regular save in place
      if (originalType === 'SOFTWARE') {
        const saved = localStorage.getItem('custom_projects');
        const projectsList = saved ? JSON.parse(saved) : [...STATIC_PROJECTS];
        
        const existingIdx = projectsList.findIndex((p: any) => p.id === id);
        if (existingIdx !== -1) {
          projectsList[existingIdx].title = editNameValue.trim();
          projectsList[existingIdx].description = editDescValue.trim();
          projectsList[existingIdx].tags = [editProtocolValue.trim()];
          projectsList[existingIdx].link = editLinkValue.trim();
          localStorage.setItem('custom_projects', JSON.stringify(projectsList));
        } else {
          const staticProj = STATIC_PROJECTS.find(p => p.id === id);
          const baseProj = staticProj || { id, title: '', description: '', tags: [] };
          const newProj = {
            ...baseProj,
            title: editNameValue.trim(),
            description: editDescValue.trim(),
            tags: [editProtocolValue.trim()],
            link: editLinkValue.trim()
          };
          projectsList.push(newProj);
          localStorage.setItem('custom_projects', JSON.stringify(projectsList));
        }
      } else if (originalType === 'ANIME') {
        const saved = localStorage.getItem('custom_anime');
        let animeList = [];
        try {
          animeList = saved ? JSON.parse(saved) : [];
        } catch (e) {}
        const existingIdx = animeList.findIndex((a: any) => a.id === id);
        const itemObj = {
          id,
          title: editNameValue.trim(),
          description: editDescValue.trim(),
          protocol: editProtocolValue.trim(),
          link: editLinkValue.trim(),
          season: editAnimeSeason
        };
        if (existingIdx !== -1) {
          animeList[existingIdx] = itemObj;
        } else {
          animeList.push(itemObj);
        }
        localStorage.setItem('custom_anime', JSON.stringify(animeList));
      } else if (originalType === 'GAMES') {
        const saved = localStorage.getItem('custom_games');
        let gamesList = [];
        try {
          gamesList = saved ? JSON.parse(saved) : [];
        } catch (e) {}
        const existingIdx = gamesList.findIndex((g: any) => g.id === id);
        const itemObj = {
          id,
          title: editNameValue.trim(),
          description: editDescValue.trim(),
          protocol: editProtocolValue.trim(),
          link: editLinkValue.trim()
        };
        if (existingIdx !== -1) {
          gamesList[existingIdx] = itemObj;
        } else {
          gamesList.push(itemObj);
        }
        localStorage.setItem('custom_games', JSON.stringify(gamesList));
      } else if (originalType === 'TUTORIALS') {
        const saved = localStorage.getItem('shadow_master_tutorials');
        const tutorialsList = saved ? JSON.parse(saved) : [];
        const existingIdx = tutorialsList.findIndex((t: any) => t.id === id);
        if (existingIdx !== -1) {
          tutorialsList[existingIdx].title = editNameValue.trim().toUpperCase();
          tutorialsList[existingIdx].category = editProtocolValue.trim().toUpperCase();
          tutorialsList[existingIdx].description = editDescValue.trim();
          tutorialsList[existingIdx].url = editLinkValue.trim();
          localStorage.setItem('shadow_master_tutorials', JSON.stringify(tutorialsList));
          setTutorials(tutorialsList);
        } else {
          const newTut = {
            id,
            title: editNameValue.trim().toUpperCase(),
            category: editProtocolValue.trim().toUpperCase(),
            description: editDescValue.trim(),
            url: editLinkValue.trim()
          };
          tutorialsList.push(newTut);
          localStorage.setItem('shadow_master_tutorials', JSON.stringify(tutorialsList));
          setTutorials(tutorialsList);
        }
      } else {
        const saved = localStorage.getItem('custom_tools');
        const toolsList = saved ? JSON.parse(saved) : [...STATIC_TOOLS];
        
        const existingIdx = toolsList.findIndex((t: any) => t.id === id);
        if (existingIdx !== -1) {
          toolsList[existingIdx].name = editNameValue.trim();
          toolsList[existingIdx].description = editDescValue.trim();
          toolsList[existingIdx].category = editProtocolValue.trim();
          toolsList[existingIdx].link = editLinkValue.trim();
          localStorage.setItem('custom_tools', JSON.stringify(toolsList));
        } else {
          const staticTool = STATIC_TOOLS.find(t => t.id === id);
          const baseTool = staticTool || { id, name: '', description: '', category: 'EXT' };
          const newTool = {
            ...baseTool,
            name: editNameValue.trim(),
            description: editDescValue.trim(),
            category: editProtocolValue.trim(),
            link: editLinkValue.trim()
          };
          toolsList.push(newTool);
          localStorage.setItem('custom_tools', JSON.stringify(toolsList));
        }
      }
    } else {
      // Category change (relocation)
      // 1. Remove from original category list
      if (originalType === 'SOFTWARE') {
        const saved = localStorage.getItem('custom_projects');
        if (saved) {
          const projectsList = JSON.parse(saved);
          const existingIdx = projectsList.findIndex((p: any) => p.id === id);
          if (existingIdx !== -1) {
            const isStatic = STATIC_PROJECTS.some(p => p.id === id);
            let updatedList;
            if (isStatic) {
              updatedList = [...projectsList];
              delete updatedList[existingIdx].link;
            } else {
              updatedList = projectsList.filter((p: any) => p.id !== id);
            }
            localStorage.setItem('custom_projects', JSON.stringify(updatedList));
          }
        }
      } else if (originalType === 'ANIME') {
        const saved = localStorage.getItem('custom_anime');
        if (saved) {
          const animeList = JSON.parse(saved);
          const updatedList = animeList.filter((a: any) => a.id !== id);
          localStorage.setItem('custom_anime', JSON.stringify(updatedList));
        }
      } else if (originalType === 'GAMES') {
        const saved = localStorage.getItem('custom_games');
        if (saved) {
          const gamesList = JSON.parse(saved);
          const updatedList = gamesList.filter((g: any) => g.id !== id);
          localStorage.setItem('custom_games', JSON.stringify(updatedList));
        }
      } else if (originalType === 'TUTORIALS') {
        const saved = localStorage.getItem('shadow_master_tutorials');
        if (saved) {
          const tutorialsList = JSON.parse(saved);
          const updatedList = tutorialsList.filter((t: any) => t.id !== id);
          localStorage.setItem('shadow_master_tutorials', JSON.stringify(updatedList));
          setTutorials(updatedList);
        }
      } else {
        const saved = localStorage.getItem('custom_tools');
        if (saved) {
          const toolsList = JSON.parse(saved);
          const existingIdx = toolsList.findIndex((t: any) => t.id === id);
          if (existingIdx !== -1) {
            const isStatic = STATIC_TOOLS.some(t => t.id === id);
            let updatedList;
            if (isStatic) {
              updatedList = [...toolsList];
              delete updatedList[existingIdx].link;
            } else {
              updatedList = toolsList.filter((t: any) => t.id !== id);
            }
            localStorage.setItem('custom_tools', JSON.stringify(updatedList));
          }
        }
      }

      // 2. Add as fresh custom entry to target category list
      if (targetType === 'SOFTWARE') {
        const saved = localStorage.getItem('custom_projects');
        const projectsList = saved ? JSON.parse(saved) : [...STATIC_PROJECTS];
        const editName = editNameValue.trim();
        const existingIdx = projectsList.findIndex((p: any) => p.title.toLowerCase().trim() === editName.toLowerCase());
        
        if (existingIdx !== -1) {
          projectsList[existingIdx].title = editName;
          projectsList[existingIdx].description = editDescValue.trim();
          projectsList[existingIdx].tags = [editProtocolValue.trim()];
          projectsList[existingIdx].link = editLinkValue.trim();
        } else {
          const newProj = {
            id: String(Date.now()), // Brand new ID for the relocated item
            title: editName,
            description: editDescValue.trim(),
            tags: [editProtocolValue.trim()],
            link: editLinkValue.trim()
          };
          projectsList.push(newProj);
        }
        localStorage.setItem('custom_projects', JSON.stringify(projectsList));
      } else if (targetType === 'ANIME') {
        const saved = localStorage.getItem('custom_anime');
        let animeList = [];
        try {
          animeList = saved ? JSON.parse(saved) : [];
        } catch (e) {}
        const editName = editNameValue.trim();
        const existingIdx = animeList.findIndex((a: any) => a.title.toLowerCase().trim() === editName.toLowerCase());
        const newAnime = {
          id: existingIdx !== -1 ? animeList[existingIdx].id : String(Date.now()),
          title: editName,
          description: editDescValue.trim(),
          protocol: editProtocolValue.trim(),
          link: editLinkValue.trim()
        };
        if (existingIdx !== -1) {
          animeList[existingIdx] = newAnime;
        } else {
          animeList.push(newAnime);
        }
        localStorage.setItem('custom_anime', JSON.stringify(animeList));
      } else if (targetType === 'GAMES') {
        const saved = localStorage.getItem('custom_games');
        let gamesList = [];
        try {
          gamesList = saved ? JSON.parse(saved) : [];
        } catch (e) {}
        const editName = editNameValue.trim();
        const existingIdx = gamesList.findIndex((g: any) => g.title.toLowerCase().trim() === editName.toLowerCase());
        const newGame = {
          id: existingIdx !== -1 ? gamesList[existingIdx].id : String(Date.now()),
          title: editName,
          description: editDescValue.trim(),
          protocol: editProtocolValue.trim(),
          link: editLinkValue.trim()
        };
        if (existingIdx !== -1) {
          gamesList[existingIdx] = newGame;
        } else {
          gamesList.push(newGame);
        }
        localStorage.setItem('custom_games', JSON.stringify(gamesList));
      } else if (targetType === 'TUTORIALS') {
        const saved = localStorage.getItem('shadow_master_tutorials');
        const tutorialsList = saved ? JSON.parse(saved) : [];
        const editName = editNameValue.trim();
        const existingIdx = tutorialsList.findIndex((t: any) => t.title.toLowerCase().trim() === editName.toLowerCase());

        const updatedTut = {
          id: existingIdx !== -1 ? tutorialsList[existingIdx].id : `custom-tut-${Date.now()}`,
          title: editName.toUpperCase(),
          category: editProtocolValue.trim().toUpperCase(),
          description: editDescValue.trim(),
          url: editLinkValue.trim()
        };

        if (existingIdx !== -1) {
          tutorialsList[existingIdx] = updatedTut;
        } else {
          tutorialsList.push(updatedTut);
        }
        localStorage.setItem('shadow_master_tutorials', JSON.stringify(tutorialsList));
        setTutorials(tutorialsList);
      } else {
        const saved = localStorage.getItem('custom_tools');
        const toolsList = saved ? JSON.parse(saved) : [...STATIC_TOOLS];
        const editName = editNameValue.trim();
        const existingIdx = toolsList.findIndex((t: any) => t.name.toLowerCase().trim() === editName.toLowerCase());
        
        if (existingIdx !== -1) {
          toolsList[existingIdx].name = editName;
          toolsList[existingIdx].description = editDescValue.trim();
          toolsList[existingIdx].category = editProtocolValue.trim();
          toolsList[existingIdx].link = editLinkValue.trim();
        } else {
          const newTool = {
            id: String(Date.now()), // Brand new ID for the relocated item
            name: editName,
            description: editDescValue.trim(),
            category: editProtocolValue.trim(),
            link: editLinkValue.trim()
          };
          toolsList.push(newTool);
        }
        localStorage.setItem('custom_tools', JSON.stringify(toolsList));
      }
    }
    
    setEditingItemId(null);
    setEditNameValue('');
    setEditDescValue('');
    setEditProtocolValue('G: DRIVE');
    setEditCategoryValue('SOFTWARE');
    setEditLinkValue('');
    setUnlinkTrigger(prev => prev + 1);
    setSuccessStatus('ITEM UPDATED SUCCESSFULLY');
    setTimeout(() => {
      setSuccessStatus(null);
    }, 1000);
  };

  const handleUpdateProtocol = (e: FormEvent) => {
    e.preventDefault();
    
    const trimTitle = gameTitle.trim();
    if (!trimTitle) return;

    setUplinkToSubmit({
      gameTitle: trimTitle,
      category,
      description,
      linkType,
      gameFile,
      season: category === 'ANIME' ? animeSeason : undefined
    });
    setIsSendingUplink(true);
    setSendingUplinkProgress(0);
  };

  // Header buttons staggered bounce variants
  const headerBtnContainerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 1.0,
        delayChildren: 2.0,
      }
    }
  };

  const headerBtnItemVariants = {
    hidden: { 
      opacity: 0, 
      scale: 0.3,
      y: 15
    },
    visible: { 
      opacity: 1, 
      scale: 1.0,
      y: 0,
      transition: { 
        type: "spring",
        damping: 10,
        stiffness: 120,
        duration: 0.7
      }
    }
  };

  return (
    <div className="h-screen supports-[height:100dvh]:h-[100dvh] w-full flex flex-col bg-[#04050c] text-white relative overflow-hidden">

      {/* Secure Passcode Decryption Modal */}
      <AnimatePresence>
        {showPasswordModal && (
          <div className="fixed inset-0 bg-black/95 backdrop-blur-md z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              transition={{ type: "spring", damping: 25, stiffness: 220 }}
              className="bg-[#0b061a] border-2 border-purple-500/30 w-full max-w-sm rounded-3xl shadow-[0_0_40px_rgba(168,85,247,0.25)] relative z-50 overflow-hidden p-6 md:p-8 text-white font-mono"
            >
              {/* Grid overlay decoration */}
              <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.015)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.015)_1px,transparent_1px)] bg-[size:20px_20px] pointer-events-none opacity-30" />
              <div className="absolute top-0 left-0 w-6 h-6 border-t border-l border-purple-500/40 rounded-tl-lg pointer-events-none" />
              <div className="absolute top-0 right-0 w-6 h-6 border-t border-r border-purple-500/40 rounded-tr-lg pointer-events-none" />
              <div className="absolute bottom-0 left-0 w-6 h-6 border-b border-l border-purple-500/40 rounded-bl-lg pointer-events-none" />
              <div className="absolute bottom-0 right-0 w-6 h-6 border-b border-r border-purple-500/40 rounded-br-lg pointer-events-none" />

              {/* Close Button UI */}
              <div className="flex justify-between items-center mb-6 pb-3 border-b border-neutral-900 relative z-10">
                <div className="flex items-center gap-2">
                  <Lock className="text-purple-400 w-3.5 h-3.5 animate-pulse" />
                  <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-purple-400">Access Restricted</span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setShowPasswordModal(false);
                    setPasswordError('');
                    setPasswordInput('');
                  }}
                  className="p-1 hover:bg-neutral-900 text-neutral-400 hover:text-white rounded-md transition-colors cursor-pointer"
                  title="Close secure prompt"
                >
                  <X size={16} />
                </button>
              </div>

              {/* Icon & Message */}
              <div className="text-center mb-6 relative z-10">
                <div className="w-12 h-12 rounded-full bg-purple-950/20 border border-purple-900/40 flex items-center justify-center mx-auto mb-3">
                  <ShieldAlert className="text-purple-400 w-6 h-6" />
                </div>
                <h4 className="text-xs uppercase tracking-[0.2em] font-black text-white mb-1">Decryption Key Required</h4>
                <p className="text-[9px] uppercase tracking-wider text-neutral-400 leading-relaxed">
                  Enter admin passcode to authorize tactical cog-uplink connection.
                </p>
              </div>



              {/* Password submission form */}
              <form 
                onSubmit={async (e) => {
                  e.preventDefault();
                  
                  const isLocked = lockoutUntil !== null && Date.now() < lockoutUntil;
                  if (isLocked) {
                    setPasswordError('Too many unsuccessful login attempts. Please try again in 5 minutes.');
                    return;
                  }

                  const normalizedInput = passwordInput.trim().toLowerCase();
                  setPendingDecryptPayload({ normalizedInput });
                  setIsDecryptingKey(true);
                  setDecryptingKeyProgress(0);
                }}
                className="space-y-4 relative z-10"
              >
                <div>
                  <input 
                    type="password"
                    value={passwordInput}
                    disabled={isDecryptingKey || (lockoutUntil !== null && Date.now() < lockoutUntil)}
                    onChange={(e) => {
                      setPasswordInput(e.target.value);
                      if (passwordError) setPasswordError('');
                    }}
                    placeholder={isDecryptingKey ? "DECRYPTING..." : (lockoutUntil !== null && Date.now() < lockoutUntil ? "LOCKED OUT" : "ENTER PASSCODE")}
                    className={`w-full text-center rounded-xl bg-neutral-900 border border-neutral-800 p-3 text-white font-mono text-xs focus:border-purple-500 focus:ring-1 focus:ring-purple-500/20 outline-none transition-all placeholder:text-neutral-700 font-semibold uppercase tracking-[0.15em] ${(lockoutUntil !== null && Date.now() < lockoutUntil) || isDecryptingKey ? 'opacity-45 cursor-not-allowed border-purple-950 text-neutral-600' : ''}`}
                    autoFocus
                    required={!isDecryptingKey && !(lockoutUntil !== null && Date.now() < lockoutUntil)}
                  />
                  {(() => {
                    const isLocked = lockoutUntil !== null && Date.now() < lockoutUntil;
                    const errorMsg = isLocked ? 'Too many unsuccessful login attempts. Please try again in 5 minutes.' : passwordError;
                    
                    if (!errorMsg || isDecryptingKey) return null;
                    return (
                      <motion.p 
                        initial={{ opacity: 0, y: -4 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="text-[9px] text-purple-400 font-bold uppercase tracking-widest text-center mt-2.5 leading-relaxed px-1"
                      >
                        🔮 {errorMsg} 🔮
                      </motion.p>
                    );
                  })()}
                </div>

                {isDecryptingKey ? (
                  <div className="flex flex-col items-center justify-center py-2">
                    {/* Circular Progress Loader */}
                    <div className="relative flex items-center justify-center w-14 h-14 mx-auto">
                      {/* Outer rotating ring */}
                      <div className="absolute inset-0 rounded-full border border-dashed border-purple-500/20 animate-spin [animation-duration:10s]" />
                      
                      {/* Inner SVG Circular Progress */}
                      <svg className="w-10 h-10 transform -rotate-90" viewBox="0 0 80 80">
                        {/* Background Track */}
                        <circle
                          cx="40"
                          cy="40"
                          r="34"
                          className="stroke-neutral-900"
                          strokeWidth="5"
                          fill="transparent"
                        />
                        {/* Foreground Progress */}
                        <circle
                          cx="40"
                          cy="40"
                          r="34"
                          className="stroke-purple-500 transition-all duration-100 ease-out"
                          strokeWidth="5"
                          fill="transparent"
                          strokeDasharray="213.6"
                          strokeDashoffset={213.6 * (1 - decryptingKeyProgress / 100)}
                          strokeLinecap="round"
                        />
                      </svg>
                      
                      {/* Center text showing percentage */}
                      <div className="absolute flex flex-col items-center justify-center font-mono">
                        <span className="text-[8px] font-black text-purple-400 leading-none">
                          {decryptingKeyProgress}%
                        </span>
                      </div>
                    </div>
                    <span className="text-[7.5px] font-mono text-purple-400 font-extrabold uppercase tracking-widest mt-1">DISSOLVING SHA256 LAYERS...</span>
                  </div>
                ) : (
                  <button 
                    type="submit"
                    disabled={lockoutUntil !== null && Date.now() < lockoutUntil}
                    className={`w-full py-2.5 border font-black uppercase tracking-[0.2em] text-[9px] rounded-xl transition-all cursor-pointer select-none active:scale-95 ${
                      lockoutUntil !== null && Date.now() < lockoutUntil
                        ? 'bg-neutral-900/40 border-neutral-850 text-neutral-600 cursor-not-allowed'
                        : 'bg-purple-950/40 hover:bg-purple-900/50 border-purple-900/40 text-purple-400 shadow-[0_0_15px_rgba(168,85,247,0.15)] hover:shadow-[0_0_20px_rgba(168,85,247,0.35)]'
                    }`}
                  >
                    {lockoutUntil !== null && Date.now() < lockoutUntil ? 'TACTICAL UPLINK BLOCKED' : 'DECRYPT & AUTHENTICATE'}
                  </button>
                )}
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Secure Delete Authentication Modal */}
      <AnimatePresence>
        {showDeletePasswordModal && (
          <div className="fixed inset-0 bg-black/95 backdrop-blur-md z-[60] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              transition={{ type: "spring", damping: 25, stiffness: 220 }}
              className="bg-[#0b061a] border-2 border-purple-500/30 w-full max-w-sm rounded-[1.8rem] shadow-[0_0_40px_rgba(168,85,247,0.25)] relative z-50 overflow-hidden p-6 md:p-8 text-white font-mono"
            >
              {/* Grid overlay decoration */}
              <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.015)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.015)_1px,transparent_1px)] bg-[size:20px_20px] pointer-events-none opacity-35" />
              <div className="absolute top-0 left-0 w-6 h-6 border-t border-l border-purple-500/40 rounded-tl-lg pointer-events-none" />
              <div className="absolute top-0 right-0 w-6 h-6 border-t border-r border-purple-500/40 rounded-tr-lg pointer-events-none" />
              <div className="absolute bottom-0 left-0 w-6 h-6 border-b border-l border-purple-500/40 rounded-bl-lg pointer-events-none" />
              <div className="absolute bottom-0 right-0 w-6 h-6 border-b border-r border-purple-500/40 rounded-br-lg pointer-events-none" />

              {/* Close Button UI */}
              <div className="flex justify-between items-center mb-6 pb-3 border-b border-neutral-900 relative z-10">
                <div className="flex items-center gap-2">
                  <ShieldAlert className="text-purple-400 w-4 h-4 animate-pulse" />
                  <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-purple-400">Purge Authorization</span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setShowDeletePasswordModal(false);
                    setDeletePasswordError('');
                    setDeletePasswordInput('');
                    setDeleteItemId(null);
                  }}
                  className="p-1 hover:bg-neutral-900 text-neutral-400 hover:text-white rounded-md transition-colors cursor-pointer"
                  title="Close purge prompt"
                >
                  <X size={16} />
                </button>
              </div>

              {/* Icon & Message */}
              <div className="text-center mb-6 relative z-10">
                <div className="w-12 h-12 rounded-full bg-purple-950/20 border border-purple-900/40 flex items-center justify-center mx-auto mb-3">
                  <Lock className="text-purple-400 w-5 h-5" />
                </div>
                <h4 className="text-[11px] uppercase tracking-[0.22em] font-black text-white mb-1.5">Authorization Key Required</h4>
                <p className="text-[9px] uppercase tracking-wider text-neutral-400 leading-relaxed">
                  Deleting suggestions from persistent store requires verification. Enter admin password below.
                </p>
              </div>

              {/* Password submission form */}
              <form 
                onSubmit={async (e) => {
                  e.preventDefault();
                  const normalizedInput = deletePasswordInput.trim().toLowerCase();
                  setPendingDeletePayload({ normalizedInput });
                  setIsVerifyingDelete(true);
                  setVerifyingDeleteProgress(0);
                }}
                className="space-y-4 relative z-10"
              >
                <div>
                  <input 
                    type="password"
                    value={deletePasswordInput}
                    disabled={isVerifyingDelete}
                    onChange={(e) => {
                      setDeletePasswordInput(e.target.value);
                      if (deletePasswordError) setDeletePasswordError('');
                    }}
                    placeholder={isVerifyingDelete ? "AUTHLOCKED..." : "ENTER PASSWORD"}
                    className={`w-full text-center rounded-xl bg-neutral-900 border border-neutral-800 p-3 text-white font-mono text-xs focus:border-purple-500 focus:ring-1 focus:ring-purple-500/20 outline-none transition-all placeholder:text-neutral-700 font-semibold uppercase tracking-[0.15em] ${isVerifyingDelete ? 'opacity-45 cursor-not-allowed text-neutral-600' : ''}`}
                    autoFocus
                    required={!isVerifyingDelete}
                  />
                  {deletePasswordError && !isVerifyingDelete && (
                    <motion.p 
                      initial={{ opacity: 0, y: -4 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="text-[8.5px] text-purple-400 font-bold uppercase tracking-widest text-center mt-2.5 leading-relaxed px-1"
                    >
                      🔮 {deletePasswordError} 🔮
                    </motion.p>
                  )}
                </div>

                {isVerifyingDelete ? (
                  <div className="flex flex-col items-center justify-center py-2">
                    {/* Circular Progress Loader */}
                    <div className="relative flex items-center justify-center w-14 h-14 mx-auto">
                      {/* Outer rotating ring */}
                      <div className="absolute inset-0 rounded-full border border-dashed border-purple-500/20 animate-spin [animation-duration:10s]" />
                      
                      {/* Inner SVG Circular Progress */}
                      <svg className="w-10 h-10 transform -rotate-90" viewBox="0 0 80 80">
                        {/* Background Track */}
                        <circle
                          cx="40"
                          cy="40"
                          r="34"
                          className="stroke-neutral-900"
                          strokeWidth="5"
                          fill="transparent"
                        />
                        {/* Foreground Progress */}
                        <circle
                          cx="40"
                          cy="40"
                          r="34"
                          className="stroke-purple-500 transition-all duration-100 ease-out"
                          strokeWidth="5"
                          fill="transparent"
                          strokeDasharray="213.6"
                          strokeDashoffset={213.6 * (1 - verifyingDeleteProgress / 100)}
                          strokeLinecap="round"
                        />
                      </svg>
                      
                      {/* Center text showing percentage */}
                      <div className="absolute flex flex-col items-center justify-center font-mono">
                        <span className="text-[8px] font-black text-purple-400 leading-none">
                          {verifyingDeleteProgress}%
                        </span>
                      </div>
                    </div>
                    <span className="text-[7.5px] font-mono text-purple-400 font-extrabold uppercase tracking-widest mt-1">VERIFYING DELETION CRITERIA...</span>
                  </div>
                ) : (
                  <div className="flex gap-2">
                    <button 
                      type="button"
                      onClick={() => {
                        setShowDeletePasswordModal(false);
                        setDeletePasswordError('');
                        setDeletePasswordInput('');
                        setDeleteItemId(null);
                      }}
                      className="flex-1 py-2.5 bg-neutral-900/40 hover:bg-neutral-900/70 border border-neutral-800 text-neutral-400 font-black uppercase tracking-[0.2em] text-[10px] rounded-xl transition-all cursor-pointer select-none active:scale-95"
                    >
                      Cancel
                    </button>
                    <button 
                      type="submit"
                      className="flex-1 py-2.5 bg-purple-950/40 hover:bg-purple-900/50 border border-purple-900/40 text-purple-400 font-black uppercase tracking-[0.2em] text-[10px] rounded-xl transition-all cursor-pointer select-none active:scale-95 shadow-[0_0_15px_rgba(168,85,247,0.15)] hover:shadow-[0_0_20px_rgba(168,85,247,0.35)]"
                    >
                      Confirm
                    </button>
                  </div>
                )}
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Secure Delete Shoutout Authentication Modal */}
      <AnimatePresence>
        {showDeleteShoutPasswordModal && (
          <div className="fixed inset-0 bg-black/95 backdrop-blur-md z-[60] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              transition={{ type: "spring", damping: 25, stiffness: 220 }}
              className="bg-[#0b061a] border-2 border-purple-500/80 w-full max-w-sm rounded-[1.8rem] shadow-[0_0_75px_rgba(168,85,247,0.7),0_0_30px_rgba(139,92,246,0.4)] relative z-50 overflow-hidden p-6 md:p-8 text-white font-mono"
            >
              {/* Grid overlay decoration */}
              <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.015)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.015)_1px,transparent_1px)] bg-[size:20px_20px] pointer-events-none opacity-35" />
              <div className="absolute top-0 left-0 w-6 h-6 border-t border-l border-purple-500/40 rounded-tl-lg pointer-events-none" />
              <div className="absolute top-0 right-0 w-6 h-6 border-t border-r border-purple-500/40 rounded-tr-lg pointer-events-none" />
              <div className="absolute bottom-0 left-0 w-6 h-6 border-b border-l border-purple-500/40 rounded-bl-lg pointer-events-none" />
              <div className="absolute bottom-0 right-0 w-6 h-6 border-b border-r border-purple-500/40 rounded-br-lg pointer-events-none" />

              {/* Close Button UI */}
              <div className="flex justify-between items-center mb-6 pb-3 border-b border-neutral-900 relative z-10">
                <div className="flex items-center gap-2">
                  <ShieldAlert className="text-purple-400 w-4 h-4 animate-pulse" />
                  <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-purple-400">Purge Shoutout</span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setShowDeleteShoutPasswordModal(false);
                    setDeleteShoutPasswordError('');
                    setDeleteShoutPasswordInput('');
                    setDeleteShoutId(null);
                  }}
                  className="p-1 hover:bg-neutral-900 text-neutral-400 hover:text-white rounded-md transition-colors cursor-pointer"
                  title="Close purge prompt"
                >
                  <X size={16} />
                </button>
              </div>

              {/* Icon & Message */}
              <div className="text-center mb-6 relative z-10">
                <div className="w-12 h-12 rounded-full bg-purple-950/20 border border-purple-900/40 flex items-center justify-center mx-auto mb-3">
                  <Lock className="text-purple-400 w-5 h-5" />
                </div>
                <h4 className="text-[11px] uppercase tracking-[0.22em] font-black text-white mb-1.5">Authorization Key Required</h4>
                <p className="text-[9px] uppercase tracking-wider text-neutral-400 leading-relaxed">
                  Deleting shoutouts from persistent store requires verification. Enter admin password below.
                </p>
              </div>

              {/* Password submission form */}
              <form 
                onSubmit={async (e) => {
                  e.preventDefault();
                  const normalizedInput = deleteShoutPasswordInput.trim().toLowerCase();
                  setPendingDeleteShoutPayload({ normalizedInput });
                  setIsVerifyingDeleteShout(true);
                  setVerifyingDeleteShoutProgress(0);
                }}
                className="space-y-4 relative z-10"
              >
                <div>
                  <input 
                    type="password"
                    value={deleteShoutPasswordInput}
                    disabled={isVerifyingDeleteShout}
                    onChange={(e) => {
                      setDeleteShoutPasswordInput(e.target.value);
                      if (deleteShoutPasswordError) setDeleteShoutPasswordError('');
                    }}
                    placeholder={isVerifyingDeleteShout ? "AUTHLOCKED..." : "ENTER PASSWORD"}
                    className={`w-full text-center rounded-xl bg-neutral-900 border border-neutral-800 p-3 text-white font-mono text-xs focus:border-purple-500 focus:ring-1 focus:ring-purple-500/20 outline-none transition-all placeholder:text-neutral-700 font-semibold uppercase tracking-[0.15em] ${isVerifyingDeleteShout ? 'opacity-45 cursor-not-allowed text-neutral-600' : ''}`}
                    autoFocus
                    required={!isVerifyingDeleteShout}
                  />
                  {deleteShoutPasswordError && !isVerifyingDeleteShout && (
                    <motion.p 
                      initial={{ opacity: 0, y: -4 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="text-[8.5px] text-purple-400 font-bold uppercase tracking-widest text-center mt-2.5 leading-relaxed px-1"
                    >
                      🔮 {deleteShoutPasswordError} 🔮
                    </motion.p>
                  )}
                </div>

                {isVerifyingDeleteShout ? (
                  <div className="flex flex-col items-center justify-center py-2">
                    {/* Circular Progress Loader */}
                    <div className="relative flex items-center justify-center w-14 h-14 mx-auto">
                      {/* Outer rotating ring */}
                      <div className="absolute inset-0 rounded-full border border-dashed border-purple-500/20 animate-spin [animation-duration:10s]" />
                      
                      {/* Inner SVG Circular Progress */}
                      <svg className="w-10 h-10 transform -rotate-90" viewBox="0 0 80 80">
                        {/* Background Track */}
                        <circle
                          cx="40"
                          cy="40"
                          r="34"
                          className="stroke-neutral-900"
                          strokeWidth="5"
                          fill="transparent"
                        />
                        {/* Foreground Progress */}
                        <circle
                          cx="40"
                          cy="40"
                          r="34"
                          className="stroke-purple-500 transition-all duration-100 ease-out"
                          strokeWidth="5"
                          fill="transparent"
                          strokeDasharray="213.6"
                          strokeDashoffset={213.6 * (1 - verifyingDeleteShoutProgress / 100)}
                          strokeLinecap="round"
                        />
                      </svg>
                      
                      {/* Center text showing percentage */}
                      <div className="absolute flex flex-col items-center justify-center font-mono">
                        <span className="text-[8px] font-black text-purple-400 leading-none">
                          {verifyingDeleteShoutProgress}%
                        </span>
                      </div>
                    </div>
                    <span className="text-[7.5px] font-mono text-purple-400 font-extrabold uppercase tracking-widest mt-1">VERIFYING DELETION CRITERIA...</span>
                  </div>
                ) : (
                  <div className="flex gap-2">
                    <button 
                      type="button"
                      onClick={() => {
                        setShowDeleteShoutPasswordModal(false);
                        setDeleteShoutPasswordError('');
                        setDeleteShoutPasswordInput('');
                        setDeleteShoutId(null);
                      }}
                      className="flex-1 py-2.5 bg-neutral-900/40 hover:bg-neutral-900/70 border border-neutral-800 text-neutral-400 font-black uppercase tracking-[0.2em] text-[10px] rounded-xl transition-all cursor-pointer select-none active:scale-95"
                    >
                      Cancel
                    </button>
                    <button 
                      type="submit"
                      className="flex-1 py-2.5 bg-purple-950/40 hover:bg-purple-900/50 border border-purple-900/40 text-purple-400 font-black uppercase tracking-[0.2em] text-[10px] rounded-xl transition-all cursor-pointer select-none active:scale-95 shadow-[0_0_15px_rgba(168,85,247,0.15)] hover:shadow-[0_0_20px_rgba(168,85,247,0.35)]"
                    >
                      Confirm
                    </button>
                  </div>
                )}
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* High-Fidelity Tactical Uplink Console (Original, cybernetic double-column editor) */}
      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 bg-black/90 backdrop-blur-md z-50 flex items-center justify-center p-3 md:p-6 overflow-y-auto w-full">
            <motion.div 
              initial={{ opacity: 0, scale: 0.96, y: 30 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 30 }}
              transition={{ type: "spring", damping: 25, stiffness: 220 }}
              className="bg-neutral-950 border-2 border-neutral-900 w-full max-w-2xl rounded-3xl shadow-2xl relative z-50 overflow-hidden p-6 md:p-8 text-white font-mono"
            >
              {/* Interactive Holographic style overrides */}
              <style dangerouslySetInnerHTML={{__html: `
                @keyframes scan-line {
                  0% { transform: translateY(-20px); opacity: 0; }
                  10% { opacity: 1; }
                  90% { opacity: 1; }
                  100% { transform: translateY(340px); opacity: 0; }
                }
                @keyframes infinite-glitch {
                  0% { transform: translateX(-100%); }
                  50% { transform: translateX(100%); }
                  100% { transform: translateX(-100%); }
                }
                .animate-scan {
                  animation: scan-line 6s linear infinite;
                }
                .animate-infinite-loading {
                  animation: infinite-glitch 2s ease-in-out infinite;
                }
              `}} />

              {/* Futuristic Grid Overlay decoration */}
              <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.015)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.015)_1px,transparent_1px)] bg-[size:24px_24px] pointer-events-none opacity-30" />
              <div className="absolute top-0 left-0 w-8 h-8 border-t-2 border-l-2 border-purple-500/30 rounded-tl-xl pointer-events-none" />
              <div className="absolute top-0 right-0 w-8 h-8 border-t-2 border-r-2 border-purple-500/30 rounded-tr-xl pointer-events-none" />
              <div className="absolute bottom-0 left-0 w-8 h-8 border-b-2 border-l-2 border-purple-500/30 rounded-bl-xl pointer-events-none" />
              <div className="absolute bottom-0 right-0 w-8 h-8 border-b-2 border-r-2 border-purple-500/30 rounded-br-xl pointer-events-none" />

              {/* Success Toast Overlay inside Modal */}
              <AnimatePresence>
                {successStatus && (
                  <motion.div 
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="absolute inset-x-0 inset-y-0 bg-neutral-950/98 z-50 flex flex-col items-center justify-center text-center p-6 gap-4"
                  >
                    <div className="relative">
                      <div className="absolute inset-0 bg-purple-500/20 rounded-full blur-xl animate-pulse" />
                      <CheckCircle className="text-purple-500 w-20 h-20 animate-bounce relative z-10" />
                    </div>
                    <div>
                      <h3 className="text-purple-400 font-black uppercase text-lg tracking-[0.4em] mb-1">{successStatus}</h3>
                      <p className="text-neutral-455 font-mono text-[10px] uppercase tracking-widest max-w-md mx-auto">
                        Data packets synchronized // Virtual memory addresses mapped successfully
                      </p>
                    </div>
                    <div className="h-[2px] w-32 bg-neutral-900 rounded-full overflow-hidden mt-2">
                      <div className="h-full bg-purple-500 w-full animate-infinite-loading" />
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Header Interface */}
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 pb-4 border-b border-neutral-900 gap-4 relative z-10">
                <div className="flex items-center gap-3">
                  <div className="relative flex items-center justify-center w-8 h-8 rounded-lg bg-purple-950/30 border border-purple-500/20">
                    <Activity size={14} className="text-purple-400 animate-pulse" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="w-1.5 h-1.5 bg-purple-500 rounded-full animate-ping" />
                      <span className="text-xs uppercase tracking-[0.25em] text-purple-400 font-black">TACTICAL COG-UPLINK</span>
                    </div>
                    <p className="text-[9px] uppercase tracking-widest text-neutral-500 mt-0.5 animate-pulse">CONSOLE TERMINAL v2.5 // SECURITY: RESTRICTED</p>
                  </div>
                </div>
                
                <div className="flex items-center gap-3 w-full sm:w-auto justify-between sm:justify-end">
                  <button 
                    type="button"
                    onClick={() => {
                      setShowLinkedSearch(prev => !prev);
                      setActiveTab('linked');
                    }}
                    className={`p-1.5 rounded-lg border transition-all cursor-pointer flex items-center justify-center ${
                      showLinkedSearch 
                        ? 'bg-purple-950/40 border-purple-500 text-purple-400' 
                        : 'bg-neutral-900 border-neutral-800 hover:border-neutral-700 text-neutral-400 hover:text-white'
                    }`}
                    title="Search memory directory"
                  >
                    <Search size={14} />
                  </button>
                  {isFirebaseAdmin ? (
                    <div className="px-2.5 py-1 bg-emerald-950/50 border border-emerald-500/40 rounded-md text-[9px] uppercase tracking-wider text-emerald-300 flex items-center gap-1.5 font-bold">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                      FIREBASE ADMIN: PERMANENT
                    </div>
                  ) : (
                    <button
                      type="button"
                      disabled={isLinkingFirebaseAdmin}
                      onClick={async () => {
                        setIsLinkingFirebaseAdmin(true);
                        try {
                          const res = await googleSignIn();
                          if (res?.user && isFirebaseAdminUser(res.user)) {
                            sessionStorage.setItem('is_admin_mode', 'true');
                            setIsFirebaseAdmin(true);
                            await flushAllLocalCatalogAndConfigsToFirestore();
                            setSuccessStatus('FIREBASE ADMIN LINKED // CHANGES SAVED PERMANENTLY');
                            setTimeout(() => setSuccessStatus(null), 2000);
                          } else {
                            setSaveHistoryError('Please sign in with the authorized Admin Google account (adriangabionza1990@gmail.com).');
                          }
                        } catch (err) {
                          console.error('Firebase Admin Google sign-in error:', err);
                        } finally {
                          setIsLinkingFirebaseAdmin(false);
                        }
                      }}
                      className="px-2.5 py-1 bg-amber-950/70 hover:bg-amber-900/80 border border-amber-500/50 rounded-md text-[9px] uppercase tracking-wider text-amber-200 flex items-center gap-1.5 font-extrabold cursor-pointer transition-all disabled:opacity-50"
                      title="Sign in with Admin Google account to persist website edits permanently in Firebase"
                    >
                      <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-ping" />
                      {isLinkingFirebaseAdmin ? 'LINKING...' : 'LINK FIREBASE ADMIN'}
                    </button>
                  )}
                  <div className="px-2.5 py-1 bg-neutral-900 border border-neutral-800 rounded-md text-[9px] uppercase tracking-wider text-neutral-300 hidden sm:flex items-center gap-1.5 font-bold">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                    LINK: COMPATIBLE
                  </div>
                  <button 
                    onClick={() => setIsModalOpen(false)}
                    className="p-1.5 hover:bg-neutral-900 text-neutral-455 hover:text-white rounded-lg transition-colors cursor-pointer border border-transparent hover:border-neutral-800"
                    title="Close console uplink"
                  >
                    <X size={18} />
                  </button>
                </div>
              </div>

              {/* Tabs Switcher */}
              <div className="flex border-b border-neutral-900 mb-5 relative z-10 gap-x-1 sm:gap-x-2 justify-start w-full overflow-x-auto scrollbar-none">
                <button
                  type="button"
                  onClick={() => setActiveTab('uplink')}
                  className={`pb-2.5 px-2.5 font-mono text-[8.5px] sm:text-[9px] md:text-[10px] uppercase tracking-[0.05em] md:tracking-[0.12em] font-bold border-b-2 transition-all cursor-pointer whitespace-nowrap ${
                    activeTab === 'uplink'
                      ? 'border-purple-500 text-purple-400 font-extrabold'
                      : 'border-transparent text-neutral-500 hover:text-neutral-300'
                  }`}
                >
                  [01] UPLINK PROTOCOL
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('linked')}
                  className={`pb-2.5 px-2.5 font-mono text-[8.5px] sm:text-[9px] md:text-[10px] uppercase tracking-[0.05em] md:tracking-[0.12em] font-bold border-b-2 transition-all cursor-pointer relative whitespace-nowrap ${
                    activeTab === 'linked'
                      ? 'border-purple-500 text-purple-400 font-extrabold'
                      : 'border-transparent text-neutral-500 hover:text-neutral-300'
                  }`}
                >
                  [02] LINKED DIRECTORY
                  {getLinkedItems().length > 0 && (
                    <span className="ml-1 px-1 py-0.5 bg-purple-600 text-white font-black text-[7.5px] sm:text-[8.5px] rounded-full font-mono">
                      {getLinkedItems().length}
                    </span>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('history')}
                  className={`pb-2.5 px-2.5 font-mono text-[8.5px] sm:text-[9px] md:text-[10px] uppercase tracking-[0.05em] md:tracking-[0.12em] font-bold border-b-2 transition-all cursor-pointer relative whitespace-nowrap ${
                    activeTab === 'history'
                      ? 'border-purple-500 text-purple-400 font-extrabold'
                      : 'border-transparent text-neutral-500 hover:text-neutral-300'
                  }`}
                >
                  [03] USER HISTORY CORE
                  {(suggestions.length > 0 || appointments.length > 0 || shouts.length > 0) && (
                    <span className="ml-1 px-1.5 py-0.5 bg-purple-600 text-white font-black text-[7.5px] sm:text-[8.5px] rounded-full font-mono animate-pulse">
                      {suggestions.length + appointments.length + shouts.length}
                    </span>
                  )}
                </button>
              </div>

              {/* Memory Query Search Bar */}
              <AnimatePresence>
                {showLinkedSearch && (
                  <motion.div 
                    initial={{ opacity: 0, height: 0, marginBottom: 0 }}
                    animate={{ opacity: 1, height: 'auto', marginBottom: 16 }}
                    exit={{ opacity: 0, height: 0, marginBottom: 0 }}
                    className="relative z-10 overflow-hidden w-full"
                  >
                    <div className="flex items-center gap-2 bg-neutral-950/80 border border-neutral-900 rounded-lg px-2.5 py-1.5 font-mono">
                      <Search size={12} className="text-purple-400 shrink-0" />
                      <input
                        type="text"
                        value={linkedSearchQuery}
                        onChange={(e) => setLinkedSearchQuery(e.target.value)}
                        placeholder="ENTER MEMORY QUERY (NAME, TYPE, OR PROTOCOL)..."
                        className="w-full bg-transparent text-[10px] font-mono font-bold text-white uppercase outline-none placeholder:text-neutral-600"
                        autoFocus
                      />
                      {linkedSearchQuery && (
                        <button
                          type="button"
                          onClick={() => setLinkedSearchQuery('')}
                          className="text-neutral-505 hover:text-purple-400 font-mono text-[9px] uppercase tracking-wider hover:bg-neutral-900 px-1.5 py-0.5 rounded cursor-pointer transition-colors"
                        >
                          Clear
                        </button>
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {activeTab === 'uplink' && (
                /* Configuration Terminal Form (Single Column Original UI) */
                <form onSubmit={handleUpdateProtocol} className="space-y-4 relative z-10 w-full text-left">
                  
                  {/* PROGRAM ID */}
                  <div>
                    <label className="text-[9px] font-bold uppercase tracking-[0.2em] text-purple-400 mb-1.5 block">
                      [01] PROGRAM OR GAME ID
                    </label>
                    <input 
                      type="text" 
                      value={gameTitle}
                      onChange={(e) => setGameTitle(e.target.value)}
                      placeholder="e.g. UTORRENT"
                      className="w-full rounded-xl bg-neutral-900 hover:bg-neutral-850 border border-neutral-800 p-3 text-white font-mono text-xs focus:border-purple-500 focus:ring-1 focus:ring-purple-500/25 outline-none uppercase transition-all placeholder:text-neutral-700 font-semibold text-left"
                      required
                    />
                  </div>

                  {/* CATEGORY & PROTOCOL TYPE */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="text-[9px] font-bold uppercase tracking-[0.2em] text-purple-400 mb-1.5 block">
                        [02] TARGET MEMORY CATEGORY
                      </label>
                      <div className="relative">
                        <select
                          value={category}
                          onChange={(e) => setCategory(e.target.value)}
                          className="w-full rounded-xl bg-neutral-900 border border-neutral-800 p-3 pr-10 text-white font-mono text-xs focus:border-purple-500 outline-none transition-all appearance-none cursor-pointer hover:bg-neutral-850 text-left"
                        >
                          <option value="SOFTWARE" className="bg-neutral-950 text-white">SOFTWARE DIRECTORY [01]</option>
                          <option value="ANIME" className="bg-neutral-950 text-white">ANIME DIRECTORY [02]</option>
                          <option value="TUTORIALS" className="bg-neutral-950 text-white">TUTORIALS DIRECTORY [03]</option>
                          <option value="TOOLS" className="bg-neutral-950 text-white">TOOLS DIRECTORY [04]</option>
                          <option value="GAMES" className="bg-neutral-950 text-white">MUSIC DIRECTORY [05]</option>
                        </select>
                        <div className="pointer-events-none absolute inset-y-0 right-3.5 flex items-center text-purple-400">
                          <ChevronRight size={13} className="rotate-90 text-purple-450" />
                        </div>
                      </div>
                    </div>

                    <div>
                      <label className="text-[9px] font-bold uppercase tracking-[0.2em] text-purple-400 mb-1.5 block">
                        [03] PROTOCOL TYPE
                      </label>
                      <div className="flex bg-neutral-900 border border-neutral-800 rounded-xl p-1 gap-1 h-[42px] items-center">
                        {['G: DRIVE'].map((opt) => (
                          <button
                            key={opt}
                            type="button"
                            onClick={() => setLinkType(opt)}
                            className={`flex-1 text-center py-1.5 font-mono text-[9px] font-black uppercase tracking-widest rounded-lg transition-all select-none cursor-pointer ${
                              linkType === opt 
                                ? 'bg-purple-500/10 text-purple-400 border border-purple-500/20 font-bold' 
                                : 'text-neutral-500 hover:text-neutral-300'
                            }`}
                          >
                            {opt}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                  
                  {category === 'ANIME' && (
                    <div className="p-3.5 bg-purple-950/20 border border-purple-500/20 rounded-xl space-y-1.5 animate-fade-in text-left">
                      <label className="text-[9px] font-bold uppercase tracking-[0.2em] text-purple-400 block font-mono">
                        ⚙ ANIME DECRYPTION SEASON / CLASSIFICATION
                      </label>
                      <div className="relative">
                        <select
                          value={animeSeason}
                          onChange={(e) => setAnimeSeason(e.target.value)}
                          className="w-full rounded-xl bg-neutral-950 border border-neutral-800 p-3 pr-10 text-white font-mono text-xs focus:border-purple-500 outline-none transition-all appearance-none cursor-pointer hover:bg-neutral-900 font-semibold"
                        >
                          <option value="SEASON 1" className="bg-neutral-950 text-white font-bold uppercase">SEASON 1 (SHADOW RESURRECTION)</option>
                          <option value="SEASON 2" className="bg-neutral-950 text-purple-400 font-extrabold uppercase">SEASON 2 (NEON EMINENCE)</option>
                          <option value="THEATRIC MOVIE" className="bg-neutral-950 text-rose-400 font-bold uppercase">THEATRIC MOVIE (LOST CHRONICLES)</option>
                        </select>
                        <div className="pointer-events-none absolute inset-y-0 right-3.5 flex items-center text-purple-400">
                          <ChevronRight size={13} className="rotate-90 text-purple-450" />
                        </div>
                      </div>
                    </div>
                  )}

                  {/* DESCRIPTION */}
                  <div>
                    <label className="text-[9px] font-bold uppercase tracking-[0.2em] text-purple-400 mb-1.5 block">
                      [04] BINARY OR CONTEXT SHORT DESCRIPTION
                    </label>
                    <textarea 
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      placeholder="Provide details about installer and system dependencies..."
                      rows={2}
                      className="w-full rounded-xl bg-neutral-900 hover:bg-neutral-850 border border-neutral-800 p-3 text-white font-mono text-xs focus:border-purple-500 focus:ring-1 focus:ring-purple-500/25 outline-none transition-all resize-none placeholder:text-neutral-700 text-left"
                      required
                    />
                  </div>

                  {/* FILE LINK */}
                  <div className="space-y-3">
                    <label className="text-[9px] font-bold uppercase tracking-[0.2em] text-purple-400 block">
                      [05] FILE LINK (DRIVE FILE / DOWNLOAD)
                    </label>

                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                      {/* Select Drive Dropdown */}
                      <div className="relative sm:col-span-5">
                        <select
                          value={selectedDriveUrl}
                          onChange={(e) => {
                            const val = e.target.value;
                            setSelectedDriveUrl(val);
                            setGameFile(val);
                          }}
                          className="w-full rounded-xl bg-neutral-900 border border-neutral-800 p-3 pr-10 text-white font-mono text-xs focus:border-purple-500 outline-none transition-all appearance-none cursor-pointer hover:bg-neutral-850 font-semibold uppercase text-left text-neutral-300"
                        >
                          <option value="" className="text-neutral-500 bg-neutral-950">
                            MANUAL INPUT / CUSTOM URL
                          </option>
                          {driveAccounts.map((account, index) => (
                            <option key={index} value={account.url} className="text-white bg-neutral-950 uppercase font-semibold">
                              {account.name}
                            </option>
                          ))}
                        </select>
                        <div className="pointer-events-none absolute inset-y-0 right-3.5 flex items-center text-purple-400">
                          <ChevronRight size={13} className="rotate-90 text-purple-450" />
                        </div>
                      </div>

                      {/* Display and edit selected URL */}
                      <div className="relative flex items-center sm:col-span-7">
                        <LinkIcon size={13} className="text-neutral-500 absolute left-3.5" />
                        <input 
                          type="text" 
                          value={gameFile}
                          onChange={(e) => {
                            const val = e.target.value;
                            setGameFile(val);
                            // If it matches a drive account, sync dropdown
                            if (driveAccounts.some(acc => acc.url === val)) {
                              setSelectedDriveUrl(val);
                            } else {
                              setSelectedDriveUrl('');
                            }
                          }}
                          placeholder="Enter your file URL (manually or select preset above)"
                          className="w-full rounded-xl border bg-neutral-900 border-neutral-800 focus:border-purple-500 text-white font-mono text-xs outline-none transition-all font-semibold text-left pl-10 pr-3 py-3"
                          required
                        />
                      </div>
                    </div>
                    {renderGoogleDriveDiagnostic(gameFile, setGameFile)}
                  </div>

                  {/* Cancel / Sync Footer Controls */}
                  <div className="flex flex-col sm:flex-row items-center justify-between pt-6 border-t border-neutral-900 mt-6 gap-3.5 font-mono">
                    <div className="flex flex-col sm:flex-row items-center gap-2.5 w-full sm:w-auto">
                      <button 
                        type="button"
                        onClick={() => setIsAdminSuggestionsOpen(true)}
                        className="w-full sm:w-auto px-4 py-2.5 bg-purple-950/20 border border-purple-500/20 hover:border-purple-500/50 hover:bg-purple-950/40 text-purple-400 hover:text-purple-300 rounded-xl font-mono text-[10px] uppercase tracking-[0.15em] font-extrabold transition-all cursor-pointer flex items-center justify-center gap-1.5"
                      >
                        <Sparkles size={11} className="text-purple-400 animate-pulse" />
                        <span>SUGGESTIONS</span>
                        {suggestions.length > 0 && (
                          <span className="px-1.5 py-0.5 bg-purple-600 text-white text-[8px] font-black rounded font-mono leading-none">
                            {suggestions.length}
                          </span>
                        )}
                      </button>

                      <button 
                        type="button"
                        onClick={() => setIsAdminAppointmentsOpen(true)}
                        className="w-full sm:w-auto px-4 py-2.5 bg-purple-950/20 border border-purple-500/20 hover:border-purple-500/50 hover:bg-purple-950/40 text-purple-400 hover:text-purple-300 rounded-xl font-mono text-[10px] uppercase tracking-[0.15em] font-extrabold transition-all cursor-pointer flex items-center justify-center gap-1.5"
                      >
                        <Calendar size={11} className="text-purple-400 animate-pulse" />
                        <span>APPOINTMENTS</span>
                        {appointments.length > 0 && (
                          <span className="px-1.5 py-0.5 bg-purple-600 text-white text-[8px] font-black rounded font-mono leading-none">
                            {appointments.length}
                          </span>
                        )}
                      </button>

                      <button 
                        type="button"
                        onClick={() => setIsAdminKeysOpen(true)}
                        className="w-full sm:w-auto px-4 py-2.5 bg-purple-950/20 border border-purple-500/20 hover:border-purple-500/50 hover:bg-purple-950/40 text-purple-400 hover:text-purple-300 rounded-xl font-mono text-[10px] uppercase tracking-[0.15em] font-extrabold transition-all cursor-pointer flex items-center justify-center gap-1.5 active:scale-95 shadow-md"
                      >
                        <Key size={11} className="text-purple-400 animate-pulse" />
                        <span>GUEST KEYS</span>
                      </button>
                    </div>
                    
                    {isSendingUplink ? (
                      <div className="flex items-center gap-3 px-6 py-1.5 font-mono">
                        {/* Circular Progress Loader */}
                        <div className="relative flex items-center justify-center w-10 h-10">
                          {/* Outer rotating ring */}
                          <div className="absolute inset-0 rounded-full border border-dashed border-purple-500/20 animate-spin [animation-duration:10s]" />
                          
                          {/* Inner SVG Circular Progress */}
                          <svg className="w-8 h-8 transform -rotate-90" viewBox="0 0 80 80">
                            {/* Background Track */}
                            <circle
                              cx="40"
                              cy="40"
                              r="34"
                              className="stroke-neutral-900"
                              strokeWidth="5"
                              fill="transparent"
                            />
                            {/* Foreground Progress */}
                            <circle
                              cx="40"
                              cy="40"
                              r="34"
                              className="stroke-purple-500 transition-all duration-100 ease-out"
                              strokeWidth="5"
                              fill="transparent"
                              strokeDasharray="213.6"
                              strokeDashoffset={213.6 * (1 - sendingUplinkProgress / 100)}
                              strokeLinecap="round"
                            />
                          </svg>
                          
                          {/* Center text showing percentage */}
                          <div className="absolute flex flex-col items-center justify-center font-mono">
                            <span className="text-[7px] font-black text-purple-400 leading-none">
                              {sendingUplinkProgress}%
                            </span>
                          </div>
                        </div>
                        <span className="text-[8px] uppercase tracking-[0.15em] text-purple-400 font-bold animate-pulse">TRANSMITTING UPLINK...</span>
                      </div>
                    ) : (
                      <button 
                        type="submit"
                        className="w-full sm:w-auto relative group flex items-center justify-center gap-2 px-6 py-2.5 bg-purple-600 hover:bg-purple-750 text-white font-black uppercase tracking-[0.2em] text-[10px] rounded-xl transition-all cursor-pointer shadow-lg active:scale-95 text-center font-mono"
                      >
                        <Sparkles size={12} className="text-white group-hover:rotate-12 transition-transform" />
                        SYNC UPLINK PROTOCOL
                      </button>
                    )}
                  </div>

                </form>
              )}

              {activeTab === 'linked' && (
                /* Linked Directory List */
                <div className="space-y-4 relative z-10 flex flex-col h-[340px]">
                  <div className="flex-1 overflow-y-auto pr-1 space-y-3 select-none font-mono">
                    {getFilteredLinkedItems().length === 0 ? (
                      <div className="h-full flex flex-col items-center justify-center text-center p-6 border border-dashed border-neutral-800 bg-neutral-900/40 rounded-2xl font-mono">
                        {linkedSearchQuery ? (
                          <Search className="text-neutral-500 w-10 h-10 mb-2 animate-pulse" />
                        ) : (
                          <LinkIcon className="text-neutral-500 w-10 h-10 mb-2" />
                        )}
                        <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-neutral-500 font-mono">
                          {getLinkedItems().length === 0 ? 'No active links registered' : 'No memory query matches'}
                        </span>
                        <p className="text-[9px] uppercase tracking-wider text-neutral-400 mt-1 max-w-xs font-mono">
                          {getLinkedItems().length === 0 
                            ? 'Uplink a software directory program or tool to populate terminal memory.'
                            : `Memory diagnostics found zero records matching "${linkedSearchQuery}".`
                          }
                        </p>
                        {getLinkedItems().length > 0 && (
                          <button
                            type="button"
                            onClick={() => setLinkedSearchQuery('')}
                            className="mt-3 px-3 py-1 bg-purple-900/40 border border-purple-500/20 hover:border-purple-500/40 text-purple-300 text-[9px] uppercase tracking-widest font-bold rounded-lg transition-all cursor-pointer"
                          >
                            Reset Search
                          </button>
                        )}
                      </div>
                    ) : (
                      getFilteredLinkedItems().map((item) => (
                        <div 
                          key={`${item.type}-${item.id}`}
                          className="p-4 rounded-xl bg-neutral-900/40 border border-neutral-900 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 hover:border-neutral-800 transition-all group"
                        >
                          <div className="min-w-0 flex-1 w-full text-left">
                            <div className="flex items-center gap-2 mb-1 flex-wrap font-mono">
                              <span className={`text-[8px] font-bold font-mono px-1.5 py-0.5 rounded ${
                                item.type === 'SOFTWARE' 
                                  ? 'bg-amber-950/20 text-amber-400 border border-amber-900/30' 
                                  : item.type === 'ANIME'
                                  ? 'bg-rose-950/20 text-rose-450 border border-rose-900/30'
                                  : item.type === 'GAMES'
                                  ? 'bg-purple-950/20 text-purple-400 border border-purple-900/30'
                                  : item.type === 'TUTORIALS'
                                  ? 'bg-emerald-950/20 text-emerald-400 border border-emerald-900/30'
                                  : 'bg-purple-950/20 text-purple-400 border border-purple-900/30'
                              }`}>
                                {item.type === 'GAMES' ? 'MUSIC' : item.type}
                              </span>
                              <span className="text-[9px] font-bold uppercase tracking-wider text-neutral-500">
                                {item.protocol}
                              </span>
                              <h4 className="text-xs uppercase font-extrabold tracking-tight text-white truncate max-w-[160px]">
                                {item.name}
                              </h4>
                            </div>
                            <p className="text-[10px] text-neutral-400 truncate max-w-[340px] mb-1.5 font-mono">
                              {item.description}
                            </p>
                            
                            {editingItemId?.id === item.id && editingItemId?.type === item.type ? (
                              <div className="mt-2 p-3 bg-neutral-900 rounded-xl border border-neutral-800 flex flex-col gap-2.5 w-full text-left font-mono">
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                                  <div>
                                    <label className="text-[8px] font-bold text-neutral-400 uppercase tracking-wider block mb-0.5 font-mono">ITEM NAME / TITLE</label>
                                    <input
                                      type="text"
                                      value={editNameValue}
                                      onChange={(e) => setEditNameValue(e.target.value)}
                                      className="w-full bg-neutral-950 border border-neutral-800 rounded-lg px-2 py-1 text-[10px] uppercase font-bold text-white outline-none focus:border-purple-500"
                                      placeholder="Name / Title"
                                      autoFocus
                                    />
                                  </div>
                                  <div>
                                    <label className="text-[8px] font-bold text-neutral-400 uppercase tracking-wider block mb-0.5 font-mono">TARGET MEMORY CATEGORY</label>
                                    <select
                                      value={editCategoryValue}
                                      onChange={(e) => setEditCategoryValue(e.target.value)}
                                      className="w-full bg-neutral-950 border border-neutral-800 rounded-lg px-1.5 py-[5px] text-[10px] uppercase font-bold text-purple-400 outline-none focus:border-purple-500 font-mono cursor-pointer md:py-1"
                                    >
                                      <option value="SOFTWARE" className="bg-neutral-950 text-white">SOFTWARE DIRECTORY [01]</option>
                                      <option value="ANIME" className="bg-neutral-950 text-white">ANIME DIRECTORY [02]</option>
                                      <option value="TUTORIALS" className="bg-neutral-950 text-white">TUTORIALS DIRECTORY [03]</option>
                                      <option value="TOOL" className="bg-neutral-950 text-white">TOOLS DIRECTORY [04]</option>
                                      <option value="GAMES" className="bg-neutral-950 text-white">MUSIC DIRECTORY [05]</option>
                                    </select>
                                  </div>
                                  <div>
                                    <label className="text-[8px] font-bold text-neutral-400 uppercase tracking-wider block mb-0.5 font-mono">PROTOCOL TYPE</label>
                                    <input
                                      type="text"
                                      value="G: DRIVE"
                                      disabled
                                      className="w-full bg-neutral-950 border border-neutral-800 rounded-lg px-2 py-1 text-[10px] uppercase font-bold text-neutral-500 outline-none font-mono cursor-not-allowed opacity-75"
                                    />
                                  </div>
                                </div>
                                <div>
                                  <label className="text-[8px] font-bold text-neutral-400 uppercase tracking-wider block mb-0.5 font-mono">DESCRIPTION</label>
                                  <input
                                    type="text"
                                    value={editDescValue}
                                    onChange={(e) => setEditDescValue(e.target.value)}
                                    className="w-full bg-neutral-950 border border-neutral-800 rounded-lg px-2 py-1 text-[10.5px] text-neutral-300 outline-none focus:border-purple-500 font-mono"
                                    placeholder="Enter short description..."
                                  />
                                </div>
                                {editCategoryValue === 'ANIME' && (
                                  <div className="p-2 border border-purple-900/35 bg-purple-950/10 rounded-lg">
                                    <label className="text-[8px] font-bold text-neutral-400 uppercase tracking-wider block mb-0.5 font-mono">ANIME SEASON CLASSIFICATION</label>
                                    <select
                                      value={editAnimeSeason}
                                      onChange={(e) => setEditAnimeSeason(e.target.value)}
                                      className="w-full bg-neutral-950 border border-neutral-800 rounded-lg px-2 py-1 text-[10px] uppercase font-bold text-purple-400 outline-none focus:border-purple-500 font-mono cursor-pointer"
                                    >
                                      <option value="SEASON 1" className="bg-neutral-950 text-white">SEASON 1 (SHADOW RESURRECTION)</option>
                                      <option value="SEASON 2" className="bg-neutral-950 text-purple-400 font-extrabold">SEASON 2 (NEON EMINENCE)</option>
                                      <option value="THEATRIC MOVIE" className="bg-neutral-950 text-rose-450 font-bold">THEATRIC MOVIE (LOST CHRONICLES)</option>
                                    </select>
                                  </div>
                                )}
                                <div>
                                  <label className="text-[8px] font-bold text-neutral-400 uppercase tracking-wider block mb-0.5 font-mono">FILE DESTINATION URL</label>
                                  <input
                                    type="text"
                                    value={editLinkValue}
                                    onChange={(e) => setEditLinkValue(e.target.value)}
                                    className="w-full bg-neutral-950 border border-neutral-800 rounded-lg px-2.5 py-1 text-[10.5px] font-mono text-white outline-none focus:border-purple-500"
                                    placeholder="Enter URL link manually..."
                                  />
                                </div>
                                <div className="flex items-center justify-end gap-1.5 pt-2 border-t border-neutral-800 font-mono">
                                  <button
                                    type="button"
                                    onClick={() => handleSaveLink(item.id, item.type)}
                                    className="px-2.5 py-1 bg-purple-600 hover:bg-purple-750 text-white text-[9px] uppercase tracking-wider font-extrabold rounded-md flex items-center gap-1 cursor-pointer transition-colors"
                                  >
                                    <Check size={10} /> Save Changes
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setEditingItemId(null)}
                                    className="px-2.5 py-1 bg-neutral-900 hover:bg-neutral-850 text-neutral-300 text-[9px] uppercase tracking-wider font-extrabold rounded-md flex items-center gap-1 cursor-pointer transition-colors border border-neutral-800"
                                  >
                                    <X size={10} /> Cancel
                                  </button>
                                </div>
                              </div>
                            ) : (
                              <button 
                                type="button"
                                onClick={(e) => handleItemLinkClick(e, item.link, item.name)}
                                className="text-[9px] text-left text-purple-400 hover:text-purple-350 hover:underline cursor-pointer break-all block font-medium font-mono bg-transparent border-none p-0 outline-none text-left"
                              >
                                {item.link}
                              </button>
                            )}
                          </div>
                          
                          <div className="flex items-center gap-2 shrink-0 self-end sm:self-center w-full sm:w-auto justify-end">
                            {!(editingItemId?.id === item.id && editingItemId?.type === item.type) ? (
                              <>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingItemId({ id: item.id, type: item.type });
                                    setEditNameValue(item.name || '');
                                    setEditDescValue(item.description || '');
                                    setEditProtocolValue('G: DRIVE');
                                    setEditCategoryValue(item.type);
                                    setEditLinkValue(item.link || '');
                                    setEditAnimeSeason(item.season || 'SEASON 1');
                                  }}
                                  className="px-3 py-1.5 bg-neutral-900 border border-neutral-850 hover:bg-neutral-800 text-neutral-300 hover:text-white font-mono text-[9px] uppercase tracking-wider font-bold transition-all rounded-lg cursor-pointer flex items-center gap-1"
                                  title="Edit item attributes"
                                >
                                  <Pencil size={10} /> Edit
                                </button>
                                <button
                                  type="button"
                                  onClick={(e) => handleItemLinkClick(e, item.link, item.name)}
                                  className="px-3 py-1.5 bg-neutral-900 border border-neutral-850 hover:bg-neutral-800 text-neutral-300 hover:text-white font-mono text-[9px] uppercase tracking-wider font-bold transition-all rounded-lg cursor-pointer flex items-center gap-1"
                                  title="Go to file destination"
                                >
                                  Open <ExternalLink size={10} />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleUnlink(item.id, item.type as any)}
                                  className="p-1.5 hover:bg-red-955/40 hover:text-red-400 text-neutral-500 border border-transparent hover:border-red-900/30 rounded-lg transition-all cursor-pointer"
                                  title="Sever uplink"
                                >
                                  <Trash2 size={13} />
                                </button>
                              </>
                            ) : null}
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                  
                  {/* Cancel Controls */}
                  <div className="flex flex-col sm:flex-row items-center justify-between pt-4 border-t border-neutral-900 mt-2 shrink-0 gap-3 w-full font-mono">
                    <div className="flex flex-col sm:flex-row items-center gap-2.5 w-full sm:w-auto">
                      <button 
                        type="button"
                        onClick={() => setIsAdminSuggestionsOpen(true)}
                        className="w-full sm:w-auto px-4 py-2 bg-purple-950/20 border border-purple-500/20 hover:border-purple-500/50 hover:bg-purple-950/40 text-purple-400 hover:text-purple-300 rounded-xl font-mono text-[9px] uppercase tracking-[0.15em] font-extrabold transition-all cursor-pointer flex items-center justify-center gap-1.5"
                      >
                        <Sparkles size={11} className="text-purple-400 animate-pulse" />
                        <span>SUGGESTIONS</span>
                        {suggestions.length > 0 && (
                          <span className="px-1.5 py-0.5 bg-purple-600 text-white text-[8px] font-black rounded font-mono leading-none">
                            {suggestions.length}
                          </span>
                        )}
                      </button>

                      <button 
                        type="button"
                        onClick={() => setIsAdminAppointmentsOpen(true)}
                        className="w-full sm:w-auto px-4 py-2 bg-purple-950/20 border border-purple-500/20 hover:border-purple-500/50 hover:bg-purple-950/40 text-purple-400 hover:text-purple-300 rounded-xl font-mono text-[9px] uppercase tracking-[0.15em] font-extrabold transition-all cursor-pointer flex items-center justify-center gap-1.5"
                      >
                        <Calendar size={11} className="text-purple-400 animate-pulse" />
                        <span>APPOINTMENTS</span>
                        {appointments.length > 0 && (
                          <span className="px-1.5 py-0.5 bg-purple-600 text-white text-[8px] font-black rounded font-mono leading-none">
                            {appointments.length}
                          </span>
                        )}
                      </button>
                    </div>
                    
                    <span className="text-[8px] uppercase tracking-[0.15em] text-neutral-500">
                      SECURE TERMINAL DIRECTORY INDEX
                    </span>
                  </div>
                </div>
              )}

              {activeTab === 'history' && (
                /* User History Database Synchronization and Persistence Terminal */
                <div className="space-y-4 relative z-10 flex flex-col h-[340px] text-left">
                  {(() => {
                    // Extract unique list of users from activity logs
                    const uniqUsers: string[] = [];
                    activityLogs.forEach((log: any) => {
                      let u = log.user;
                      if (!u && log.text) {
                        // try legacy parse: e.g. [User 01] prefix
                        const match = /\[(?:User|USER)\s*(\d+)\]/i.exec(log.text);
                        if (match) {
                          u = 'User ' + match[1];
                        }
                      }
                      if (u) {
                        // normalize user tag
                        const numPart = u.replace(/\D/g, '');
                        const formattedUser = 'User ' + numPart.padStart(2, '0');
                        if (!uniqUsers.includes(formattedUser)) {
                          uniqUsers.push(formattedUser);
                        }
                      }
                    });

                    // Sort: current user visited goes to the top, then sort others numerically
                    let currentUser = localStorage.getItem('shadow_user_number');
                    if (currentUser) {
                      const numPart = currentUser.replace(/\D/g, '');
                      currentUser = 'User ' + numPart.padStart(2, '0');
                    }

                    uniqUsers.sort((a, b) => {
                      if (a === currentUser) return -1;
                      if (b === currentUser) return 1;
                      return a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' });
                    });

                    // Now, filter logs for selected user
                    const filteredLogs = selectedUserLog ? activityLogs.filter((log: any) => {
                      let logUser = log.user;
                      if (!logUser && log.text) {
                        const match = /\[(?:User|USER)\s*(\d+)\]/i.exec(log.text);
                        if (match) {
                          logUser = 'User ' + match[1];
                        }
                      }
                      if (!logUser) return false;
                      const numPart = logUser.replace(/\D/g, '');
                      const formattedUser = 'User ' + numPart.padStart(2, '0');
                      return formattedUser === selectedUserLog;
                    }) : [];

                    return (
                      <div className="flex-1 overflow-y-auto pr-1 space-y-4 select-none font-mono">
                        {!selectedUserLog ? (
                          /* 1. SELECT USER VIEW IN LIST FORMAT WITH INDIVIDUAL DELETE BUTTONS */
                          <div className="space-y-3">
                            <div className="flex items-center justify-between px-1 gap-2">
                              <span className="text-[8.5px] uppercase tracking-wider text-purple-400 font-extrabold">
                                [SELECT VIRTUAL SESSION USER TO STREAM LOGS]
                              </span>
                            </div>

                            {uniqUsers.length === 0 ? (
                              <div className="p-12 rounded-xl border border-dashed border-neutral-800 text-center text-neutral-500 text-[8px] uppercase tracking-wider">
                                NO INTERACTION SIGNALS REGISTERED IN CURRENT GUEST MEMORY BUFFER
                                <span className="block mt-1.5 text-[7px] text-neutral-600 font-medium">Interaction database starts populating immediately once the user types in the welcome chatbot.</span>
                              </div>
                            ) : (
                              <div className="space-y-2 max-h-[220px] overflow-y-auto pr-1">
                                {uniqUsers.map((usr) => {
                                  const userRelatedLogs = activityLogs.filter((log: any) => {
                                    let logUser = log.user;
                                    if (!logUser && log.text) {
                                      const match = /\[(?:User|USER)\s*(\d+)\]/i.exec(log.text);
                                      if (match) logUser = 'User ' + match[1];
                                    }
                                    if (!logUser) return false;
                                    const numPart = logUser.replace(/\D/g, '');
                                    const formattedUser = 'User ' + numPart.padStart(2, '0');
                                    return formattedUser === usr;
                                  });
                                  const userLogsCount = userRelatedLogs.length;

                                  // Extract date from log or fallback to current local date
                                  let userDateStr = "June 19, 2026";
                                  if (userRelatedLogs.length > 0) {
                                    const newest = userRelatedLogs[0];
                                    if (newest.id && newest.id.startsWith('log_')) {
                                      const parts = newest.id.split('_');
                                      if (parts[1]) {
                                        const ts = parseInt(parts[1], 10);
                                        if (!isNaN(ts)) {
                                          userDateStr = new Date(ts).toLocaleDateString('en-US', {
                                            month: 'long',
                                            day: 'numeric',
                                            year: 'numeric'
                                          });
                                        }
                                      }
                                    } else {
                                      userDateStr = new Date().toLocaleDateString('en-US', {
                                        month: 'long',
                                        day: 'numeric',
                                        year: 'numeric'
                                      });
                                    }
                                  }

                                  const isCurrent = usr === currentUser;

                                  return (
                                    <div
                                      key={usr}
                                      className={`flex items-center justify-between p-3 rounded-xl border transition-all ${
                                        isCurrent 
                                          ? 'bg-purple-950/25 border-purple-500/40 hover:bg-purple-950/35' 
                                          : 'bg-neutral-900/60 border-neutral-800/80 hover:bg-neutral-900/80 hover:border-neutral-700/60'
                                      }`}
                                    >
                                      <button
                                        type="button"
                                        onClick={() => setSelectedUserLog(usr)}
                                        className="flex-1 text-left flex items-center gap-3 cursor-pointer group"
                                      >
                                        <div className="flex flex-col">
                                          <div className="flex items-center gap-2">
                                            <span className="text-[10px] font-black text-white group-hover:text-purple-300 transition-colors uppercase tracking-[0.1em]">
                                              {usr}
                                            </span>
                                            {isCurrent && (
                                              <span className="px-1.5 py-[1px] rounded bg-emerald-950/50 border border-emerald-500/30 text-[6.5px] text-emerald-400 tracking-wider font-extrabold uppercase">
                                                Current Session
                                              </span>
                                            )}
                                          </div>
                                          <span className="text-[7.5px] text-purple-400 font-medium uppercase tracking-wider mt-0.5">
                                            {userLogsCount} signals registered • {userDateStr}
                                          </span>
                                        </div>
                                      </button>

                                      <button
                                        type="button"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          setViewingChatUser(usr);
                                        }}
                                        className="mr-1.5 p-2 text-fuchsia-400 hover:text-fuchsia-300 hover:bg-fuchsia-950/20 border border-transparent hover:border-fuchsia-900/30 rounded-lg transition-all cursor-pointer"
                                        title={`View chatbot conversation for ${usr}`}
                                      >
                                        <MessageSquare size={12} />
                                      </button>

                                      <button
                                        type="button"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          if (window.confirm(`Are you sure you want to permanently delete all history for ${usr}?`)) {
                                            handleDeleteSpecificUser(usr);
                                          }
                                        }}
                                        className="p-2 text-neutral-500 hover:text-red-400 hover:bg-red-950/20 border border-transparent hover:border-red-900/30 rounded-lg transition-all cursor-pointer"
                                        title={`Delete history for ${usr}`}
                                      >
                                        <Trash2 size={12} />
                                      </button>
                                    </div>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        ) : (
                          /* 2. SELECTED USER LOG TIMELINE VIEW */
                          <div className="space-y-2.5">
                            <div className="flex items-center justify-between px-1">
                              <span className="text-[8px] uppercase tracking-wider text-purple-400 font-extrabold flex items-center gap-1.5">
                                <span>[TIMELINE STREAM ({selectedUserLog})]</span>
                                <span className="px-1.5 py-0.5 rounded bg-neutral-900 border border-neutral-800 text-[7px] text-neutral-400 font-bold uppercase tracking-widest font-mono">
                                  {(() => {
                                    let dStr = "June 19, 2026";
                                    if (filteredLogs && filteredLogs.length > 0) {
                                      const newest = filteredLogs[0];
                                      if (newest.id && newest.id.startsWith('log_')) {
                                        const pts = newest.id.split('_');
                                        if (pts[1]) {
                                          const ts = parseInt(pts[1], 10);
                                          if (!isNaN(ts)) {
                                            dStr = new Date(ts).toLocaleDateString('en-US', {
                                              month: 'long',
                                              day: 'numeric',
                                              year: 'numeric'
                                            });
                                          }
                                        }
                                      }
                                    }
                                    return dStr;
                                  })()}
                                </span>
                                <span className="px-1.5 py-0.5 rounded bg-neutral-900 border border-neutral-800 text-[7px] text-purple-300 tracking-widest font-bold font-mono">
                                  {filteredLogs.length} SIGNALS
                                </span>
                              </span>
                              <div className="flex items-center gap-3">
                                <button
                                  type="button"
                                  onClick={() => setViewingChatUser(selectedUserLog)}
                                  className="text-[8px] uppercase tracking-widest text-fuchsia-400 hover:text-fuchsia-300 transition-colors font-extrabold flex items-center gap-1.5 cursor-pointer bg-fuchsia-950/20 hover:bg-fuchsia-950/40 border border-fuchsia-900/30 hover:border-fuchsia-500/40 px-2.5 py-1 rounded"
                                >
                                  <MessageSquare size={10} />
                                  <span>Chat Transcript</span>
                                </button>
                                <span className="text-neutral-700">|</span>
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (window.confirm(`Are you sure you want to permanently delete all history for ${selectedUserLog}?`)) {
                                      handleDeleteSpecificUser(selectedUserLog!);
                                    }
                                  }}
                                  className="text-[8px] uppercase tracking-widest text-red-400 hover:text-red-300 transition-colors font-extrabold flex items-center gap-1 cursor-pointer"
                                  title={`Deletes all trace logs under ${selectedUserLog}`}
                                >
                                  <Trash2 size={10} />
                                  <span>Clear This User</span>
                                </button>
                                <span className="text-neutral-700">|</span>
                                <button
                                  type="button"
                                  onClick={() => setSelectedUserLog(null)}
                                  className="text-[8px] uppercase tracking-widest text-purple-400 hover:text-purple-300 transition-colors font-extrabold flex items-center gap-1 cursor-pointer"
                                >
                                  <span>← Back</span>
                                </button>
                              </div>
                            </div>

                            <div className="space-y-1 max-h-[220px] overflow-y-auto border border-neutral-900/80 bg-black/50 p-2.5 rounded-xl font-mono animate-fade-in">
                              {filteredLogs.length === 0 ? (
                                <div className="p-8 text-center text-neutral-600 text-[8px] uppercase tracking-wider">
                                  No records found under this user session buffer
                                </div>
                              ) : (
                                filteredLogs.map((log: any) => {
                                  let badgeColor = "text-blue-400 bg-blue-950/40 border-blue-900/40";
                                  if (log.type === "chat") badgeColor = "text-purple-400 bg-purple-950/40 border-purple-900/40";
                                  if (log.type === "action") badgeColor = "text-emerald-400 bg-emerald-950/40 border-emerald-900/40";
                                  if (log.type === "navigation") badgeColor = "text-blue-400 bg-blue-950/40 border-blue-900/40";
                                  if (log.type === "modal") badgeColor = "text-amber-400 bg-amber-950/40 border-amber-900/40";
                                  
                                  // Clean up matching user prefix from user display text to stay super clean
                                  const tidyText = log.text.replace(/^\[User \d+\]\s*/i, "");

                                  return (
                                    <div key={log.id} className="flex items-start gap-1.5 py-1 px-1.5 rounded hover:bg-neutral-900/30 text-[8.5px] border border-transparent hover:border-neutral-800/20 transition-colors">
                                      <span className="text-neutral-500 shrink-0 font-bold">{log.date}</span>
                                      <span className={`px-1.5 py-[1px] rounded border text-[7.5px] font-black uppercase tracking-wider shrink-0 mr-1 ${badgeColor}`}>
                                        {log.type}
                                      </span>
                                      <span className="text-neutral-250 leading-relaxed font-sans font-medium text-left break-all select-text">
                                        {tidyText}
                                      </span>
                                    </div>
                                  );
                                })
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })()}

                  {/* Cancel Controls */}
                  <div className="flex flex-col sm:flex-row items-center justify-between pt-4 border-t border-neutral-900 mt-2 shrink-0 gap-3 w-full font-mono">
                    <div className="flex flex-col sm:flex-row items-center gap-2.5 w-full sm:w-auto">
                      <button 
                        type="button"
                        onClick={() => setIsAdminSuggestionsOpen(true)}
                        className="w-full sm:w-auto px-4 py-2 bg-purple-950/20 border border-purple-500/20 hover:border-purple-500/50 hover:bg-purple-950/40 text-purple-400 hover:text-purple-300 rounded-xl font-mono text-[9px] uppercase tracking-[0.15em] font-extrabold transition-all cursor-pointer flex items-center justify-center gap-1.5"
                      >
                        <Sparkles size={11} className="text-purple-400 animate-pulse" />
                        <span>SUGGESTIONS</span>
                        {suggestions.length > 0 && (
                          <span className="px-1.5 py-0.5 bg-purple-600 text-white text-[8px] font-black rounded font-mono leading-none">
                            {suggestions.length}
                          </span>
                        )}
                      </button>

                      <button 
                        type="button"
                        onClick={() => setIsAdminAppointmentsOpen(true)}
                        className="w-full sm:w-auto px-4 py-2 bg-purple-950/20 border border-purple-500/20 hover:border-purple-500/50 hover:bg-purple-950/40 text-purple-400 hover:text-purple-300 rounded-xl font-mono text-[9px] uppercase tracking-[0.15em] font-extrabold transition-all cursor-pointer flex items-center justify-center gap-1.5"
                      >
                        <Calendar size={11} className="text-purple-400 animate-pulse" />
                        <span>APPOINTMENTS</span>
                        {appointments.length > 0 && (
                          <span className="px-1.5 py-0.5 bg-purple-600 text-white text-[8px] font-black rounded font-mono leading-none">
                            {appointments.length}
                          </span>
                        )}
                      </button>
                    </div>
                    
                    <span className="text-[8px] uppercase tracking-[0.15em] text-neutral-500">
                      SECURE TERMINAL DIRECTORY INDEX
                    </span>
                  </div>
                </div>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Minimized Suggestions Console Pill */}
      {isSuggestionMinimized && !isSuggestionModalOpen && (
        <div className="fixed bottom-5 left-5 z-50 flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#050e24]/95 border border-cyan-400/50 shadow-[0_0_24px_rgba(34,211,238,0.28)] text-white font-mono text-xs backdrop-blur-md">
          <button
            type="button"
            onClick={() => {
              setIsSuggestionMinimized(false);
              setIsSuggestionModalOpen(true);
            }}
            className="flex items-center gap-2 hover:text-cyan-300 transition-colors cursor-pointer"
          >
            <Sparkles size={14} className="text-cyan-400" />
            <span className="font-bold tracking-wider uppercase text-[11px]">Tactical Suggestions Console</span>
          </button>
          <button
            type="button"
            onClick={() => setIsSuggestionMinimized(false)}
            aria-label="Close minimized suggestions console"
            className="p-0.5 text-slate-400 hover:text-white cursor-pointer"
          >
            <X size={13} />
          </button>
        </div>
      )}

      {/* Suggestions Database Console Modal (100% Tactical_Suggestions_Console__Moonlit_Library_09b046b1.png) */}
      <AnimatePresence>
        {isSuggestionModalOpen && (
          <div
            id="suggestion-database-modal"
            onClick={(e) => {
              if (e.target === e.currentTarget && !isSendingSuggestion) {
                setIsSuggestionModalOpen(false);
                setIsSuggestionMinimized(false);
              }
            }}
            className="fixed inset-0 bg-[#020512]/80 backdrop-blur-md z-50 flex items-center justify-center p-3 sm:p-6 overflow-y-auto w-full"
          >
            <div className="flex flex-col items-center w-full max-w-[740px] gap-3 my-auto">
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 24 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 24 }}
              transition={{ type: "spring", damping: 25, stiffness: 220 }}
              role="dialog"
              aria-modal="true"
              aria-label="Tactical Suggestions Console"
              className="relative w-full max-w-[740px] aspect-[1535/1024] rounded-[24px] shadow-[0_0_50px_rgba(34,211,238,0.28),0_0_30px_rgba(168,85,247,0.25)] overflow-hidden text-white font-mono select-none"
            >
              {/* 100% Exact Image 2: Tactical Suggestions Console Moonlit Library */}
              <img
                src="/assets/aistudio/Tactical_Suggestions_Console__Moonlit_Library_09b046b1.png"
                alt="Tactical Suggestions Console"
                draggable={false}
                className="w-full h-full object-fill block select-none pointer-events-none"
              />

              {/* Minimize Button (-) Hotspot */}
              <button
                type="button"
                onClick={() => {
                  if (isSendingSuggestion) return;
                  setIsSuggestionMinimized(true);
                  setIsSuggestionModalOpen(false);
                }}
                disabled={isSendingSuggestion}
                aria-label="Minimize console"
                title={isSendingSuggestion ? "Transmission active" : "Minimize console"}
                style={{ left: '82.00%', top: '8.40%', width: '5.30%', height: '8.00%' }}
                className={`absolute z-30 rounded-xl transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 ${
                  isSendingSuggestion
                    ? 'opacity-30 cursor-not-allowed'
                    : 'bg-transparent hover:bg-cyan-400/15 cursor-pointer'
                }`}
              />

              {/* Close Button (X) Hotspot */}
              <button
                type="button"
                onClick={() => {
                  if (isSendingSuggestion) return;
                  setIsSuggestionModalOpen(false);
                  setIsSuggestionMinimized(false);
                }}
                disabled={isSendingSuggestion}
                aria-label="Close console"
                title={isSendingSuggestion ? "Transmission active" : "Close console"}
                style={{ left: '88.60%', top: '8.40%', width: '5.50%', height: '8.00%' }}
                className={`absolute z-30 rounded-xl transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 ${
                  isSendingSuggestion
                    ? 'opacity-30 cursor-not-allowed'
                    : 'bg-transparent hover:bg-cyan-400/15 cursor-pointer'
                }`}
              />

              {/* Interactive Form Controls Mapped Over Exact Artwork Regions */}
              {!isCommentingBanned && (
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    if (isSendingSuggestion) return;

                    const text = newSuggestionText.trim();
                    if (!text) {
                      setSuggestionSuccessMessage(null);
                      setSuggestionValidationError('Please enter your suggestion before sending.');
                      suggestionTextareaRef.current?.focus();
                      return;
                    }

                    const MAX_ATTACHMENT_BYTES = 3 * 1024 * 1024;
                    const ALLOWED_EXTS = new Set(['png', 'jpg', 'jpeg', 'webp', 'gif', 'pdf', 'txt']);
                    const ALLOWED_MIMES = new Set(['image/png', 'image/jpeg', 'image/webp', 'image/gif', 'application/pdf', 'text/plain']);

                    if (suggestionAttachment) {
                      const ext = suggestionAttachment.name.split('.').pop()?.toLowerCase() || '';
                      const isAllowedType = ALLOWED_EXTS.has(ext) && (!suggestionAttachment.type || ALLOWED_MIMES.has(suggestionAttachment.type));
                      if (!isAllowedType) {
                        setSuggestionSuccessMessage(null);
                        setSuggestionValidationError('Invalid file type. Allowed files: PNG, JPG, WEBP, GIF, PDF, TXT.');
                        return;
                      }
                      if (suggestionAttachment.size > MAX_ATTACHMENT_BYTES) {
                        setSuggestionSuccessMessage(null);
                        setSuggestionValidationError('File is too large. Maximum size is 3 MB.');
                        return;
                      }
                    }

                    setSuggestionValidationError(null);
                    setSuggestionSuccessMessage(null);
                    setIsSendingSuggestion(true);

                    try {
                      const formData = new FormData();
                      formData.append('suggestion', text);
                      if (suggestionAttachment?.file) {
                        formData.append('attachment', suggestionAttachment.file);
                      }

                      const response = await fetch('https://shadowsuggestion.adriangabionza1990.workers.dev', {
                        method: 'POST',
                        body: formData,
                      });

                      if (!response.ok) {
                        const rawResponseText = await response.text().catch((readErr) =>
                          `[Failed to read response body: ${readErr instanceof Error ? readErr.message : String(readErr)}]`
                        );
                        setSuggestionValidationError('Sorry, something went wrong. Please try again.');
                        setSuggestionDebugError({
                          status: response.status,
                          statusText: response.statusText || undefined,
                          responseText: rawResponseText || '(empty response body)',
                          timestamp: new Date().toLocaleTimeString(),
                        });
                        return;
                      }

                      const newSugg = {
                        id: 's_' + Date.now(),
                        text,
                        date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }).toUpperCase(),
                        category: newSuggestionCategory,
                        status: newSuggestionStatus,
                        ...(suggestionAttachment
                          ? {
                              attachment: {
                                name: suggestionAttachment.name,
                                size: suggestionAttachment.size,
                                type: suggestionAttachment.type,
                                ...(suggestionAttachment.dataUrl ? { dataUrl: suggestionAttachment.dataUrl } : {}),
                              },
                            }
                          : {}),
                      };

                      setSuggestions((prev) => {
                        const updated = [newSugg, ...prev];
                        try {
                          localStorage.setItem('shadow_suggestions', JSON.stringify(updated));
                        } catch {
                          // Ignore storage quota overflow for large attachments
                        }
                        if ((window as any).logUserMovement) {
                          (window as any).logUserMovement('action', `Created Suggestion [${newSugg.category}]: "${newSugg.text}"`);
                        }
                        return updated;
                      });

                      setNewSuggestionText('');
                      setSuggestionAttachment(null);
                      if (suggestionFileInputRef.current) suggestionFileInputRef.current.value = '';
                      setNewSuggestionCategory('SYSTEM');
                      setNewSuggestionStatus('NEW');
                      setSuggestionValidationError(null);
                      setSuggestionDebugError(null);
                      setSuggestionSuccessMessage('Thanks for your suggestion!');
                    } catch (err) {
                      const errMessage = err instanceof Error ? `${err.name}: ${err.message}` : String(err);
                      setSuggestionValidationError('Sorry, something went wrong. Please try again.');
                      setSuggestionDebugError({
                        errorMessage: errMessage || 'Unknown request error',
                        timestamp: new Date().toLocaleTimeString(),
                      });
                    } finally {
                      setIsSendingSuggestion(false);
                    }
                  }}
                  className="contents"
                >
                  {/* Hidden File Input for Paperclip Attach Button */}
                  <input
                    ref={suggestionFileInputRef}
                    type="file"
                    accept=".png,.jpg,.jpeg,.webp,.gif,.pdf,.txt,image/png,image/jpeg,image/webp,image/gif,application/pdf,text/plain"
                    disabled={isSendingSuggestion}
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;

                      setSuggestionSuccessMessage(null);
                      const MAX_ATTACHMENT_BYTES = 3 * 1024 * 1024;
                      const ALLOWED_EXTS = new Set(['png', 'jpg', 'jpeg', 'webp', 'gif', 'pdf', 'txt']);
                      const ALLOWED_MIMES = new Set(['image/png', 'image/jpeg', 'image/webp', 'image/gif', 'application/pdf', 'text/plain']);
                      const ext = file.name.split('.').pop()?.toLowerCase() || '';
                      const isAllowedType = ALLOWED_EXTS.has(ext) && (!file.type || ALLOWED_MIMES.has(file.type));

                      if (!isAllowedType) {
                        setSuggestionValidationError('Invalid file type. Allowed files: PNG, JPG, WEBP, GIF, PDF, TXT.');
                        e.target.value = '';
                        return;
                      }

                      if (file.size > MAX_ATTACHMENT_BYTES) {
                        setSuggestionValidationError('File is too large. Maximum size is 3 MB.');
                        e.target.value = '';
                        return;
                      }

                      setSuggestionValidationError(null);
                      if (file.size <= 64 * 1024) {
                        const reader = new FileReader();
                        reader.onload = () => {
                          setSuggestionAttachment({
                            file,
                            name: file.name,
                            size: file.size,
                            type: file.type || 'application/octet-stream',
                            dataUrl: typeof reader.result === 'string' ? reader.result : undefined,
                          });
                        };
                        reader.readAsDataURL(file);
                      } else {
                        setSuggestionAttachment({
                          file,
                          name: file.name,
                          size: file.size,
                          type: file.type || 'application/octet-stream',
                        });
                      }
                    }}
                  />

                  {/* Status, Errors & Selected File Chip Stack (above bottom bar) */}
                  {(suggestionAttachment || suggestionValidationError || suggestionSuccessMessage) && (
                    <div
                      style={{ left: '5.50%', right: '5.50%', bottom: '19.50%' }}
                      className="absolute z-30 flex flex-col items-start gap-2 pointer-events-none"
                    >
                      {suggestionValidationError && (
                        <motion.div
                          initial={{ opacity: 0, y: 6 }}
                          animate={{ opacity: 1, y: 0 }}
                          role="alert"
                          className="w-full p-2.5 bg-[#1b0714]/95 border border-red-500/55 text-red-200 text-xs font-sans rounded-xl flex items-start justify-between gap-2 shadow-[0_0_20px_rgba(239,68,68,0.28)] pointer-events-auto"
                        >
                          <div className="flex items-start gap-2">
                            <AlertTriangle size={14} className="text-red-400 shrink-0 mt-0.5" />
                            <span className="leading-snug font-semibold whitespace-pre-line">{suggestionValidationError}</span>
                          </div>
                          <button
                            type="button"
                            onClick={() => setSuggestionValidationError(null)}
                            aria-label="Dismiss error message"
                            className="text-red-300 hover:text-white shrink-0 cursor-pointer"
                          >
                            <X size={13} />
                          </button>
                        </motion.div>
                      )}

                      {suggestionSuccessMessage && (
                        <motion.div
                          initial={{ opacity: 0, y: 6 }}
                          animate={{ opacity: 1, y: 0 }}
                          role="status"
                          className="w-full p-2.5 bg-[#041d2e]/95 border border-cyan-400/60 text-cyan-100 text-xs font-sans rounded-xl flex items-center justify-between gap-2 shadow-[0_0_20px_rgba(34,211,238,0.28)] pointer-events-auto"
                        >
                          <div className="flex items-center gap-2">
                            <CheckCircle size={15} className="text-cyan-400 shrink-0" />
                            <span className="font-semibold">{suggestionSuccessMessage}</span>
                          </div>
                          <button
                            type="button"
                            onClick={() => setSuggestionSuccessMessage(null)}
                            aria-label="Dismiss confirmation message"
                            className="text-cyan-300 hover:text-white shrink-0 cursor-pointer"
                          >
                            <X size={13} />
                          </button>
                        </motion.div>
                      )}

                      {suggestionAttachment && (
                        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#051229]/95 border border-cyan-400/50 text-xs font-sans text-cyan-200 shadow-lg max-w-full pointer-events-auto">
                          <FileText size={13} className="text-cyan-400 shrink-0" />
                          <span className="truncate">
                            {suggestionAttachment.name} ({Math.max(1, Math.round(suggestionAttachment.size / 1024))} KB)
                          </span>
                          <button
                            type="button"
                            disabled={isSendingSuggestion}
                            onClick={() => {
                              setSuggestionAttachment(null);
                              if (suggestionFileInputRef.current) suggestionFileInputRef.current.value = '';
                            }}
                            aria-label="Remove attached file"
                            title="Remove attached file"
                            className="text-slate-300 hover:text-white disabled:opacity-40 shrink-0 cursor-pointer"
                          >
                            <X size={14} />
                          </button>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Input mapped directly inside the bottom suggestion input bar */}
                  <input
                    ref={suggestionTextareaRef}
                    type="text"
                    value={newSuggestionText}
                    disabled={isSendingSuggestion}
                    onFocus={() => setIsSuggestionInputFocused(true)}
                    onBlur={() => setIsSuggestionInputFocused(false)}
                    onChange={(e) => {
                      setNewSuggestionText(e.target.value);
                      if (suggestionValidationError) setSuggestionValidationError(null);
                      if (suggestionSuccessMessage) setSuggestionSuccessMessage(null);
                    }}
                    placeholder={isSuggestionInputFocused ? "Enter your suggestion..." : ""}
                    aria-label="Enter your suggestion"
                    style={{ left: '5.70%', top: '82.10%', width: '70.30%', height: '9.80%' }}
                    className={`absolute z-20 rounded-xl px-4 text-xs sm:text-sm font-sans text-white caret-cyan-300 outline-none border-0 transition-colors select-text placeholder:text-slate-400/80 disabled:opacity-60 ${
                      isSuggestionInputFocused || newSuggestionText.length > 0
                        ? 'bg-[#051021]/95'
                        : 'bg-transparent'
                    }`}
                  />

                  {/* Attach File (Paperclip) Button Hotspot */}
                  <button
                    type="button"
                    disabled={isSendingSuggestion}
                    onClick={() => suggestionFileInputRef.current?.click()}
                    aria-label="Attach File"
                    title="Attach File (PNG, JPG, WEBP, GIF, PDF, TXT — max 3 MB)"
                    style={{ left: '78.40%', top: '81.60%', width: '7.10%', height: '10.60%' }}
                    className="absolute z-20 rounded-xl bg-transparent hover:bg-white/[0.08] active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
                  />

                  {/* Send Suggestion Button Hotspot */}
                  <button
                    type="submit"
                    disabled={isSendingSuggestion}
                    aria-label={isSendingSuggestion ? "Sending suggestion..." : "Send Suggestion"}
                    title={isSendingSuggestion ? "Sending..." : "Send Suggestion"}
                    style={{ left: '86.60%', top: '81.40%', width: '8.70%', height: '11.40%' }}
                    className="absolute z-20 rounded-xl bg-transparent hover:bg-white/[0.08] active:scale-95 disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
                  >
                    {isSendingSuggestion && (
                      <span className="w-full h-full rounded-xl bg-[#0b1033]/80 flex items-center justify-center">
                        <Loader2 size={18} className="animate-spin text-cyan-300" />
                      </span>
                    )}
                  </button>
                </form>
              )}

              {/* Suppressed / Banned Notice Overlay */}
              {!isSendingSuggestion && isCommentingBanned && (
                <div className="absolute inset-0 z-40 bg-[#0b0416]/95 backdrop-blur-sm flex flex-col items-center justify-center p-8 text-center space-y-4">
                  <div className="w-14 h-14 bg-red-950/50 rounded-full border border-red-500/40 flex items-center justify-center shadow-[0_0_20px_rgba(239,68,68,0.2)] animate-pulse">
                    <span className="text-2xl">☠️</span>
                  </div>
                  <h4 className="text-red-400 font-mono font-black text-sm tracking-[0.15em] uppercase">
                    Suggestions Suppressed
                  </h4>
                  <p className="text-xs text-slate-300 font-sans leading-relaxed max-w-md">
                    Due to repeated violations of our community guidelines regarding profanity and harassment, your ability to post suggestions has been removed. If you believe this is an error, please contact support.
                  </p>
                </div>
              )}
            </motion.div>

            {/* Real Error Debug Readout Directly Under Console & Send Button */}
            {suggestionDebugError && (
              <div
                id="suggestion-debug-error"
                role="alert"
                className="w-full rounded-xl bg-[#160612]/95 border border-red-500/70 p-3.5 text-left font-mono text-xs text-red-100 shadow-[0_0_25px_rgba(239,68,68,0.3)] select-text"
              >
                <div className="flex items-center justify-between gap-2 pb-2 mb-2 border-b border-red-500/30">
                  <div className="flex items-center gap-2 text-red-300 font-bold">
                    <AlertTriangle size={14} className="text-red-400 shrink-0" />
                    <span>Suggestion Send Failed ({suggestionDebugError.timestamp})</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSuggestionDebugError(null)}
                    aria-label="Clear debug error"
                    title="Clear debug error"
                    className="px-2 py-0.5 rounded bg-red-950/80 hover:bg-red-900 text-red-200 text-[10px] border border-red-500/40 cursor-pointer"
                  >
                    Clear
                  </button>
                </div>
                <div className="space-y-1.5 text-[11px] leading-relaxed">
                  {typeof suggestionDebugError.status === 'number' && (
                    <div>
                      <span className="text-red-400 font-bold">HTTP Status: </span>
                      <span className="text-white font-semibold">
                        {suggestionDebugError.status}
                        {suggestionDebugError.statusText ? ` ${suggestionDebugError.statusText}` : ''}
                      </span>
                    </div>
                  )}
                  {suggestionDebugError.responseText !== undefined && (
                    <div>
                      <span className="text-red-400 font-bold block mb-0.5">Response Text:</span>
                      <pre className="p-2 rounded bg-black/60 border border-red-500/25 text-red-100 whitespace-pre-wrap break-all max-h-36 overflow-y-auto">
                        {suggestionDebugError.responseText}
                      </pre>
                    </div>
                  )}
                  {suggestionDebugError.errorMessage && (
                    <div>
                      <span className="text-red-400 font-bold block mb-0.5">Request Error:</span>
                      <pre className="p-2 rounded bg-black/60 border border-red-500/25 text-amber-200 whitespace-pre-wrap break-all max-h-28 overflow-y-auto">
                        {suggestionDebugError.errorMessage}
                      </pre>
                    </div>
                  )}
                </div>
              </div>
            )}
            </div>
          </div>
        )}
      </AnimatePresence>

      {/* Appointment Booking Console Modal */}
      <AnimatePresence>
        {isAppointmentModalOpen && (
          <div
            id="appointment-scheduler-modal"
            onClick={(e) => {
              if (e.target === e.currentTarget) {
                handleRequestCloseAppointmentModal();
              }
            }}
            className="fixed inset-0 bg-[#020512]/75 backdrop-blur-md z-50 flex items-center justify-center p-3 sm:p-6 overflow-y-auto w-full"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 20 }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              role="dialog"
              aria-modal="true"
              aria-labelledby="appointment-console-title"
              className="relative w-full max-w-[560px] rounded-2xl bg-[#050a1f]/92 backdrop-blur-2xl border border-cyan-400/35 shadow-[0_0_50px_rgba(34,211,238,0.18),0_0_85px_rgba(168,85,247,0.18),inset_0_1px_0_rgba(103,232,249,0.3)] text-white flex flex-col max-h-[92dvh] overflow-hidden"
            >
              {/* Top & Bottom Illuminated Edge Glow Accents */}
              <div className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 w-2/3 h-[2px] bg-gradient-to-r from-transparent via-cyan-300/90 to-transparent blur-[0.5px]" />
              <div className="pointer-events-none absolute bottom-0 left-1/2 -translate-x-1/2 w-2/3 h-[2px] bg-gradient-to-r from-transparent via-purple-400/85 to-transparent blur-[0.5px]" />
              <div className="pointer-events-none -top-14 -left-14 absolute w-40 h-40 rounded-full bg-cyan-500/15 blur-2xl" />
              <div className="pointer-events-none -bottom-16 -right-14 absolute w-44 h-44 rounded-full bg-purple-600/15 blur-2xl" />

              {/* Unsaved Changes Confirmation Dialog Overlay */}
              <AnimatePresence>
                {showAppointmentCloseConfirm && (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="absolute inset-0 z-50 bg-[#030716]/90 backdrop-blur-md flex items-center justify-center p-6"
                  >
                    <motion.div
                      initial={{ scale: 0.94, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      exit={{ scale: 0.94, opacity: 0 }}
                      className="w-full max-w-sm rounded-2xl bg-[#09102a]/95 border border-cyan-400/35 p-6 shadow-[0_0_35px_rgba(34,211,238,0.2)] text-center space-y-4"
                    >
                      <div className="w-11 h-11 rounded-xl bg-amber-500/15 border border-amber-400/40 flex items-center justify-center mx-auto text-amber-300">
                        <AlertTriangle className="w-5 h-5" />
                      </div>
                      <div className="space-y-1.5">
                        <h4 className="text-base font-bold text-white tracking-wide">
                          Discard appointment details?
                        </h4>
                        <p className="text-xs text-slate-300 leading-relaxed">
                          You have entered information in this form. Closing now will discard your progress.
                        </p>
                      </div>
                      <div className="flex items-center justify-center gap-3 pt-1">
                        <button
                          type="button"
                          onClick={() => setShowAppointmentCloseConfirm(false)}
                          className="px-4 py-2 rounded-xl border border-slate-600/70 bg-slate-900/70 hover:bg-slate-800 text-slate-200 text-xs font-semibold transition-colors cursor-pointer"
                        >
                          Keep Editing
                        </button>
                        <button
                          type="button"
                          onClick={handleConfirmDiscardAppointment}
                          className="px-4 py-2 rounded-xl bg-gradient-to-r from-rose-600 to-purple-600 hover:brightness-110 text-white text-xs font-semibold transition-all cursor-pointer shadow-[0_0_16px_rgba(244,63,94,0.3)]"
                        >
                          Discard & Close
                        </button>
                      </div>
                    </motion.div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Submission Success Confirmation Overlay */}
              <AnimatePresence>
                {showAppointmentSuccess && appointmentToSubmit && (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="absolute inset-0 z-50 bg-[#050a1f]/98 backdrop-blur-xl flex flex-col justify-between p-5 sm:p-7 overflow-y-auto"
                  >
                    <div className="flex items-center justify-between pb-4 border-b border-cyan-400/20">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-400/45 flex items-center justify-center text-emerald-300 shadow-[0_0_16px_rgba(16,185,129,0.28)]">
                          <CheckCircle className="w-5 h-5" />
                        </div>
                        <div>
                          <h4 className="text-base sm:text-lg font-extrabold uppercase tracking-wider text-white">
                            Appointment Confirmed
                          </h4>
                          <p className="text-[11px] text-cyan-200/80">
                            Reference ID: {appointmentToSubmit.id.toUpperCase()}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={handleRequestCloseAppointmentModal}
                        aria-label="Close confirmation"
                        className="w-8 h-8 rounded-full border border-slate-600/60 bg-slate-900/70 hover:border-cyan-400/60 text-slate-300 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="my-auto py-4 space-y-4">
                      <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
                        Your session with Shadow Garden Support has been scheduled. We will contact you using the details below.
                      </p>

                      <div className="rounded-xl bg-[#09112b]/85 border border-cyan-400/30 divide-y divide-cyan-500/15 text-xs">
                        <div className="flex items-center justify-between gap-4 px-4 py-2.5">
                          <span className="text-slate-400 font-medium shrink-0">Name / Alias:</span>
                          <span className="text-white font-semibold text-right break-words">{appointmentToSubmit.name}</span>
                        </div>
                        <div className="flex items-center justify-between gap-4 px-4 py-2.5">
                          <span className="text-slate-400 font-medium shrink-0">Contact:</span>
                          <span className="text-white text-right break-words">{appointmentToSubmit.contact}</span>
                        </div>
                        <div className="flex items-center justify-between gap-4 px-4 py-2.5">
                          <span className="text-slate-400 font-medium shrink-0">Date & Time:</span>
                          <span className="text-cyan-200 font-medium text-right">{appointmentToSubmit.specs}</span>
                        </div>
                        <div className="flex items-center justify-between gap-4 px-4 py-2.5">
                          <span className="text-slate-400 font-medium shrink-0">Topic:</span>
                          <span className="text-purple-200 font-medium text-right">{appointmentToSubmit.problem}</span>
                        </div>
                        <div className="flex items-start justify-between gap-4 px-4 py-2.5">
                          <span className="text-slate-400 font-medium shrink-0">Details:</span>
                          <span className="text-slate-300 text-right whitespace-pre-wrap break-words max-h-20 overflow-y-auto">
                            {appointmentToSubmit.description && appointmentToSubmit.description !== 'No additional notes provided.'
                              ? appointmentToSubmit.description
                              : '—'}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="pt-4 border-t border-cyan-400/20 flex items-center justify-end">
                      <button
                        type="button"
                        onClick={handleRequestCloseAppointmentModal}
                        className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 via-blue-500 to-purple-600 hover:brightness-110 text-white text-xs font-semibold tracking-wide transition-all cursor-pointer shadow-[0_0_20px_rgba(34,211,238,0.4)]"
                      >
                        Done
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Modal Header */}
              <div className="flex items-center justify-between gap-3 px-5 sm:px-6 py-4 border-b border-cyan-400/20 shrink-0 relative z-10">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-purple-950/55 border border-purple-400/45 flex items-center justify-center text-purple-300 shadow-[0_0_16px_rgba(168,85,247,0.3)] shrink-0">
                    <Calendar className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <h3
                      id="appointment-console-title"
                      className="text-base sm:text-lg font-black uppercase tracking-wider text-white leading-tight truncate"
                    >
                      APPOINTMENT CONSOLE
                    </h3>
                    <p className="text-[10px] sm:text-[11px] uppercase tracking-[0.12em] text-slate-300/85 mt-0.5 truncate">
                      SCHEDULE A SESSION WITH SHADOW GARDEN SUPPORT
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleRequestCloseAppointmentModal}
                  disabled={isSubmittingAppointment}
                  aria-label={isSubmittingAppointment ? 'Submission in progress' : 'Close appointment console'}
                  className={`w-8 h-8 rounded-full border border-slate-500/50 bg-slate-900/60 flex items-center justify-center transition-all shrink-0 ${
                    isSubmittingAppointment
                      ? 'opacity-40 cursor-not-allowed text-slate-400'
                      : 'text-slate-300 hover:text-white hover:border-cyan-400/70 hover:bg-cyan-500/10 cursor-pointer'
                  }`}
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Six-Step Horizontal Progress Indicator */}
              <div className="px-5 sm:px-7 pt-4 pb-3 shrink-0 relative z-10">
                <div className="relative flex items-start justify-between">
                  {/* Track background */}
                  <div
                    aria-hidden="true"
                    className="absolute top-3.5 sm:top-4 left-[8%] right-[8%] h-[2px] bg-slate-700/60 rounded-full"
                  />
                  {/* Active progress fill */}
                  <div
                    aria-hidden="true"
                    className="absolute top-3.5 sm:top-4 left-[8%] h-[2px] bg-gradient-to-r from-cyan-400 to-purple-400 rounded-full transition-all duration-300 shadow-[0_0_8px_rgba(34,211,238,0.6)]"
                    style={{ width: `${((aptStep - 1) / 5) * 84}%` }}
                  />

                  {[
                    { num: 1, label: 'Name' },
                    { num: 2, label: 'Contact' },
                    { num: 3, label: 'Date & Time' },
                    { num: 4, label: 'Topic' },
                    { num: 5, label: 'Details' },
                    { num: 6, label: 'Review' },
                  ].map((step) => {
                    const isActive = step.num === aptStep;
                    const isCompleted = step.num < aptStep;
                    return (
                      <button
                        key={step.num}
                        type="button"
                        disabled={!isCompleted || isSubmittingAppointment}
                        onClick={() => {
                          if (isCompleted && !isSubmittingAppointment) {
                            setAppointmentValidationError(null);
                            setAptStep(step.num);
                          }
                        }}
                        className={`relative z-10 flex flex-col items-center gap-1.5 w-12 sm:w-16 group ${
                          isCompleted ? 'cursor-pointer' : 'cursor-default'
                        }`}
                      >
                        <span
                          className={`w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center text-xs font-bold transition-all duration-300 tabular-nums ${
                            isActive
                              ? 'bg-[#082442] border-2 border-cyan-300 text-white shadow-[0_0_16px_rgba(34,211,238,0.85)] ring-2 ring-cyan-400/30'
                              : isCompleted
                                ? 'bg-[#081a36] border border-cyan-400/80 text-cyan-200 group-hover:border-cyan-300'
                                : 'bg-[#080e24] border border-slate-500/55 text-slate-300'
                          }`}
                        >
                          {step.num}
                        </span>
                        <span
                          className={`text-[10px] sm:text-[11px] whitespace-nowrap transition-colors ${
                            isActive
                              ? 'text-white font-semibold'
                              : isCompleted
                                ? 'text-cyan-200/85 font-medium'
                                : 'text-slate-400 font-normal'
                          }`}
                        >
                          {step.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Form Body */}
              <form
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && (e.target as HTMLElement).tagName !== 'TEXTAREA') {
                    e.preventDefault();
                    if (aptStep < 6) {
                      handleNextAppointmentStep();
                    }
                  }
                }}
                onSubmit={(e) => {
                  e.preventDefault();
                  if (aptStep < 6) {
                    handleNextAppointmentStep();
                    return;
                  }
                  handleSubmitAppointment();
                }}
                className="flex flex-col flex-1 min-h-0 px-5 sm:px-7 pb-3 relative z-10"
              >
                {/* Section Title Banner */}
                <div className="flex items-center gap-3 mb-4 shrink-0">
                  <div className="w-1 h-9 rounded-full bg-gradient-to-b from-cyan-400 via-blue-400 to-purple-500 shadow-[0_0_10px_rgba(34,211,238,0.5)] shrink-0" />
                  <div>
                    <h4 className="text-sm sm:text-base font-extrabold uppercase tracking-wide text-white leading-tight">
                      {aptStep === 6 ? 'REVIEW & CONFIRM' : 'NEW APPOINTMENT'}
                    </h4>
                    <p className="text-xs text-slate-300/85 mt-0.5">
                      {aptStep === 6
                        ? 'Please review your information before submitting your appointment.'
                        : 'Please fill in your details below to schedule an appointment.'}
                    </p>
                  </div>
                </div>

                {/* Dynamic Step Panel */}
                <div className="flex-1 min-h-0 overflow-y-auto no-scrollbar pr-0.5">
                  <AnimatePresence mode="wait">
                    {aptStep === 1 && (
                      <motion.div
                        key="step-1"
                        initial={{ opacity: 0, x: 18 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: -18 }}
                        transition={{ duration: 0.18 }}
                        className="space-y-3 py-1"
                      >
                        <div className="flex items-center gap-2.5">
                          <span className="w-7 h-7 rounded-full border border-purple-400/50 bg-purple-950/40 flex items-center justify-center text-purple-300 shrink-0">
                            <User className="w-3.5 h-3.5" />
                          </span>
                          <label htmlFor="apt-name-input" className="text-xs sm:text-[13px] font-bold uppercase tracking-wider text-white">
                            YOUR NAME / ALIAS <span className="text-fuchsia-400">*</span>
                          </label>
                        </div>

                        <input
                          id="apt-name-input"
                          type="text"
                          value={aptName}
                          onChange={(e) => {
                            setAptName(e.target.value);
                            if (appointmentValidationError) setAppointmentValidationError(null);
                          }}
                          placeholder="e.g. Sherry Barnett or Ian Collantes"
                          autoFocus
                          className="w-full px-4 py-3 rounded-xl bg-[#091028]/90 border border-cyan-400/40 focus:border-cyan-300 focus:ring-2 focus:ring-cyan-400/20 text-sm text-white placeholder:text-slate-400/75 outline-none transition-all shadow-[inset_0_1px_8px_rgba(0,0,0,0.45)]"
                        />

                        <p className="text-xs text-slate-400">
                          Provide your designation or standard target code.
                        </p>
                      </motion.div>
                    )}

                    {aptStep === 2 && (
                      <motion.div
                        key="step-2"
                        initial={{ opacity: 0, x: 18 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: -18 }}
                        transition={{ duration: 0.18 }}
                        className="space-y-3 py-1"
                      >
                        <div className="flex items-center gap-2.5">
                          <span className="w-7 h-7 rounded-full border border-purple-400/50 bg-purple-950/40 flex items-center justify-center text-purple-300 shrink-0">
                            <Phone className="w-3.5 h-3.5" />
                          </span>
                          <label htmlFor="apt-contact-input" className="text-xs sm:text-[13px] font-bold uppercase tracking-wider text-white">
                            CONTACT INFORMATION <span className="text-fuchsia-400">*</span>
                          </label>
                        </div>

                        <input
                          id="apt-contact-input"
                          type="text"
                          value={aptContact}
                          onChange={(e) => {
                            setAptContact(e.target.value);
                            if (appointmentValidationError) setAppointmentValidationError(null);
                          }}
                          placeholder="e.g., +1 234 567 8900 or email@example.com"
                          autoFocus
                          className="w-full px-4 py-3 rounded-xl bg-[#091028]/90 border border-cyan-400/40 focus:border-cyan-300 focus:ring-2 focus:ring-cyan-400/20 text-sm text-white placeholder:text-slate-400/75 outline-none transition-all shadow-[inset_0_1px_8px_rgba(0,0,0,0.45)]"
                        />

                        <p className="text-xs text-slate-400">
                          This will be used to establish secure support transmission.
                        </p>
                      </motion.div>
                    )}

                    {aptStep === 3 && (
                      <motion.div
                        key="step-3"
                        initial={{ opacity: 0, x: 18 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: -18 }}
                        transition={{ duration: 0.18 }}
                        className="space-y-3 py-1"
                      >
                        <div className="flex items-center gap-2.5">
                          <span className="w-7 h-7 rounded-full border border-purple-400/50 bg-purple-950/40 flex items-center justify-center text-purple-300 shrink-0">
                            <Calendar className="w-3.5 h-3.5" />
                          </span>
                          <span className="text-xs sm:text-[13px] font-bold uppercase tracking-wider text-white">
                            PREFERRED DATE & TIME SLOT <span className="text-fuchsia-400">*</span>
                          </span>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          {/* Preferred Date Field */}
                          <div className="relative">
                            <label htmlFor="apt-date-input" className="sr-only">
                              Preferred Date
                            </label>
                            <div
                              onClick={() => {
                                aptDateInputRef.current?.focus();
                                if (typeof (aptDateInputRef.current as any)?.showPicker === 'function') {
                                  try {
                                    (aptDateInputRef.current as any).showPicker();
                                  } catch (_) {}
                                }
                              }}
                              className="relative flex items-center w-full px-3.5 py-3 rounded-xl bg-[#091028]/90 border border-cyan-400/40 focus-within:border-cyan-300 focus-within:ring-2 focus-within:ring-cyan-400/20 transition-all cursor-pointer"
                            >
                              <Clock className="w-4 h-4 text-slate-300 mr-2.5 shrink-0 pointer-events-none" />
                              {!aptDate && (
                                <span className="pointer-events-none text-sm text-slate-400 select-none">
                                  Select date
                                </span>
                              )}
                              <input
                                ref={aptDateInputRef}
                                id="apt-date-input"
                                type="date"
                                value={aptDate}
                                onChange={(e) => {
                                  setAptDate(e.target.value);
                                  if (appointmentValidationError) setAppointmentValidationError(null);
                                }}
                                aria-label="Preferred Date"
                                className={`[color-scheme:dark] bg-transparent text-sm outline-none w-full cursor-pointer ${
                                  aptDate
                                    ? 'text-white'
                                    : 'opacity-0 absolute inset-0 w-full h-full'
                                }`}
                              />
                              {!aptDate && (
                                <Calendar className="w-4 h-4 text-slate-300 ml-auto shrink-0 pointer-events-none" />
                              )}
                            </div>
                          </div>

                          {/* Preferred Time Dropdown */}
                          <div className="relative">
                            <button
                              type="button"
                              onClick={() => setIsTimeMenuOpen((prev) => !prev)}
                              aria-haspopup="listbox"
                              aria-expanded={isTimeMenuOpen}
                              aria-label="Preferred Time"
                              className="w-full flex items-center justify-between gap-2 px-3.5 py-3 rounded-xl bg-[#091028]/90 border border-cyan-400/40 hover:border-cyan-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/25 text-sm transition-all cursor-pointer"
                            >
                              <span className="flex items-center gap-2.5 min-w-0">
                                <Clock className="w-4 h-4 text-slate-300 shrink-0" />
                                <span className={aptTime ? 'text-white font-medium truncate' : 'text-slate-400 truncate'}>
                                  {aptTime || 'Select time'}
                                </span>
                              </span>
                              <ChevronDown
                                className={`w-4 h-4 text-slate-300 shrink-0 transition-transform duration-200 ${
                                  isTimeMenuOpen ? 'rotate-180' : ''
                                }`}
                              />
                            </button>

                            {isTimeMenuOpen && (
                              <div
                                role="listbox"
                                aria-label="Preferred Time Slots"
                                className="mt-1.5 max-h-40 overflow-y-auto rounded-xl bg-[#09112b] border border-cyan-400/40 shadow-[0_12px_32px_rgba(0,0,0,0.65)] divide-y divide-cyan-500/10"
                              >
                                {APPOINTMENT_TIME_SLOTS.map((slot) => {
                                  const selected = aptTime === slot;
                                  return (
                                    <button
                                      key={slot}
                                      type="button"
                                      role="option"
                                      aria-selected={selected}
                                      onClick={() => {
                                        setAptTime(slot);
                                        setIsTimeMenuOpen(false);
                                        if (appointmentValidationError) setAppointmentValidationError(null);
                                      }}
                                      className={`w-full text-left px-3.5 py-2 text-xs sm:text-sm transition-colors cursor-pointer flex items-center justify-between ${
                                        selected
                                          ? 'bg-[#0078ff] text-white font-semibold'
                                          : 'text-slate-200 hover:bg-cyan-500/20 hover:text-white'
                                      }`}
                                    >
                                      <span>{slot}</span>
                                      {selected && <Check className="w-3.5 h-3.5" />}
                                    </button>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        </div>

                        <p className="text-xs text-slate-400">
                          Specify timing using offline local clock coordinates.
                        </p>
                      </motion.div>
                    )}

                    {aptStep === 4 && (
                      <motion.div
                        key="step-4"
                        initial={{ opacity: 0, x: 18 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: -18 }}
                        transition={{ duration: 0.18 }}
                        className="space-y-3 py-1"
                      >
                        <div className="flex items-center gap-2.5">
                          <span className="w-7 h-7 rounded-full border border-purple-400/50 bg-purple-950/40 flex items-center justify-center text-purple-300 shrink-0">
                            <Tag className="w-3.5 h-3.5" />
                          </span>
                          <span className="text-xs sm:text-[13px] font-bold uppercase tracking-wider text-white">
                            TOPIC / PURPOSE OF SESSION <span className="text-fuchsia-400">*</span>
                          </span>
                        </div>

                        <div className="space-y-1.5">
                          <button
                            type="button"
                            onClick={() => setIsTopicMenuOpen((prev) => !prev)}
                            aria-haspopup="listbox"
                            aria-expanded={isTopicMenuOpen}
                            aria-label="Topic / Purpose of Session"
                            className="w-full flex items-center justify-between gap-3 px-4 py-3 rounded-xl bg-[#091028]/90 border border-purple-400/55 hover:border-cyan-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/25 text-sm text-white transition-all cursor-pointer shadow-[0_0_18px_rgba(168,85,247,0.16)]"
                          >
                            <span className="truncate font-medium">{aptProblem}</span>
                            <ChevronDown
                              className={`w-4 h-4 text-slate-300 shrink-0 transition-transform duration-200 ${
                                isTopicMenuOpen ? 'rotate-180' : ''
                              }`}
                            />
                          </button>

                          {isTopicMenuOpen && (
                            <div
                              role="listbox"
                              aria-label="Topic Options"
                              className="rounded-xl overflow-hidden bg-[#0a112b] border border-cyan-400/35 shadow-[0_12px_32px_rgba(0,0,0,0.65)] divide-y divide-slate-800/70"
                            >
                              {APPOINTMENT_TOPICS.map((topic) => {
                                const selected = aptProblem === topic;
                                return (
                                  <button
                                    key={topic}
                                    type="button"
                                    role="option"
                                    aria-selected={selected}
                                    onClick={() => {
                                      setAptProblem(topic);
                                      setIsTopicMenuOpen(false);
                                      if (appointmentValidationError) setAppointmentValidationError(null);
                                    }}
                                    className={`w-full text-left px-4 py-2.5 text-xs sm:text-sm transition-colors cursor-pointer flex items-center justify-between ${
                                      selected
                                        ? 'bg-[#0078ff] text-white font-semibold'
                                        : 'text-slate-200 hover:bg-cyan-500/20 hover:text-white'
                                    }`}
                                  >
                                    <span>{topic}</span>
                                    {selected && <Check className="w-4 h-4 shrink-0" />}
                                  </button>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      </motion.div>
                    )}

                    {aptStep === 5 && (
                      <motion.div
                        key="step-5"
                        initial={{ opacity: 0, x: 18 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: -18 }}
                        transition={{ duration: 0.18 }}
                        className="space-y-3 py-1"
                      >
                        <div className="flex items-center gap-2.5">
                          <span className="w-7 h-7 rounded-full border border-purple-400/50 bg-purple-950/40 flex items-center justify-center text-purple-300 shrink-0">
                            <FileText className="w-3.5 h-3.5" />
                          </span>
                          <label htmlFor="apt-details-textarea" className="text-xs sm:text-[13px] font-bold uppercase tracking-wider text-white">
                            TELL US WHAT HAPPENED (OPTIONAL)
                          </label>
                        </div>

                        <textarea
                          id="apt-details-textarea"
                          value={aptExplain}
                          onChange={(e) => {
                            setAptExplain(e.target.value);
                            if (appointmentValidationError) setAppointmentValidationError(null);
                          }}
                          placeholder="Describe the issue, problem specifications, or system errors you are experiencing..."
                          rows={5}
                          className="w-full px-4 py-3 rounded-xl bg-[#091028]/90 border border-cyan-400/35 focus:border-cyan-300 focus:ring-2 focus:ring-cyan-400/20 text-sm text-white placeholder:text-slate-400/75 outline-none transition-all resize-none shadow-[inset_0_1px_8px_rgba(0,0,0,0.45)]"
                        />
                      </motion.div>
                    )}

                    {aptStep === 6 && (
                      <motion.div
                        key="step-6"
                        initial={{ opacity: 0, x: 18 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: -18 }}
                        transition={{ duration: 0.18 }}
                        className="py-1"
                      >
                        <div className="rounded-xl bg-[#091028]/85 border border-cyan-400/30 divide-y divide-cyan-500/15 text-xs sm:text-sm">
                          <div className="flex items-center justify-between gap-3 px-4 py-2.5">
                            <div className="flex items-center gap-2.5 text-slate-300 shrink-0">
                              <User className="w-4 h-4 text-slate-400" />
                              <span className="font-medium">Name / Alias:</span>
                            </div>
                            <div className="flex items-center gap-2 min-w-0">
                              <span className="text-white font-medium truncate">{aptName.trim()}</span>
                              <button
                                type="button"
                                onClick={() => setAptStep(1)}
                                title="Edit Name"
                                aria-label="Edit Name"
                                className="p-1 rounded-md text-slate-400 hover:text-cyan-300 hover:bg-cyan-500/10 transition-colors cursor-pointer shrink-0"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>

                          <div className="flex items-center justify-between gap-3 px-4 py-2.5">
                            <div className="flex items-center gap-2.5 text-slate-300 shrink-0">
                              <Phone className="w-4 h-4 text-slate-400" />
                              <span className="font-medium">Contact:</span>
                            </div>
                            <div className="flex items-center gap-2 min-w-0">
                              <span className="text-white truncate">{aptContact.trim()}</span>
                              <button
                                type="button"
                                onClick={() => setAptStep(2)}
                                title="Edit Contact"
                                aria-label="Edit Contact"
                                className="p-1 rounded-md text-slate-400 hover:text-cyan-300 hover:bg-cyan-500/10 transition-colors cursor-pointer shrink-0"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>

                          <div className="flex items-center justify-between gap-3 px-4 py-2.5">
                            <div className="flex items-center gap-2.5 text-slate-300 shrink-0">
                              <Calendar className="w-4 h-4 text-slate-400" />
                              <span className="font-medium">Date & Time:</span>
                            </div>
                            <div className="flex items-center gap-2 min-w-0">
                              <span className="text-white truncate">
                                {formatAppointmentDateDisplay(aptDate)} at {aptTime}
                              </span>
                              <button
                                type="button"
                                onClick={() => setAptStep(3)}
                                title="Edit Date & Time"
                                aria-label="Edit Date & Time"
                                className="p-1 rounded-md text-slate-400 hover:text-cyan-300 hover:bg-cyan-500/10 transition-colors cursor-pointer shrink-0"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>

                          <div className="flex items-center justify-between gap-3 px-4 py-2.5">
                            <div className="flex items-center gap-2.5 text-slate-300 shrink-0">
                              <Tag className="w-4 h-4 text-slate-400" />
                              <span className="font-medium">Topic:</span>
                            </div>
                            <div className="flex items-center gap-2 min-w-0">
                              <span className="text-white truncate">{aptProblem}</span>
                              <button
                                type="button"
                                onClick={() => setAptStep(4)}
                                title="Edit Topic"
                                aria-label="Edit Topic"
                                className="p-1 rounded-md text-slate-400 hover:text-cyan-300 hover:bg-cyan-500/10 transition-colors cursor-pointer shrink-0"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>

                          <div className="flex items-start justify-between gap-3 px-4 py-2.5">
                            <div className="flex items-center gap-2.5 text-slate-300 shrink-0 pt-0.5">
                              <FileText className="w-4 h-4 text-slate-400" />
                              <span className="font-medium">Details:</span>
                            </div>
                            <div className="flex items-start gap-2 min-w-0">
                              <span className="text-slate-200 text-right whitespace-pre-wrap break-words max-h-20 overflow-y-auto">
                                {aptExplain.trim() || '—'}
                              </span>
                              <button
                                type="button"
                                onClick={() => setAptStep(5)}
                                title="Edit Details"
                                aria-label="Edit Details"
                                className="p-1 rounded-md text-slate-400 hover:text-cyan-300 hover:bg-cyan-500/10 transition-colors cursor-pointer shrink-0"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                {/* Inline Validation / Submission Error */}
                {appointmentValidationError && (
                  <motion.div
                    initial={{ opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="mt-3 px-3.5 py-2.5 rounded-xl bg-rose-950/55 border border-rose-500/45 text-rose-200 text-xs flex items-center gap-2 shrink-0"
                  >
                    <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
                    <span>{appointmentValidationError}</span>
                  </motion.div>
                )}

                {/* Navigation Action Footer */}
                <div className="flex items-center justify-between gap-3 pt-4 mt-4 border-t border-cyan-400/20 shrink-0">
                  <button
                    type="button"
                    onClick={handleBackAppointmentStep}
                    disabled={aptStep === 1 || isSubmittingAppointment}
                    className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border text-xs sm:text-sm font-medium transition-all ${
                      aptStep === 1 || isSubmittingAppointment
                        ? 'border-slate-700/60 bg-slate-900/40 text-slate-500 cursor-not-allowed'
                        : 'border-slate-500/50 bg-[#0a122b]/90 hover:border-cyan-400/60 hover:text-white text-slate-200 cursor-pointer active:scale-95'
                    }`}
                  >
                    <ArrowLeft className="w-4 h-4" />
                    <span>Back</span>
                  </button>

                  {aptStep < 6 ? (
                    <button
                      type="button"
                      onClick={handleNextAppointmentStep}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 via-blue-500 to-purple-600 hover:brightness-110 active:scale-95 text-white text-xs sm:text-sm font-semibold tracking-wide transition-all cursor-pointer shadow-[0_0_20px_rgba(34,211,238,0.45)]"
                    >
                      <span>Next</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  ) : (
                    <button
                      type="submit"
                      disabled={isSubmittingAppointment}
                      className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 via-blue-500 to-purple-600 text-white text-xs sm:text-sm font-semibold tracking-wide transition-all shadow-[0_0_22px_rgba(34,211,238,0.45)] ${
                        isSubmittingAppointment
                          ? 'opacity-70 cursor-not-allowed'
                          : 'hover:brightness-110 active:scale-95 cursor-pointer'
                      }`}
                    >
                      {isSubmittingAppointment ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          <span>Submitting...</span>
                        </>
                      ) : (
                        <>
                          <Check className="w-4 h-4" />
                          <span>Submit Appointment</span>
                        </>
                      )}
                    </button>
                  )}
                </div>
              </form>

              {/* Modal Bottom System Caption */}
              <div className="px-5 py-3 border-t border-cyan-400/15 text-center shrink-0 relative z-10">
                <span className="text-[10px] sm:text-[11px] uppercase tracking-[0.16em] text-slate-400">
                  APPOINTMENT SCHEDULING PORTAL // OFFLINE SUPPORT SYSTEM
                </span>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Admin Suggestion View Modal */}
      <AnimatePresence>
        {isAdminSuggestionsOpen && (
          <div className="fixed inset-0 bg-black/95 backdrop-blur-md z-50 flex items-center justify-center p-3 md:p-6 overflow-y-auto w-full" id="admin-suggestions-view-modal">
            <motion.div 
              initial={{ opacity: 0, scale: 0.96, y: 30 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 30 }}
              transition={{ type: "spring", damping: 25, stiffness: 220 }}
              className="bg-neutral-950 border-2 border-neutral-900 w-full max-w-2xl rounded-3xl shadow-2xl relative z-50 overflow-hidden p-6 md:p-8 text-white font-mono flex flex-col max-h-[85vh]"
            >
              <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.01)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.01)_1px,transparent_1px)] bg-[size:24px_24px] pointer-events-none opacity-20" />
              <div className="absolute top-0 left-0 w-8 h-8 border-t-2 border-l-2 border-purple-500/30 rounded-tl-xl pointer-events-none" />
              <div className="absolute top-0 right-0 w-8 h-8 border-t-2 border-r-2 border-purple-500/30 rounded-tr-xl pointer-events-none" />
              <div className="absolute bottom-0 left-0 w-8 h-8 border-b-2 border-l-2 border-purple-500/30 rounded-bl-xl pointer-events-none" />
              <div className="absolute bottom-0 right-0 w-8 h-8 border-b-2 border-r-2 border-purple-500/30 rounded-br-xl pointer-events-none" />

              {/* Header */}
              <div className="flex justify-between items-center mb-6 pb-4 border-b border-neutral-900 relative z-10 font-mono">
                <div className="flex items-center gap-2.5">
                  <div className="relative flex items-center justify-center w-7 h-7 rounded-lg bg-purple-950/40 border border-purple-500/30">
                    <Sparkles size={13} className="text-purple-400 animate-pulse" />
                  </div>
                  <div>
                    <span className="text-xs uppercase tracking-[0.2em] text-purple-400 font-extrabold block">ADMIN CONSOLE</span>
                    <span className="text-[8px] uppercase tracking-widest text-neutral-500 block">SYSTEM USER SUGGESTIONS REGISTRY</span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setIsAdminSuggestionsOpen(false)}
                  className="p-1.5 hover:bg-neutral-900 text-neutral-400 hover:text-white rounded-lg transition-colors cursor-pointer border border-transparent hover:border-neutral-800"
                >
                  <X size={16} />
                </button>
              </div>

              {/* Suggestions List Container */}
              <div className="flex-1 overflow-y-auto pr-1 space-y-3.5 font-mono mb-5 relative z-10 max-h-[50vh]">
                {suggestions.length === 0 ? (
                  <div className="h-44 flex flex-col items-center justify-center text-center p-6 border border-dashed border-neutral-800 bg-neutral-900/20 rounded-2xl font-mono">
                    <Sparkles className="text-neutral-500 w-9 h-9 mb-2 animate-pulse" />
                    <span className="text-[9px] font-bold uppercase tracking-[0.2em] text-neutral-500 font-mono">NO SUGGESTIONS IN MEMORY</span>
                    <p className="text-[8px] uppercase tracking-wider text-neutral-400 mt-1 max-w-xs font-mono">
                      System optimization recommendations logged by network operators will materialize here.
                    </p>
                  </div>
                ) : (
                  suggestions.map((item) => (
                    <div 
                      key={item.id}
                      className="p-4 rounded-xl bg-neutral-900/30 border border-neutral-900 hover:border-purple-500/25 flex flex-col gap-2.5 transition-all relative group text-left"
                    >
                      <div className="flex items-start justify-between gap-3 w-full">
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2 mb-2 font-mono">
                            <span className="px-1.5 py-0.5 bg-purple-950/40 border border-purple-500/20 text-purple-400 font-mono text-[7.5px] uppercase tracking-widest rounded-md font-bold">
                              {item.category}
                            </span>
                            <button 
                              type="button"
                              onClick={() => {
                                const statuses = ['NEW', 'PENDING', 'RESOLVED'];
                                const nextIdx = (statuses.indexOf(item.status) + 1) % statuses.length;
                                const nextStatus = statuses[nextIdx];
                                const updated = suggestions.map(s => s.id === item.id ? { ...s, status: nextStatus } : s);
                                setSuggestions(updated);
                                localStorage.setItem('shadow_suggestions', JSON.stringify(updated));
                                persistAdminConfigs({ user_suggestions: updated }).catch(() => {});
                              }}
                              className={`px-2 py-0.5 font-mono text-[7.5px] uppercase tracking-widest rounded border cursor-pointer select-none font-extrabold transition-all hover:brightness-110 active:scale-95 ${
                                item.status === 'NEW' 
                                  ? 'bg-purple-500/10 border-purple-500/30 text-purple-400 animate-pulse'
                                  : item.status === 'PENDING'
                                  ? 'bg-amber-500/10 border-amber-500/30 text-amber-400'
                                  : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
                              }`}
                              title="Click to advance status"
                            >
                              STATUS: {item.status}
                            </button>
                            <span className="text-[8px] text-neutral-500 font-bold ml-auto">{item.date}</span>
                          </div>
                          <p className="text-xs text-[#ececec] leading-relaxed font-sans pl-2 border-l-2 border-purple-500/30 bg-neutral-950/20 py-1">
                            {item.text}
                          </p>
                          {item.attachment && (
                            <div className="mt-2 inline-flex items-center gap-2 px-2.5 py-1 rounded-lg bg-cyan-950/35 border border-cyan-500/30 text-[10px] font-mono text-cyan-200">
                              <FileText size={11} className="text-cyan-400 shrink-0" />
                              <span className="truncate max-w-[240px]">
                                {item.attachment.name} ({Math.max(1, Math.round(item.attachment.size / 1024))} KB)
                              </span>
                              {item.attachment.dataUrl && (
                                <a
                                  href={item.attachment.dataUrl}
                                  download={item.attachment.name}
                                  className="text-cyan-300 hover:text-white underline font-bold ml-1"
                                >
                                  Download
                                </a>
                              )}
                            </div>
                          )}
                        </div>
                        
                        {/* Actions */}
                        <button
                          type="button"
                          onClick={() => {
                            const updated = suggestions.filter(s => s.id !== item.id);
                            setSuggestions(updated);
                            localStorage.setItem('shadow_suggestions', JSON.stringify(updated));
                            persistAdminConfigs({ user_suggestions: updated }).catch(() => {});
                          }}
                          className="p-1.5 hover:bg-red-955/40 hover:text-red-400 text-neutral-500 border border-transparent hover:border-red-900/35 rounded-lg transition-all cursor-pointer self-start shrink-0"
                          title="Purge suggestion record"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* Footer cancel controls */}
              <div className="flex flex-col sm:flex-row items-center justify-between pt-4 border-t border-neutral-900 shrink-0 gap-3 font-mono">
                <span className="text-[8px] uppercase tracking-[0.12em] text-neutral-500">
                  SECURE CONTROL PANEL // PERSISTENT STORE SYSTEM
                </span>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Admin Appointments View Modal */}
      <AnimatePresence>
        {isAdminAppointmentsOpen && (
          <div className="fixed inset-0 bg-black/95 backdrop-blur-md z-50 flex items-center justify-center p-3 md:p-6 overflow-y-auto w-full font-mono" id="admin-appointments-view-modal">
            <motion.div 
              initial={{ opacity: 0, scale: 0.96, y: 30 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 30 }}
              transition={{ type: "spring", damping: 25, stiffness: 220 }}
              className="bg-neutral-950 border-2 border-neutral-900 w-full max-w-2xl rounded-3xl shadow-2xl relative z-50 overflow-hidden p-6 md:p-8 text-white font-mono flex flex-col max-h-[85vh]"
            >
              <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.01)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.01)_1px,transparent_1px)] bg-[size:24px_24px] pointer-events-none opacity-20" />
              <div className="absolute top-0 left-0 w-8 h-8 border-t-2 border-l-2 border-purple-500/30 rounded-tl-xl pointer-events-none" />
              <div className="absolute top-0 right-0 w-8 h-8 border-t-2 border-r-2 border-purple-500/30 rounded-tr-xl pointer-events-none" />
              <div className="absolute bottom-0 left-0 w-8 h-8 border-b-2 border-l-2 border-purple-500/30 rounded-bl-xl pointer-events-none" />
              <div className="absolute bottom-0 right-0 w-8 h-8 border-b-2 border-r-2 border-purple-500/30 rounded-br-xl pointer-events-none" />

              {/* Header */}
              <div className="flex justify-between items-center mb-6 pb-4 border-b border-neutral-900 relative z-10 font-mono">
                <div className="flex items-center gap-2.5">
                  <div className="relative flex items-center justify-center w-7 h-7 rounded-lg bg-purple-950/40 border border-purple-500/30">
                    <Calendar size={13} className="text-purple-400 animate-pulse" />
                  </div>
                  <div>
                    <span className="text-xs uppercase tracking-[0.2em] text-purple-400 font-extrabold block">ACTIVE APPOINTMENTS</span>
                    <span className="text-[8px] uppercase tracking-widest text-neutral-500 block">VIEW AND MANAGE SCHEDULED SESSIONS</span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setIsAdminAppointmentsOpen(false)}
                  className="p-1.5 hover:bg-neutral-900 text-neutral-400 hover:text-white rounded-lg transition-colors cursor-pointer border border-transparent hover:border-neutral-800"
                >
                  <X size={16} />
                </button>
              </div>

              {/* List Container */}
              <div className="flex-1 overflow-y-auto pr-1 space-y-3.5 font-mono mb-5 relative z-10 max-h-[50vh] scrollbar-thin scrollbar-thumb-purple-500/20 hover:scrollbar-thumb-purple-500/40">
                {appointments.length === 0 ? (
                  <div className="h-44 flex flex-col items-center justify-center text-center p-6 border border-dashed border-neutral-800 bg-neutral-900/20 rounded-2xl font-mono">
                    <Calendar className="text-neutral-500 w-9 h-9 mb-2 animate-pulse" />
                    <span className="text-[9px] font-bold uppercase tracking-[0.2em] text-neutral-500 font-mono">NO ACTIVE APPOINTMENTS</span>
                    <p className="text-[8px] uppercase tracking-wider text-neutral-400 mt-1 max-w-xs font-mono">
                      Your scheduled sessions with Shadow Garden support will materialize here.
                    </p>
                  </div>
                ) : (
                  appointments.map((apt) => (
                    <div 
                      key={apt.id}
                      className="p-4 rounded-xl bg-neutral-900/40 border border-neutral-900 hover:border-neutral-850 transition-all flex flex-col md:flex-row md:items-center justify-between gap-4 font-mono group"
                    >
                      <div className="space-y-2 flex-grow text-left">
                        {/* Headers and status badging */}
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-[10.5px] font-black text-white">{apt.name}</span>
                          <span className="px-1.5 py-0.5 bg-neutral-900 border border-neutral-850 text-neutral-400 text-[6.5px] font-bold tracking-widest uppercase rounded">
                            REF ID: {apt.id.substring(0, 12).toUpperCase()}
                          </span>
                          <span className="px-1.5 py-0.5 bg-yellow-950/30 border border-yellow-500/30 text-amber-400 text-[6.5px] font-bold tracking-widest uppercase rounded leading-none">
                            ● {apt.status}
                          </span>
                        </div>

                        <div className="text-[9.5px]/relaxed text-neutral-400 space-y-1 font-mono">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="text-neutral-600 text-[7.5px] font-extrabold uppercase tracking-wider">CONTACT:</span>
                            <span className="text-neutral-300 font-sans">{apt.contact || 'N/A'}</span>
                          </div>
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="text-neutral-600 text-[7.5px] font-extrabold uppercase tracking-wider">PREFERRED SLOT:</span>
                            <span className="text-neutral-300 font-sans">{apt.specs}</span>
                          </div>
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="text-neutral-600 text-[7.5px] font-extrabold uppercase tracking-wider">TOPIC:</span>
                            <span className="text-purple-400 tracking-wide font-black uppercase text-[8px]">{apt.problem}</span>
                          </div>
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="text-neutral-600 text-[7.5px] font-extrabold uppercase tracking-wider">SUBMITTED ON:</span>
                            <span className="text-neutral-300 font-sans">{apt.date}</span>
                          </div>
                          {apt.description && (
                            <div className="mt-1.5 p-2 bg-neutral-950/80 border border-neutral-900 rounded-xl text-[9px] text-neutral-300 font-sans whitespace-pre-wrap leading-relaxed">
                              <span className="text-neutral-600 text-[7.5px] font-extrabold uppercase tracking-wider block mb-0.5">PROBLEM DESCRIPTION</span>
                              {apt.description}
                            </div>
                          )}
                          {apt.furtherDetails && apt.furtherDetails !== 'No further details provided.' && (
                            <div className="mt-1 p-2 bg-neutral-950/80 border border-neutral-900 rounded-xl text-[9px] text-neutral-300 font-sans whitespace-pre-wrap leading-relaxed">
                              <span className="text-neutral-600 text-[7.5px] font-extrabold uppercase tracking-wider block mb-0.5">FURTHER DETAILS</span>
                              {apt.furtherDetails}
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Cancel action */}
                      <button
                        type="button"
                        onClick={() => {
                          const filtered = appointments.filter(item => item.id !== apt.id);
                          setAppointments(filtered);
                          localStorage.setItem('shadow_appointments', JSON.stringify(filtered));
                          persistAdminConfigs({ user_appointments: filtered }).catch(() => {});
                        }}
                        className="px-3 py-1.5 font-mono text-[8.5px] bg-red-955/25 border border-red-500/30 hover:border-red-500 text-red-400 hover:bg-neutral-900 transition-all uppercase tracking-widest font-extrabold cursor-pointer rounded-lg shrink-0 self-start md:self-center"
                      >
                        Cancel
                      </button>
                    </div>
                  ))
                )}
              </div>

              {/* Footer cancel controls */}
              <div className="flex flex-col sm:flex-row items-center justify-between pt-4 border-t border-neutral-900 shrink-0 gap-3 font-mono">
                <span className="text-[8px] uppercase tracking-[0.12em] text-neutral-500">
                  OFFLINE SUPPORT DISPATCH // CENTRAL DEPLOY SECURITY
                </span>
                <button
                  type="button"
                  onClick={() => setIsAdminAppointmentsOpen(false)}
                  className="px-4 py-2 bg-neutral-900 hover:bg-neutral-850 text-[#ececec] border border-neutral-800 hover:border-neutral-700 rounded-xl text-[9px] uppercase tracking-[0.15em] font-extrabold transition-colors cursor-pointer font-mono"
                >
                  Close Console
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Admin Keys View Modal */}
      <AnimatePresence>
        {isAdminKeysOpen && (
          <div className="fixed inset-0 bg-black/95 backdrop-blur-md z-50 flex items-center justify-center p-3 md:p-6 overflow-y-auto w-full font-mono" id="admin-keys-view-modal">
            <motion.div 
              initial={{ opacity: 0, scale: 0.96, y: 30 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 30 }}
              transition={{ type: "spring", damping: 25, stiffness: 220 }}
              className="bg-neutral-950 border-2 border-neutral-900 w-full max-w-sm rounded-3xl shadow-2xl relative z-50 overflow-hidden p-6 md:p-8 text-white font-mono flex flex-col"
            >
              <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.01)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.01)_1px,transparent_1px)] bg-[size:24px_24px] pointer-events-none opacity-20" />
              <div className="absolute top-0 left-0 w-8 h-8 border-t-2 border-l-2 border-purple-500/30 rounded-tl-xl pointer-events-none" />
              <div className="absolute top-0 right-0 w-8 h-8 border-t-2 border-r-2 border-purple-500/30 rounded-tr-xl pointer-events-none" />
              <div className="absolute bottom-0 left-0 w-8 h-8 border-b-2 border-l-2 border-purple-500/30 rounded-bl-xl pointer-events-none" />
              <div className="absolute bottom-0 right-0 w-8 h-8 border-b-2 border-r-2 border-purple-500/30 rounded-br-xl pointer-events-none" />

              {/* Header */}
              <div className="flex justify-between items-center mb-6 pb-4 border-b border-neutral-900 relative z-10 font-mono">
                <div className="flex items-center gap-2.5">
                  <div className="relative flex items-center justify-center w-7 h-7 rounded-lg bg-purple-950/40 border border-purple-500/30">
                    <Key size={13} className="text-purple-400 animate-pulse" />
                  </div>
                  <div>
                    <span className="text-xs uppercase tracking-[0.2em] text-purple-400 font-extrabold block font-mono">GUEST KEYS</span>
                    <span className="text-[8px] uppercase tracking-widest text-neutral-500 block font-mono">TEMPORARY CLEARANCE MANAGEMENT</span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setIsAdminKeysOpen(false)}
                  className="p-1.5 hover:bg-neutral-900 text-neutral-400 hover:text-white rounded-lg transition-colors cursor-pointer border border-transparent hover:border-neutral-800"
                >
                  <X size={16} />
                </button>
              </div>

              {/* Main Content Area */}
              <div className="space-y-5 relative z-10 font-mono">
                <div className="bg-[#0b081a]/90 border border-purple-950/50 rounded-xl p-4 flex flex-col gap-3 relative overflow-hidden shadow-inner w-full">
                  <div className="flex items-center justify-between text-[8px] font-bold text-neutral-500 tracking-[0.2em] uppercase font-mono">
                    <span>GUEST DECRYPTOR UTILITY</span>
                    <span className="text-[7px] text-purple-400/90 font-semibold tracking-widest">SECURE SYSTEM</span>
                  </div>
                  
                  <div className="flex flex-col gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        setTempDuration(generatedGuestPasscodeDuration.toString());
                        setIsCustomDurationPopupOpen(true);
                      }}
                      className="w-full py-2.5 bg-purple-950/40 hover:bg-purple-900/40 border border-purple-800/60 hover:border-purple-500/80 text-purple-300 font-mono text-[9px] uppercase font-extrabold tracking-widest rounded-lg transition-all cursor-pointer flex items-center justify-center gap-1.5 active:scale-95"
                    >
                      <Key size={11} />
                      GENERATE GUEST ACCESS KEY
                    </button>
                    
                    <div className="w-full min-w-0 bg-black/60 border border-neutral-900 rounded-lg px-3 py-2 flex items-center justify-between font-mono h-[36px]">
                      <span className="text-[10px] tracking-widest font-black text-purple-400 select-all truncate font-mono">
                        {generatedGuestPasscode || 'STANDBY // NO KEY'}
                      </span>
                      {generatedGuestPasscode && (
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard.writeText(generatedGuestPasscode);
                            // Visual feedback
                            const feedbackId = document.getElementById("key-copy-indicator");
                            if (feedbackId) {
                              feedbackId.innerText = "COPIED";
                              setTimeout(() => { if (feedbackId) feedbackId.innerText = "COPY"; }, 1500);
                            }
                          }}
                          className="text-[8px] font-extrabold uppercase tracking-wider text-neutral-400 hover:text-purple-300 transition-colors duration-200 cursor-pointer p-1 border border-neutral-800 rounded bg-neutral-950 px-2 flex items-center gap-1 active:scale-95"
                          title="Copy generated passcode"
                        >
                          <Copy size={9} />
                          <span id="key-copy-indicator">COPY</span>
                        </button>
                      )}
                    </div>

                    {generatedGuestPasscode && (
                      <div className="text-[8px] uppercase tracking-wider text-emerald-400 font-extrabold flex flex-col items-center justify-center gap-1 mt-1 font-mono w-full text-center">
                        <span className="animate-pulse">● KEY STATUS: ACTIVE / DEPLOYED</span>
                        <span className="text-neutral-500 font-medium text-[7.5px] tracking-wide mt-0.5 uppercase">// VISITOR SESSION CAP: {generatedGuestPasscodeDuration} MINUTES //</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Footer controls */}
              <div className="flex flex-col sm:flex-row items-center justify-between pt-5 border-t border-neutral-900 shrink-0 gap-3 font-mono mt-5">
                <span className="text-[8px] uppercase tracking-[0.12em] text-neutral-700 font-black">
                  ROOT PRIVILEGES REQUIRED
                </span>
                <button
                  type="button"
                  onClick={() => setIsAdminKeysOpen(false)}
                  className="px-4 py-2 bg-neutral-900 hover:bg-neutral-850 text-[#ececec] border border-neutral-800 hover:border-neutral-700 rounded-xl text-[9px] uppercase tracking-[0.15em] font-extrabold transition-colors cursor-pointer font-mono"
                >
                  Close
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Custom Duration Input Popup Modal */}
      <AnimatePresence>
        {isCustomDurationPopupOpen && (
          <div className="fixed inset-0 bg-black/90 backdrop-blur-md z-[10000] flex items-center justify-center p-4 font-mono select-none" id="guest-duration-setup-modal">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ duration: 0.2 }}
              className="bg-neutral-950 border-2 border-purple-500/80 w-full max-w-sm rounded-2xl shadow-[0_0_80px_rgba(168,85,247,0.7),0_0_30px_rgba(139,92,246,0.4)] p-6 text-white relative flex flex-col"
            >
              <div className="absolute top-0 left-0 w-8 h-8 border-t-2 border-l-2 border-purple-400 drop-shadow-[0_0_6px_rgba(168,85,247,0.8)] rounded-tl-xl pointer-events-none" />
              <div className="absolute top-0 right-0 w-8 h-8 border-t-2 border-r-2 border-purple-400 drop-shadow-[0_0_6px_rgba(168,85,247,0.8)] rounded-tr-xl pointer-events-none" />
              <div className="absolute bottom-0 left-0 w-8 h-8 border-b-2 border-l-2 border-purple-400 drop-shadow-[0_0_6px_rgba(168,85,247,0.8)] rounded-bl-xl pointer-events-none" />
              <div className="absolute bottom-0 right-0 w-8 h-8 border-b-2 border-r-2 border-purple-400 drop-shadow-[0_0_6px_rgba(168,85,247,0.8)] rounded-br-xl pointer-events-none" />

              {/* Title Header */}
              <div className="flex items-center gap-2 mb-4 pb-2 border-b border-purple-950/40">
                <Clock size={14} className="text-purple-400 animate-pulse" />
                <h4 className="text-xs font-black uppercase tracking-[0.2em] text-purple-300">
                  VISIT DURATION // SCHEDULER
                </h4>
              </div>

              {/* Desc */}
              <p className="text-[10px] text-neutral-400 leading-normal mb-4">
                SPECIFY THE ALLOTTED VISIT MINUTES FOR THE NEW GUEST ACCESS KEY CODE.
              </p>

              {/* Pre-sets */}
              <div className="grid grid-cols-3 gap-2 mb-4">
                {[
                  { label: "15 MINS", val: 15 },
                  { label: "30 MINS", val: 30 },
                  { label: "1 HOUR", val: 60 },
                  { label: "2 HOURS", val: 120 },
                  { label: "4 HOURS", val: 240 },
                  { label: "8 HOURS", val: 480 },
                ].map((preset) => (
                  <button
                    key={preset.val}
                    type="button"
                    onClick={() => setTempDuration(preset.val.toString())}
                    className={`py-1.5 rounded text-[8px] font-black uppercase tracking-wider border transition-all cursor-pointer ${
                      tempDuration === preset.val.toString()
                        ? 'bg-purple-950/80 border-purple-500 text-purple-300 shadow-[0_0_8px_rgba(168,85,247,0.25)]'
                        : 'bg-neutral-900/40 border-neutral-800 text-neutral-500 hover:text-neutral-300 hover:border-neutral-700'
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>

              {/* Custom input */}
              <div className="space-y-1.5 mb-6">
                <label className="text-[8px] font-bold text-neutral-500 tracking-[0.2em] uppercase block">
                  MANUAL VISIT MINUTES
                </label>
                <div className="relative flex items-center">
                  <input
                    type="number"
                    min="1"
                    max="10080"
                    placeholder="90"
                    value={tempDuration}
                    onChange={(e) => setTempDuration(e.target.value)}
                    className="w-full text-center bg-black/80 border border-neutral-900 focus:border-purple-500 rounded-lg p-2 text-xs font-extrabold text-purple-300 tracking-wider outline-none"
                  />
                  <span className="absolute right-3 text-[9px] text-neutral-600 font-extrabold uppercase font-mono">MINS</span>
                </div>
              </div>

              {/* Actions */}
              <div className="flex gap-2.5">
                <button
                  type="button"
                  onClick={() => setIsCustomDurationPopupOpen(false)}
                  className="flex-1 py-2 bg-neutral-900 border border-neutral-800 text-neutral-400 hover:text-white rounded-lg text-[9px] font-bold uppercase tracking-widest cursor-pointer transition-colors"
                >
                  CANCEL
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const mins = parseInt(tempDuration, 10);
                    if (isNaN(mins) || mins <= 0) {
                      return;
                    }
                    if (setGeneratedGuestPasscodeDuration) {
                      setGeneratedGuestPasscodeDuration(mins);
                    }
                    
                    // Generate code
                    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
                    let code = '';
                    for (let i = 0; i < 8; i++) {
                      code += chars.charAt(Math.floor(Math.random() * chars.length));
                    }
                    if (setGeneratedGuestPasscode) {
                      setGeneratedGuestPasscode(code);
                    }

                    setIsCustomDurationPopupOpen(false);
                  }}
                  className="flex-1 py-2 bg-purple-750/90 hover:bg-purple-700 hover:border-purple-500 border border-purple-800/80 text-white rounded-lg text-[9px] font-bold uppercase tracking-widest cursor-pointer transition-all shadow-md shadow-purple-950/50"
                >
                  GENERATE KEY
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Operative Name Prompt Modal */}
      <AnimatePresence>
        {isNamePromptOpen && (
          <div className="fixed inset-0 bg-black/95 backdrop-blur-md z-50 flex items-center justify-center p-4 w-full" id="shout-box-name-prompt-modal">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              transition={{ type: "spring", damping: 25, stiffness: 220 }}
              className="bg-gradient-to-br from-[#180d38] via-[#3c0e5a] to-[#500c49] border-2 border-amber-400/60 rounded-3xl p-7 w-full max-w-md shadow-[0_0_50px_rgba(245,158,11,0.35)] text-white relative flex flex-col gap-6 overflow-hidden"
            >
              {/* Jolly magical sparkles */}
              <div className="absolute top-3 left-4 text-xs opacity-65 animate-bounce">✨</div>
              <div className="absolute top-4 right-4 text-sm opacity-55 animate-pulse">🌟</div>
              <div className="absolute bottom-5 left-5 text-sm opacity-45 animate-pulse">⚡</div>
              <div className="absolute bottom-4 right-5 text-xs opacity-65 animate-bounce">✨</div>

              {/* Header */}
              <div className="flex items-center justify-between border-b border-white/5 pb-4 relative z-10">
                <div className="flex items-center gap-2.5">
                  <span className="text-lg animate-wiggle">👋</span>
                  <span className="font-extrabold font-sans text-base tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-amber-300 via-rose-400 to-amber-200">
                    Hello whats your name
                  </span>
                </div>
                <button
                  onClick={() => setIsNamePromptOpen(false)}
                  className="p-1.5 hover:bg-white/10 text-neutral-400 hover:text-white transition-all rounded-full cursor-pointer"
                >
                  <X size={15} />
                </button>
              </div>

              {/* Body message & Input section */}
              <div className="text-left relative z-10 flex flex-col gap-4">
                {/* Input block */}
                <div className="text-left space-y-2">
                  <input
                    type="text"
                    value={tempName}
                    onChange={(e) => {
                      setTempName(e.target.value.substring(0, 30));
                      if (nameValidationError) setNameValidationError(null);
                    }}
                    placeholder="Enter your beautiful name..."
                    className="w-full text-left text-sm placeholder:text-neutral-500 text-white bg-black/45 border-2 border-purple-500/30 focus:border-amber-400/80 px-4 py-3.5 rounded-2xl outline-none transition-all font-sans font-medium tracking-wide shadow-inner focus:shadow-[0_0_15px_rgba(245,158,11,0.15)]"
                    autoFocus
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        const finalName = tempName.trim() || 'Anonymous Operative';
                        if (checkRestrictionsText(finalName)) {
                          const nextOffense = offenseCount + 1;
                          setOffenseCount(nextOffense);
                          localStorage.setItem('shout_offense_count', nextOffense.toString());

                          if (nextOffense === 1) {
                            setWarningPopup({
                              title: "Comment not posted.",
                              message: "Your message includes language that violates our community guidelines. Please ensure your future comments are respectful and free of profanity. This is your first warning; please note that we track repeated violations.",
                              violationNumber: 1
                            });
                            setNameValidationError(
                              `Comment not posted.\n\nYour message includes language that violates our community guidelines. Please ensure your future comments are respectful and free of profanity. This is your first warning; please note that we track repeated violations.`
                            );
                          } else if (nextOffense === 2) {
                            setWarningPopup({
                              title: "Action Required:",
                              message: "Final Warning.\nYour recent comment was flagged for inappropriate language. This is your second violation. Please be advised that one more instance of profanity or disparaging remarks will result in the immediate suspension of your commenting privileges.",
                              violationNumber: 2
                            });
                            setNameValidationError(
                              `Action Required:\n\nFinal Warning.\nYour recent comment was flagged for inappropriate language. This is your second violation. Please be advised that one more instance of profanity or disparaging remarks will result in the immediate suspension of your commenting privileges.`
                            );
                          } else {
                            const banPeriod = 24 * 60 * 60 * 1000;
                            const activeBanUntil = Date.now() + banPeriod;
                            setBanUntil(activeBanUntil);
                            localStorage.setItem('shout_ban_until', activeBanUntil.toString());
                            setIsCommentingBanned(true);
                            localStorage.setItem('shout_commenting_banned', 'true');
                            setWarningPopup({
                              title: "Commenting privileges suspended.",
                              message: "Due to repeated violations of our community guidelines regarding profanity and harassment, your ability to post comments has been removed. If you believe this is an error, please contact support.",
                              violationNumber: 3
                            });
                            setNameValidationError(
                              `Commenting privileges suspended.\n\nDue to repeated violations of our community guidelines regarding profanity and harassment, your ability to post comments has been removed. If you believe this is an error, please contact support.`
                            );
                            setTimeout(() => {
                              setIsNamePromptOpen(false);
                            }, 5000);
                          }
                          return;
                        }

                        setNameValidationError(null);
                        setShoutName(finalName);
                        setIsNamePromptOpen(false);
                        setIsShoutBoxOpen(true);
                      }
                    }}
                  />
                  <div className="flex justify-between text-[10px] font-mono text-neutral-400 font-medium px-1">
                    <span>Let's hear it state-wide!</span>
                    <span className={tempName.length >= 25 ? 'text-rose-400' : 'text-amber-400'}>
                      {tempName.length}/30
                    </span>
                  </div>

                  {/* Name Restriction Warning Error display */}
                  {nameValidationError && (
                    <motion.div 
                      initial={{ opacity: 0, y: -5 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="mb-3 p-3 bg-red-950/45 border border-red-500/45 text-red-200 text-xs font-sans rounded-2xl flex items-start gap-2 shadow-[0_0_15px_rgba(239,68,68,0.2)]"
                    >
                      <span className="text-sm shrink-0">⚠️</span>
                      <span className="leading-relaxed font-semibold whitespace-pre-line">{nameValidationError}</span>
                    </motion.div>
                  )}
                </div>
              </div>

              {/* Footer CTA */}
              <div className="flex gap-3 relative z-10 mt-1">
                <button
                  type="button"
                  onClick={() => setIsNamePromptOpen(false)}
                  className="flex-1 py-3 px-4 bg-neutral-900/60 border border-neutral-700 hover:border-amber-400/40 text-neutral-300 hover:text-white font-sans text-xs uppercase font-extrabold tracking-wider transition-all cursor-pointer rounded-2xl active:scale-95 shadow-md"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const finalName = tempName.trim() || 'Anonymous Operative';
                    if (checkRestrictionsText(finalName)) {
                      const nextOffense = offenseCount + 1;
                      setOffenseCount(nextOffense);
                      localStorage.setItem('shout_offense_count', nextOffense.toString());

                      if (nextOffense === 1) {
                        setWarningPopup({
                          title: "Comment not posted.",
                          message: "Your message includes language that violates our community guidelines. Please ensure your future comments are respectful and free of profanity. This is your first warning; please note that we track repeated violations.",
                          violationNumber: 1
                        });
                        setNameValidationError(
                          `Comment not posted.\n\nYour message includes language that violates our community guidelines. Please ensure your future comments are respectful and free of profanity. This is your first warning; please note that we track repeated violations.`
                        );
                      } else if (nextOffense === 2) {
                        setWarningPopup({
                          title: "Action Required:",
                          message: "Final Warning.\nYour recent comment was flagged for inappropriate language. This is your second violation. Please be advised that one more instance of profanity or disparaging remarks will result in the immediate suspension of your commenting privileges.",
                          violationNumber: 2
                        });
                        setNameValidationError(
                          `Action Required:\n\nFinal Warning.\nYour recent comment was flagged for inappropriate language. This is your second violation. Please be advised that one more instance of profanity or disparaging remarks will result in the immediate suspension of your commenting privileges.`
                        );
                      } else {
                        const banPeriod = 24 * 60 * 60 * 1000;
                        const activeBanUntil = Date.now() + banPeriod;
                        setBanUntil(activeBanUntil);
                        localStorage.setItem('shout_ban_until', activeBanUntil.toString());
                        setIsCommentingBanned(true);
                        localStorage.setItem('shout_commenting_banned', 'true');
                        setWarningPopup({
                          title: "Commenting privileges suspended.",
                          message: "Due to repeated violations of our community guidelines regarding profanity and harassment, your ability to post comments has been removed. If you believe this is an error, please contact support.",
                          violationNumber: 3
                        });
                        setNameValidationError(
                          `Commenting privileges suspended.\n\nDue to repeated violations of our community guidelines regarding profanity and harassment, your ability to post comments has been removed. If you believe this is an error, please contact support.`
                        );
                        setTimeout(() => {
                          setIsNamePromptOpen(false);
                        }, 5000);
                      }
                      return;
                    }

                    setNameValidationError(null);
                    setShoutName(finalName);
                    setIsNamePromptOpen(false);
                    setIsShoutBoxOpen(true);
                  }}
                  className="flex-1 py-3 px-4 bg-gradient-to-r from-amber-400 via-rose-500 to-purple-600 hover:brightness-110 active:scale-95 text-white font-sans text-xs uppercase font-extrabold tracking-wider shadow-lg shadow-rose-500/20 transition-all cursor-pointer rounded-2xl"
                >
                  Let's Go! 🚀
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Shout Out Box Modal */}
      <AnimatePresence>
        {isShoutBoxOpen && (
          <div className="fixed inset-0 bg-black/95 backdrop-blur-md z-50 flex items-center justify-center p-2 md:p-4 overflow-y-auto w-full" id="shout-box-modal">
            <motion.div 
              initial={{ opacity: 0, scale: 0.96, y: 30 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 30 }}
              transition={{ type: "spring", damping: 25, stiffness: 220 }}
              className="bg-gradient-to-br from-[#180d38] via-[#3c0e5a] to-[#500c49] border-2 border-amber-400/50 w-full max-w-4xl rounded-3xl shadow-[0_0_60px_rgba(245,158,11,0.25)] relative z-50 overflow-hidden p-4 md:p-6 text-white font-sans flex flex-col max-h-[96vh] md:max-h-[85vh]"
            >
              {/* Jolly magical sparkles */}
              <div className="absolute top-3 left-4 text-xs opacity-65 animate-bounce">✨</div>
              <div className="absolute top-1/4 right-3 text-sm opacity-45 animate-pulse">🌟</div>
              <div className="absolute top-1/2 left-3 text-sm opacity-35 animate-bounce">⚡</div>
              <div className="absolute bottom-4 right-5 text-xs opacity-65 animate-bounce">✨</div>
              <div className="absolute bottom-20 left-4 text-sm opacity-55 animate-pulse">🌟</div>

              {/* Neon background glows */}
              <div className="absolute top-0 right-0 w-80 h-80 bg-amber-500/5 rounded-full blur-[100px] pointer-events-none" />
              <div className="absolute bottom-0 left-0 w-80 h-80 bg-purple-500/10 rounded-full blur-[100px] pointer-events-none" />
              <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.01)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.01)_1px,transparent_1px)] bg-[size:24px_24px] pointer-events-none opacity-20" />

              {/* Close Button at top right of modal */}
              <button
                onClick={() => setIsShoutBoxOpen(false)}
                className="absolute top-4 right-4 p-1.5 border border-[#49226d] bg-[#1e0f3d] hover:border-amber-400 hover:bg-[#341864] text-neutral-300 hover:text-white rounded-full transition-all cursor-pointer z-20 shadow-[0_0_10px_rgba(245,158,11,0.1)]"
              >
                <X size={16} />
              </button>

              {/* Header Title & Subtitle */}
              <div className="text-center mb-4 relative z-10 shrink-0">
                <div className="flex items-center justify-center gap-2 mb-1 flex-wrap">
                  <span className="text-lg animate-wiggle">👋</span>
                  <span className="text-xs text-amber-300 animate-pulse">✨</span>
                  <h3 className="text-lg md:text-xl font-extrabold tracking-[0.12em] bg-gradient-to-r from-amber-300 via-rose-400 to-amber-200 bg-clip-text text-transparent font-sans uppercase">
                    SHOUT OUT BOX
                  </h3>
                  <span className="text-xs text-pink-400 animate-pulse">💖</span>
                  <span className="text-lg">🍷</span>
                </div>
                <p className="text-[11px] md:text-xs text-amber-250/90 font-sans tracking-wide">
                  Whispering sweet secrets to the stars above! ✨
                </p>
              </div>

              {/* Grid content */}
              <div className="grid grid-cols-1 md:grid-cols-12 gap-4 relative z-10 overflow-y-auto md:overflow-hidden no-scrollbar pb-1 flex-1">
                
                {/* Left Panel: DECRYPTED ARCHIVES */}
                <div className="md:col-span-7 flex flex-col h-full md:border-r md:border-white/5 md:pr-4 overflow-hidden">
                  <div className="flex items-center gap-2 mb-2 pb-1 border-b border-white/5 shrink-0">
                    <span className="text-[10px] font-sans font-black tracking-widest text-[#f5debe] uppercase select-none">
                      DECRYPTED ARCHIVES
                    </span>
                    <span className="px-2 py-0.5 bg-amber-400/15 border border-amber-400/30 text-amber-300 text-[8px] font-extrabold font-sans rounded-full leading-none shadow-[0_0_10px_rgba(245,158,11,0.2)]">
                      {shouts.length} SECURE LOGS
                    </span>
                  </div>

                  {/* Scrollable list of archives with a fixed height viewport so scrolling is explicitly guaranteed */}
                  <div className="h-[180px] md:h-[300px] overflow-y-auto pr-1.5 space-y-2 scrollbar-thin scrollbar-thumb-amber-400/20 hover:scrollbar-thumb-amber-400/40 scrollbar-track-transparent">
                    {shouts.length === 0 ? (
                      <div className="h-full flex flex-col items-center justify-center text-center p-6 border-2 border-dashed border-white/5 rounded-2xl bg-black/25">
                        <span className="text-3xl mb-2.5 animate-pulse">🌌</span>
                        <p className="text-xs uppercase font-sans font-extrabold text-[#f5debe]/50 tracking-wider">No active transmissions yet.</p>
                      </div>
                    ) : (
                      shouts.map((shout) => (
                        <div 
                          key={shout.id}
                          className="p-3 px-4 rounded-2xl bg-black/30 hover:bg-black/50 border border-white/5 hover:border-amber-400/20 transition-all duration-300 flex items-start gap-3 group relative shadow-md"
                        >
                          {/* Avatar */}
                          <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 text-base shadow-inner border ${shout.avatarBg}`}>
                            {shout.avatar}
                          </div>
  
                          {/* Content */}
                          <div className="flex-1 min-w-0 pr-24 text-left">
                            <div className="flex items-center gap-2 mb-0.5 flex-wrap">
                              <span className="font-sans font-extrabold text-[13px] text-amber-200 tracking-wide">
                                {shout.name}
                              </span>
                              <span className="text-[9px] font-mono text-neutral-400 uppercase tracking-widest font-semibold">
                                {shout.time === 'now' ? shout.time : getRelativeTime(shout.timestamp)}
                              </span>
                            </div>
                            <p className="text-[12.5px] leading-relaxed text-neutral-200 whitespace-pre-wrap font-sans flex flex-wrap items-center gap-1">
                              {renderMessageWithStickers(shout.message)}
                            </p>
                          </div>
  
                          {/* Delete action */}
                          <button 
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setDeleteShoutId(shout.id);
                              setShowDeleteShoutPasswordModal(true);
                            }}
                            className="absolute right-16 top-1/2 -translate-y-1/2 flex items-center justify-center p-1.5 rounded-xl border border-red-500/20 hover:border-red-500/50 hover:bg-red-950/20 bg-black/40 text-red-400 hover:text-red-300 transition-all duration-300 cursor-pointer"
                            title="Delete transmission"
                          >
                            <Trash2 size={11} className="transition-transform duration-300 hover:scale-110" />
                          </button>

                          {/* Like action */}
                          <button 
                            onClick={() => handleLikeShout(shout.id)}
                            className={`absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-1 px-2.5 py-1 rounded-xl border text-[10px] font-sans font-bold transition-all duration-300 cursor-pointer ${
                              shout.likedByUser 
                                ? 'bg-gradient-to-r from-amber-400 via-rose-500 to-purple-600 border-none text-white shadow-[0_0_12px_rgba(245,158,11,0.25)] scale-105' 
                                : 'bg-black/40 border-white/5 hover:border-[#49226d] text-neutral-300 hover:text-white'
                            }`}
                          >
                            <span className={`text-[10px] transition-transform duration-300 ${shout.likedByUser ? 'scale-110 filter drop-shadow-[0_0_3px_rgba(255,255,255,0.5)]' : 'group-hover:scale-110'}`}>🖤</span>
                            <span>{shout.likes}</span>
                          </button>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                {/* Right Panel: Form with ban capability and validation error warnings */}
                <div className="md:col-span-5 flex flex-col h-full overflow-hidden">
                  {shoutSuccessCountdown !== null ? (
                    <motion.div 
                      key="shout-success-view"
                      initial={{ opacity: 0, scale: 0.95 }}
                      animate={{ opacity: 1, scale: 1 }}
                      className="h-full flex flex-col items-center justify-center p-4 border border-amber-400/20 bg-black/35 text-center rounded-2xl space-y-4 my-auto shadow-lg"
                    >
                      <div className="relative">
                        <div className="absolute inset-0 bg-amber-400/20 rounded-full blur-xl animate-pulse" />
                        <div className="w-12 h-12 bg-[#180d38] rounded-full border border-amber-400/30 flex items-center justify-center relative z-10 animate-bounce">
                          <CheckCircle className="text-amber-400 w-7 h-7" />
                        </div>
                      </div>
                      
                      <div>
                        <h4 className="text-amber-300 font-sans font-black text-[11px] tracking-[0.2em] uppercase mb-1">
                          DISPATCH CONFIRMED 🚀
                        </h4>
                        <p className="text-[11px] text-neutral-200 font-sans leading-relaxed px-1">
                          Your secret message has been broadcasted successfully!
                        </p>
                      </div>
 
                      <div className="w-full bg-black/45 border border-purple-500/20 p-2.5 rounded-xl flex flex-col items-center justify-center font-sans text-[9px] space-y-1 shadow-inner">
                        <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-300 to-rose-450 font-black uppercase tracking-widest animate-pulse">
                          Auto-Closing Interface
                        </span>
                        <div className="flex items-center gap-1 text-neutral-305">
                          <span>Returning to system hub in</span>
                          <span className="text-amber-300 font-black text-[10px] px-1.5 py-0.5 bg-[#180d38] border border-amber-400/20 rounded-lg leading-none">
                            {shoutSuccessCountdown}s
                          </span>
                        </div>
                      </div>
 
                      <button
                        type="button"
                        onClick={() => setIsShoutBoxOpen(false)}
                        className="px-4 py-2 bg-neutral-900 border border-neutral-700 hover:border-amber-400 text-neutral-200 hover:text-white rounded-xl text-[9px] uppercase tracking-widest font-black transition-all cursor-pointer text-center font-sans active:scale-95 shadow-md"
                      >
                        CLOSE NOW
                      </button>
                    </motion.div>
                  ) : isCommentingBanned ? (
                    <div className="h-full flex flex-col items-center justify-center p-4 border border-dashed border-red-500/35 bg-red-950/20 text-center rounded-2xl space-y-3 my-auto">
                      <div className="w-12 h-12 bg-red-950/40 rounded-full border border-red-500/30 flex items-center justify-center mb-1 shadow-[0_0_15px_rgba(239,68,68,0.15)] animate-pulse">
                        <span className="text-xl">☠️</span>
                      </div>
                      <h4 className="text-red-400 font-sans font-black text-[11px] tracking-[0.15em] uppercase">Commenting privileges suspended.</h4>
                      <p className="text-[11px] text-neutral-200 font-sans leading-relaxed px-1 whitespace-pre-line">
                        Due to repeated violations of our community guidelines regarding profanity and harassment, your ability to post comments has been removed. If you believe this is an error, please contact support.
                      </p>
                    </div>
                  ) : (
                    <form onSubmit={handlePostShout} className="flex flex-col text-left justify-between h-full overflow-hidden">
                      <div className="flex flex-col h-full justify-between">
                        <div>
                          <div className="mb-1.5 pb-1 border-b border-white/5 flex justify-between items-center shrink-0">
                            <span className="text-[10px] font-sans font-black tracking-widest text-[#f5debe] uppercase">
                              INITIALIZE CIPHER
                            </span>
                            <span className="text-[8px] font-sans text-amber-300 font-bold uppercase tracking-wider">
                              LIMIT: MAX 3 SENTENCES
                            </span>
                          </div>
    
                          {/* Textarea */}
                          <div className="relative mb-2">
                            <textarea
                              value={shoutMessage}
                              onChange={(e) => {
                                setShoutMessage(e.target.value.substring(0, 300));
                                if (shoutValidationError) setShoutValidationError(null);
                              }}
                              placeholder="Whisper your coded transmission here... (Maximum 3 sentences only, negative comments & profanity are restricted)"
                              maxLength={300}
                              className="w-full h-24 md:h-[105px] text-left text-[13px] placeholder:text-neutral-500 text-white bg-black/45 border-2 border-purple-500/25 focus:border-amber-400/70 p-3 pr-8 rounded-2xl outline-none transition-all no-scrollbar resize-none font-sans leading-relaxed"
                            />
                            
                            {/* Character Counter */}
                            <div className="absolute bottom-2 right-2.5 font-mono text-[8.5px] text-[#f5debe]/60 tracking-wider">
                              {shoutMessage.length}/300
                            </div>
    
                            {/* Left smiley decoration */}
                            <div className="absolute bottom-2 left-2.5 text-[#f5debe]/0">
                              <Smile size={12} className="opacity-70" />
                            </div>
                          </div>
   
                          {/* Restriction Error Message display */}
                          {shoutValidationError && (
                            <motion.div 
                              initial={{ opacity: 0, y: -5 }}
                              animate={{ opacity: 1, y: 0 }}
                              className="mb-2 p-2.5 bg-red-950/40 border border-red-500/40 text-red-200 text-[11px] font-sans rounded-xl flex items-start gap-2 shadow-[0_0_15px_rgba(239,68,68,0.2)]"
                            >
                              <span className="text-[12px] shrink-0">⚠️</span>
                              <span className="leading-relaxed font-semibold whitespace-pre-line">{shoutValidationError}</span>
                            </motion.div>
                          )}
    
                          {/* Submit Button & Footer message */}
                          <div className="mb-2.5 flex flex-col items-center w-full">
                            {isPostingShout ? (
                              <div className="flex items-center gap-2.5 py-1 font-sans">
                                {/* Circular Progress Loader */}
                                <div className="relative flex items-center justify-center w-8 h-8">
                                  {/* Outer rotating ring */}
                                  <div className="absolute inset-0 rounded-full border border-dashed border-amber-400/20 animate-spin [animation-duration:10s]" />
                                  
                                  {/* Inner SVG Circular Progress */}
                                  <svg className="w-6 h-6 transform -rotate-90" viewBox="0 0 80 80">
                                    {/* Background Track */}
                                    <circle
                                      cx="40"
                                      cy="40"
                                      r="34"
                                      className="stroke-neutral-900"
                                      strokeWidth="5"
                                      fill="transparent"
                                    />
                                    {/* Foreground Progress */}
                                    <circle
                                      cx="40"
                                      cy="40"
                                      r="34"
                                      className="stroke-amber-400 transition-all duration-100 ease-out"
                                      strokeWidth="5"
                                      fill="transparent"
                                      strokeDasharray="213.6"
                                      strokeDashoffset={213.6 * (1 - postingShoutProgress / 100)}
                                      strokeLinecap="round"
                                    />
                                  </svg>
                                  
                                  {/* Center text showing percentage */}
                                  <div className="absolute flex flex-col items-center justify-center font-sans">
                                    <span className="text-[7px] font-black text-amber-300 leading-none">
                                      {postingShoutProgress}%
                                    </span>
                                  </div>
                                </div>
                                <span className="text-[7.5px] uppercase tracking-[0.15em] text-amber-300 font-extrabold animate-pulse">DISPATCHING TRANSMISSION...</span>
                              </div>
                            ) : (
                              <button
                                type="submit"
                                disabled={!shoutMessage.trim()}
                                className="w-full py-2.5 bg-gradient-to-r from-amber-400 via-rose-500 to-purple-600 hover:brightness-110 active:scale-95 text-white font-sans text-[11px] font-extrabold uppercase tracking-wider flex items-center justify-center gap-2 transition-all duration-300 rounded-xl cursor-pointer shadow-lg shadow-rose-500/15"
                              >
                                <span>✨</span>
                                <span>Send to shadows</span>
                              </button>
                            )}
    
                            <div className="mt-1 text-[8px] text-neutral-300 uppercase tracking-widest text-center font-sans">
                              Stay disguised in the deep shadows. 🔮
                            </div>
                          </div>
                        </div>
   
                        {/* Runes / Stickers toggler */}
                        <div className="mb-0 flex-1 flex flex-col overflow-hidden min-h-0">
                          <div className="flex items-center justify-between mb-1.5 shrink-0">
                            <span className="text-[9px] font-sans tracking-[0.15em] uppercase text-[#f5debe]/60 font-black">
                              CHOOSE ASSET
                            </span>
                            <div className="flex gap-1 bg-black/45 p-0.5 rounded-full border border-purple-500/10">
                              <button
                                type="button"
                                onClick={() => setShoutAssetTab('emojis')}
                                className={`px-2 py-0.5 rounded-full text-[8.5px] font-sans font-black uppercase tracking-wider transition-all duration-300 cursor-pointer ${
                                  shoutAssetTab === 'emojis'
                                    ? 'bg-gradient-to-r from-amber-400 to-rose-500 text-white shadow-[0_0_8px_rgba(245,158,11,0.25)]'
                                    : 'text-neutral-400 hover:text-neutral-200'
                                }`}
                              >
                                Emojis 🔮
                              </button>
                              <button
                                type="button"
                                onClick={() => setShoutAssetTab('stickers')}
                                className={`px-2 py-0.5 rounded-full text-[8.5px] font-sans font-black uppercase tracking-wider transition-all duration-300 cursor-pointer ${
                                  shoutAssetTab === 'stickers'
                                    ? 'bg-gradient-to-r from-amber-400 to-rose-500 text-white shadow-[0_0_8px_rgba(245,158,11,0.25)]'
                                    : 'text-neutral-400 hover:text-neutral-200'
                                }`}
                              >
                                Stickers ✨
                              </button>
                            </div>
                          </div>
  
                          {shoutAssetTab === 'emojis' ? (
                            <div className="flex flex-wrap gap-1 justify-start overflow-y-auto max-h-[140px] md:max-h-[110px] no-scrollbar">
                              {[
                                { char: '🔥', label: 'abyss flame' },
                                { char: '🖤', label: 'shadow heart' },
                                { char: '🔮', label: 'mystery essence' },
                                { char: '🗡️', label: 'magic blade' },
                                { char: '🐺', label: 'beast power' },
                                { char: '⭐', label: 'theatrical star' },
                                { char: '✨', label: 'abyssal spark' },
                                { char: '🕶️', label: 'shadows' },
                                { char: '🍷', label: 'gamma sherry' },
                                { char: '💯', label: 'max magical force' },
                                { char: '😈', label: 'mischievous devil' },
                                { char: '😎', label: 'cool operative' },
                                { char: '😏', label: 'smug mastermind' },
                                { char: '🤫', label: 'silent whisperer' },
                                { char: '🧐', label: 'critical intellect' },
                                { char: '💀', label: 'dead cold' },
                                { char: '👽', label: 'mysterious presence' },
                                { char: '👾', label: 'cyber code' },
                                { char: '🤖', label: 'autonomous bot' },
                                { char: '😜', label: 'wild play' },
                                { char: '🤘', label: 'abyssal horns' },
                                { char: '🖖', label: 'shadow salute' },
                                { char: '🫵', label: 'commanding focus' },
                                { char: '👊', label: 'impact punch' },
                                { char: '✊', label: 'garden sign' },
                                { char: '✌️', label: 'dual blades victory' },
                                { char: '🤞', label: 'infinite possibilities' },
                                { char: '🤝', label: 'mitsugoshi deal' },
                                { char: '👏', label: 'elegant applause' },
                                { char: '🙏', label: 'atomic prayer' },
                                { char: '✍️', label: 'beta scribe' }
                              ].map((emoji) => (
                                <button
                                  key={emoji.char}
                                  type="button"
                                  onClick={() => {
                                    if (shoutMessage.length + emoji.char.length <= 300) {
                                      setShoutMessage(prev => prev + emoji.char);
                                      if (shoutValidationError) setShoutValidationError(null);
                                    }
                                  }}
                                  className="w-6 h-6 rounded-lg bg-black/40 hover:bg-black/60 border border-purple-500/10 hover:border-amber-400/40 flex items-center justify-center text-xs hover:scale-110 active:scale-95 transition-all cursor-pointer"
                                  title={emoji.label}
                                >
                                  {emoji.char}
                                </button>
                              ))}
                            </div>
                          ) : (
                            <div className="grid grid-cols-3 gap-1.5 justify-items-stretch overflow-y-auto pr-0.5 max-h-[145px] md:max-h-[112px] no-scrollbar pb-1">
                              {[
                                { id: 'shadow_crossed', name: 'Shadow Crossed Arms', img: shadowChibiSticker, label: 'Crossed Arms 🖤' },
                                { id: 'cid_chibi', name: 'Cid Chibi', img: shadowChibiAvatar, label: 'Cid Chibi ⭐' },
                                { id: 'shadow_mask', name: 'Shadow Mask', img: shadowChibiNoText, label: 'Shadow Mask 🔮' },
                                { id: 'alpha_chibi', name: 'Alpha Chibi', img: alphaChibi, label: 'Alpha Chibi 🧬' },
                                { id: 'beta_chibi', name: 'Beta Chibi', img: betaChibi, label: 'Beta Chibi 📖' },
                                { id: 'gamma_chibi', name: 'Gamma Chibi', img: gammaChibi, label: 'Gamma Chibi 💰' },
                                { id: 'delta_chibi', name: 'Delta Chibi', img: deltaChibi, label: 'Delta Chibi 🐺' },
                                { id: 'epsilon_chibi', name: 'Epsilon Chibi', img: epsilonChibi, label: 'Epsilon Chibi 🎻' },
                                { id: 'zeta_chibi', name: 'Zeta Chibi', img: zetaChibi, label: 'Zeta Chibi 🗡️' }
                              ].map((sticker) => (
                                <button
                                  key={sticker.id}
                                  type="button"
                                  onClick={() => {
                                    const format = ` [Sticker: ${sticker.name}]`;
                                    if (shoutMessage.length + format.length <= 300) {
                                      setShoutMessage(prev => prev + format);
                                      if (shoutValidationError) setShoutValidationError(null);
                                    }
                                  }}
                                  className="group flex flex-col items-center justify-center p-1 rounded-xl bg-black/45 hover:bg-black/60 border border-purple-500/20 hover:border-amber-400/70 transition-all duration-300 cursor-pointer shadow-md text-center w-full h-[74px]"
                                  title={sticker.name}
                                >
                                  <div className="w-8 h-8 rounded-lg bg-[#1e0f3d]/60 border border-purple-500/15 flex items-center justify-center overflow-hidden relative mb-1 shrink-0">
                                    <div className="absolute inset-0 bg-purple-500/5 rounded-full blur-md group-hover:bg-amber-400/10 transition-colors" />
                                    <img 
                                      src={sticker.img} 
                                      alt={sticker.name} 
                                      className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300" 
                                      referrerPolicy="no-referrer"
                                    />
                                  </div>
                                  <span className="text-[7px] font-black uppercase text-amber-300/85 group-hover:text-amber-200 tracking-wider truncate w-full px-0.5">
                                    {sticker.label}
                                  </span>
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    </form>
                  )}
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Shadow Tech Home Page: 100% 5_57ef3403.png */}
      <div className="w-full h-screen supports-[height:100dvh]:h-[100dvh] bg-[#010510] relative z-10 select-none overflow-hidden flex flex-col landscape:flex-row items-center justify-center">
        {/* Ambient blurred backdrop for portrait viewports */}
        {!techHeroFailed && (
          <img
            src={techHeroSrc}
            alt=""
            aria-hidden="true"
            referrerPolicy="no-referrer"
            className="hidden portrait:block absolute inset-0 w-full h-full object-cover scale-110 blur-2xl opacity-45 pointer-events-none select-none"
          />
        )}

        <div className="relative w-full landscape:h-full portrait:aspect-[1671/941] portrait:max-h-full overflow-hidden">
          {!techHeroFailed ? (
            <img
              src={techHeroSrc}
              alt="Shadow Tech — System Operations"
              referrerPolicy="no-referrer"
              draggable={false}
              onError={() => {
                if (!techHeroRetried) {
                  setTechHeroRetried(true);
                  setTechHeroSrc(`/assets/aistudio/5_57ef3403.webp?v=${Date.now()}`);
                } else {
                  setTechHeroFailed(true);
                }
              }}
              className="w-full h-full object-fill block select-none pointer-events-none"
            />
          ) : (
            <div className="w-full h-full flex flex-col justify-between p-6 sm:p-10 bg-gradient-to-br from-[#020818] via-[#010510] to-[#0a061c] text-white">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-cyan-500/25 pb-4">
                <div>
                  <span className="text-[10px] font-mono tracking-[0.25em] text-cyan-400 uppercase">[ SYSTEM OPERATIONS ]</span>
                  <h1 className="text-2xl sm:text-3xl font-black uppercase tracking-wide">
                    SHADOW <span className="text-cyan-400">TECH</span>
                  </h1>
                </div>
                <div className="flex flex-wrap items-center gap-2 text-xs font-bold uppercase">
                  <button
                    type="button"
                    onClick={() => onLogout?.()}
                    className="px-3.5 py-2 rounded-lg border border-cyan-400/40 bg-cyan-950/50 hover:bg-cyan-900/60 text-cyan-100 cursor-pointer"
                  >
                    Home
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsAppointmentModalOpen(true);
                      setAptStep(1);
                    }}
                    className="px-3.5 py-2 rounded-lg border border-cyan-400/40 bg-cyan-950/50 hover:bg-cyan-900/60 text-cyan-100 cursor-pointer"
                  >
                    Book A Service
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsSuggestionMinimized(false);
                      setIsSuggestionModalOpen(true);
                    }}
                    className="px-3.5 py-2 rounded-lg border border-cyan-400/40 bg-cyan-950/50 hover:bg-cyan-900/60 text-cyan-100 cursor-pointer"
                  >
                    Suggestions
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (isAuthenticated) setIsModalOpen(true);
                      else setShowPasswordModal(true);
                    }}
                    className="px-3.5 py-2 rounded-lg border border-purple-400/40 bg-purple-950/50 hover:bg-purple-900/60 text-purple-100 cursor-pointer"
                  >
                    Admin Console
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 my-auto py-4 items-start">
                {SHADOW_SERVICES.map((svc, idx) => {
                  const isCyan = idx % 2 === 0;
                  const isRevealed = hoveredServiceId === svc.id || tappedServiceId === svc.id;
                  return (
                    <button
                      key={svc.id}
                      type="button"
                      data-service-card-trigger="true"
                      data-service-id={svc.id}
                      aria-expanded={isRevealed}
                      onPointerDown={(e) => {
                        lastServicePointerTypeRef.current = e.pointerType || 'mouse';
                      }}
                      onPointerEnter={(e) => {
                        lastServicePointerTypeRef.current = e.pointerType || 'mouse';
                        if (e.pointerType !== 'touch') {
                          setHoveredServiceId(svc.id);
                        }
                      }}
                      onPointerLeave={(e) => {
                        if (e.pointerType !== 'touch') {
                          setHoveredServiceId((prev) => (prev === svc.id ? null : prev));
                        }
                      }}
                      onMouseLeave={() => {
                        setHoveredServiceId((prev) => (prev === svc.id ? null : prev));
                      }}
                      onFocus={(e) => {
                        if (e.currentTarget.matches(':focus-visible')) {
                          setHoveredServiceId(svc.id);
                        }
                      }}
                      onBlur={() => {
                        setHoveredServiceId((prev) => (prev === svc.id ? null : prev));
                      }}
                      onClick={() => {
                        if (isTouchServiceInteraction()) {
                          setTappedServiceId((prev) => (prev === svc.id ? null : svc.id));
                        }
                      }}
                      className={`p-4 rounded-xl border text-left transition-all duration-200 cursor-pointer ${
                        isRevealed
                          ? isCyan
                            ? 'border-cyan-400/75 bg-[#061838]/95 shadow-[0_0_22px_rgba(34,211,238,0.25)]'
                            : 'border-purple-400/75 bg-[#0e0b2e]/95 shadow-[0_0_22px_rgba(168,85,247,0.25)]'
                          : 'border-cyan-400/35 bg-[#041028]/85 hover:bg-[#071a3f]'
                      }`}
                    >
                      <div className="text-sm font-black uppercase text-white">{svc.title}</div>
                      <div className="text-[11px] text-slate-300 mt-1">{svc.description}</div>
                      <div
                        className={`grid transition-all duration-200 ease-out ${
                          isRevealed ? 'grid-rows-[1fr] opacity-100 mt-2.5' : 'grid-rows-[0fr] opacity-0 mt-0'
                        }`}
                      >
                        <ul className="overflow-hidden space-y-1 text-[11px] text-slate-200 border-t border-cyan-400/25 pt-2">
                          {svc.details.map((item) => (
                            <li key={item} className="flex items-start gap-1.5">
                              <span className={`text-[9px] mt-0.5 shrink-0 ${isCyan ? 'text-cyan-400' : 'text-purple-400'}`}>◆</span>
                              <span>{item}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center justify-between gap-3 pt-2 border-t border-cyan-500/20">
                <button
                  type="button"
                  onClick={() => {
                    setTechHeroFailed(false);
                    setTechHeroRetried(false);
                    setTechHeroSrc(`/assets/aistudio/5_57ef3403.webp?v=${Date.now()}`);
                  }}
                  className="text-xs text-slate-400 hover:text-white cursor-pointer"
                >
                  Retry Artwork
                </button>
                <button
                  type="button"
                  onClick={() => onToggleChat?.()}
                  className="px-5 py-2.5 rounded-full bg-gradient-to-r from-fuchsia-600 to-purple-600 hover:brightness-110 text-xs font-extrabold uppercase tracking-wider cursor-pointer"
                >
                  Send Message
                </button>
              </div>
            </div>
          )}

          {!techHeroFailed && (
            <>
          {/* 1. HOME Button Hotspot -> Goes straight to Shadow Hub */}
          <button
            type="button"
            onClick={() => {
              if (onLogout) {
                onLogout();
              }
            }}
            aria-label="Home — Return to Shadow Hub"
            title="Home — Shadow Hub"
            style={{ left: '33.0%', top: '1.8%', width: '10.0%', height: '6.2%' }}
            className="absolute z-20 cursor-pointer bg-transparent hover:bg-cyan-400/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 rounded-lg transition-colors"
          />

          {/* 2. BOOK A SERVICE Button Hotspot */}
          <button
            type="button"
            onClick={() => {
              setIsAppointmentModalOpen(true);
              setAptStep(1);
            }}
            aria-label="Book A Service"
            title="Book A Service"
            style={{ left: '46.5%', top: '1.8%', width: '16.5%', height: '6.2%' }}
            className="absolute z-20 cursor-pointer bg-transparent hover:bg-cyan-400/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 rounded-lg transition-colors"
          />

          {/* 3. SUGGESTIONS Button Hotspot */}
          <button
            type="button"
            onClick={() => {
              setIsSuggestionMinimized(false);
              setIsSuggestionModalOpen(true);
            }}
            aria-label="Suggestions"
            title="Suggestions"
            style={{ left: '65.5%', top: '1.8%', width: '15.0%', height: '6.2%' }}
            className="absolute z-20 cursor-pointer bg-transparent hover:bg-cyan-400/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 rounded-lg transition-colors"
          />

          {/* 4. ADMIN CONSOLE Button Hotspot */}
          <button
            type="button"
            onClick={() => {
              if (isAuthenticated) {
                setIsModalOpen(true);
              } else {
                setShowPasswordModal(true);
              }
            }}
            aria-label="Admin Console"
            title="Admin Console"
            style={{ left: '83.0%', top: '1.8%', width: '15.5%', height: '6.2%' }}
            className="absolute z-20 cursor-pointer bg-transparent hover:bg-cyan-400/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 rounded-lg transition-colors"
          />

          {/* Lock Admin Indicator Button when authenticated as non-primary admin */}
          {isAuthenticated && !isAdmin && (
            <button
              type="button"
              onClick={() => {
                setIsAuthenticated(false);
                setIsModalOpen(false);
              }}
              style={{ left: '83.5%', top: '11.2%' }}
              className="absolute z-30 inline-flex items-center px-3 py-1 text-[11px] font-mono font-bold uppercase tracking-wider text-red-200 bg-red-950/85 hover:bg-red-900 border border-red-400/60 rounded transition-colors cursor-pointer whitespace-nowrap"
            >
              Lock Admin
            </button>
          )}

          {/* Entering Arsenal Progress Indicator (when launched from Service Details) */}
          {isEnteringArchive && (
            <div
              style={{ left: '50%', top: '12.5%' }}
              className="absolute -translate-x-1/2 z-40 px-3 py-2 bg-[#041024]/95 border border-cyan-400/70 rounded-lg flex items-center gap-2.5 shadow-[0_4px_24px_rgba(34,211,238,0.35)] backdrop-blur-md pointer-events-none whitespace-nowrap"
            >
              <div className="relative flex items-center justify-center w-7 h-7 shrink-0">
                <svg className="w-7 h-7 transform -rotate-90" viewBox="0 0 80 80">
                  <circle cx="40" cy="40" r="34" className="stroke-slate-900" strokeWidth="6" fill="transparent" />
                  <circle
                    cx="40"
                    cy="40"
                    r="34"
                    className="stroke-cyan-400 transition-all duration-100 ease-out"
                    strokeWidth="6"
                    fill="transparent"
                    strokeDasharray="213.6"
                    strokeDashoffset={213.6 * (1 - enteringArchiveProgress / 100)}
                    strokeLinecap="round"
                  />
                </svg>
                <span className="absolute text-[8px] font-mono font-bold text-cyan-200 leading-none tabular-nums">
                  {enteringArchiveProgress}%
                </span>
              </div>
              <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-cyan-100">
                Entering Arsenal...
              </span>
            </div>
          )}

          {/* Service Card Hotspots: SYSTEM REPAIR, HARDWARE & SETUP ASSISTANT, OPTIMIZATION, DATA MANAGEMENT */}
          {[
            {
              id: 'system-repair',
              ariaLabel: 'System Repair',
              left: '43.2%',
              width: '13.4%',
              accent: 'cyan' as const,
            },
            {
              id: 'hardware-setup',
              ariaLabel: 'Hardware & Setup Assistant',
              left: '57.3%',
              width: '13.3%',
              accent: 'purple' as const,
            },
            {
              id: 'optimization',
              ariaLabel: 'Optimization',
              left: '71.4%',
              width: '13.3%',
              accent: 'cyan' as const,
            },
            {
              id: 'data-management',
              ariaLabel: 'Data Management',
              left: '85.5%',
              width: '13.3%',
              accent: 'purple' as const,
            },
          ].map((card) => {
            const svc = SHADOW_SERVICES.find((s) => s.id === card.id)!;
            const isRevealed = hoveredServiceId === card.id || tappedServiceId === card.id;
            const isCyan = card.accent === 'cyan';

            return (
              <button
                key={card.id}
                type="button"
                data-service-card-trigger="true"
                data-service-id={card.id}
                aria-expanded={isRevealed}
                aria-label={card.ariaLabel}
                title={card.ariaLabel}
                onPointerDown={(e) => {
                  lastServicePointerTypeRef.current = e.pointerType || 'mouse';
                }}
                onPointerEnter={(e) => {
                  lastServicePointerTypeRef.current = e.pointerType || 'mouse';
                  if (e.pointerType !== 'touch') {
                    setHoveredServiceId(card.id);
                  }
                }}
                onPointerLeave={(e) => {
                  if (e.pointerType !== 'touch') {
                    setHoveredServiceId((prev) => (prev === card.id ? null : prev));
                  }
                }}
                onMouseLeave={() => {
                  setHoveredServiceId((prev) => (prev === card.id ? null : prev));
                }}
                onFocus={(e) => {
                  if (e.currentTarget.matches(':focus-visible')) {
                    setHoveredServiceId(card.id);
                  }
                }}
                onBlur={() => {
                  setHoveredServiceId((prev) => (prev === card.id ? null : prev));
                }}
                onClick={() => {
                  if (isTouchServiceInteraction()) {
                    setTappedServiceId((prev) => (prev === card.id ? null : card.id));
                  }
                }}
                style={{
                  left: card.left,
                  top: '52.8%',
                  width: card.width,
                  ...(card.id === 'system-repair' ? { height: '26.5%' } : { minHeight: '26.5%' }),
                }}
                className={`absolute cursor-pointer rounded-2xl text-left flex flex-col justify-start transition-all duration-200 ease-out focus-visible:outline-none focus-visible:ring-2 ${
                  isCyan ? 'focus-visible:ring-cyan-300' : 'focus-visible:ring-purple-300'
                } ${
                  isRevealed
                    ? card.id === 'system-repair'
                      ? 'z-30 bg-transparent border border-transparent shadow-[0_0_24px_rgba(34,211,238,0.3),0_0_16px_rgba(168,85,247,0.22)]'
                      : isCyan
                        ? 'z-30 bg-transparent landscape:bg-[#040e24]/95 landscape:backdrop-blur-md border border-cyan-400/80 shadow-[inset_0_0_24px_rgba(34,211,238,0.28),0_0_22px_rgba(34,211,238,0.26)]'
                        : 'z-30 bg-transparent landscape:bg-[#090822]/95 landscape:backdrop-blur-md border border-purple-400/80 shadow-[inset_0_0_24px_rgba(168,85,247,0.28),0_0_22px_rgba(168,85,247,0.26)]'
                    : isCyan
                      ? 'z-20 bg-transparent border border-transparent hover:bg-cyan-400/10 hover:shadow-[inset_0_0_24px_rgba(34,211,238,0.22)]'
                      : 'z-20 bg-transparent border border-transparent hover:bg-purple-400/10 hover:shadow-[inset_0_0_24px_rgba(168,85,247,0.22)]'
                }`}
              >
                {card.id === 'system-repair' ? (
                  <div
                    aria-hidden={!isRevealed}
                    className={`hidden landscape:block absolute inset-0 w-full h-full overflow-hidden rounded-2xl transition-all duration-200 ease-out ${
                      isRevealed
                        ? 'opacity-100 scale-100'
                        : 'opacity-0 scale-[0.98] pointer-events-none'
                    }`}
                  >
                    <svg
                      viewBox="20 28 1132 1164"
                      preserveAspectRatio="none"
                      role="img"
                      aria-label="System Repair"
                      className="w-full h-full block select-none pointer-events-none rounded-2xl"
                    >
                      <image
                        href="/assets/aistudio/image_ee9fd3a8.png"
                        x="0"
                        y="0"
                        width="1174"
                        height="1340"
                        preserveAspectRatio="none"
                      />
                    </svg>
                  </div>
                ) : (
                  <div
                    aria-hidden={!isRevealed}
                    className={`hidden landscape:block w-full overflow-hidden rounded-2xl transition-all duration-200 ease-out ${
                      isRevealed
                        ? 'max-h-[520px] opacity-100 translate-y-0'
                        : 'max-h-0 opacity-0 translate-y-1 pointer-events-none'
                    }`}
                  >
                    <div className="p-2 sm:p-2.5 lg:p-3">
                      <div className="flex items-center justify-between gap-1.5">
                        <span
                          className={`text-[9px] lg:text-[10.5px] xl:text-xs font-black uppercase tracking-wide leading-tight ${
                            isCyan ? 'text-cyan-200' : 'text-purple-200'
                          }`}
                        >
                          {svc.title}
                        </span>
                      </div>
                      <div
                        className={`h-px w-full my-1.5 bg-gradient-to-r ${
                          isCyan ? 'from-cyan-400/60 via-cyan-400/20 to-transparent' : 'from-purple-400/60 via-fuchsia-400/20 to-transparent'
                        }`}
                      />
                      <p className="text-[9px] lg:text-[10px] xl:text-[11px] text-slate-100/95 leading-snug font-medium">
                        {svc.description}
                      </p>
                      <ul className="mt-1.5 space-y-1">
                        {svc.details.map((detail) => (
                          <li
                            key={detail}
                            className="flex items-start gap-1.5 text-[8.5px] lg:text-[9.5px] xl:text-[10.5px] text-slate-200/90 leading-tight"
                          >
                            <span
                              className={`text-[8px] mt-[1px] shrink-0 ${
                                isCyan ? 'text-cyan-400 drop-shadow-[0_0_6px_rgba(34,211,238,0.75)]' : 'text-purple-400 drop-shadow-[0_0_6px_rgba(192,132,252,0.75)]'
                              }`}
                            >
                              ◆
                            </span>
                            <span>{detail}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                )}
              </button>
            );
          })}

          {/* Live Chat: Send Message Button Hotspot (replaces floating chathead on Shadow Tech Home) */}
          <button
            type="button"
            onClick={() => onToggleChat?.()}
            aria-label="Send Message — Live Chat with Shadow Tech"
            title="Send Message — Live Chat"
            style={{
              left: '82.0%',
              top: '81.8%',
              width: '16.0%',
              height: '7.0%',
            }}
            className="absolute z-20 cursor-pointer bg-transparent hover:bg-fuchsia-400/15 hover:shadow-[0_0_24px_rgba(192,38,211,0.45)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fuchsia-300 rounded-full transition-all"
          />
            </>
          )}
        </div>

        {/* Portrait/Mobile Inline Tap-to-Expand Service Description Directly Beneath Services Section */}
        <AnimatePresence mode="wait">
          {!techHeroFailed && (tappedServiceId || hoveredServiceId) && (() => {
            const activeId = tappedServiceId || hoveredServiceId;
            const activeService = SHADOW_SERVICES.find((s) => s.id === activeId);
            if (!activeService) return null;
            const isCyan = activeService.id === 'system-repair' || activeService.id === 'optimization';

            return (
              <motion.div
                key={activeService.id}
                data-service-mobile-panel="true"
                initial={{ opacity: 0, height: 0, y: -6 }}
                animate={{ opacity: 1, height: 'auto', y: 0 }}
                exit={{ opacity: 0, height: 0, y: -6 }}
                transition={{ duration: 0.2, ease: 'easeOut' }}
                className="block landscape:hidden w-[calc(100%-24px)] max-w-md mt-3 overflow-hidden"
              >
                {activeService.id === 'system-repair' ? (
                  <svg
                    viewBox="20 28 1132 1164"
                    preserveAspectRatio="none"
                    role="img"
                    aria-label="System Repair"
                    style={{ aspectRatio: '1132 / 1164' }}
                    className="w-full max-w-[300px] mx-auto h-auto block select-none pointer-events-none rounded-2xl shadow-[0_0_24px_rgba(34,211,238,0.28),0_0_16px_rgba(168,85,247,0.2)]"
                  >
                    <image
                      href="/assets/aistudio/image_ee9fd3a8.png"
                      x="0"
                      y="0"
                      width="1174"
                      height="1340"
                      preserveAspectRatio="none"
                    />
                  </svg>
                ) : (
                  <div
                    className={`rounded-2xl px-4 py-3.5 bg-[#040e24]/92 backdrop-blur-md border text-left ${
                      isCyan
                        ? 'border-cyan-400/70 shadow-[0_0_24px_rgba(34,211,238,0.22)]'
                        : 'border-purple-400/70 shadow-[0_0_24px_rgba(168,85,247,0.22)]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`text-xs font-black uppercase tracking-wider ${
                          isCyan ? 'text-cyan-200' : 'text-purple-200'
                        }`}
                      >
                        {activeService.title}
                      </span>
                    </div>
                    <div
                      className={`h-px w-full my-2 bg-gradient-to-r ${
                        isCyan ? 'from-cyan-400/60 via-cyan-400/20 to-transparent' : 'from-purple-400/60 via-fuchsia-400/20 to-transparent'
                      }`}
                    />
                    <p className="text-xs text-slate-100 leading-snug font-medium">
                      {activeService.description}
                    </p>
                    <ul className="mt-2 space-y-1.5">
                      {activeService.details.map((detail) => (
                        <li key={detail} className="flex items-start gap-2 text-[11px] text-slate-200/95 leading-snug">
                          <span
                            className={`text-[9px] mt-0.5 shrink-0 ${
                              isCyan ? 'text-cyan-400 drop-shadow-[0_0_6px_rgba(34,211,238,0.75)]' : 'text-purple-400 drop-shadow-[0_0_6px_rgba(192,132,252,0.75)]'
                            }`}
                          >
                            ◆
                          </span>
                          <span>{detail}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </motion.div>
            );
          })()}
        </AnimatePresence>
      </div>

      {/* Community Violation Warning popup */}
      <AnimatePresence>
        {warningPopup && (
          <div className="fixed inset-0 bg-black/95 backdrop-blur-sm z-[110] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="bg-[#0f071f] border-2 border-red-500/35 rounded-2xl p-6 md:p-8 max-w-md w-full text-white font-sans relative shadow-[0_0_50px_rgba(239,68,68,0.25)] flex flex-col items-center text-center overflow-hidden"
            >
              <div className="absolute top-0 right-0 w-40 h-40 bg-red-500/5 rounded-full blur-[50px] pointer-events-none" />
              <div className="absolute bottom-0 left-0 w-40 h-40 bg-purple-500/5 rounded-full blur-[50px] pointer-events-none" />

              {/* Warning symbol */}
              <div className="w-14 h-14 bg-red-950/40 rounded-full border border-red-500/30 flex items-center justify-center mb-4 shadow-[0_0_15px_rgba(239,68,68,0.15)] animate-pulse">
                <span className="text-2xl">⚠️</span>
              </div>

              {/* Title Section */}
              <h3 className="text-lg md:text-xl font-black tracking-wider uppercase bg-gradient-to-r from-red-400 via-orange-400 to-pink-500 bg-clip-text text-transparent mb-4 font-sans whitespace-pre-line leading-snug">
                {warningPopup.title}
              </h3>

              {/* Message text with newline rendering support */}
              <p className="text-xs md:text-sm text-neutral-300 leading-relaxed font-sans font-medium whitespace-pre-line px-1 mb-6 max-h-48 overflow-y-auto no-scrollbar">
                {warningPopup.message}
              </p>

              {/* Warning Counter Indicator */}
              <div className="w-full bg-neutral-950/70 border border-neutral-900 rounded-xl px-4 py-2.5 mb-6 flex justify-between items-center">
                <span className="text-[10px] font-mono tracking-[0.1em] text-neutral-500 uppercase font-black">Violation Tracker:</span>
                <span className={`text-[10px] font-mono tracking-wider font-extrabold uppercase px-2 py-0.5 rounded ${
                  warningPopup.violationNumber === 1 
                    ? 'bg-amber-950/40 border border-amber-500/25 text-amber-500' 
                    : warningPopup.violationNumber === 2 
                    ? 'bg-orange-950/40 border border-orange-500/25 text-orange-400' 
                    : 'bg-red-950/40 border border-red-500/35 text-red-400'
                }`}>
                  {warningPopup.violationNumber === 3 ? 'BANNED' : `Warning ${warningPopup.violationNumber} / 2`}
                </span>
              </div>

              {/* Acknowledge/Dismiss CTAs */}
              <button
                type="button"
                onClick={() => setWarningPopup(null)}
                className={`w-full py-2.5 text-xs text-white uppercase font-mono font-black tracking-widest transition-all duration-300 active:scale-[0.98] shadow-md cursor-pointer ${
                  warningPopup.violationNumber === 3
                    ? 'bg-gradient-to-r from-red-600 to-red-500 hover:brightness-110 shadow-[0_0_15px_rgba(239,68,68,0.3)]'
                    : 'bg-gradient-to-r from-purple-650 to-indigo-650 hover:brightness-110 shadow-[0_0_15px_rgba(168,85,247,0.35)]'
                }`}
              >
                {warningPopup.violationNumber === 3 ? 'I ACCEPT CONSEQUENCES' : 'I UNDERSTAND & DESIST'}
              </button>
            </motion.div>
          </div>
        )}

        {viewingChatUser && (() => {
          let messagesList: Array<{ sender: 'user' | 'bot' | 'system'; text: string; timestamp?: string }> = [];
          
          // 1. Try to load saved chat history
          const saved = localStorage.getItem(`shadow_chat_history_${viewingChatUser}`);
          if (saved) {
            try {
              const parsed = JSON.parse(saved);
              if (Array.isArray(parsed) && parsed.length > 0) {
                messagesList = parsed.map((m: any) => ({
                  sender: m.sender,
                  text: m.text,
                  timestamp: m.timestamp ? new Date(m.timestamp).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit' }) : ''
                }));
              }
            } catch (e) {
              console.error(e);
            }
          }

          // 2. If empty or no saved session, parse from activityLogs as fallback to reconstruct
          if (messagesList.length === 0) {
            const filtered = activityLogs.filter((log: any) => {
              let logUser = log.user;
              if (!logUser && log.text) {
                const match = /\[(?:User|USER)\s*(\d+)\]/i.exec(log.text);
                if (match) logUser = 'User ' + match[1];
              }
              if (!logUser) return false;
              const numPart = logUser.replace(/\D/g, '');
              const formattedUser = 'User ' + numPart.padStart(2, '0');
              return formattedUser === viewingChatUser;
            });

            // Reconstruct messages
            messagesList = filtered
              .filter((log: any) => log.type === 'chat' || (log.text && log.text.includes('chatbot')))
              .map((log: any) => {
                const rawText = log.text || '';
                const match = /(?:Typed in chatbot:|Typed in chatbot|chatbot):\s*"(.*)"/i.exec(rawText);
                let msgText = match ? match[1] : rawText.replace(/^\[[^\]]+\]\s*/, '');
                if (!msgText && rawText.includes('chatbot:')) {
                  msgText = rawText.split('chatbot:')[1]?.trim();
                }
                return {
                  sender: 'user' as const,
                  text: msgText || rawText,
                  timestamp: log.date || ''
                };
              });
          }

          return (
            <div className="fixed inset-0 bg-black/95 backdrop-blur-md z-50 flex items-center justify-center p-3 md:p-6 overflow-y-auto w-full" id="chatbot-transcript-modal">
              <motion.div 
                initial={{ opacity: 0, scale: 0.96, y: 30 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.96, y: 30 }}
                transition={{ type: "spring", damping: 25, stiffness: 220 }}
                className="bg-[#0b0c13] border-2 border-neutral-900 w-full max-w-xl rounded-3xl shadow-[0_0_50px_rgba(168,85,247,0.3)] relative z-50 overflow-hidden p-6 md:p-8 text-white font-mono flex flex-col max-h-[90vh]"
              >
                {/* Visual Corner borders */}
                <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.01)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.01)_1px,transparent_1px)] bg-[size:18px_18px] pointer-events-none opacity-20" />
                <div className="absolute top-0 left-0 w-8 h-8 border-t-2 border-l-2 border-fuchsia-500/30 rounded-tl-xl pointer-events-none" />
                <div className="absolute top-0 right-0 w-8 h-8 border-t-2 border-r-2 border-fuchsia-500/30 rounded-tr-xl pointer-events-none" />
                <div className="absolute bottom-0 left-0 w-8 h-8 border-b-2 border-l-2 border-fuchsia-500/30 rounded-bl-xl pointer-events-none" />
                <div className="absolute bottom-0 right-0 w-8 h-8 border-b-2 border-r-2 border-fuchsia-500/30 rounded-br-xl pointer-events-none" />

                <div className="flex items-center justify-between mb-4 border-b border-neutral-900 pb-3 shrink-0">
                  <div className="flex items-center gap-2.5">
                    <div className="p-1.5 rounded-lg bg-fuchsia-950/40 border border-fuchsia-500/30 text-fuchsia-400">
                      <MessageSquare size={16} />
                    </div>
                    <div>
                      <h4 className="text-sm font-black uppercase tracking-[0.2em] text-white">CHAT TRANSCRIPT CORE</h4>
                      <p className="text-[7.5px] uppercase tracking-wider text-neutral-500 font-bold font-mono mt-0.5">
                        SESSION SPECTRUM // TARGET: {viewingChatUser}
                      </p>
                    </div>
                  </div>
                  <button 
                    type="button" 
                    onClick={() => setViewingChatUser(null)}
                    className="p-1.5 rounded-lg bg-neutral-900 border border-neutral-800 hover:border-neutral-700 hover:text-red-400 transition-all cursor-pointer"
                  >
                    <X size={14} />
                  </button>
                </div>

                {/* Message list area */}
                <div className="flex-1 overflow-y-auto pr-1 space-y-3.5 my-3 py-1 scrollbar-thin scrollbar-thumb-neutral-900 max-h-[50vh] min-h-[180px]">
                  {messagesList.length === 0 ? (
                    <div className="py-12 px-4 rounded-xl border border-dashed border-neutral-900/80 text-center text-neutral-600 text-[9px] uppercase tracking-wider font-bold">
                      NO CONVERSATION DATA DETECTED IN STORAGE DISK SECTORS
                      <span className="block mt-1.5 text-[7px] text-neutral-700 font-medium font-sans">Chat history records begin populating as soon as guests submit requests in the welcome assistant portal.</span>
                    </div>
                  ) : (
                    messagesList.map((msg, index) => {
                      const isBot = msg.sender === 'bot';
                      return (
                        <div 
                          key={index} 
                          className={`flex flex-col max-w-[85%] ${isBot ? 'mr-auto items-start' : 'ml-auto items-end'}`}
                        >
                          {/* Label info */}
                          <div className="flex items-center gap-1.5 mb-1 select-none">
                            <span className={`text-[7px] font-black uppercase tracking-wider ${isBot ? 'text-fuchsia-400' : 'text-purple-400'}`}>
                              {isBot ? 'SHADOW BOT' : viewingChatUser}
                            </span>
                            {msg.timestamp && (
                              <span className="text-[6.5px] text-neutral-600 font-semibold font-mono tracking-widest uppercase">
                                • {msg.timestamp}
                              </span>
                            )}
                          </div>
                          
                          {/* Text Chatbubble */}
                          <div className={`p-3 rounded-2xl border text-[10.5px] leading-relaxed font-sans font-medium whitespace-pre-wrap select-text ${
                            isBot 
                              ? 'bg-[#12101e]/90 border-fuchsia-500/20 text-neutral-100 rounded-tl-none shadow-[0_0_15px_rgba(236,72,153,0.04)]' 
                              : 'bg-[#181a25]/95 border-purple-500/20 text-neutral-200 rounded-tr-none'
                          }`}>
                            {msg.text}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>

                <div className="mt-4 pt-3 border-t border-neutral-950 shrink-0">
                  <button
                    type="button"
                    onClick={() => setViewingChatUser(null)}
                    className="w-full py-2 bg-neutral-900 hover:bg-neutral-850 hover:text-white border border-neutral-800 hover:border-neutral-700 text-neutral-400 font-black uppercase tracking-widest text-[9px] rounded-xl transition-all cursor-pointer active:scale-98"
                  >
                    Acknowledge & Close
                  </button>
                </div>
              </motion.div>
            </div>
          );
        })()}
      </AnimatePresence>

    </div>
  );
}
