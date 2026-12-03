import React, { useState, useEffect, useRef, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Play,
  Pause,
  Square,
  Music,
  Search,
  Trash2,
  Plus,
  SkipBack,
  Rewind,
  FastForward,
  Repeat,
  X,
  Shuffle,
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
  ListMusic,
  ChevronDown,
  Lock,
  Key,
} from 'lucide-react';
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
}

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

// Symmetric neon waveform envelope matching image 2
const WAVEFORM_HEIGHTS = [
  10, 14, 12, 18, 28, 20, 14, 24, 38, 52, 34, 22, 46, 62, 44, 28, 54, 70, 48, 30,
  20, 14, 24, 36, 56, 74, 52, 34, 60, 78, 50, 32, 46, 64, 38, 24, 30, 18, 12, 14, 10,
];

const CHAMFER_OUTER_CLIP =
  'polygon(16px 0, calc(100% - 16px) 0, 100% 16px, 100% calc(100% - 16px), calc(100% - 16px) 100%, 16px 100%, 0 calc(100% - 16px), 0 16px)';
const CHAMFER_INNER_CLIP =
  'polygon(15px 0, calc(100% - 15px) 0, 100% 15px, 100% calc(100% - 15px), calc(100% - 15px) 100%, 15px 100%, 0 calc(100% - 15px), 0 15px)';

