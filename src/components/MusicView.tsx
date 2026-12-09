import React, { useState, useEffect, useRef, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Play,
  Pause,
  Music,
  Search,
  Trash2,
  Plus,
  Repeat,
  X,
  Link,
  RefreshCw,
  AlertCircle,
  Settings,
  Edit3,
  Check,
  Sparkles,
  FolderSync,
  FolderPlus,
  Folder,
  Heart,
  MoreHorizontal,
  Lock,
  Key,
} from './LucideIcons';
import { onAuthStateChanged } from 'firebase/auth';
import { initAuth, googleSignIn, getAccessToken, setAccessToken } from '../lib/googleAuth';
import {
  auth,
  loadMusicLibraryFromFirestore,
  syncMusicLibraryToFirestore,
  isFirebaseAdminUser,
  hasStrictAdminAuthority,
  getAdminIdToken,
} from '../firebase';
import GoogleSignInButton from './GoogleSignInButton';
import DrivePickerTrigger from './DrivePickerModal';
import type { PickedDriveFile } from '../lib/googlePicker';

import shadowElectricity from '../assets/images/shadow_neon_electricity_1779250694461.webp';

export interface Track {
  id: string;
  title: string;
  artist: string;
  duration: string;
  quality?: string;
  size: string;
  link: string;
  streamUrl?: string;
  image: string;
  fileId?: string;
  isDrive?: boolean;
  playlists?: string[];
  protocol?: string;
}

export interface MusicViewProps {
  isAdmin?: boolean;
  onGoHome?: () => void;
  onGoAnime?: () => void;
  onGoAbout?: () => void;
  onBackToHub?: () => void;
}

const MUSIC_PLAYER_BG_IMAGE = '/assets/aistudio/Moonlit_Neon_Music_Player_97efdb63.webp';

const BUILTIN_PLAYLISTS = ['All'] as const;
const REMOVED_PRESET_PLAYLISTS = new Set(['Anime OST', 'Music Collection', 'Favorite']);

function normalizePlaylistsList(list: string[]): string[] {
  const cleaned = Array.isArray(list)
    ? list.filter((p) => p && typeof p === 'string' && !REMOVED_PRESET_PLAYLISTS.has(p))
    : [];
  return Array.from(new Set([...BUILTIN_PLAYLISTS, ...cleaned]));
}

function getPlaylistDisplayLabel(name: string): string {
  return name === 'All' ? 'All Playlist' : name;
}

// Helper to extract Google Drive Folder ID
export function extractDriveFolderId(input: string): string | null {
  if (!input || typeof input !== 'string') return null;
  const str = input.trim();

  const match =
    str.match(/\/folders\/([a-zA-Z0-9_-]+)/) ||
    str.match(/[?&]folderId=([a-zA-Z0-9_-]+)/) ||
    str.match(/[?&]id=([a-zA-Z0-9_-]+)/);

  if (match && match[1] && match[1].length > 8) {
    return match[1];
  }

  return null;
}

// Helper to extract Google Drive file ID from any URL or raw string
export function extractDriveFileId(input: string): string | null {
  if (!input || typeof input !== 'string') return null;
  const str = input.trim();

  if (str.startsWith('gdrive-')) {
    const raw = str.replace('gdrive-', '');
    if (raw.length > 8 && !raw.includes('/')) return raw;
  }

  const match =
    str.match(/\/files\/([a-zA-Z0-9_-]+)/) ||
    str.match(/\/d\/([a-zA-Z0-9_-]+)/) ||
    str.match(/[?&]id=([a-zA-Z0-9_-]+)/) ||
    str.match(/[?&]fileId=([a-zA-Z0-9_-]+)/);

  if (match && match[1] && match[1].length > 8) {
    return match[1];
  }

  if (/^[a-zA-Z0-9_-]{20,50}$/.test(str)) {
    return str;
  }

  return null;
}

// Helper to parse filename or title into { artist, title }
export function parseAudioTitleAndArtist(rawName: string): { title: string; artist: string } {
  if (!rawName) return { title: 'Untitled Track', artist: 'Google Drive MP3' };

  let name = rawName.replace(/\.(mp3|flac|m4a|wav|ogg|aac|wma|opus|aiff)$/i, '').trim();

  name = name
    .replace(/[\(\[](official[-_ ]*(music[-_ ]*)?video|official[-_ ]*audio|lyric[-_ ]*video|hd|1080p|720p|320kbps|lossless).*?[\)\]]/gi, '')
    .trim();

  name = name.replace(/^[0-9]{1,3}\s*[\.\-–—]\s*/, '').trim();

  const parts = name.split(/\s+[-–—]\s+/);
  if (parts.length >= 2) {
    if (/^[0-9]{1,3}$/.test(parts[0].trim())) {
      if (parts.length >= 3) {
        return {
          artist: parts[1].trim(),
          title: parts.slice(2).join(' - ').trim(),
        };
      } else {
        return {
          artist: 'Google Drive MP3',
          title: parts[1].trim(),
        };
      }
    }
    return {
      artist: parts[0].trim(),
      title: parts.slice(1).join(' - ').trim(),
    };
  }

  if (name.includes('_') && !name.includes(' ')) {
    const uParts = name.split('_').filter(Boolean);
    if (uParts.length >= 2) {
      return {
        artist: uParts[0].trim(),
        title: uParts.slice(1).join(' ').trim(),
      };
    }
  }

  return { title: name, artist: 'Google Drive MP3' };
}

const DEFAULT_MUSIC_TRACKS: Track[] = [
  {
    id: 'default-track-1',
    fileId: '1zUW4zza5mVJYG2DETaSEHVPUq26mLPqT',
    title: 'Dark Echo',
    artist: 'Shadow Collection',
    duration: '03:56',
    quality: 'FLAC [LOSSLESS]',
    size: '12.4 MB',
    link: 'https://drive.google.com/file/d/1zUW4zza5mVJYG2DETaSEHVPUq26mLPqT/view',
    streamUrl: '/api/drive/audio-stream?fileId=1zUW4zza5mVJYG2DETaSEHVPUq26mLPqT',
    image: shadowElectricity,
    protocol: 'GDRIVE_STREAM',
    isDrive: true,
    playlists: ['All'],
  },
  {
    id: 'default-track-2',
    fileId: '1JPS3xKOMEzrKTg0Ux0JZDe3TJoHtnBxY',
    title: 'Please Be Mine',
    artist: 'Lia Music',
    duration: '04:18',
    quality: 'MP3 [320KBPS]',
    size: '8.1 MB',
    link: 'https://drive.google.com/file/d/1JPS3xKOMEzrKTg0Ux0JZDe3TJoHtnBxY/view',
    streamUrl: '/api/drive/audio-stream?fileId=1JPS3xKOMEzrKTg0Ux0JZDe3TJoHtnBxY',
    image: shadowElectricity,
    protocol: 'GDRIVE_STREAM',
    isDrive: true,
    playlists: ['All'],
  },
  {
    id: 'default-track-3',
    fileId: '1-eZazHgsDtT0xAW94L2woWfK4sbFPC71',
    title: 'Too Late To Hold You',
    artist: 'Lia Music',
    duration: '04:07',
    quality: 'FLAC [LOSSLESS]',
    size: '15.6 MB',
    link: 'https://drive.google.com/file/d/1-eZazHgsDtT0xAW94L2woWfK4sbFPC71/view',
    streamUrl: '/api/drive/audio-stream?fileId=1-eZazHgsDtT0xAW94L2woWfK4sbFPC71',
    image: shadowElectricity,
    protocol: 'GDRIVE_STREAM',
    isDrive: true,
    playlists: ['All'],
  },
  {
    id: 'default-track-4',
    fileId: '1JOkYke7BPH_i8A6biBkw3hclsnAwFrOv',
    title: 'Love Will Come Back',
    artist: 'DJShadow',
    duration: '03:49',
    quality: 'MP3 [320KBPS]',
    size: '9.2 MB',
    link: 'https://drive.google.com/file/d/1JOkYke7BPH_i8A6biBkw3hclsnAwFrOv/view',
    streamUrl: '/api/drive/audio-stream?fileId=1JOkYke7BPH_i8A6biBkw3hclsnAwFrOv',
    image: shadowElectricity,
    protocol: 'GDRIVE_STREAM',
    isDrive: true,
    playlists: ['All'],
  },
];

export default function MusicView({
  isAdmin = false,
  onGoHome,
  onGoAnime,
  onGoAbout,
  onBackToHub,
}: MusicViewProps) {
  const [musicList, setMusicList] = useState<Track[]>(() => {
    try {
      const stored = localStorage.getItem('shadow_gdrive_tracks');
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch (_) {}
    return DEFAULT_MUSIC_TRACKS;
  });

  const [currentTrackIndex, setCurrentTrackIndex] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [playerProgress, setPlayerProgress] = useState<number>(0);
  const [currentTimeFormatted, setCurrentTimeFormatted] = useState<string>('00:00');
  const [durationFormatted, setDurationFormatted] = useState<string>('00:00');
  const [isRandomized, setIsRandomized] = useState<boolean>(false);
  const [isRepeat, setIsRepeat] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [isSearchFocused, setIsSearchFocused] = useState<boolean>(false);
  const [playlistDropdownOpen, setPlaylistDropdownOpen] = useState<boolean>(false);
  const [hasUserInteracted, setHasUserInteracted] = useState<boolean>(false);
  const [isQueueScrolled, setIsQueueScrolled] = useState<boolean>(false);
  const queueListRef = useRef<HTMLDivElement | null>(null);
  const [musicBgSrc, setMusicBgSrc] = useState<string>(MUSIC_PLAYER_BG_IMAGE);
  const [musicBgRetried, setMusicBgRetried] = useState<boolean>(false);
  const [recentTrackIds, setRecentTrackIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('shadow_music_recent');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch (_) {}
    return [];
  });

  const audioRef = useRef<HTMLAudioElement | null>(null);

  // Admin & modals state
  const [showMp3PasswordModal, setShowMp3PasswordModal] = useState<boolean>(false);
  const [mp3PasswordInput, setMp3PasswordInput] = useState<string>('');
  const [mp3PasswordError, setMp3PasswordError] = useState<string>('');

  const [playlists, setPlaylists] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('shadow_music_playlists');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return normalizePlaylistsList(parsed);
        }
      }
    } catch (_) {}
    return [...BUILTIN_PLAYLISTS];
  });

  const [activePlaylist, setActivePlaylist] = useState<string>('All');
  const [showPlaylistModal, setShowPlaylistModal] = useState<boolean>(false);
  const [newPlaylistName, setNewPlaylistName] = useState<string>('');
  const [playlistMsg, setPlaylistMsg] = useState<string>('');

  const [showManagePlaylistModal, setShowManagePlaylistModal] = useState<boolean>(false);
  const [targetPlaylistForManage, setTargetPlaylistForManage] = useState<string>('');
  const [playlistSearchQuery, setPlaylistSearchQuery] = useState<string>('');

  // Track "..." menu popover state
  const [activeTrackMenuId, setActiveTrackMenuId] = useState<string | null>(null);

  // Admin console & track edit modals
  const [showAdminConsole, setShowAdminConsole] = useState<boolean>(false);
  const [inputUrl, setInputUrl] = useState<string>('');
  const [inputTitle, setInputTitle] = useState<string>('');
  const [inputArtist, setInputArtist] = useState<string>('');
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [consoleMsg, setConsoleMsg] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  const [editingTrack, setEditingTrack] = useState<Track | null>(null);
  const [editTitle, setEditTitle] = useState<string>('');
  const [editArtist, setEditArtist] = useState<string>('');

  const [driveToken, setDriveToken] = useState<string | null>(() => getAccessToken());
  const [firebaseAdmin, setFirebaseAdmin] = useState<boolean>(() => isFirebaseAdminUser());
  const [isSyncingDrive, setIsSyncingDrive] = useState<boolean>(false);
  const [syncStatus, setSyncStatus] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  useEffect(() => {
    const unsubscribe = initAuth(
      (user, token) => {
        setDriveToken(token);
        setFirebaseAdmin(isFirebaseAdminUser(user));
      },
      () => setDriveToken(null)
    );
    const unsubAuth = onAuthStateChanged(auth, (user) => {
      setFirebaseAdmin(isFirebaseAdminUser(user));
    });
    const handlePickerTracksUpdate = () => {
      try {
        const stored = localStorage.getItem('shadow_gdrive_tracks');
        if (stored) {
          const parsed = JSON.parse(stored);
          if (Array.isArray(parsed) && parsed.length > 0) {
            setMusicList(parsed);
          }
        }
      } catch (_) {}
    };
    const closeMenusOnOutsideClick = () => {
      setActiveTrackMenuId(null);
      setPlaylistDropdownOpen(false);
    };
    window.addEventListener('shadow_picker_music_added', handlePickerTracksUpdate);
    window.addEventListener('click', closeMenusOnOutsideClick);
    return () => {
      unsubscribe();
      unsubAuth();
      window.removeEventListener('shadow_picker_music_added', handlePickerTracksUpdate);
      window.removeEventListener('click', closeMenusOnOutsideClick);
    };
  }, []);

  const persistLocalTracksAndPlaylists = (tracks: Track[], nextPlaylists?: string[]) => {
    try {
      localStorage.setItem('shadow_gdrive_tracks', JSON.stringify(tracks));
      if (nextPlaylists) {
        localStorage.setItem('shadow_music_playlists', JSON.stringify(nextPlaylists));
      }
    } catch (_) {}
  };

  const savePlaylistsToStorage = (newPlaylists: string[]) => {
    const normalized = normalizePlaylistsList(newPlaylists);
    setPlaylists(normalized);
    persistLocalTracksAndPlaylists(musicList, normalized);
    if (isAdmin) {
      saveLibraryToServer(musicList, normalized);
    }
  };

  const handleOpenLibraryConsole = () => {
    if (!isAdmin) {
      setMp3PasswordInput('');
      setMp3PasswordError('Admin passcode + Admin Google sign-in required.');
      setShowMp3PasswordModal(true);
      return;
    }
    setShowAdminConsole(true);
  };

  const handleVerifyMp3Password = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const rawInput = mp3PasswordInput.trim();
    if (!rawInput) {
      setMp3PasswordError('Please enter admin passcode.');
      return;
    }

    let isMasterAdmin = false;
    try {
      const msgBuffer = new TextEncoder().encode(rawInput);
      const hashBuffer = await crypto.subtle.digest('SHA-256', msgBuffer);
      const hashArray = Array.from(new Uint8Array(hashBuffer));
      const hashHex = hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
      if (hashHex === 'cf7a14191ac01a39913eadfae86c9e032ec7bd69fe01d452113f54ea6eef68ef') {
        isMasterAdmin = true;
      }
    } catch (_) {
      if (btoa(rawInput) === 'S0dhYjA3MzA=') {
        isMasterAdmin = true;
      }
    }

    if (!isMasterAdmin) {
      setMp3PasswordError('Access denied. Valid Master Admin passcode required.');
      return;
    }

    if (!isFirebaseAdminUser()) {
      try {
        const res = await googleSignIn();
        if (!res?.user || !isFirebaseAdminUser(res.user)) {
          setMp3PasswordError('Sign in with the verified Admin Google account to continue.');
          return;
        }
      } catch (err: any) {
        setMp3PasswordError(err?.message || 'Admin Google sign-in required for permanent edits.');
        return;
      }
    }

    sessionStorage.setItem('is_admin_mode', 'true');
    setFirebaseAdmin(true);
    setShowMp3PasswordModal(false);
    setShowAdminConsole(true);
  };

  const handleCreatePlaylistSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const trimmed = newPlaylistName.trim();
    if (!trimmed) {
      setPlaylistMsg('Please enter a playlist name.');
      return;
    }
    if (
      playlists.some(
        (p) =>
          p.toLowerCase() === trimmed.toLowerCase() ||
          getPlaylistDisplayLabel(p).toLowerCase() === trimmed.toLowerCase()
      )
    ) {
      setPlaylistMsg('Playlist with this name already exists.');
      return;
    }
    const updatedPlaylists = normalizePlaylistsList([...playlists, trimmed]);
    savePlaylistsToStorage(updatedPlaylists);
    setActivePlaylist(trimmed);
    setNewPlaylistName('');
    setShowPlaylistModal(false);

    setTargetPlaylistForManage(trimmed);
    setPlaylistSearchQuery('');
    setShowManagePlaylistModal(true);
  };

  const handleDeletePlaylist = (playlistToDelete: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    if ((BUILTIN_PLAYLISTS as readonly string[]).includes(playlistToDelete)) return;

    const updatedPlaylists = playlists.filter((p) => p !== playlistToDelete);
    savePlaylistsToStorage(updatedPlaylists);

    const updatedTracks = musicList.map((t) => {
      if (!t.playlists) return t;
      return {
        ...t,
        playlists: t.playlists.filter((p) => p !== playlistToDelete),
      };
    });

    setMusicList(updatedTracks);
    persistLocalTracksAndPlaylists(updatedTracks, updatedPlaylists);
    if (isAdmin) {
      saveLibraryToServer(updatedTracks, updatedPlaylists);
    }

    if (activePlaylist === playlistToDelete) {
      setActivePlaylist('All');
    }
  };

  const handleToggleTrackInPlaylist = (trackId: string, playlistName: string) => {
    const updatedTracks = musicList.map((t) => {
      if (t.id !== trackId) return t;
      const current = t.playlists || [];
      const exists = current.includes(playlistName);
      const next = exists ? current.filter((p) => p !== playlistName) : [...current, playlistName];
      return { ...t, playlists: next };
    });

    setMusicList(updatedTracks);
    persistLocalTracksAndPlaylists(updatedTracks, playlists);
    if (isAdmin) {
      saveLibraryToServer(updatedTracks);
    }
  };

  const handleSelectAllTracksForPlaylist = (playlistName: string, selectAll: boolean) => {
    const updatedTracks = musicList.map((t) => {
      const current = t.playlists || [];
      const next = current.filter((p) => p !== playlistName);
      if (selectAll) {
        next.push(playlistName);
      }
      return { ...t, playlists: next };
    });

    setMusicList(updatedTracks);
    persistLocalTracksAndPlaylists(updatedTracks, playlists);
    if (isAdmin) {
      saveLibraryToServer(updatedTracks);
    }
  };

  useEffect(() => {
    loadLibrary();
  }, []);

  const autoFixUnresolvedTracks = async (tracks: Track[]) => {
    const token = getAccessToken();
    const headers: Record<string, string> = {};
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const unresolved = tracks.filter(
      (t) =>
        t.fileId &&
        (t.title.startsWith('Audio Track ') ||
          t.artist === 'Google Drive MP3' ||
          t.artist === 'Custom Audio')
    );
    if (unresolved.length === 0) return;

    let updatedList = [...tracks];
    let changed = false;

    for (const track of unresolved) {
      if (!track.fileId) continue;
      try {
        const res = await fetch(`/api/drive/file-info?fileId=${track.fileId}`, { headers });
        if (res.ok) {
          const data = await res.json();
          if (data && data.name && !data.name.startsWith('Audio Track ')) {
            const { title, artist } = parseAudioTitleAndArtist(data.name);
            updatedList = updatedList.map((t) => (t.id === track.id ? { ...t, title, artist } : t));
            changed = true;
          }
        }
      } catch (e) {
        console.warn('Auto-fix track info failed:', e);
      }
    }

    if (changed) {
      setMusicList(updatedList);
      persistLocalTracksAndPlaylists(updatedList);
      if (isAdmin) {
        saveLibraryToServer(updatedList);
      }
    }
  };

  const handleSyncGoogleDriveMusic = async (silent = false) => {
    if (!isAdmin) {
      if (!silent) {
        setSyncStatus({ text: 'Admin authorization required to sync Google Drive Music.', type: 'error' });
        setTimeout(() => setSyncStatus(null), 4000);
      }
      return;
    }
    setIsSaving(true);
    setIsSyncingDrive(true);
    if (!silent) {
      setConsoleMsg({ text: 'Connecting to Google Drive...', type: 'success' });
      setSyncStatus({ text: 'Connecting to Google Drive...', type: 'success' });
    }

    try {
      let token = getAccessToken();
      if (!token) {
        if (silent) {
          setIsSaving(false);
          setIsSyncingDrive(false);
          return;
        }
        const authResult = await googleSignIn();
        if (authResult?.accessToken) {
          token = authResult.accessToken;
          setDriveToken(token);
        }
      }

      if (!token) {
        throw new Error('Google Sign-In required to load your Google Drive Music folder.');
      }

      const fetchSync = async (t: string) =>
        fetch('/api/drive/sync-music', {
          headers: { Authorization: `Bearer ${t}` },
        });

      if (!silent) {
        setConsoleMsg({ text: 'Scanning Google Drive Music folder & playlists...', type: 'success' });
        setSyncStatus({ text: 'Scanning Google Drive Music folder & playlists...', type: 'success' });
      }

      let syncRes = await fetchSync(token);

      if (syncRes.status === 401 && !silent) {
        setAccessToken(null);
        setDriveToken(null);
        const reAuth = await googleSignIn();
        if (reAuth?.accessToken) {
          token = reAuth.accessToken;
          setDriveToken(token);
          syncRes = await fetchSync(token);
        }
      }

      if (!syncRes.ok) {
        const errData = await syncRes.json().catch(() => ({}));
        throw new Error(errData.error || 'Failed to sync Google Drive Music folder.');
      }

      const syncData = await syncRes.json();
      if (syncData.files && Array.isArray(syncData.files) && syncData.files.length > 0) {
        const formatSize = (bytes?: string) => {
          if (!bytes) return 'Drive Audio';
          const num = parseInt(bytes, 10);
          if (isNaN(num)) return 'Drive Audio';
          return `${(num / (1024 * 1024)).toFixed(1)} MB`;
        };

        const syncedTracks: Track[] = syncData.files.map(
          (file: { fileId: string; name: string; size?: string; mimeType?: string; playlists?: string[] }) => {
            const { title, artist } = parseAudioTitleAndArtist(file.name);
            const lowerName = (file.name || '').toLowerCase();
            const quality = lowerName.endsWith('.flac')
              ? 'FLAC [LOSSLESS]'
              : lowerName.endsWith('.m4a')
              ? 'M4A [256KBPS]'
              : 'MP3 [320KBPS]';
            return {
              id: `gdrive-${file.fileId}`,
              fileId: file.fileId,
              title,
              artist,
              duration: '03:45',
              quality,
              size: formatSize(file.size),
              link: `https://drive.google.com/file/d/${file.fileId}/view`,
              streamUrl: `/api/drive/audio-stream?fileId=${file.fileId}`,
              image: shadowElectricity,
              isDrive: true,
              playlists: Array.isArray(file.playlists) ? file.playlists : [],
              protocol: 'GDRIVE_STREAM',
            };
          }
        );

        const drivePlaylists: string[] = Array.isArray(syncData.playlists) ? syncData.playlists : [];
        const mergedPlaylists = normalizePlaylistsList([
          ...playlists,
          ...drivePlaylists.filter((p) => p && p !== 'All'),
        ]);

        const nonDefaultExisting = musicList.filter((t) => !t.id.startsWith('default-track-'));
        const existingMap = new Map<string, Track>(nonDefaultExisting.map((t) => [t.fileId || t.id, t]));

        for (const st of syncedTracks) {
          const prev = existingMap.get(st.fileId || st.id);
          const mergedTrackPlaylists = Array.from(
            new Set([...(prev?.playlists || []), ...(st.playlists || [])])
          );
          existingMap.set(st.fileId || st.id, {
            ...st,
            playlists: mergedTrackPlaylists,
          });
        }

        const combined = Array.from(existingMap.values());
        setPlaylists(mergedPlaylists);
        persistLocalTracksAndPlaylists(combined, mergedPlaylists);
        setMusicList(combined);
        await saveLibraryToServer(combined, mergedPlaylists);

        const msg = `Synced ${syncedTracks.length} track(s) from Google Drive.`;
        setConsoleMsg({ text: msg, type: 'success' });
        setSyncStatus({ text: msg, type: 'success' });
        setTimeout(() => {
          setConsoleMsg(null);
          setSyncStatus(null);
        }, 4500);
        return;
      }

      await autoFixUnresolvedTracks(musicList);
      const noFilesMsg = 'Connected to Google Drive, but no audio files were found in your Music folder.';
      setConsoleMsg({ text: noFilesMsg, type: 'error' });
      setSyncStatus({ text: noFilesMsg, type: 'error' });
      setTimeout(() => {
        setConsoleMsg(null);
        setSyncStatus(null);
      }, 4500);
    } catch (err: any) {
      console.error('Google Drive Sync error:', err);
      const errMsg = err?.message || 'Error connecting to Google Drive.';
      setConsoleMsg({ text: errMsg, type: 'error' });
      setSyncStatus({ text: errMsg, type: 'error' });
      setTimeout(() => setSyncStatus(null), 5000);
    } finally {
      setIsSaving(false);
      setIsSyncingDrive(false);
    }
  };

  const loadLibrary = async () => {
    try {
      const firestoreLib = await loadMusicLibraryFromFirestore().catch(() => null);
      if (firestoreLib && Array.isArray(firestoreLib.tracks) && firestoreLib.tracks.length > 0) {
        if (Array.isArray(firestoreLib.playlists) && firestoreLib.playlists.length > 0) {
          const normalized = normalizePlaylistsList(firestoreLib.playlists);
          setPlaylists(normalized);
          persistLocalTracksAndPlaylists(firestoreLib.tracks, normalized);
        } else {
          persistLocalTracksAndPlaylists(firestoreLib.tracks);
        }
        setMusicList(firestoreLib.tracks);
        return;
      }
    } catch (_) {}

    try {
      const res = await fetch('/api/music/library');
      const contentType = res.headers.get('content-type') || '';
      if (res.ok && contentType.includes('application/json')) {
        const data = await res.json();
        if (data && Array.isArray(data.playlists) && data.playlists.length > 0) {
          const normalized = normalizePlaylistsList(data.playlists);
          setPlaylists(normalized);
          try {
            localStorage.setItem('shadow_music_playlists', JSON.stringify(normalized));
          } catch (_) {}
        }
        if (data && Array.isArray(data.tracks) && data.tracks.length > 0) {
          const loadedTracks: Track[] = data.tracks;
          const onlyDefaults = loadedTracks.every((t) => t.id.startsWith('default-track-'));
          setMusicList(loadedTracks);
          persistLocalTracksAndPlaylists(loadedTracks);
          autoFixUnresolvedTracks(loadedTracks);
          if (onlyDefaults && isAdmin && getAccessToken()) {
            handleSyncGoogleDriveMusic(true);
          }
          return;
        }
      }
    } catch (e) {
      console.warn('Failed to load library from server:', e);
    }

    try {
      const stored = localStorage.getItem('shadow_gdrive_tracks');
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setMusicList(parsed);
          autoFixUnresolvedTracks(parsed);
          if (parsed.every((t: Track) => t.id.startsWith('default-track-')) && isAdmin && getAccessToken()) {
            handleSyncGoogleDriveMusic(true);
          }
          return;
        }
      }
    } catch (_) {}

    setMusicList(DEFAULT_MUSIC_TRACKS);
    persistLocalTracksAndPlaylists(DEFAULT_MUSIC_TRACKS);
    if (isAdmin && getAccessToken()) {
      handleSyncGoogleDriveMusic(true);
    }
  };

  const saveLibraryToServer = async (tracks: Track[], currentPlaylists?: string[], allowEmpty = false) => {
    if (!allowEmpty && tracks.length === 0) return;
    if (!isAdmin) return;

    setIsSaving(true);
    persistLocalTracksAndPlaylists(tracks, currentPlaylists);

    if (!hasStrictAdminAuthority()) {
      setIsSaving(false);
      setConsoleMsg({
        text: 'Sign in with your Admin Google account to save changes permanently to Firebase.',
        type: 'error',
      });
      return;
    }

    try {
      await syncMusicLibraryToFirestore(tracks, currentPlaylists || playlists).catch((fsErr) => {
        console.warn('Firestore music sync notice:', fsErr);
      });
      const idToken = await getAdminIdToken();
      if (idToken) {
        await fetch('/api/music/library', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${idToken}`,
          },
          body: JSON.stringify({
            tracks,
            playlists: currentPlaylists || playlists,
          }),
        });
      }
    } catch (e) {
      console.warn('Failed to save library to server:', e);
    } finally {
      setIsSaving(false);
    }
  };

  const filteredMusicList = useMemo(() => {
    let list = musicList;

    if (activePlaylist === 'Recent') {
      const byId = new Map(musicList.map((t) => [t.id, t]));
      list = recentTrackIds
        .map((id) => byId.get(id))
        .filter((t): t is Track => Boolean(t));
    } else if (activePlaylist !== 'All') {
      list = list.filter((t) => t.playlists && t.playlists.includes(activePlaylist));
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      list = list.filter(
        (t) => t.title.toLowerCase().includes(q) || t.artist.toLowerCase().includes(q)
      );
    }
    return list;
  }, [musicList, activePlaylist, searchQuery, recentTrackIds]);

  const activeTrack = useMemo(() => {
    return filteredMusicList[currentTrackIndex] || filteredMusicList[0] || musicList[0];
  }, [filteredMusicList, musicList, currentTrackIndex]);

  const isActiveTrackFavorited = useMemo(() => {
    if (!activeTrack) return false;
    return Boolean(activeTrack.playlists?.includes('Favorite'));
  }, [activeTrack]);

  const activeStreamUrl = useMemo(() => {
    if (!activeTrack) return undefined;

    const driveId = extractDriveFileId(
      activeTrack.fileId || activeTrack.link || activeTrack.streamUrl || activeTrack.id
    );
    if (driveId) {
      const tokenParam = driveToken ? `&token=${encodeURIComponent(driveToken)}` : '';
      return `/api/drive/audio-stream?fileId=${driveId}${tokenParam}`;
    }

    return activeTrack.streamUrl || activeTrack.link || undefined;
  }, [activeTrack, driveToken]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.volume = 0.85;
    audio.loop = isRepeat;

    const handleTimeUpdate = () => {
      if (audio.duration && !isNaN(audio.duration)) {
        const pct = (audio.currentTime / audio.duration) * 100;
        setPlayerProgress(pct);

        const curMins = Math.floor(audio.currentTime / 60);
        const curSecs = Math.floor(audio.currentTime % 60);
        setCurrentTimeFormatted(
          `${curMins.toString().padStart(2, '0')}:${curSecs.toString().padStart(2, '0')}`
        );

        const durMins = Math.floor(audio.duration / 60);
        const durSecs = Math.floor(audio.duration % 60);
        setDurationFormatted(
          `${durMins.toString().padStart(2, '0')}:${durSecs.toString().padStart(2, '0')}`
        );
      }
    };

    const handleEnded = () => {
      if (isRepeat) return;
      if (filteredMusicList.length > 0) {
        const nextIdx = isRandomized
          ? Math.floor(Math.random() * filteredMusicList.length)
          : (currentTrackIndex + 1) % filteredMusicList.length;
        setCurrentTrackIndex(nextIdx);
        setIsPlaying(true);
      }
    };

    audio.addEventListener('timeupdate', handleTimeUpdate);
    audio.addEventListener('ended', handleEnded);

    return () => {
      audio.removeEventListener('timeupdate', handleTimeUpdate);
      audio.removeEventListener('ended', handleEnded);
    };
  }, [currentTrackIndex, filteredMusicList, isRandomized, isRepeat]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    if (!isPlaying) {
      audio.pause();
      return;
    }

    if (!activeStreamUrl) {
      setIsPlaying(false);
      return;
    }

    const absUrl = activeStreamUrl.startsWith('http')
      ? activeStreamUrl
      : window.location.origin + activeStreamUrl;
    if (audio.src !== absUrl && audio.src !== activeStreamUrl) {
      audio.src = activeStreamUrl;
      audio.load();
    }

    const playPromise = audio.play();
    if (playPromise !== undefined) {
      playPromise.catch(() => {
        setIsPlaying(false);
      });
    }
  }, [activeStreamUrl, isPlaying]);

  const recordRecentTrack = (trackId?: string) => {
    if (!trackId) return;
    setRecentTrackIds((prev) => {
      const next = [trackId, ...prev.filter((id) => id !== trackId)].slice(0, 30);
      try {
        localStorage.setItem('shadow_music_recent', JSON.stringify(next));
      } catch (_) {}
      return next;
    });
  };

  useEffect(() => {
    if (isPlaying && activeTrack?.id) {
      recordRecentTrack(activeTrack.id);
    }
  }, [isPlaying, activeTrack?.id]);

  const visibleTracks = filteredMusicList.slice(0, 5);
  const showDynamicQueueRows =
    hasUserInteracted ||
    activePlaylist !== 'All' ||
    searchQuery.trim() !== '' ||
    isQueueScrolled;
  const customPlaylists = playlists.filter((p) => p !== 'All');

  const handleAddSingleLink = async () => {
    if (!isAdmin) {
      setConsoleMsg({ text: 'Admin authorization required to modify music library.', type: 'error' });
      return;
    }
    if (!inputUrl.trim()) {
      setConsoleMsg({
        text: 'Please enter a Google Drive share link (Folder or File) or audio URL.',
        type: 'error',
      });
      return;
    }

    const rawUrl = inputUrl.trim();
    const folderId = extractDriveFolderId(rawUrl);

    if (folderId && (rawUrl.includes('/folders/') || rawUrl.includes('folderId'))) {
      setIsSaving(true);
      setConsoleMsg({ text: 'Scanning Google Drive folder for MP3 files...', type: 'success' });

      try {
        const token = getAccessToken();
        const scanRes = await fetch(`/api/drive/scan-folder?folderId=${folderId}`, {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        });
        if (!scanRes.ok) {
          throw new Error('Failed to scan Google Drive folder.');
        }

        const data = await scanRes.json();
        if (!data.files || !Array.isArray(data.files) || data.files.length === 0) {
          setConsoleMsg({
            text: 'No audio files found in this folder. Make sure folder sharing is enabled.',
            type: 'error',
          });
          setIsSaving(false);
          return;
        }

        const scannedTracks: Track[] = data.files.map((file: { fileId: string; name: string }) => {
          const { title, artist } = parseAudioTitleAndArtist(file.name);
          return {
            id: `gdrive-${file.fileId}`,
            fileId: file.fileId,
            title,
            artist,
            duration: '03:45',
            quality: 'MP3 [320KBPS]',
            size: 'Drive MP3',
            link: `https://drive.google.com/file/d/${file.fileId}/view`,
            streamUrl: `/api/drive/audio-stream?fileId=${file.fileId}`,
            image: shadowElectricity,
            isDrive: true,
            playlists: activePlaylist !== 'All' ? [activePlaylist] : ['All'],
          };
        });

        const existingIds = new Set(musicList.map((t) => t.id));
        const newTracks = scannedTracks.filter((t) => !existingIds.has(t.id));

        if (newTracks.length === 0) {
          setConsoleMsg({ text: 'All songs in this folder are already in your deck!', type: 'success' });
          setIsSaving(false);
          return;
        }

        const updated = [...newTracks, ...musicList];
        setMusicList(updated);
        await saveLibraryToServer(updated);

        setInputUrl('');
        setInputTitle('');
        setInputArtist('');
        setConsoleMsg({
          text: `Imported ${newTracks.length} song(s) from folder.`,
          type: 'success',
        });
        setTimeout(() => setConsoleMsg(null), 4000);
      } catch (err: any) {
        console.error('Folder scan error:', err);
        setConsoleMsg({ text: err.message || 'Error scanning Google Drive folder.', type: 'error' });
      } finally {
        setIsSaving(false);
      }
      return;
    }

    const driveId = extractDriveFileId(rawUrl);
    let parsedTitle = inputTitle.trim();
    let parsedArtist = inputArtist.trim();

    if (!parsedTitle) {
      const parsed = parseAudioTitleAndArtist(rawUrl);
      parsedTitle = parsed.title;
      if (!parsedArtist) parsedArtist = parsed.artist;
    }

    if (!parsedArtist) {
      parsedArtist = 'Google Drive Audio';
    }

    const newTrack: Track = {
      id: driveId
        ? `gdrive-${driveId}`
        : `track-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      fileId: driveId || undefined,
      title: parsedTitle,
      artist: parsedArtist,
      duration: '03:45',
      quality: 'MP3 [320KBPS]',
      size: '12.4 MB',
      link: rawUrl,
      streamUrl: driveId ? `/api/drive/audio-stream?fileId=${driveId}` : rawUrl,
      image: shadowElectricity,
      isDrive: !!driveId,
      playlists: activePlaylist !== 'All' ? [activePlaylist] : ['All'],
    };

    const updated = [newTrack, ...musicList];
    setMusicList(updated);
    await saveLibraryToServer(updated);

    setInputUrl('');
    setInputTitle('');
    setInputArtist('');
    setConsoleMsg({ text: `Added "${parsedTitle}" to music deck.`, type: 'success' });
    setTimeout(() => setConsoleMsg(null), 3000);
  };

  const handleSaveTrackEdit = async () => {
    if (!editingTrack || !isAdmin) return;
    const cleanTitle = editTitle.trim() || editingTrack.title;
    const cleanArtist = editArtist.trim() || editingTrack.artist;

    const updated = musicList.map((t) =>
      t.id === editingTrack.id ? { ...t, title: cleanTitle, artist: cleanArtist } : t
    );
    setMusicList(updated);
    await saveLibraryToServer(updated);
    setEditingTrack(null);
  };

  const handleDeleteTrack = async (trackId: string) => {
    if (!isAdmin) return;
    const updated = musicList.filter((t) => t.id !== trackId);
    setMusicList(updated);
    await saveLibraryToServer(updated, playlists, true);
  };

  const handleClearAllSongs = async () => {
    if (!isAdmin) return;
    if (window.confirm('Are you sure you want to reset and clear all songs from your music deck?')) {
      setMusicList([]);
      localStorage.removeItem('shadow_gdrive_tracks');
      try {
        const idToken = await getAdminIdToken();
        if (idToken) {
          await fetch('/api/music/library', {
            method: 'DELETE',
            headers: { Authorization: `Bearer ${idToken}` },
          });
        }
      } catch (_) {}
      await saveLibraryToServer([], playlists, true);
      setConsoleMsg({ text: 'All songs reset successfully.', type: 'success' });
      setTimeout(() => setConsoleMsg(null), 2500);
    }
  };

  const handleAudioError = () => {
    const audio = audioRef.current;
    if (!audio || !activeTrack) return;
    const driveId = extractDriveFileId(
      activeTrack.fileId || activeTrack.link || activeTrack.streamUrl || activeTrack.id
    );
    if (driveId && audio.src && !audio.src.includes('uc?export=download')) {
      audio.src = `https://drive.google.com/uc?export=download&id=${driveId}`;
      audio.load();
      audio.play().catch(() => setIsPlaying(false));
    } else {
      setIsPlaying(false);
    }
  };

  const selectTrackAndPlay = (idxInFiltered: number) => {
    if (idxInFiltered < 0 || idxInFiltered >= filteredMusicList.length) return;
    setHasUserInteracted(true);
    setCurrentTrackIndex(idxInFiltered);
    setIsPlaying(true);
    recordRecentTrack(filteredMusicList[idxInFiltered]?.id);
  };

  const renderTrackMenuPopover = (track: Track, idxInFiltered: number, alignBottom = false) => {
    const isFav = Boolean(track.playlists?.includes('Favorite'));
    return (
      <div
        onClick={(e) => e.stopPropagation()}
        className={`absolute right-0 z-50 w-56 rounded-xl bg-[#0b1029]/95 backdrop-blur-md border border-fuchsia-400/55 shadow-[0_12px_32px_rgba(0,0,0,0.9)] p-1.5 text-xs text-slate-100 space-y-0.5 ${
          alignBottom ? 'bottom-full mb-1.5' : 'top-full mt-1.5'
        }`}
      >
        <button
          type="button"
          onClick={() => {
            selectTrackAndPlay(idxInFiltered);
            setActiveTrackMenuId(null);
          }}
          className="w-full px-2.5 py-1.5 rounded-lg hover:bg-purple-600/35 flex items-center gap-2 text-left cursor-pointer"
        >
          <Play size={13} className="text-fuchsia-300" />
          <span>Play Now</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setHasUserInteracted(true);
            handleToggleTrackInPlaylist(track.id, 'Favorite');
            setActiveTrackMenuId(null);
          }}
          className="w-full px-2.5 py-1.5 rounded-lg hover:bg-purple-600/35 flex items-center gap-2 text-left cursor-pointer"
        >
          <Heart
            size={13}
            className={isFav ? 'text-fuchsia-400 fill-fuchsia-400' : 'text-slate-300'}
          />
          <span>{isFav ? 'Remove Favorite' : 'Add to Favorite'}</span>
        </button>

        <div className="border-t border-white/10 my-1 pt-1 px-2 text-[10px] uppercase tracking-wider text-slate-400 font-bold">
          Playlists
        </div>
        <div className="max-h-28 overflow-y-auto space-y-0.5">
          {customPlaylists.length === 0 ? (
            <div className="px-2.5 py-1 text-[11px] text-slate-400">No custom playlists yet</div>
          ) : (
            customPlaylists.map((p) => {
              const checked = track.playlists?.includes(p) || false;
              return (
                <button
                  key={p}
                  type="button"
                  onClick={() => {
                    setHasUserInteracted(true);
                    handleToggleTrackInPlaylist(track.id, p);
                  }}
                  className="w-full px-2.5 py-1 rounded-lg hover:bg-white/10 flex items-center justify-between text-left cursor-pointer"
                >
                  <span className="truncate">{p}</span>
                  {checked && <Check size={12} className="text-fuchsia-300" />}
                </button>
              );
            })
          )}
        </div>

        <div className="border-t border-white/10 my-1 pt-1 space-y-0.5">
          <button
            type="button"
            onClick={() => {
              setActiveTrackMenuId(null);
              if (isAdmin) {
                setEditingTrack(track);
                setEditTitle(track.title);
                setEditArtist(track.artist);
              } else {
                handleOpenLibraryConsole();
              }
            }}
            className="w-full px-2.5 py-1.5 rounded-lg hover:bg-white/10 flex items-center gap-2 text-left cursor-pointer"
          >
            <Edit3 size={13} className="text-cyan-300" />
            <span>Edit Track Info</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTrackMenuId(null);
              handleOpenLibraryConsole();
            }}
            className="w-full px-2.5 py-1.5 rounded-lg hover:bg-white/10 flex items-center gap-2 text-left cursor-pointer"
          >
            <FolderSync size={13} className="text-purple-300" />
            <span>Add MP3 / Sync Drive</span>
          </button>

          {isAdmin && (
            <button
              type="button"
              onClick={() => {
                setActiveTrackMenuId(null);
                handleDeleteTrack(track.id);
              }}
              className="w-full px-2.5 py-1.5 rounded-lg hover:bg-red-950/70 text-red-300 flex items-center gap-2 text-left cursor-pointer"
            >
              <Trash2 size={13} />
              <span>Delete Song</span>
            </button>
          )}
        </div>
      </div>
    );
  };

  const ROW_SLOTS = [
    { top: '46.10%', height: '7.10%' },
    { top: '53.30%', height: '6.70%' },
    { top: '60.00%', height: '6.70%' },
    { top: '66.70%', height: '6.70%' },
    { top: '73.30%', height: '6.80%' },
  ];

  return (
    <div className="relative w-full h-full flex-1 flex items-center justify-center bg-[#030616] text-slate-100 overflow-hidden font-sans select-none">
      <audio ref={audioRef} onError={handleAudioError} />

      {/* Sync status toast if triggered */}
      {syncStatus && (
        <div
          className={`fixed bottom-4 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-full text-xs font-semibold border backdrop-blur-md flex items-center gap-2 shadow-xl ${
            syncStatus.type === 'error'
              ? 'bg-red-950/90 border-red-400/50 text-red-100'
              : 'bg-[#12092d]/95 border-fuchsia-400/50 text-fuchsia-100'
          }`}
        >
          <AlertCircle size={14} />
          <span>{syncStatus.text}</span>
          <button
            type="button"
            onClick={() => setSyncStatus(null)}
            className="text-slate-300 hover:text-white cursor-pointer"
          >
            <X size={12} />
          </button>
        </div>
      )}

      {/* Ambient blurred backdrop shown only on tall portrait screens */}
      <img
        src={musicBgSrc}
        alt=""
        aria-hidden="true"
        className="hidden portrait:block absolute inset-0 w-full h-full object-cover scale-110 blur-2xl opacity-45 pointer-events-none select-none"
      />

      {/* Responsive full-image stage preserving 100% of Moonlit_Neon_Music_Player_97efdb63.png */}
      <div className="relative w-full landscape:h-full portrait:aspect-[1672/941] portrait:max-h-full overflow-hidden">
        <img
          src={musicBgSrc}
          alt="Shadow Den Music Player"
          onError={() => {
            if (!musicBgRetried) {
              setMusicBgRetried(true);
              setMusicBgSrc(`${MUSIC_PLAYER_BG_IMAGE}?v=${Date.now()}`);
            }
          }}
          className="w-full h-full object-fill block select-none pointer-events-none"
          draggable={false}
        />

        {/* ================================================================ */}
        {/* TOP NAV HOTSPOTS (HOME | MUSIC)                                  */}
        {/* ================================================================ */}
        <button
          type="button"
          onClick={() => (onGoHome ? onGoHome() : onBackToHub?.())}
          aria-label="Home"
          title="Home"
          className="absolute rounded-lg cursor-pointer transition-all hover:bg-white/[0.06] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fuchsia-400"
          style={{ left: '34.50%', top: '1.50%', width: '13.50%', height: '7.50%' }}
        />

        <button
          type="button"
          onClick={() => {
            setActivePlaylist('All');
            setSearchQuery('');
            queueListRef.current?.scrollTo({ top: 0 });
          }}
          aria-label="Music"
          title="Music"
          className="absolute rounded-lg cursor-pointer transition-all hover:bg-white/[0.06] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fuchsia-400"
          style={{ left: '51.50%', top: '1.50%', width: '15.50%', height: '7.50%' }}
        />

        {/* ================================================================ */}
        {/* LEFT VINYL PLAYER LIVE OVERLAYS & HOTSPOTS                        */}
        {/* ================================================================ */}

        {/* Vinyl Center Play/Pause Hotspot */}
        <button
          type="button"
          onClick={() => {
            setHasUserInteracted(true);
            setIsPlaying((prev) => !prev);
          }}
          aria-label={isPlaying ? 'Pause' : 'Play'}
          title={isPlaying ? 'Pause' : 'Play'}
          className="absolute rounded-full cursor-pointer transition-all hover:bg-white/[0.06] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fuchsia-400"
          style={{ left: '21.50%', top: '35.50%', width: '10.00%', height: '16.80%' }}
        />

        {/* Dynamic Track Title & Artist once user plays or switches tracks */}
        {hasUserInteracted && activeTrack && (
          <div
            className="absolute pointer-events-none flex flex-col items-center justify-center text-center px-2 bg-[#092140]/95 rounded-lg"
            style={{ left: '14.50%', top: '59.80%', width: '21.50%', height: '8.20%' }}
          >
            <div className="text-[clamp(11px,1.35vw,21px)] font-bold text-white truncate w-full leading-tight">
              {activeTrack.title}
            </div>
            <div className="text-[clamp(9px,0.9vw,14px)] text-slate-300/90 truncate w-full leading-tight mt-0.5">
              {activeTrack.artist}
            </div>
          </div>
        )}

        {/* Heart (Favorite) Button Hotspot */}
        <button
          type="button"
          onClick={() => {
            if (!activeTrack) return;
            setHasUserInteracted(true);
            handleToggleTrackInPlaylist(activeTrack.id, 'Favorite');
          }}
          aria-label={isActiveTrackFavorited ? 'Remove from Favorites' : 'Add to Favorites'}
          title={isActiveTrackFavorited ? 'Remove from Favorites' : 'Add to Favorites'}
          className="absolute rounded-full flex items-center justify-center cursor-pointer transition-all hover:bg-fuchsia-500/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fuchsia-400"
          style={{ left: '41.20%', top: '64.60%', width: '3.80%', height: '6.20%' }}
        >
          {isActiveTrackFavorited && (
            <Heart className="w-[58%] h-[58%] text-fuchsia-400 fill-fuchsia-400 drop-shadow-[0_0_10px_rgba(232,121,249,0.95)]" />
          )}
        </button>

        {/* Live Timestamps once user interacts */}
        {hasUserInteracted && (
          <>
            <div
              className="absolute pointer-events-none flex items-center justify-start bg-[#061836]/95 px-0.5 text-[clamp(9px,0.85vw,14px)] font-mono tabular-nums text-slate-200"
              style={{ left: '7.20%', top: '72.00%', width: '4.20%', height: '3.20%' }}
            >
              {currentTimeFormatted}
            </div>
            <div
              className="absolute pointer-events-none flex items-center justify-end bg-[#061836]/95 px-0.5 text-[clamp(9px,0.85vw,14px)] font-mono tabular-nums text-slate-200"
              style={{ left: '40.80%', top: '72.00%', width: '4.20%', height: '3.20%' }}
            >
              {durationFormatted !== '00:00'
                ? durationFormatted
                : activeTrack?.duration && activeTrack.duration !== 'Play'
                  ? activeTrack.duration
                  : '03:45'}
            </div>
          </>
        )}

        {/* Seek Progress Bar Hotspot + Live Thumb when playing/interacted */}
        <div
          role="slider"
          aria-label="Track progress"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(playerProgress)}
          tabIndex={0}
          onClick={(e) => {
            setHasUserInteracted(true);
            const rect = e.currentTarget.getBoundingClientRect();
            const clickX = Math.max(0, Math.min(rect.width, e.clientX - rect.left));
            const pct = clickX / rect.width;
            if (audioRef.current && audioRef.current.duration) {
              audioRef.current.currentTime = pct * audioRef.current.duration;
            }
            setPlayerProgress(pct * 100);
          }}
          className="absolute cursor-pointer flex items-center group"
          style={{ left: '12.30%', top: '72.10%', width: '27.60%', height: '3.60%' }}
        >
          {hasUserInteracted && (
            <div className="relative w-full h-[38%] rounded-full bg-[#1a2444] overflow-visible">
              <div
                className="h-full rounded-full bg-gradient-to-r from-cyan-400 via-[#8b5cf6] to-[#d946ef] shadow-[0_0_12px_rgba(34,211,238,0.85)]"
                style={{ width: `${Math.max(2, Math.min(100, playerProgress))}%` }}
              />
              <div
                className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 h-[220%] aspect-square rounded-full bg-white shadow-[0_0_12px_#ffffff,0_0_18px_#22d3ee] ring-2 ring-cyan-300 pointer-events-none"
                style={{ left: `${Math.max(2, Math.min(98, playerProgress))}%` }}
              />
            </div>
          )}
        </div>

        {/* Transport Button 1: Shuffle */}
        <button
          type="button"
          onClick={() => {
            setHasUserInteracted(true);
            setIsRandomized((prev) => !prev);
          }}
          aria-label="Toggle Shuffle"
          title={isRandomized ? 'Shuffle On' : 'Shuffle Off'}
          className={`absolute rounded-2xl cursor-pointer transition-all hover:bg-white/[0.08] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 ${
            isRandomized
              ? 'ring-2 ring-cyan-400 bg-cyan-500/20 shadow-[0_0_18px_rgba(34,211,238,0.65)]'
              : ''
          }`}
          style={{ left: '11.40%', top: '77.00%', width: '4.60%', height: '7.80%' }}
        />

        {/* Transport Button 2: Previous */}
        <button
          type="button"
          onClick={() => {
            if (filteredMusicList.length === 0) return;
            setHasUserInteracted(true);
            if (audioRef.current && audioRef.current.currentTime > 3) {
              audioRef.current.currentTime = 0;
              return;
            }
            const prevIdx =
              (currentTrackIndex - 1 + filteredMusicList.length) % filteredMusicList.length;
            selectTrackAndPlay(prevIdx);
          }}
          aria-label="Previous Track"
          title="Previous Track"
          className="absolute rounded-2xl cursor-pointer transition-all hover:bg-white/[0.08] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
          style={{ left: '17.60%', top: '77.00%', width: '4.80%', height: '7.80%' }}
        />

        {/* Transport Button 3: Play / Pause */}
        <button
          type="button"
          onClick={() => {
            setHasUserInteracted(true);
            setIsPlaying((prev) => !prev);
          }}
          aria-label={isPlaying ? 'Pause' : 'Play'}
          title={isPlaying ? 'Pause' : 'Play'}
          className="absolute rounded-full cursor-pointer flex items-center justify-center transition-all hover:brightness-125 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fuchsia-400"
          style={{ left: '23.80%', top: '75.80%', width: '5.80%', height: '9.90%' }}
        >
          {isPlaying && (
            <div className="w-[74%] h-[74%] rounded-full bg-gradient-to-b from-[#1e3a8a] to-[#312e81] flex items-center justify-center shadow-[0_0_18px_rgba(34,211,238,0.75)]">
              <Pause className="w-[52%] h-[52%] text-white fill-white" />
            </div>
          )}
        </button>

        {/* Transport Button 4: Next */}
        <button
          type="button"
          onClick={() => {
            if (filteredMusicList.length === 0) return;
            setHasUserInteracted(true);
            const nextIdx = isRandomized
              ? Math.floor(Math.random() * filteredMusicList.length)
              : (currentTrackIndex + 1) % filteredMusicList.length;
            selectTrackAndPlay(nextIdx);
          }}
          aria-label="Next Track"
          title="Next Track"
          className="absolute rounded-2xl cursor-pointer transition-all hover:bg-white/[0.08] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
          style={{ left: '31.90%', top: '77.00%', width: '4.80%', height: '7.80%' }}
        />

        {/* Transport Button 5: Repeat */}
        <button
          type="button"
          onClick={() => {
            setHasUserInteracted(true);
            setIsRepeat((prev) => !prev);
          }}
          aria-label="Toggle Repeat"
          title={isRepeat ? 'Repeat On' : 'Repeat Off'}
          className={`absolute rounded-2xl cursor-pointer transition-all hover:bg-white/[0.08] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 ${
            isRepeat
              ? 'ring-2 ring-cyan-400 bg-cyan-500/20 shadow-[0_0_18px_rgba(34,211,238,0.65)]'
              : ''
          }`}
          style={{ left: '38.00%', top: '77.00%', width: '4.80%', height: '7.80%' }}
        />

        {/* ================================================================ */}
        {/* RIGHT PANEL: PLAYLIST SIDEBAR, TOOLBAR & TRACK QUEUE HOTSPOTS    */}
        {/* ================================================================ */}

        {/* Playlist Dropdown Toggle ("Playlist v") */}
        <div
          className="absolute"
          style={{ left: '49.60%', top: '31.50%', width: '15.20%', height: '6.50%' }}
        >
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setPlaylistDropdownOpen((prev) => !prev);
            }}
            aria-label="Playlist Menu & Custom Playlists"
            title="Custom Playlists & Drive Sync"
            className="w-full h-full rounded-xl cursor-pointer transition-all hover:bg-white/[0.06] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
          />

          {playlistDropdownOpen && (
            <div
              onClick={(e) => e.stopPropagation()}
              className="absolute left-0 top-full mt-2 z-50 w-60 rounded-xl bg-[#09112b]/95 backdrop-blur-md border border-cyan-400/45 shadow-[0_14px_36px_rgba(0,0,0,0.92)] p-2 text-xs text-slate-100 space-y-1"
            >
              <div className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-cyan-300">
                Custom Playlists
              </div>
              {customPlaylists.length === 0 ? (
                <div className="px-2 py-1.5 text-[11px] text-slate-400">
                  No custom playlists yet. Click + Create Playlist.
                </div>
              ) : (
                <div className="max-h-36 overflow-y-auto space-y-1">
                  {customPlaylists.map((p) => (
                    <div
                      key={p}
                      onClick={() => {
                        setActivePlaylist(p);
                        setCurrentTrackIndex(0);
                        queueListRef.current?.scrollTo({ top: 0 });
                        setPlaylistDropdownOpen(false);
                      }}
                      className={`group px-2.5 py-1.5 rounded-lg flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                        activePlaylist === p
                          ? 'bg-fuchsia-600/45 text-white font-semibold border border-fuchsia-400/50'
                          : 'hover:bg-white/10 text-slate-200'
                      }`}
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        <Folder size={13} className="text-fuchsia-300 shrink-0" />
                        <span className="truncate">{p}</span>
                      </span>
                      <button
                        type="button"
                        onClick={(e) => handleDeletePlaylist(p, e)}
                        className="opacity-70 hover:opacity-100 text-slate-400 hover:text-red-400 cursor-pointer"
                        title="Delete playlist"
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <div className="border-t border-white/10 my-1 pt-1 space-y-1">
                {activePlaylist !== 'All' &&
                  activePlaylist !== 'Favorite' &&
                  activePlaylist !== 'Recent' && (
                    <button
                      type="button"
                      onClick={() => {
                        setPlaylistDropdownOpen(false);
                        setTargetPlaylistForManage(activePlaylist);
                        setPlaylistSearchQuery('');
                        setShowManagePlaylistModal(true);
                      }}
                      className="w-full px-2.5 py-1.5 rounded-lg hover:bg-purple-600/35 flex items-center gap-2 text-left cursor-pointer text-fuchsia-200"
                    >
                      <FolderPlus size={13} />
                      <span>Manage &ldquo;{activePlaylist}&rdquo; Songs</span>
                    </button>
                  )}

                <button
                  type="button"
                  onClick={() => {
                    setPlaylistDropdownOpen(false);
                    handleOpenLibraryConsole();
                  }}
                  className="w-full px-2.5 py-1.5 rounded-lg hover:bg-cyan-500/20 flex items-center gap-2 text-left cursor-pointer text-cyan-200"
                >
                  <FolderSync size={13} />
                  <span>Add MP3 / Sync Drive</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* All Playlist Button */}
        <button
          type="button"
          onClick={() => {
            setActivePlaylist('All');
            setCurrentTrackIndex(0);
            queueListRef.current?.scrollTo({ top: 0 });
          }}
          aria-label="All Playlist"
          title="All Playlist"
          className={`absolute rounded-xl cursor-pointer transition-all hover:bg-white/[0.06] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fuchsia-400 ${
            activePlaylist !== 'All' ? 'bg-[#06132b]/70' : ''
          }`}
          style={{ left: '48.40%', top: '41.00%', width: '17.30%', height: '6.80%' }}
        />

        {/* Favorites Button */}
        <button
          type="button"
          onClick={() => {
            setHasUserInteracted(true);
            setActivePlaylist('Favorite');
            setCurrentTrackIndex(0);
            queueListRef.current?.scrollTo({ top: 0 });
          }}
          aria-label="Favorites"
          title="Favorites"
          className={`absolute rounded-xl cursor-pointer transition-all hover:bg-white/[0.06] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fuchsia-400 ${
            activePlaylist === 'Favorite'
              ? 'ring-2 ring-fuchsia-400 bg-fuchsia-600/25 shadow-[0_0_20px_rgba(217,70,239,0.55)]'
              : ''
          }`}
          style={{ left: '49.60%', top: '48.80%', width: '15.20%', height: '5.80%' }}
        />

        {/* Recent Button */}
        <button
          type="button"
          onClick={() => {
            setHasUserInteracted(true);
            setActivePlaylist('Recent');
            setCurrentTrackIndex(0);
            queueListRef.current?.scrollTo({ top: 0 });
          }}
          aria-label="Recent"
          title="Recent"
          className={`absolute rounded-xl cursor-pointer transition-all hover:bg-white/[0.06] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fuchsia-400 ${
            activePlaylist === 'Recent'
              ? 'ring-2 ring-fuchsia-400 bg-fuchsia-600/25 shadow-[0_0_20px_rgba(217,70,239,0.55)]'
              : ''
          }`}
          style={{ left: '49.60%', top: '55.40%', width: '15.20%', height: '5.80%' }}
        />

        {/* Active custom playlist pill badge below Recent when a custom playlist is chosen */}
        {activePlaylist !== 'All' &&
          activePlaylist !== 'Favorite' &&
          activePlaylist !== 'Recent' && (
            <div
              className="absolute rounded-xl bg-gradient-to-r from-[#5b1793]/90 to-[#7e22ce]/85 border border-fuchsia-400/75 px-3 flex items-center justify-between gap-2 text-[clamp(10px,0.95vw,14px)] font-semibold text-white shadow-[0_0_16px_rgba(217,70,239,0.45)]"
              style={{ left: '49.60%', top: '62.20%', width: '15.20%', height: '5.80%' }}
            >
              <span className="truncate">{activePlaylist}</span>
              <Check size={13} className="shrink-0" />
            </div>
          )}

        {/* + Create Playlist Button */}
        <button
          type="button"
          onClick={() => {
            setNewPlaylistName('');
            setPlaylistMsg('');
            setShowPlaylistModal(true);
          }}
          aria-label="Create Playlist"
          title="Create Playlist"
          className="absolute rounded-full cursor-pointer transition-all hover:bg-white/[0.08] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fuchsia-400"
          style={{ left: '73.10%', top: '31.60%', width: '14.40%', height: '6.00%' }}
        />

        {/* Search Track Input Overlay inside the "Search track..." pill */}
        <div
          className="absolute flex items-center rounded-r-full transition-colors"
          style={{
            left: '70.30%',
            top: '39.20%',
            width: '24.20%',
            height: '4.60%',
            backgroundColor:
              isSearchFocused || searchQuery.trim().length > 0 ? '#06132b' : 'transparent',
          }}
        >
          <input
            type="text"
            value={searchQuery}
            onFocus={() => setIsSearchFocused(true)}
            onBlur={() => setIsSearchFocused(false)}
            onChange={(e) => {
              setHasUserInteracted(true);
              setSearchQuery(e.target.value);
              queueListRef.current?.scrollTo({ top: 0 });
              setCurrentTrackIndex(0);
            }}
            aria-label="Search track"
            placeholder={isSearchFocused ? 'Search track...' : ''}
            className="w-full h-full bg-transparent text-white placeholder-slate-400 text-[clamp(10px,0.95vw,14px)] outline-none pr-6"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                queueListRef.current?.scrollTo({ top: 0 });
              }}
              aria-label="Clear search"
              className="absolute right-2 text-slate-300 hover:text-white cursor-pointer"
            >
              <X size={13} />
            </button>
          )}
        </div>

        {/* ================================================================ */}
        {/* TRACK QUEUE: 100% PNG HOTSPOTS INITIALLY / CONTINUOUS LIST       */}
        {/* ================================================================ */}
        {!showDynamicQueueRows ? (
          <div
            onWheel={() => setIsQueueScrolled(true)}
            onTouchMove={() => setIsQueueScrolled(true)}
            className="contents"
          >
            <div
              className="absolute"
              style={{ left: '65.60%', top: '45.80%', width: '30.80%', height: '35.20%' }}
            />
            {ROW_SLOTS.map((slot, rowIdx) => {
              const targetTrack = visibleTracks[rowIdx];
              const isMenuOpen = targetTrack && activeTrackMenuId === targetTrack.id;
              return (
                <div
                  key={rowIdx}
                  className="absolute flex items-center"
                  style={{ left: '65.60%', top: slot.top, width: '30.70%', height: slot.height }}
                >
                  <button
                    type="button"
                    onClick={() => {
                      if (targetTrack) {
                        selectTrackAndPlay(rowIdx);
                      } else if (filteredMusicList.length > 0) {
                        selectTrackAndPlay(0);
                      }
                    }}
                    aria-label={targetTrack ? `Play ${targetTrack.title}` : `Track ${rowIdx + 1}`}
                    className="w-full h-full rounded-xl cursor-pointer transition-all hover:bg-white/[0.05] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fuchsia-400"
                  />

                  {targetTrack && (
                    <div
                      className="absolute right-0 top-0 bottom-0 flex items-center justify-center"
                      style={{ width: '13.5%' }}
                    >
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setActiveTrackMenuId(isMenuOpen ? null : targetTrack.id);
                        }}
                        aria-label={`Options for ${targetTrack.title}`}
                        className="w-full h-full rounded-r-xl cursor-pointer hover:bg-white/[0.08]"
                      />
                      {isMenuOpen && renderTrackMenuPopover(targetTrack, rowIdx, rowIdx >= 3)}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        ) : (
          <div
            ref={queueListRef}
            className="absolute bg-[#040d20]/98 rounded-2xl flex flex-col p-[0.6%] border border-cyan-500/20 overflow-y-auto no-scrollbar"
            style={{ left: '65.60%', top: '45.80%', width: '30.80%', height: '35.20%' }}
          >
            {filteredMusicList.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center text-center px-4 text-slate-300">
                <Music className="w-6 h-6 text-fuchsia-400 mb-1.5" />
                <div className="text-[clamp(11px,1vw,15px)] font-bold text-white">
                  {activePlaylist === 'Recent'
                    ? 'No recently played tracks yet'
                    : activePlaylist === 'Favorite'
                      ? 'No favorite tracks yet'
                      : activePlaylist !== 'All'
                        ? `No tracks in "${activePlaylist}"`
                        : 'No matching tracks found'}
                </div>
                <div className="text-[clamp(9px,0.8vw,12px)] text-slate-400 mt-0.5">
                  {activePlaylist === 'Favorite'
                    ? 'Click the heart icon under the vinyl player to add favorites.'
                    : activePlaylist === 'Recent'
                      ? 'Play any song and it will appear here.'
                      : 'Try clearing search or adding tracks to this playlist.'}
                </div>
              </div>
            ) : (
              <div className="flex flex-col gap-1.5">
                {filteredMusicList.map((track, idxInFiltered) => {
                  const isActive = activeTrack?.id === track.id;
                  const isMenuOpen = activeTrackMenuId === track.id;
                  const displayDuration =
                    isActive && durationFormatted !== '00:00'
                      ? durationFormatted
                      : track.duration && track.duration !== 'Play'
                        ? track.duration
                        : '03:45';

                  return (
                    <div
                      key={track.id}
                      onClick={() => selectTrackAndPlay(idxInFiltered)}
                      className={`relative shrink-0 min-h-[44px] h-[18.4%] px-[2.4%] py-1.5 rounded-xl flex items-center justify-between gap-2 cursor-pointer transition-all ${
                        isActive
                          ? 'bg-gradient-to-r from-[#58168f] via-[#7016a6] to-[#4c1078] border border-fuchsia-400/80 shadow-[0_0_16px_rgba(192,38,211,0.35)]'
                          : 'bg-[#091433]/85 hover:bg-[#10204b] border border-cyan-500/15'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div
                          className={`w-[clamp(22px,2.2vw,34px)] aspect-square rounded-lg flex items-center justify-center shrink-0 ${
                            isActive
                              ? 'bg-white text-[#7e1ef5]'
                              : 'bg-[#0d1a3d] border border-indigo-400/25 text-slate-200'
                          }`}
                        >
                          <Music size={14} />
                        </div>
                        <div className="min-w-0 leading-tight">
                          <div className="text-[clamp(10px,0.95vw,15px)] font-bold text-white truncate">
                            {track.title}
                          </div>
                          <div className="text-[clamp(8px,0.75vw,12px)] text-slate-300/85 truncate">
                            {track.artist}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <span className="text-[clamp(9px,0.85vw,13px)] font-mono tabular-nums text-slate-200">
                          {displayDuration}
                        </span>
                        <div className="relative">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setActiveTrackMenuId(isMenuOpen ? null : track.id);
                            }}
                            aria-label={`Options for ${track.title}`}
                            className="p-1 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 cursor-pointer"
                          >
                            <MoreHorizontal size={15} />
                          </button>
                          {isMenuOpen &&
                            renderTrackMenuPopover(
                              track,
                              idxInFiltered,
                              idxInFiltered >= Math.max(2, filteredMusicList.length - 3)
                            )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>

      {/* ================================================================== */}
      {/* MODALS (MOUNTED OUTSIDE CLIPPED PANELS)                            */}
      {/* ================================================================== */}

      {/* MUSIC ADMIN CONSOLE MODAL */}
      <AnimatePresence>
        {showAdminConsole && (
          <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-lg bg-[#0c0a24] border border-purple-500/50 rounded-2xl shadow-2xl overflow-hidden flex flex-col text-purple-100"
            >
              <div className="px-5 py-4 bg-purple-950/70 border-b border-purple-500/30 flex items-center justify-between shrink-0">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 rounded-xl bg-purple-800/50 text-purple-200 border border-purple-400/30">
                    <Settings size={18} />
                  </div>
                  <div>
                    <h3 className="text-sm font-extrabold tracking-wide uppercase text-white">
                      Music Library &amp; Drive Sync
                    </h3>
                    <p className="text-[11px] text-purple-300">
                      Add Google Drive Folder, MP3 Link, or Pick Audio Files
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowAdminConsole(false)}
                  className="p-1.5 rounded-xl text-purple-300 hover:text-white hover:bg-purple-800/60 transition-colors cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>

              {!firebaseAdmin && (
                <div className="px-4 py-2.5 bg-amber-950/70 border-b border-amber-500/30 flex items-center justify-between gap-2 text-[11px] text-amber-200">
                  <span>Sign in with Admin Google to save music changes permanently to Firebase.</span>
                  <GoogleSignInButton
                    onClick={() => handleSyncGoogleDriveMusic(false)}
                    loading={isSyncingDrive}
                    label="Sign In Admin"
                  />
                </div>
              )}

              {consoleMsg && (
                <div
                  className={`px-4 py-2.5 text-xs font-semibold flex items-center gap-2 border-b ${
                    consoleMsg.type === 'error'
                      ? 'bg-red-950/80 text-red-200 border-red-500/40'
                      : 'bg-emerald-950/80 text-emerald-200 border-emerald-500/40'
                  }`}
                >
                  <AlertCircle size={15} />
                  <span>{consoleMsg.text}</span>
                </div>
              )}

              <div className="p-5 space-y-4">
                <div>
                  <label className="block text-xs font-extrabold uppercase text-purple-200 mb-1 flex items-center justify-between">
                    <span className="flex items-center gap-1.5">
                      <Link size={13} className="text-purple-400" />
                      Google Drive Folder or File Link
                    </span>
                  </label>
                  <input
                    type="text"
                    placeholder="https://drive.google.com/drive/folders/... OR file link"
                    value={inputUrl}
                    onChange={(e) => setInputUrl(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-[#06091e] border border-purple-500/40 rounded-xl text-xs text-white placeholder-slate-500 outline-none focus:border-cyan-400 transition-colors font-mono"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-extrabold uppercase text-purple-200 mb-1">
                      Song Title
                    </label>
                    <input
                      type="text"
                      placeholder="Optional"
                      value={inputTitle}
                      onChange={(e) => setInputTitle(e.target.value)}
                      className="w-full px-3.5 py-2 bg-[#06091e] border border-purple-500/40 rounded-xl text-xs text-white placeholder-slate-500 outline-none focus:border-cyan-400 transition-colors"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-extrabold uppercase text-purple-200 mb-1">
                      Artist
                    </label>
                    <input
                      type="text"
                      placeholder="Optional"
                      value={inputArtist}
                      onChange={(e) => setInputArtist(e.target.value)}
                      className="w-full px-3.5 py-2 bg-[#06091e] border border-purple-500/40 rounded-xl text-xs text-white placeholder-slate-500 outline-none focus:border-cyan-400 transition-colors"
                    />
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleAddSingleLink}
                  disabled={isSaving}
                  className="w-full py-2.5 bg-gradient-to-r from-[#7c2ae8] to-[#d418ef] hover:brightness-110 text-white font-extrabold text-xs uppercase tracking-wider rounded-xl shadow-lg transition-all cursor-pointer flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  {isSaving ? <RefreshCw size={14} className="animate-spin" /> : <Plus size={15} />}
                  <span>Add Folder / MP3 to Deck</span>
                </button>

                <div className="pt-3 border-t border-purple-800/40 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleSyncGoogleDriveMusic(false)}
                      disabled={isSaving}
                      className="text-[11px] font-bold text-purple-200 hover:text-white bg-purple-900/60 hover:bg-purple-800/60 border border-purple-500/40 px-3 py-1.5 rounded-xl transition-all cursor-pointer flex items-center gap-1.5 disabled:opacity-50"
                    >
                      <Sparkles size={13} className="text-purple-400" />
                      <span>Sync Drive Music</span>
                    </button>

                    <DrivePickerTrigger
                      viewMode="audio"
                      label="Google Picker"
                      showPickedPreviewModal={false}
                      className="text-[11px] font-bold text-cyan-200 hover:text-white bg-cyan-950/60 hover:bg-cyan-900/60 border border-cyan-500/40 px-3 py-1.5 rounded-xl transition-all cursor-pointer flex items-center gap-1.5"
                      onFilesPicked={(pickedFiles: PickedDriveFile[]) => {
                        if (!pickedFiles.length) return;
                        const nextTracks = [...musicList];
                        let addedCount = 0;
                        for (const file of pickedFiles) {
                          const existingIdx = nextTracks.findIndex(
                            (t) => t.fileId === file.id || t.id === `gdrive-${file.id}`
                          );
                          const parsedMeta = parseAudioTitleAndArtist(file.name);
                          const targetPlaylists =
                            activePlaylist && activePlaylist !== 'All' ? [activePlaylist] : ['All'];
                          if (existingIdx === -1) {
                            nextTracks.unshift({
                              id: `gdrive-${file.id}`,
                              fileId: file.id,
                              title: parsedMeta.title,
                              artist: parsedMeta.artist || 'Google Drive Audio',
                              duration: '03:45',
                              size: file.sizeBytes
                                ? `${(file.sizeBytes / (1024 * 1024)).toFixed(1)} MB`
                                : 'Drive File',
                              link: file.url,
                              image: shadowElectricity,
                              isDrive: true,
                              playlists: targetPlaylists,
                            });
                            addedCount++;
                          }
                        }
                        setMusicList(nextTracks);
                        persistLocalTracksAndPlaylists(nextTracks, playlists);
                        saveLibraryToServer(nextTracks, playlists);
                        setConsoleMsg({
                          text:
                            addedCount > 0
                              ? `Added ${addedCount} track(s) via Google Picker.`
                              : 'Selected Drive file is already in your playlist.',
                          type: 'success',
                        });
                      }}
                    />
                  </div>

                  <button
                    type="button"
                    onClick={handleClearAllSongs}
                    className="text-[11px] font-bold text-red-300 hover:text-red-100 bg-red-950/60 hover:bg-red-900/60 border border-red-800/40 px-3 py-1.5 rounded-xl transition-all cursor-pointer flex items-center gap-1.5"
                  >
                    <Trash2 size={13} />
                    <span>Reset Songs</span>
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* EDIT TRACK MODAL */}
      <AnimatePresence>
        {editingTrack && (
          <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-md bg-[#0b0f26] border border-purple-500/50 rounded-2xl shadow-2xl overflow-hidden flex flex-col text-neutral-100"
            >
              <div className="px-5 py-4 bg-purple-950/70 border-b border-purple-800/40 flex items-center justify-between shrink-0">
                <div className="flex items-center gap-2">
                  <Edit3 size={18} className="text-fuchsia-400" />
                  <h3 className="text-sm font-extrabold uppercase tracking-wide text-white">
                    Edit Song Info
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setEditingTrack(null)}
                  className="p-1 rounded-lg text-purple-300 hover:text-white cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="p-5 space-y-4">
                <div>
                  <label className="block text-xs font-bold uppercase text-purple-300 mb-1">
                    Song Title
                  </label>
                  <input
                    type="text"
                    value={editTitle}
                    onChange={(e) => setEditTitle(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-[#05091c] border border-purple-700/50 rounded-xl text-xs text-white outline-none focus:border-cyan-400"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-purple-300 mb-1">
                    Artist
                  </label>
                  <input
                    type="text"
                    value={editArtist}
                    onChange={(e) => setEditArtist(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-[#05091c] border border-purple-700/50 rounded-xl text-xs text-white outline-none focus:border-cyan-400"
                  />
                </div>
                <div className="flex items-center justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setEditingTrack(null)}
                    className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs rounded-xl cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleSaveTrackEdit}
                    className="px-4 py-2 bg-gradient-to-r from-[#7c2ae8] to-[#d418ef] text-white font-bold text-xs rounded-xl cursor-pointer flex items-center gap-1.5"
                  >
                    <Check size={14} />
                    <span>Save Changes</span>
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ADMIN PASSWORD VERIFICATION MODAL */}
      <AnimatePresence>
        {showMp3PasswordModal && (
          <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-sm bg-[#0b0f26] border border-purple-500/50 rounded-2xl shadow-2xl overflow-hidden flex flex-col text-neutral-100"
            >
              <div className="px-5 py-4 bg-purple-950/70 border-b border-purple-800/40 flex items-center justify-between shrink-0">
                <div className="flex items-center gap-2">
                  <Lock size={18} className="text-fuchsia-400" />
                  <h3 className="text-sm font-extrabold uppercase tracking-wide text-white">
                    Admin Verification
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setShowMp3PasswordModal(false)}
                  className="p-1 rounded-lg text-purple-300 hover:text-white cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>

              <form onSubmit={handleVerifyMp3Password} className="p-5 space-y-4">
                <div>
                  <label className="block text-xs font-bold uppercase text-purple-300 mb-1.5 flex items-center gap-1.5">
                    <Key size={13} className="text-fuchsia-400" />
                    Enter Master Admin Passcode
                  </label>
                  <input
                    type="password"
                    placeholder="Enter passcode..."
                    value={mp3PasswordInput}
                    onChange={(e) => {
                      setMp3PasswordInput(e.target.value);
                      setMp3PasswordError('');
                    }}
                    autoFocus
                    className="w-full px-3.5 py-2.5 bg-[#05091c] border border-purple-700/50 rounded-xl text-xs text-white placeholder-slate-500 outline-none focus:border-cyan-400 font-mono tracking-widest text-center"
                  />
                  {mp3PasswordError && (
                    <p className="text-[11px] font-semibold text-red-400 mt-1.5 flex items-center gap-1">
                      <AlertCircle size={12} />
                      {mp3PasswordError}
                    </p>
                  )}
                </div>

                <div className="flex items-center justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowMp3PasswordModal(false)}
                    className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs rounded-xl cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 bg-gradient-to-r from-[#7c2ae8] to-[#d418ef] text-white font-bold text-xs rounded-xl cursor-pointer flex items-center gap-1.5"
                  >
                    <Check size={14} />
                    <span>Unlock</span>
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* CREATE PLAYLIST MODAL */}
      <AnimatePresence>
        {showPlaylistModal && (
          <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-sm bg-[#0b0f26] border border-purple-500/50 rounded-2xl shadow-2xl overflow-hidden flex flex-col text-neutral-100"
            >
              <div className="px-5 py-4 bg-purple-950/70 border-b border-purple-800/40 flex items-center justify-between shrink-0">
                <div className="flex items-center gap-2">
                  <FolderPlus size={18} className="text-fuchsia-400" />
                  <h3 className="text-sm font-extrabold uppercase tracking-wide text-white">
                    Create New Playlist
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setShowPlaylistModal(false)}
                  className="p-1 rounded-lg text-purple-300 hover:text-white cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>

              <form onSubmit={handleCreatePlaylistSubmit} className="p-5 space-y-4">
                <div>
                  <label className="block text-xs font-bold uppercase text-purple-300 mb-1.5">
                    Playlist Name
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Night Vibes, Synthwave..."
                    value={newPlaylistName}
                    onChange={(e) => {
                      setNewPlaylistName(e.target.value);
                      setPlaylistMsg('');
                    }}
                    autoFocus
                    className="w-full px-3.5 py-2.5 bg-[#05091c] border border-purple-700/50 rounded-xl text-xs text-white placeholder-slate-500 outline-none focus:border-cyan-400 transition-colors"
                  />
                  {playlistMsg && (
                    <p className="text-[11px] font-semibold text-red-400 mt-1.5 flex items-center gap-1">
                      <AlertCircle size={12} />
                      {playlistMsg}
                    </p>
                  )}
                </div>

                <div className="flex items-center justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowPlaylistModal(false)}
                    className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs rounded-xl cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 bg-gradient-to-r from-[#7c2ae8] to-[#d418ef] text-white font-bold text-xs rounded-xl cursor-pointer flex items-center gap-1.5"
                  >
                    <Plus size={14} />
                    <span>Create &amp; Add Songs</span>
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* MANAGE SONGS IN PLAYLIST MODAL */}
      <AnimatePresence>
        {showManagePlaylistModal && targetPlaylistForManage && (
          <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-md bg-[#0b0f26] border border-purple-500/50 rounded-2xl shadow-2xl overflow-hidden flex flex-col text-neutral-100 max-h-[85vh]"
            >
              <div className="px-5 py-4 bg-purple-950/70 border-b border-purple-800/40 flex items-center justify-between shrink-0">
                <div className="flex items-center gap-2">
                  <FolderPlus size={18} className="text-fuchsia-400" />
                  <div>
                    <h3 className="text-sm font-extrabold uppercase tracking-wide text-white">
                      Add Songs to &ldquo;{targetPlaylistForManage}&rdquo;
                    </h3>
                    <p className="text-[10px] text-purple-300">Select tracks to include in this playlist</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowManagePlaylistModal(false)}
                  className="p-1 rounded-lg text-purple-300 hover:text-white cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="p-4 space-y-3 flex-1 overflow-hidden flex flex-col">
                <div className="relative shrink-0">
                  <Search size={14} className="absolute left-3 top-2.5 text-slate-400" />
                  <input
                    type="text"
                    placeholder="Search songs by title or artist..."
                    value={playlistSearchQuery}
                    onChange={(e) => setPlaylistSearchQuery(e.target.value)}
                    className="w-full pl-9 pr-3.5 py-2 bg-[#05091c] border border-purple-700/40 rounded-xl text-xs text-white placeholder-slate-500 outline-none focus:border-cyan-400"
                  />
                </div>

                <div className="flex items-center justify-between px-1 text-[11px] text-slate-400 shrink-0">
                  <span>
                    {musicList.filter((t) => t.playlists?.includes(targetPlaylistForManage)).length} of{' '}
                    {musicList.length} selected
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleSelectAllTracksForPlaylist(targetPlaylistForManage, true)}
                      className="text-fuchsia-400 hover:text-fuchsia-300 font-bold cursor-pointer"
                    >
                      Select All
                    </button>
                    <span>•</span>
                    <button
                      type="button"
                      onClick={() => handleSelectAllTracksForPlaylist(targetPlaylistForManage, false)}
                      className="text-slate-400 hover:text-slate-200 font-medium cursor-pointer"
                    >
                      Clear All
                    </button>
                  </div>
                </div>

                <div className="flex-1 min-h-0 overflow-y-auto space-y-1 pr-1 border border-white/10 rounded-xl p-1 bg-[#05091c]/80">
                  {musicList
                    .filter((t) => {
                      if (!playlistSearchQuery.trim()) return true;
                      const q = playlistSearchQuery.toLowerCase().trim();
                      return t.title.toLowerCase().includes(q) || t.artist.toLowerCase().includes(q);
                    })
                    .map((track) => {
                      const isChecked = track.playlists?.includes(targetPlaylistForManage) || false;
                      return (
                        <div
                          key={track.id}
                          onClick={() => handleToggleTrackInPlaylist(track.id, targetPlaylistForManage)}
                          className={`p-2.5 rounded-xl border flex items-center justify-between gap-2 cursor-pointer transition-all ${
                            isChecked
                              ? 'bg-purple-950/80 border-fuchsia-500/60 text-white'
                              : 'bg-white/[0.02] border-white/5 text-slate-300 hover:bg-white/[0.05]'
                          }`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <input
                              type="checkbox"
                              checked={isChecked}
                              onChange={() => {}}
                              className="w-4 h-4 rounded accent-fuchsia-500 cursor-pointer"
                            />
                            <div className="min-w-0 leading-tight">
                              <p className="text-xs font-bold truncate">{track.title}</p>
                              <p className="text-[10px] text-slate-400 truncate">{track.artist}</p>
                            </div>
                          </div>
                          {isChecked && <Check size={14} className="text-fuchsia-400 shrink-0" />}
                        </div>
                      );
                    })}
                </div>

                <button
                  type="button"
                  onClick={() => setShowManagePlaylistModal(false)}
                  className="w-full py-2 bg-gradient-to-r from-[#7c2ae8] to-[#d418ef] text-white font-extrabold text-xs uppercase tracking-wider rounded-xl cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <Check size={15} />
                  <span>Done &amp; Save Playlist</span>
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