export default function MusicView({ isAdmin = false }: MusicViewProps) {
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
  const [playlistSidebarOpen, setPlaylistSidebarOpen] = useState<boolean>(true);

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
    const closeMenusOnOutsideClick = () => setActiveTrackMenuId(null);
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

    if (activePlaylist !== 'All') {
      list = list.filter((t) => t.playlists && t.playlists.includes(activePlaylist));
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      list = list.filter(
        (t) => t.title.toLowerCase().includes(q) || t.artist.toLowerCase().includes(q)
      );
    }
    return list;
  }, [musicList, activePlaylist, searchQuery]);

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

  const handleStopTrack = () => {
    const audio = audioRef.current;
    setIsPlaying(false);
    if (audio) {
      audio.pause();
      audio.currentTime = 0;
    }
    setPlayerProgress(0);
    setCurrentTimeFormatted('00:00');
  };

  const handleSeekOffset = (deltaSeconds: number) => {
    const audio = audioRef.current;
    if (!audio || !audio.duration || isNaN(audio.duration)) return;
    const next = Math.max(0, Math.min(audio.duration, audio.currentTime + deltaSeconds));
    audio.currentTime = next;
  };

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

  return (
    <div className="relative w-full h-full flex-1 flex flex-col bg-[#030616] text-slate-100 overflow-hidden font-sans select-none">
      <audio ref={audioRef} onError={handleAudioError} />

      {/* Subtle corner cyber aura */}
      <div
        className="pointer-events-none absolute inset-0"
        aria-hidden="true"
        style={{
          background:
            'radial-gradient(circle at 12% 92%, rgba(168,85,247,0.18), transparent 42%), radial-gradient(circle at 88% 88%, rgba(217,70,239,0.16), transparent 44%), radial-gradient(circle at 50% 10%, rgba(34,211,238,0.08), transparent 50%)',
        }}
      />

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

      {/* MAIN TWO-PANEL WORKSPACE MATCHING APPROVED LAYOUT */}
      <div className="relative z-10 flex-1 min-h-0 max-w-[1440px] w-full mx-auto px-4 sm:px-7 py-3.5 sm:py-5 grid grid-cols-1 lg:grid-cols-12 lg:grid-rows-[minmax(0,1fr)] gap-5 lg:overflow-hidden">
        {/* ================================================================ */}
        {/* LEFT PANEL: GLOWING VINYL PLAYER CARD (~40% width)               */}
        {/* ================================================================ */}
        <div className="lg:col-span-5 flex flex-col min-h-0 lg:h-full filter drop-shadow-[0_0_18px_rgba(34,211,238,0.18)] drop-shadow-[0_0_26px_rgba(217,70,239,0.24)]">
          <div
            className="flex-1 flex flex-col min-h-0 h-full p-[1.5px] bg-gradient-to-b from-[#22d3ee] via-[#6d28d9] to-[#e879f9]"
            style={{ clipPath: CHAMFER_OUTER_CLIP }}
          >
            <div
              className="flex-1 flex flex-col justify-between bg-[#050a1f] min-h-0 h-full overflow-hidden py-3 sm:py-4"
              style={{ clipPath: CHAMFER_INNER_CLIP }}
            >
              {/* 1. Waveform + Spinning Vinyl Record Stage (centered cleanly, never clipped) */}
              <div className="relative flex-1 min-h-[170px] flex items-center justify-center px-5 py-1 overflow-hidden">
                {/* Mirrored Neon Purple-Magenta Waveform Behind Vinyl */}
                <div
                  className="pointer-events-none absolute inset-x-4 top-1/2 -translate-y-1/2 flex items-center justify-between gap-[2px] h-24 sm:h-28"
                  aria-hidden="true"
                >
                  {WAVEFORM_HEIGHTS.map((baseH, idx) => (
                    <motion.div
                      key={idx}
                      className="w-[2.5px] sm:w-[3px] rounded-full bg-gradient-to-b from-[#22d3ee]/70 via-[#c026d3] to-[#7e22ce] shadow-[0_0_8px_rgba(192,38,211,0.75)]"
                      animate={
                        isPlaying
                          ? {
                              height: [
                                `${Math.max(10, baseH * 0.65)}%`,
                                `${Math.min(100, baseH * 1.15)}%`,
                                `${Math.max(12, baseH * 0.78)}%`,
                              ],
                              opacity: [0.75, 1, 0.8],
                            }
                          : {
                              height: `${baseH}%`,
                              opacity: 0.75,
                            }
                      }
                      transition={
                        isPlaying
                          ? {
                              repeat: Infinity,
                              duration: 0.7 + (idx % 5) * 0.14,
                              ease: 'easeInOut',
                            }
                          : { duration: 0.3 }
                      }
                    />
                  ))}
                </div>

                {/* Spinning Vinyl Record */}
                <div className="relative z-10 flex items-center justify-center">
                  {/* Outer Violet-Magenta Ambient Halo */}
                  <div
                    className="pointer-events-none absolute -inset-3 rounded-full blur-md opacity-75"
                    style={{
                      background:
                        'radial-gradient(circle, rgba(217,70,239,0.55) 58%, rgba(168,85,247,0.35) 72%, transparent 80%)',
                    }}
                    aria-hidden="true"
                  />

                  <motion.div
                    animate={{ rotate: isPlaying ? 360 : 0 }}
                    transition={
                      isPlaying
                        ? { repeat: Infinity, duration: 9, ease: 'linear' }
                        : { duration: 0.4 }
                    }
                    className="relative w-[clamp(146px,26vh,232px)] aspect-square rounded-full ring-[2px] ring-purple-300/90 shadow-[0_0_32px_rgba(192,132,252,0.65)] flex items-center justify-center overflow-hidden bg-[#07070c]"
                  >
                    {/* Glossy Vinyl Grooves & Diagonal Light Sheen */}
                    <div
                      className="absolute inset-0 rounded-full"
                      style={{
                        background:
                          'conic-gradient(from 40deg, rgba(255,255,255,0.22) 0deg, rgba(168,85,247,0.14) 24deg, rgba(8,8,14,0.96) 62deg, rgba(8,8,14,0.98) 170deg, rgba(216,180,254,0.24) 210deg, rgba(168,85,247,0.1) 235deg, rgba(8,8,14,0.97) 278deg, rgba(255,255,255,0.12) 340deg)',
                      }}
                    />
                    <div className="absolute inset-[10px] rounded-full border border-white/10 pointer-events-none" />
                    <div className="absolute inset-[20px] rounded-full border border-white/5 pointer-events-none" />
                    <div className="absolute inset-[30px] rounded-full border border-purple-300/15 pointer-events-none" />
                    <div className="absolute inset-[40px] rounded-full border border-white/10 pointer-events-none" />
                    <div className="absolute inset-[50px] rounded-full border border-white/5 pointer-events-none" />

                    {/* Center Label: Moonlit Purple Cityscape Art matching approved design */}
                    <div className="relative z-10 w-[43%] h-[43%] rounded-full overflow-hidden border-[1.5px] border-purple-200/60 shadow-[0_0_16px_rgba(168,85,247,0.6)] flex items-center justify-center bg-[#140736]">
                      <svg
                        viewBox="0 0 200 200"
                        className="w-full h-full"
                        aria-hidden="true"
                      >
                        <defs>
                          <linearGradient id="vinyl-sky" x1="0%" y1="0%" x2="0%" y2="100%">
                            <stop offset="0%" stopColor="#1b0745" />
                            <stop offset="55%" stopColor="#5b21b6" />
                            <stop offset="100%" stopColor="#a855f7" />
                          </linearGradient>
                          <radialGradient id="vinyl-moon-halo" cx="50%" cy="32%" r="42%">
                            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.95" />
                            <stop offset="45%" stopColor="#e9d5ff" stopOpacity="0.55" />
                            <stop offset="100%" stopColor="#9333ea" stopOpacity="0" />
                          </radialGradient>
                        </defs>
                        <rect width="200" height="200" fill="url(#vinyl-sky)" />
                        <circle cx="100" cy="64" r="78" fill="url(#vinyl-moon-halo)" />
                        {/* Moon Disc */}
                        <circle cx="100" cy="62" r="30" fill="#faf5ff" />
                        <circle cx="88" cy="54" r="7" fill="#d8b4fe" opacity="0.45" />
                        <circle cx="111" cy="68" r="5" fill="#c084fc" opacity="0.35" />
                        {/* Soft purple clouds */}
                        <ellipse cx="40" cy="76" rx="45" ry="12" fill="#2e1065" opacity="0.7" />
                        <ellipse cx="162" cy="82" rx="45" ry="11" fill="#2e1065" opacity="0.65" />
                        {/* Silhouetted City Skyline & Central Spire */}
                        <path
                          d="M0 175 L0 128 L16 128 L16 142 L28 142 L28 112 L46 112 L46 135 L58 135 L58 104 L74 104 L74 130 L88 130 L94 74 L100 58 L106 74 L112 130 L126 130 L126 102 L144 102 L144 136 L156 136 L156 114 L174 114 L174 140 L186 140 L186 122 L200 122 L200 200 L0 200 Z"
                          fill="#09041c"
                        />
                        {/* Lit city windows */}
                        <rect x="33" y="120" width="2" height="5" fill="#d8b4fe" opacity="0.7" />
                        <rect x="63" y="114" width="2" height="6" fill="#f0abfc" opacity="0.75" />
                        <rect x="132" y="112" width="2" height="5" fill="#e9d5ff" opacity="0.7" />
                        <rect x="163" y="123" width="2" height="5" fill="#f0abfc" opacity="0.7" />
                      </svg>

                      {/* Center Spindle Ring */}
                      <div className="absolute w-4 h-4 rounded-full bg-[#040717] ring-2 ring-purple-200/95 shadow-inner" />
                    </div>
                  </motion.div>
                </div>
              </div>

              {/* 2. Track Title, Artist & Favorite Heart Row */}
              <div className="relative w-full px-6 pt-1 pb-2.5 flex items-center justify-center shrink-0">
                <div className="text-center max-w-[76%] min-w-0">
                  <h2 className="text-lg sm:text-[19px] font-bold text-white truncate tracking-tight">
                    {activeTrack?.title || 'Dark Echo'}
                  </h2>
                  <p className="text-xs sm:text-[13px] text-slate-300/80 truncate mt-0.5">
                    {activeTrack?.artist || 'Shadow Collection'}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    if (activeTrack) {
                      handleToggleTrackInPlaylist(activeTrack.id, 'Favorite');
                    }
                  }}
                  className="absolute right-6 top-1/2 -translate-y-1/2 p-2 rounded-full hover:bg-white/5 transition-all cursor-pointer"
                  title={isActiveTrackFavorited ? 'Remove from Favorite' : 'Add to Favorite'}
                >
                  <Heart
                    size={21}
                    className={
                      isActiveTrackFavorited
                        ? 'text-fuchsia-400 fill-fuchsia-400 drop-shadow-[0_0_10px_rgba(232,121,249,0.85)]'
                        : 'text-slate-200 hover:text-fuchsia-300 transition-colors'
                    }
                  />
                </button>
              </div>

              {/* 3. Progress Bar & Timestamps */}
              <div className="w-full px-6 pb-3 flex items-center gap-3 shrink-0">
                <span className="text-xs font-mono tabular-nums text-slate-200 w-10 text-left">
                  {currentTimeFormatted}
                </span>

                <div
                  className="relative flex-1 h-2 bg-[#16203d] rounded-full cursor-pointer"
                  onClick={(e) => {
                    const rect = e.currentTarget.getBoundingClientRect();
                    const clickX = Math.max(0, Math.min(rect.width, e.clientX - rect.left));
                    const pct = clickX / rect.width;
                    if (audioRef.current && audioRef.current.duration) {
                      audioRef.current.currentTime = pct * audioRef.current.duration;
                    } else {
                      setPlayerProgress(pct * 100);
                    }
                  }}
                >
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#6366f1] via-[#a855f7] to-[#e879f9] shadow-[0_0_12px_rgba(217,70,239,0.8)] transition-all duration-100"
                    style={{ width: `${playerProgress}%` }}
                  />
                  <div
                    className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-3.5 h-3.5 rounded-full bg-white shadow-[0_0_12px_#e879f9,0_0_4px_#ffffff] ring-2 ring-fuchsia-400 pointer-events-none"
                    style={{ left: `${playerProgress}%` }}
                  />
                </div>

                <span className="text-xs font-mono tabular-nums text-slate-200 w-10 text-right">
                  {durationFormatted !== '00:00'
                    ? durationFormatted
                    : activeTrack?.duration && activeTrack.duration !== 'Play'
                    ? activeTrack.duration
                    : '03:56'}
                </span>
              </div>

              {/* 4. Seven Transport Controls Row */}
              <div className="w-full px-4 sm:px-6 pt-1 pb-1 flex items-center justify-center gap-2 sm:gap-2.5 shrink-0">
                {/* 1. Shuffle */}
                <button
                  type="button"
                  onClick={() => setIsRandomized(!isRandomized)}
                  className={`w-10 h-10 rounded-xl border flex items-center justify-center transition-all cursor-pointer ${
                    isRandomized
                      ? 'bg-purple-900/60 border-fuchsia-400 text-fuchsia-200 shadow-[0_0_14px_rgba(217,70,239,0.4)]'
                      : 'bg-[#08122b] hover:bg-[#0d1c42] border-cyan-500/25 text-slate-300 hover:text-white'
                  }`}
                  title="Shuffle"
                >
                  <Shuffle size={16} />
                </button>

                {/* 2. Previous Track */}
                <button
                  type="button"
                  onClick={() => {
                    if (filteredMusicList.length === 0) return;
                    if (audioRef.current && audioRef.current.currentTime > 3) {
                      audioRef.current.currentTime = 0;
                      return;
                    }
                    const prevIdx =
                      (currentTrackIndex - 1 + filteredMusicList.length) % filteredMusicList.length;
                    setCurrentTrackIndex(prevIdx);
                    setIsPlaying(true);
                  }}
                  className="w-10 h-10 rounded-xl bg-[#08122b] hover:bg-[#0d1c42] border border-cyan-500/25 text-slate-200 hover:text-white flex items-center justify-center transition-all cursor-pointer"
                  title="Previous Track"
                >
                  <SkipBack size={16} />
                </button>

                {/* 3. Rewind 10s */}
                <button
                  type="button"
                  onClick={() => handleSeekOffset(-10)}
                  className="w-10 h-10 rounded-xl bg-[#081638] hover:bg-[#0d2252] border border-cyan-400/50 text-cyan-200 hover:text-white flex items-center justify-center transition-all cursor-pointer shadow-[0_0_14px_rgba(34,211,238,0.18)]"
                  title="Rewind 10s"
                >
                  <Rewind size={16} className="fill-cyan-200/80" />
                </button>

                {/* 4. Hero Play / Pause Circle */}
                <button
                  type="button"
                  onClick={() => setIsPlaying(!isPlaying)}
                  className="w-14 h-14 rounded-full bg-gradient-to-b from-[#2e0d5e] to-[#12072b] border-2 border-fuchsia-300 text-white flex items-center justify-center shadow-[0_0_26px_rgba(217,70,239,0.75),inset_0_0_12px_rgba(168,85,247,0.45)] transition-all cursor-pointer hover:scale-105 active:scale-95 mx-0.5"
                  title={isPlaying ? 'Pause' : 'Play'}
                >
                  {isPlaying ? (
                    <Pause size={24} className="fill-white" />
                  ) : (
                    <Play size={24} className="ml-0.5 fill-white" />
                  )}
                </button>

                {/* 5. Stop */}
                <button
                  type="button"
                  onClick={handleStopTrack}
                  className="w-10 h-10 rounded-xl bg-[#081638] hover:bg-[#0d2252] border border-cyan-400/50 text-cyan-200 hover:text-white flex items-center justify-center transition-all cursor-pointer shadow-[0_0_14px_rgba(34,211,238,0.18)]"
                  title="Stop"
                >
                  <Square size={14} className="fill-cyan-200/90" />
                </button>

                {/* 6. Fast-Forward / Next Track */}
                <button
                  type="button"
                  onClick={() => {
                    if (filteredMusicList.length === 0) return;
                    const nextIdx = isRandomized
                      ? Math.floor(Math.random() * filteredMusicList.length)
                      : (currentTrackIndex + 1) % filteredMusicList.length;
                    setCurrentTrackIndex(nextIdx);
                    setIsPlaying(true);
                  }}
                  className="w-10 h-10 rounded-xl bg-[#08122b] hover:bg-[#0d1c42] border border-cyan-500/25 text-slate-200 hover:text-white flex items-center justify-center transition-all cursor-pointer"
                  title="Next Track"
                >
                  <FastForward size={16} className="fill-slate-200/80" />
                </button>

                {/* 7. Repeat */}
                <button
                  type="button"
                  onClick={() => setIsRepeat(!isRepeat)}
                  className={`w-10 h-10 rounded-xl border flex items-center justify-center transition-all cursor-pointer ${
                    isRepeat
                      ? 'bg-purple-900/60 border-fuchsia-400 text-fuchsia-200 shadow-[0_0_14px_rgba(217,70,239,0.4)]'
                      : 'bg-[#08122b] hover:bg-[#0d1c42] border-cyan-500/25 text-slate-300 hover:text-white'
                  }`}
                  title="Repeat Track"
                >
                  <Repeat size={16} />
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* ================================================================ */}
        {/* RIGHT PANEL: PLAYLIST SIDEBAR + TRACK QUEUE (~60% width)         */}
        {/* ================================================================ */}
        <div className="lg:col-span-7 flex flex-col min-h-[420px] max-h-[540px] lg:max-h-none lg:min-h-0 lg:h-full filter drop-shadow-[0_0_18px_rgba(34,211,238,0.18)] drop-shadow-[0_0_26px_rgba(217,70,239,0.24)]">
          <div
            className="flex-1 flex flex-col min-h-0 h-full p-[1.5px] bg-gradient-to-b from-[#22d3ee] via-[#6d28d9] to-[#e879f9]"
            style={{ clipPath: CHAMFER_OUTER_CLIP }}
          >
            <div
              className="flex-1 flex flex-col sm:flex-row bg-[#050a1f] min-h-0 h-full overflow-hidden"
              style={{ clipPath: CHAMFER_INNER_CLIP }}
            >
              {/* Inner-Left Playlist Sidebar */}
              <div className="w-full sm:w-[215px] xl:w-[235px] shrink-0 border-b sm:border-b-0 sm:border-r border-cyan-400/20 p-3.5 sm:p-4 flex flex-col min-h-0 sm:h-full">
                <button
                  type="button"
                  onClick={() => setPlaylistSidebarOpen(!playlistSidebarOpen)}
                  className="w-full px-3 py-2 rounded-xl bg-[#07112b]/80 border border-cyan-400/20 flex items-center justify-between text-white font-bold text-[15px] cursor-pointer hover:border-cyan-400/45 transition-colors shrink-0"
                >
                  <span className="flex items-center gap-2.5">
                    <ListMusic size={17} className="text-slate-200" />
                    <span>Playlist</span>
                  </span>
                  <ChevronDown
                    size={16}
                    className={`text-slate-300 transition-transform duration-200 ${
                      playlistSidebarOpen ? 'rotate-0' : '-rotate-90'
                    }`}
                  />
                </button>

                {playlistSidebarOpen && (
                  <div className="mt-2.5 space-y-1.5 overflow-y-auto no-scrollbar max-h-44 sm:max-h-none sm:flex-1 min-h-0">
                    {playlists.map((p) => {
                      const isSelected = activePlaylist === p;
                      const isBuiltIn = (BUILTIN_PLAYLISTS as readonly string[]).includes(p);
                      return (
                        <div
                          key={p}
                          onClick={() => {
                            setActivePlaylist(p);
                            setCurrentTrackIndex(0);
                          }}
                          className={`group w-full px-3 py-2.5 rounded-xl border flex items-center justify-between gap-2 text-xs sm:text-[13px] font-medium transition-all cursor-pointer ${
                            isSelected
                              ? 'bg-gradient-to-r from-[#2c0d5a] via-[#411275] to-[#531587] border-fuchsia-400/80 text-white font-semibold shadow-[0_0_16px_rgba(192,38,211,0.35)]'
                              : 'bg-[#07112b]/65 hover:bg-[#0d1c45]/80 border-white/10 text-slate-200'
                          }`}
                        >
                          <span className="flex items-center gap-2.5 min-w-0">
                            <Folder
                              size={15}
                              className={isSelected ? 'text-white shrink-0' : 'text-slate-300 shrink-0'}
                            />
                            <span className="truncate">{getPlaylistDisplayLabel(p)}</span>
                          </span>

                          <span className="flex items-center gap-1 shrink-0">
                            {isSelected && <Check size={14} className="text-white" />}
                            {!isBuiltIn && (
                              <button
                                type="button"
                                onClick={(e) => handleDeletePlaylist(p, e)}
                                className="opacity-0 group-hover:opacity-100 text-slate-400 hover:text-red-400 transition-opacity cursor-pointer"
                                title="Delete playlist"
                              >
                                <Trash2 size={12} />
                              </button>
                            )}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Inner-Right Toolbar + Independent Scrollable Track List */}
              <div className="flex-1 min-w-0 p-3.5 sm:p-4 flex flex-col min-h-0 h-full overflow-hidden">
                {/* Top Toolbar: + Create Playlist & Search track... */}
                <div className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-3 pb-3.5 mb-2 border-b border-cyan-500/15 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setNewPlaylistName('');
                      setPlaylistMsg('');
                      setShowPlaylistModal(true);
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-gradient-to-r from-[#7c2ae8] via-[#a821f0] to-[#d418ef] hover:brightness-110 text-white text-xs sm:text-[13px] font-bold shadow-[0_0_22px_rgba(192,38,211,0.55)] border border-fuchsia-300/45 transition-all cursor-pointer whitespace-nowrap shrink-0 active:scale-95"
                  >
                    <Plus size={15} />
                    <span>Create Playlist</span>
                  </button>

                  <div className="relative flex-1 min-w-[160px] max-w-[300px]">
                    <Search
                      size={15}
                      className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-300 pointer-events-none"
                    />
                    <input
                      type="text"
                      placeholder="Search track..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="w-full pl-9 pr-4 py-2 rounded-full bg-[#03091d] border border-cyan-400/45 focus:border-cyan-300 text-xs sm:text-[13px] text-white placeholder-slate-400 outline-none shadow-[0_0_14px_rgba(34,211,238,0.12)] transition-colors"
                    />
                  </div>
                </div>

                {/* Scrollable Track Rows */}
                <div className="flex-1 min-h-0 overflow-y-auto pr-1 space-y-1.5">
                  {filteredMusicList.length === 0 ? (
                    <div className="h-full flex flex-col items-center justify-center text-center p-6 text-slate-400">
                      <Music size={30} className="mb-2 text-purple-400/70" />
                      <p className="text-sm font-semibold text-slate-200">
                        {activePlaylist !== 'All'
                          ? `No tracks in "${getPlaylistDisplayLabel(activePlaylist)}" yet`
                          : 'No tracks found'}
                      </p>
                      <p className="text-xs text-slate-400 mt-1 max-w-xs">
                        {activePlaylist === 'Favorite'
                          ? 'Click the heart icon under the vinyl player to add tracks here.'
                          : activePlaylist !== 'All'
                          ? 'Use Manage Playlist or the ... button on any track to add songs here.'
                          : 'Try another search query or add MP3 tracks from Drive.'}
                      </p>
                      <div className="flex flex-wrap items-center justify-center gap-2 mt-3">
                        {activePlaylist !== 'All' && activePlaylist !== 'Favorite' && (
                          <button
                            type="button"
                            onClick={() => {
                              setTargetPlaylistForManage(activePlaylist);
                              setPlaylistSearchQuery('');
                              setShowManagePlaylistModal(true);
                            }}
                            className="px-3.5 py-1.5 rounded-full bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold transition-colors cursor-pointer"
                          >
                            Add Songs to {activePlaylist}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={handleOpenLibraryConsole}
                          className="px-3.5 py-1.5 rounded-full bg-[#0a183b] hover:bg-[#102557] border border-cyan-400/40 text-cyan-200 text-xs font-bold transition-colors cursor-pointer"
                        >
                          Manage / Sync Drive
                        </button>
                      </div>
                    </div>
                  ) : (
                    filteredMusicList.map((track, idx) => {
                      const isActive = activeTrack?.id === track.id;
                      const isMenuOpen = activeTrackMenuId === track.id;
                      const isFav = Boolean(track.playlists?.includes('Favorite'));
                      const displayDuration =
                        isActive && durationFormatted !== '00:00'
                          ? durationFormatted
                          : track.duration && track.duration !== 'Play'
                          ? track.duration
                          : '03:45';

                      return (
                        <div
                          key={track.id}
                          onClick={() => {
                            setCurrentTrackIndex(idx);
                            setIsPlaying(true);
                          }}
                          className={`relative px-3.5 py-2.5 rounded-xl flex items-center justify-between gap-3 transition-all cursor-pointer ${
                            isActive
                              ? 'bg-gradient-to-r from-[#501585]/90 via-[#69139e]/85 to-[#440e6e]/85 border border-fuchsia-400/80 shadow-[0_0_20px_rgba(192,38,211,0.32)]'
                              : 'bg-transparent hover:bg-white/[0.04] border-b border-cyan-500/12'
                          }`}
                        >
                          {/* Left Badge + Title / Artist */}
                          <div className="flex items-center gap-3 min-w-0">
                            <div
                              className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                                isActive
                                  ? 'bg-white text-[#7e1ef5] shadow-sm'
                                  : 'bg-[#0b1533] border border-indigo-400/20 text-slate-300'
                              }`}
                            >
                              {isActive ? (
                                <div className="flex items-end gap-[3px] h-4">
                                  <span
                                    className={`w-[3px] rounded-full bg-[#7e1ef5] ${
                                      isPlaying ? 'animate-pulse h-2.5' : 'h-2.5'
                                    }`}
                                  />
                                  <span
                                    className={`w-[3px] rounded-full bg-[#7e1ef5] ${
                                      isPlaying ? 'animate-bounce h-4' : 'h-4'
                                    }`}
                                  />
                                  <span
                                    className={`w-[3px] rounded-full bg-[#7e1ef5] ${
                                      isPlaying ? 'animate-pulse h-3' : 'h-3'
                                    }`}
                                  />
                                </div>
                              ) : (
                                <Music size={16} />
                              )}
                            </div>

                            <div className="min-w-0 leading-tight">
                              <h4 className="text-[13px] sm:text-sm font-bold text-white truncate">
                                {track.title}
                              </h4>
                              <p className="text-[11px] sm:text-xs text-slate-300/80 truncate mt-0.5">
                                {track.artist}
                              </p>
                            </div>
                          </div>

                          {/* Right Duration + "..." Menu */}
                          <div className="flex items-center gap-3 shrink-0">
                            <span className="text-xs font-mono tabular-nums text-slate-200">
                              {displayDuration}
                            </span>

                            <div className="relative">
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setActiveTrackMenuId(isMenuOpen ? null : track.id);
                                }}
                                className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                                title="Track Options"
                              >
                                <MoreHorizontal size={17} />
                              </button>

                              {isMenuOpen && (
                                <div
                                  onClick={(e) => e.stopPropagation()}
                                  className={`absolute right-0 z-40 w-56 rounded-xl bg-[#0b1029] border border-fuchsia-400/50 shadow-[0_12px_32px_rgba(0,0,0,0.85)] p-1.5 text-xs text-slate-100 space-y-0.5 ${
                                    idx >= filteredMusicList.length - 2 && filteredMusicList.length > 2
                                      ? 'bottom-full mb-1.5'
                                      : 'top-full mt-1.5'
                                  }`}
                                >
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setCurrentTrackIndex(idx);
                                      setIsPlaying(true);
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
                                      handleToggleTrackInPlaylist(track.id, 'Favorite');
                                      setActiveTrackMenuId(null);
                                    }}
                                    className="w-full px-2.5 py-1.5 rounded-lg hover:bg-purple-600/35 flex items-center gap-2 text-left cursor-pointer"
                                  >
                                    <Heart
                                      size={13}
                                      className={
                                        isFav ? 'text-fuchsia-400 fill-fuchsia-400' : 'text-slate-300'
                                      }
                                    />
                                    <span>{isFav ? 'Remove Favorite' : 'Add to Favorite'}</span>
                                  </button>

                                  <div className="border-t border-white/10 my-1 pt-1 px-2 text-[10px] uppercase tracking-wider text-slate-400 font-bold">
                                    Playlists
                                  </div>
                                  <div className="max-h-28 overflow-y-auto space-y-0.5">
                                    {playlists
                                      .filter((p) => p !== 'All')
                                      .map((p) => {
                                        const checked = track.playlists?.includes(p) || false;
                                        return (
                                          <button
                                            key={p}
                                            type="button"
                                            onClick={() => handleToggleTrackInPlaylist(track.id, p)}
                                            className="w-full px-2.5 py-1 rounded-lg hover:bg-white/10 flex items-center justify-between text-left cursor-pointer"
                                          >
                                            <span className="truncate">{p}</span>
                                            {checked && <Check size={12} className="text-fuchsia-300" />}
                                          </button>
                                        );
                                      })}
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
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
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
