import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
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
  ArrowUp,
  ArrowDown,
  Upload,
} from './LucideIcons';
import { onAuthStateChanged, User } from 'firebase/auth';
import { initAuth, googleSignIn, getAccessToken, setAccessToken } from '../lib/googleAuth';
import {
  auth,
  loadMusicLibraryFromFirestore,
  syncMusicLibraryToFirestore,
  isFirebaseAdminUser,
  isPlaylistAuthUser,
  ensurePlaylistAuthUser,
  getLastPlaylistAuthError,
  hasStrictAdminAuthority,
  getAdminIdToken,
  PersistedPlaylistRecord,
  PlaylistTrackRecord,
  loadPublicPlaylistsFromFirestore,
  subscribeUserPlaylistsFromFirestore,
} from '../firebase';
import {
  SyncHealthState,
  MigrationReport,
  makePlaylistDocId,
  getTrackCanonicalKey,
  toPlaylistTrackRecord,
  deduplicateTracksPreserveOrder,
  createPlaylistRecord,
  renameOrEditPlaylistRecord,
  addTracksToPlaylistRecord,
  removeTrackFromPlaylistRecord,
  reorderTracksInPlaylistRecord,
  mergePlaylistRecords,
  loadCachedPlaylistsFromStorage,
  saveCachedPlaylistsToStorage,
  loadSyncOutbox,
  persistPlaylistToFirebaseWithRetry,
  deletePlaylistFromFirebaseWithRetry,
  flushPlaylistOutbox,
  restoreAndMigrateUserPlaylists,
} from '../lib/playlistSyncService';
import {
  detectExternalSourceAccess,
  parseExternalPlaylistContent,
  extractDriveFolderIdFromRef,
} from '../lib/playlistImportExport';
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
const REMOVED_PRESET_PLAYLISTS = new Set(['Anime OST', 'Music Collection', 'Favorite', 'Favorites']);

function normalizePlaylistsList(list: string[]): string[] {
  const cleaned = Array.isArray(list)
    ? list.filter((p) => p && typeof p === 'string' && !REMOVED_PRESET_PLAYLISTS.has(p) && p !== 'Recent')
    : [];
  return Array.from(new Set([...BUILTIN_PLAYLISTS, ...cleaned]));
}

function getPlaylistDisplayLabel(name: string): string {
  return name === 'All' ? 'All Playlist' : name;
}

function toSafeRemoteImageUrl(img: string | undefined): string {
  const val = String(img || '').trim();
  if (
    !val ||
    val.startsWith('data:') ||
    val.startsWith('blob:') ||
    val.includes('shadow_neon_electricity') ||
    val.startsWith('/src/assets/') ||
    !/^https?:\/\/|^\//i.test(val)
  ) {
    return '';
  }
  return val.slice(0, 512);
}

function trackToPlaylistRecordItem(t: Track, orderIndex = 0): PlaylistTrackRecord {
  return toPlaylistTrackRecord(
    {
      ...t,
      image: toSafeRemoteImageUrl(t.image),
    },
    orderIndex
  );
}

function playlistRecordItemToTrack(
  rec: PlaylistTrackRecord,
  playlistName?: string
): Track {
  const fileId = rec.fileId || extractDriveFileId(rec.link || rec.streamUrl || rec.id) || undefined;
  const isDrive = Boolean(fileId || rec.isDrive);
  const streamUrl = fileId
    ? `/api/drive/audio-stream?fileId=${fileId}`
    : rec.streamUrl || rec.link;
  const tags = playlistName && playlistName !== 'All' && playlistName !== 'Recent'
    ? [playlistName]
    : ['All'];
  return {
    id: rec.id || (fileId ? `gdrive-${fileId}` : `track-${Math.random().toString(36).slice(2, 8)}`),
    fileId,
    title: rec.title || 'Untitled Track',
    artist: rec.artist || 'Unknown Artist',
    duration: rec.duration || '03:45',
    quality: rec.quality || 'MP3 [320KBPS]',
    size: rec.size || (isDrive ? 'Drive Audio' : 'External Audio'),
    link: rec.link || (fileId ? `https://drive.google.com/file/d/${fileId}/view` : streamUrl || ''),
    streamUrl,
    image: rec.image && !rec.image.startsWith('data:') ? rec.image : shadowElectricity,
    isDrive,
    protocol: rec.protocol || (isDrive ? 'GDRIVE_STREAM' : 'EXTERNAL_AUDIO'),
    playlists: tags,
  };
}

function mergeTracksPreservingPlayability(
  baseTracks: Track[],
  records: PersistedPlaylistRecord[]
): Track[] {
  const map = new Map<string, Track>();

  const upsertTrack = (tr: Track, extraTag?: string) => {
    const key = getTrackCanonicalKey(tr);
    const prev = map.get(key);
    if (!prev) {
      const nextTags = Array.from(
        new Set([...(tr.playlists || []), ...(extraTag ? [extraTag] : [])])
      );
      map.set(key, {
        ...tr,
        image: tr.image || shadowElectricity,
        playlists: nextTags.length > 0 ? nextTags : ['All'],
      });
    } else {
      const nextTags = Array.from(
        new Set([...(prev.playlists || []), ...(tr.playlists || []), ...(extraTag ? [extraTag] : [])])
      );
      map.set(key, {
        ...prev,
        title: prev.title !== 'Untitled Track' ? prev.title : tr.title,
        artist: prev.artist !== 'Unknown Artist' ? prev.artist : tr.artist,
        link: prev.link || tr.link,
        streamUrl: prev.streamUrl || tr.streamUrl,
        fileId: prev.fileId || tr.fileId,
        isDrive: Boolean(prev.isDrive || tr.isDrive),
        image: prev.image || tr.image || shadowElectricity,
        playlists: nextTags,
      });
    }
  };

  for (const t of baseTracks) {
    upsertTrack(t);
  }

  for (const pl of records) {
    const tagName =
      pl.id === 'sys_favorite'
        ? 'Favorite'
        : pl.id === 'sys_recent' || pl.id === 'sys_all'
          ? undefined
          : pl.name;
    for (const rec of pl.tracks || []) {
      upsertTrack(playlistRecordItemToTrack(rec, tagName), tagName);
    }
  }

  const all = Array.from(map.values());
  const nonDefaults = all.filter((t) => !t.id.startsWith('default-track-'));
  return nonDefaults.length > 0 ? nonDefaults : all;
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
  const [playlistRecords, setPlaylistRecords] = useState<PersistedPlaylistRecord[]>(() =>
    loadCachedPlaylistsFromStorage()
  );
  const playlistRecordsRef = useRef<PersistedPlaylistRecord[]>(playlistRecords);
  useEffect(() => {
    playlistRecordsRef.current = playlistRecords;
  }, [playlistRecords]);

  const [musicList, setMusicList] = useState<Track[]>(() => {
    let base: Track[] = DEFAULT_MUSIC_TRACKS;
    try {
      const stored = localStorage.getItem('shadow_gdrive_tracks');
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed) && parsed.length > 0) base = parsed;
      }
    } catch (_) {}
    const cachedRecords = loadCachedPlaylistsFromStorage();
    return cachedRecords.length > 0
      ? mergeTracksPreservingPlayability(base, cachedRecords)
      : base;
  });
  const musicListRef = useRef<Track[]>(musicList);
  useEffect(() => {
    musicListRef.current = musicList;
  }, [musicList]);

  const [currentUser, setCurrentUser] = useState<User | null>(() => auth.currentUser);
  const currentUserRef = useRef<User | null>(currentUser);
  useEffect(() => {
    currentUserRef.current = currentUser;
  }, [currentUser]);

  const [syncHealth, setSyncHealth] = useState<SyncHealthState>(() =>
    typeof navigator !== 'undefined' && navigator.onLine === false
      ? 'offline_queued'
      : isPlaylistAuthUser(auth.currentUser) && loadSyncOutbox().length === 0
        ? 'synced'
        : 'syncing'
  );
  const [syncErrorDetail, setSyncErrorDetail] = useState<string | null>(null);
  const [outboxCount, setOutboxCount] = useState<number>(() => loadSyncOutbox().length);
  const [lastMigrationReport, setLastMigrationReport] = useState<MigrationReport | null>(null);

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
  const [failedArtUrls, setFailedArtUrls] = useState<Record<string, boolean>>({});
  const markArtFailed = useCallback((url?: string) => {
    if (!url) return;
    setFailedArtUrls((prev) => (prev[url] ? prev : { ...prev, [url]: true }));
  }, []);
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
  const recentTrackIdsRef = useRef<string[]>(recentTrackIds);
  useEffect(() => {
    recentTrackIdsRef.current = recentTrackIds;
  }, [recentTrackIds]);

  const audioRef = useRef<HTMLAudioElement | null>(null);

  // Admin & modals state
  const [showMp3PasswordModal, setShowMp3PasswordModal] = useState<boolean>(false);
  const [mp3PasswordInput, setMp3PasswordInput] = useState<string>('');
  const [mp3PasswordError, setMp3PasswordError] = useState<string>('');

  const [playlists, setPlaylists] = useState<string[]>(() => {
    const cachedCustom = loadCachedPlaylistsFromStorage()
      .filter((p) => !p.isSystem && p.id !== 'sys_all' && p.id !== 'sys_favorite' && p.id !== 'sys_recent')
      .map((p) => p.name);
    try {
      const saved = localStorage.getItem('shadow_music_playlists');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          return normalizePlaylistsList([...cachedCustom, ...parsed]);
        }
      }
    } catch (_) {}
    return normalizePlaylistsList(cachedCustom);
  });

  const [activePlaylist, setActivePlaylist] = useState<string>('All');
  const [showPlaylistModal, setShowPlaylistModal] = useState<boolean>(false);
  const [newPlaylistName, setNewPlaylistName] = useState<string>('');
  const [playlistMsg, setPlaylistMsg] = useState<string>('');

  const [editingPlaylistRecord, setEditingPlaylistRecord] = useState<PersistedPlaylistRecord | null>(null);
  const [editPlaylistName, setEditPlaylistName] = useState<string>('');
  const [editPlaylistDesc, setEditPlaylistDesc] = useState<string>('');
  const [editPlaylistArtwork, setEditPlaylistArtwork] = useState<string>('');
  const [editPlaylistMsg, setEditPlaylistMsg] = useState<string>('');

  const [showImportModal, setShowImportModal] = useState<boolean>(false);
  const [importInputText, setImportInputText] = useState<string>('');
  const [importPlaylistName, setImportPlaylistName] = useState<string>('');
  const [importStatus, setImportStatus] = useState<{ text: string; type: 'success' | 'error' } | null>(null);
  const [isImporting, setIsImporting] = useState<boolean>(false);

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

  const applyPlaylistRecordsUpdate = useCallback(
    (nextRecords: PersistedPlaylistRecord[], nextTracks?: Track[]) => {
      playlistRecordsRef.current = nextRecords;
      setPlaylistRecords(nextRecords);
      saveCachedPlaylistsToStorage(nextRecords);

      const customNames = nextRecords
        .filter((p) => !p.isSystem && p.id !== 'sys_all' && p.id !== 'sys_favorite' && p.id !== 'sys_recent')
        .map((p) => p.name);
      const normalizedNames = normalizePlaylistsList(customNames);
      setPlaylists(normalizedNames);

      const sourceTracks = nextTracks || musicListRef.current;
      const mergedTracks = mergeTracksPreservingPlayability(sourceTracks, nextRecords);
      musicListRef.current = mergedTracks;
      setMusicList(mergedTracks);

      try {
        localStorage.setItem('shadow_gdrive_tracks', JSON.stringify(mergedTracks));
        localStorage.setItem('shadow_music_playlists', JSON.stringify(normalizedNames));
      } catch (_) {}
    },
    []
  );

  const syncPlaylistRecordImmediately = useCallback(
    async (record: PersistedPlaylistRecord) => {
      const currentEligible = isPlaylistAuthUser(currentUserRef.current)
        ? currentUserRef.current
        : isPlaylistAuthUser(auth.currentUser)
          ? auth.currentUser
          : null;
      const uid = currentEligible?.uid || '';
      const prepared: PersistedPlaylistRecord = {
        ...record,
        ownerUid: uid || record.ownerUid || 'local_pending',
        trackCount: record.tracks.length,
      };

      const prev = playlistRecordsRef.current;
      const idx = prev.findIndex((p) => p.id === prepared.id);
      const nextRecords =
        idx >= 0
          ? prev.map((p, i) => (i === idx ? prepared : p))
          : [...prev, prepared];

      playlistRecordsRef.current = nextRecords;
      setPlaylistRecords(nextRecords);
      saveCachedPlaylistsToStorage(nextRecords);

      if (typeof navigator !== 'undefined' && navigator.onLine === false) {
        setSyncHealth('offline_queued');
      } else {
        setSyncHealth('syncing');
      }

      const res = await persistPlaylistToFirebaseWithRetry(uid || 'local_pending', prepared);
      const activeUid = auth.currentUser?.uid || uid;
      const remaining = loadSyncOutbox().filter(
        (o) => !activeUid || o.uid === activeUid || o.uid === 'local_pending' || o.uid === 'guest'
      ).length;
      setOutboxCount(remaining);

      if (res.synced) {
        setSyncHealth('synced');
        setSyncErrorDetail(null);
      } else if (res.offline || (typeof navigator !== 'undefined' && navigator.onLine === false)) {
        setSyncHealth('offline_queued');
        setSyncErrorDetail(null);
      } else {
        setSyncHealth('error');
        setSyncErrorDetail(res.error || 'Save failed. Changes remain queued locally.');
      }
    },
    []
  );

  useEffect(() => {
    let unsubFirestorePlaylists: (() => void) | null = null;
    let isDisposed = false;

    const unsubscribe = initAuth(
      (user, token) => {
        setDriveToken(token);
        setFirebaseAdmin(isFirebaseAdminUser(user));
        setCurrentUser(user);
      },
      () => setDriveToken(null)
    );

    const runRestoreForUser = async (user: User) => {
      if (isDisposed) return;
      setSyncHealth(typeof navigator !== 'undefined' && navigator.onLine === false ? 'offline_queued' : 'syncing');
      try {
        const { playlists: restored, migration } = await restoreAndMigrateUserPlaylists(user.uid);
        if (isDisposed) return;
        setLastMigrationReport(migration);
        const mergedAll = mergeTracksPreservingPlayability(musicListRef.current, restored);
        applyPlaylistRecordsUpdate(restored, mergedAll);
        const remaining = loadSyncOutbox().filter(
          (o) => o.uid === user.uid || o.uid === 'local_pending' || o.uid === 'guest'
        ).length;
        setOutboxCount(remaining);

        if (typeof navigator !== 'undefined' && navigator.onLine === false) {
          setSyncHealth('offline_queued');
          setSyncErrorDetail(null);
        } else if (remaining > 0 || migration.errors.length > 0) {
          setSyncHealth('error');
          setSyncErrorDetail(migration.errors[0] || 'Some playlist updates are pending retry.');
        } else {
          setSyncHealth('synced');
          setSyncErrorDetail(null);
        }

        if (migration.migratedCount > 0) {
          setSyncStatus({
            text: `Automatically restored & saved ${migration.migratedCount} playlist(s).`,
            type: 'success',
          });
          setTimeout(() => setSyncStatus(null), 4000);
        }
      } catch (err: any) {
        console.warn('Playlist restore & migration notice:', err);
        if (!isDisposed) {
          setSyncHealth(typeof navigator !== 'undefined' && navigator.onLine === false ? 'offline_queued' : 'error');
          setSyncErrorDetail(err?.message || 'Failed to restore playlists from Firebase.');
        }
      }
    };

    const unsubAuth = onAuthStateChanged(auth, async (user) => {
      if (isDisposed) return;
      setCurrentUser(user);
      setFirebaseAdmin(isFirebaseAdminUser(user));

      if (unsubFirestorePlaylists) {
        unsubFirestorePlaylists();
        unsubFirestorePlaylists = null;
      }

      if (isPlaylistAuthUser(user) && user) {
        await runRestoreForUser(user);
        if (isDisposed) return;

        unsubFirestorePlaylists = subscribeUserPlaylistsFromFirestore(
          user.uid,
          (remoteRecords) => {
            const pendingOps = loadSyncOutbox().filter(
              (o) => o.uid === user.uid || o.uid === 'local_pending' || o.uid === 'guest'
            );
            const deletedIds = new Set(
              pendingOps.filter((o) => o.op === 'delete').map((o) => o.playlistId)
            );
            const pendingUpserts = new Map(
              pendingOps
                .filter((o) => o.op === 'upsert' && o.playlist)
                .map((o) => [o.playlistId, o.playlist!])
            );

            const mergedMap = new Map<string, PersistedPlaylistRecord>();
            for (const r of remoteRecords) {
              if (deletedIds.has(r.id)) continue;
              const localPending = pendingUpserts.get(r.id);
              mergedMap.set(r.id, localPending ? mergePlaylistRecords(localPending, r) : r);
            }
            for (const [id, up] of pendingUpserts.entries()) {
              if (!mergedMap.has(id)) {
                mergedMap.set(id, up);
              }
            }

            const sysRecent = mergedMap.get('sys_recent');
            if (sysRecent && sysRecent.tracks.length > 0) {
              const ids = sysRecent.tracks.map((t) => t.id);
              setRecentTrackIds(ids);
              try {
                localStorage.setItem('shadow_music_recent', JSON.stringify(ids.slice(0, 30)));
              } catch (_) {}
            }

            const finalList = Array.from(mergedMap.values());
            applyPlaylistRecordsUpdate(finalList);
            setOutboxCount(pendingOps.length);
            if (typeof navigator !== 'undefined' && navigator.onLine === false) {
              setSyncHealth('offline_queued');
            } else {
              setSyncHealth(pendingOps.length > 0 ? 'offline_queued' : 'synced');
              setSyncErrorDetail(null);
            }
          },
          (err: any) => {
            console.warn('Firestore playlist subscription warning:', err);
            setSyncHealth(typeof navigator !== 'undefined' && navigator.onLine === false ? 'offline_queued' : 'error');
            setSyncErrorDetail(err?.message || 'Realtime sync interrupted.');
          }
        );
      } else {
        // Zero-interaction background Anonymous Auth
        const anonUser = await ensurePlaylistAuthUser();
        if (!anonUser && !isDisposed) {
          if (typeof navigator !== 'undefined' && navigator.onLine === false) {
            setSyncHealth('offline_queued');
            setSyncErrorDetail(null);
          } else {
            setSyncHealth('error');
            setSyncErrorDetail(getLastPlaylistAuthError() || 'Automatic Firebase authentication failed.');
          }
        }
      }
    });

    const handleOnline = async () => {
      setSyncHealth('syncing');
      const ensured = isPlaylistAuthUser(currentUserRef.current)
        ? currentUserRef.current
        : await ensurePlaylistAuthUser();
      if (!ensured?.uid) {
        setSyncHealth('error');
        setSyncErrorDetail(getLastPlaylistAuthError() || 'Background sign-in retry needed.');
        return;
      }
      const res = await flushPlaylistOutbox(ensured.uid).catch(() => ({ flushed: 0, remaining: 1 }));
      setOutboxCount(res.remaining);
      if (res.remaining > 0) {
        setSyncHealth('error');
        setSyncErrorDetail('Some pending changes could not be saved yet.');
      } else {
        setSyncHealth('synced');
        setSyncErrorDetail(null);
      }
      if (res.flushed > 0) {
        setSyncStatus({
          text: `Back online: automatically saved ${res.flushed} pending change(s).`,
          type: 'success',
        });
        setTimeout(() => setSyncStatus(null), 4000);
      }
    };

    const handleOffline = () => {
      setSyncHealth('offline_queued');
      setSyncErrorDetail(null);
    };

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

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    window.addEventListener('shadow_picker_music_added', handlePickerTracksUpdate);
    window.addEventListener('click', closeMenusOnOutsideClick);
    return () => {
      isDisposed = true;
      unsubscribe();
      unsubAuth();
      if (unsubFirestorePlaylists) unsubFirestorePlaylists();
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('shadow_picker_music_added', handlePickerTracksUpdate);
      window.removeEventListener('click', closeMenusOnOutsideClick);
    };
  }, [applyPlaylistRecordsUpdate]);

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

  const getOrCreatePlaylistRecordByName = (name: string): PersistedPlaylistRecord => {
    const isFav = name === 'Favorite' || name === 'Favorites';
    const isRecent = name === 'Recent';
    const targetId = isFav ? 'sys_favorite' : isRecent ? 'sys_recent' : makePlaylistDocId(name);
    const existing = playlistRecordsRef.current.find(
      (p) => p.id === targetId || p.name.toLowerCase() === name.trim().toLowerCase()
    );
    if (existing) return existing;

    const uid = isPlaylistAuthUser(currentUserRef.current)
      ? currentUserRef.current!.uid
      : 'local_pending';
    const matchingTracks = isFav
      ? musicList.filter((t) => t.playlists?.includes('Favorite'))
      : musicList.filter((t) => t.playlists?.includes(name));

    return createPlaylistRecord({
      id: targetId,
      ownerUid: uid,
      name: isFav ? 'Favorite' : isRecent ? 'Recent' : name.trim(),
      description: isFav
        ? 'Favorited tracks synced across sessions'
        : isRecent
          ? 'Recently played tracks'
          : '',
      source: isFav ? 'system_favorite' : isRecent ? 'system_recent' : 'app',
      isSystem: isFav || isRecent,
      tracks: matchingTracks.map((t, idx) => trackToPlaylistRecordItem(t, idx)),
    });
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

  const handleCreatePlaylistSubmit = async (e?: React.FormEvent) => {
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
      ) ||
      trimmed.toLowerCase() === 'favorite' ||
      trimmed.toLowerCase() === 'favorites' ||
      trimmed.toLowerCase() === 'recent'
    ) {
      setPlaylistMsg('Playlist with this name already exists.');
      return;
    }

    const uid = isPlaylistAuthUser(currentUserRef.current)
      ? currentUserRef.current!.uid
      : 'local_pending';
    const createdRecord = createPlaylistRecord({
      ownerUid: uid,
      name: trimmed,
      description: '',
      artworkUrl: '',
      source: 'app',
      tracks: [],
    });

    const updatedPlaylists = normalizePlaylistsList([...playlists, createdRecord.name]);
    savePlaylistsToStorage(updatedPlaylists);
    await syncPlaylistRecordImmediately(createdRecord);

    setActivePlaylist(createdRecord.name);
    setNewPlaylistName('');
    setShowPlaylistModal(false);

    setTargetPlaylistForManage(createdRecord.name);
    setPlaylistSearchQuery('');
    setShowManagePlaylistModal(true);
  };

  const handleOpenEditPlaylist = (playlistName: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    const record = getOrCreatePlaylistRecordByName(playlistName);
    setEditingPlaylistRecord(record);
    setEditPlaylistName(record.name);
    setEditPlaylistDesc(record.description || '');
    setEditPlaylistArtwork(record.artworkUrl || '');
    setEditPlaylistMsg('');
    setPlaylistDropdownOpen(false);
  };

  const handleSaveEditPlaylist = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!editingPlaylistRecord) return;
    const trimmed = editPlaylistName.trim();
    if (!trimmed) {
      setEditPlaylistMsg('Playlist name cannot be empty.');
      return;
    }
    if (
      trimmed.toLowerCase() !== editingPlaylistRecord.name.toLowerCase() &&
      playlists.some((p) => p.toLowerCase() === trimmed.toLowerCase())
    ) {
      setEditPlaylistMsg('Another playlist with this name already exists.');
      return;
    }

    const oldName = editingPlaylistRecord.name;
    const updatedRecord = renameOrEditPlaylistRecord(editingPlaylistRecord, {
      name: trimmed,
      description: editPlaylistDesc.trim(),
      artworkUrl: editPlaylistArtwork.trim(),
    });

    let nextTracks = musicList;
    if (oldName !== trimmed) {
      nextTracks = musicList.map((t) => {
        if (!t.playlists?.includes(oldName)) return t;
        return {
          ...t,
          playlists: t.playlists.map((p) => (p === oldName ? trimmed : p)),
        };
      });
      setMusicList(nextTracks);
    }

    const updatedNames = normalizePlaylistsList(
      playlists.map((p) => (p === oldName ? trimmed : p))
    );
    setPlaylists(updatedNames);
    persistLocalTracksAndPlaylists(nextTracks, updatedNames);
    if (isAdmin) {
      saveLibraryToServer(nextTracks, updatedNames);
    }

    if (activePlaylist === oldName) {
      setActivePlaylist(trimmed);
    }
    if (targetPlaylistForManage === oldName) {
      setTargetPlaylistForManage(trimmed);
    }

    await syncPlaylistRecordImmediately(updatedRecord);
    setEditingPlaylistRecord(null);
  };

  const handleDeletePlaylist = async (playlistToDelete: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    if ((BUILTIN_PLAYLISTS as readonly string[]).includes(playlistToDelete)) return;

    const recordToDelete = playlistRecordsRef.current.find(
      (p) => p.name.toLowerCase() === playlistToDelete.trim().toLowerCase()
    );
    const deleteId = recordToDelete?.id || makePlaylistDocId(playlistToDelete);

    const updatedPlaylists = playlists.filter((p) => p !== playlistToDelete);
    const nextRecords = playlistRecordsRef.current.filter((p) => p.id !== deleteId);
    playlistRecordsRef.current = nextRecords;
    setPlaylistRecords(nextRecords);
    saveCachedPlaylistsToStorage(nextRecords);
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

    const uid = isPlaylistAuthUser(currentUserRef.current)
      ? currentUserRef.current!.uid
      : 'local_pending';
    setSyncHealth(typeof navigator !== 'undefined' && navigator.onLine === false ? 'offline_queued' : 'syncing');
    const res = await deletePlaylistFromFirebaseWithRetry(uid, deleteId);
    const activeUid = auth.currentUser?.uid || uid;
    setOutboxCount(
      loadSyncOutbox().filter(
        (o) => !activeUid || o.uid === activeUid || o.uid === 'local_pending' || o.uid === 'guest'
      ).length
    );
    if (res.synced) {
      setSyncHealth('synced');
      setSyncErrorDetail(null);
    } else if (res.offline || (typeof navigator !== 'undefined' && navigator.onLine === false)) {
      setSyncHealth('offline_queued');
      setSyncErrorDetail(null);
    } else {
      setSyncHealth('error');
      setSyncErrorDetail(res.error || 'Delete retry queued.');
    }
  };

  const handleToggleTrackInPlaylist = async (trackId: string, playlistName: string) => {
    const trackObj = musicList.find((t) => t.id === trackId);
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

    const record = getOrCreatePlaylistRecordByName(playlistName);
    const key = trackObj ? getTrackCanonicalKey(trackObj) : trackId;
    const isAlreadyInRecord = record.tracks.some(
      (rt) => rt.id === trackId || getTrackCanonicalKey(rt) === key
    );

    const updatedRecord = isAlreadyInRecord
      ? removeTrackFromPlaylistRecord(record, key)
      : trackObj
        ? addTracksToPlaylistRecord(record, [trackToPlaylistRecordItem(trackObj, record.tracks.length)])
        : record;

    await syncPlaylistRecordImmediately(updatedRecord);
  };

  const handleMoveTrackInPlaylist = async (
    playlistName: string,
    fromIndex: number,
    toIndex: number
  ) => {
    const record = getOrCreatePlaylistRecordByName(playlistName);
    if (
      fromIndex < 0 ||
      toIndex < 0 ||
      fromIndex >= record.tracks.length ||
      toIndex >= record.tracks.length ||
      fromIndex === toIndex
    ) {
      return;
    }
    const reordered = reorderTracksInPlaylistRecord(record, fromIndex, toIndex);
    await syncPlaylistRecordImmediately(reordered);
  };

  const handleSelectAllTracksForPlaylist = async (playlistName: string, selectAll: boolean) => {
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

    const baseRecord = getOrCreatePlaylistRecordByName(playlistName);
    const nextTracks = selectAll
      ? deduplicateTracksPreserveOrder(
          updatedTracks.map((t, idx) => trackToPlaylistRecordItem(t, idx))
        )
      : [];
    const nowIso = new Date().toISOString();
    const updatedRecord: PersistedPlaylistRecord = {
      ...baseRecord,
      tracks: nextTracks,
      trackCount: nextTracks.length,
      version: (baseRecord.version || 1) + 1,
      clientUpdatedAt: nowIso,
      updatedAt: nowIso,
    };
    await syncPlaylistRecordImmediately(updatedRecord);
  };

  const handleRetryPlaylistSync = async () => {
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      setSyncHealth('offline_queued');
      setSyncErrorDetail(null);
      return;
    }

    setSyncHealth('syncing');
    setSyncErrorDetail(null);
    try {
      const user = isPlaylistAuthUser(currentUserRef.current)
        ? currentUserRef.current
        : await ensurePlaylistAuthUser();
      if (!user?.uid) {
        setSyncHealth('error');
        setSyncErrorDetail(getLastPlaylistAuthError() || 'Automatic Firebase authentication failed.');
        return;
      }

      const { playlists: restored, migration } = await restoreAndMigrateUserPlaylists(user.uid);
      setLastMigrationReport(migration);
      const mergedAll = mergeTracksPreservingPlayability(musicListRef.current, restored);
      applyPlaylistRecordsUpdate(restored, mergedAll);

      const remaining = loadSyncOutbox().filter(
        (o) => o.uid === user.uid || o.uid === 'local_pending' || o.uid === 'guest'
      ).length;
      setOutboxCount(remaining);
      if (remaining > 0 || migration.errors.length > 0) {
        setSyncHealth('error');
        setSyncErrorDetail(migration.errors[0] || 'Retry incomplete; changes kept safely queued.');
      } else {
        setSyncHealth('synced');
        setSyncErrorDetail(null);
      }
    } catch (err: any) {
      setSyncHealth(typeof navigator !== 'undefined' && navigator.onLine === false ? 'offline_queued' : 'error');
      setSyncErrorDetail(err?.message || 'Save retry failed; changes remain queued locally.');
    }
  };

  const handleImportExternalPlaylistSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const raw = importInputText.trim();
    if (!raw) {
      setImportStatus({
        text: 'Paste an M3U/PLS/XSPF/JSON/CSV playlist, MP3/Firebase Storage URLs, or Google Drive link, or upload a playlist file.',
        type: 'error',
      });
      return;
    }

    setIsImporting(true);
    setImportStatus(null);

    try {
      const access = detectExternalSourceAccess(raw);
      if (!access.supported) {
        setImportStatus({
          text: access.reason || 'This external playlist API is not accessible directly.',
          type: 'error',
        });
        setIsImporting(false);
        return;
      }

      const uid = isPlaylistAuthUser(currentUserRef.current)
        ? currentUserRef.current!.uid
        : 'local_pending';
      let targetName = importPlaylistName.trim();
      let description = 'Imported playlist';
      let artworkUrl = '';
      let source = 'imported';
      let externalSourceId: string | undefined;
      let parsedTracks: PlaylistTrackRecord[] = [];
      let warnings: string[] = [];

      if (access.kind === 'gdrive_folder') {
        const folderId = extractDriveFolderIdFromRef(raw);
        if (!folderId) throw new Error('Invalid Google Drive folder URL.');
        const token = getAccessToken();
        const scanRes = await fetch(`/api/drive/scan-folder?folderId=${folderId}`, {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        });
        if (!scanRes.ok) {
          throw new Error('Failed to scan Google Drive folder. Ensure sharing is enabled or sign in with Google.');
        }
        const scanData = await scanRes.json();
        const files = Array.isArray(scanData.files) ? scanData.files : [];
        if (files.length === 0) {
          throw new Error('No audio files found in that Google Drive folder.');
        }
        targetName = targetName || scanData.folderName || `Drive Folder (${folderId.slice(0, 6)})`;
        description = 'Imported from Google Drive folder';
        source = 'google_drive_folder';
        externalSourceId = folderId;
        parsedTracks = files.map((file: { fileId: string; name: string }, idx: number) => {
          const parsedMeta = parseAudioTitleAndArtist(file.name);
          return toPlaylistTrackRecord(
            {
              id: `gdrive-${file.fileId}`,
              fileId: file.fileId,
              title: parsedMeta.title,
              artist: parsedMeta.artist,
              link: `https://drive.google.com/file/d/${file.fileId}/view`,
              streamUrl: `/api/drive/audio-stream?fileId=${file.fileId}`,
              isDrive: true,
              protocol: 'GDRIVE_STREAM',
            },
            idx
          );
        });
      } else {
        const parsed = parseExternalPlaylistContent(raw, targetName || 'Imported Playlist');
        if (parsed.tracks.length === 0) {
          const warnMsg = parsed.warnings[0] || 'No playable HTTP/HTTPS, Firebase Storage, or Google Drive audio links were found.';
          setImportStatus({ text: warnMsg, type: 'error' });
          setIsImporting(false);
          return;
        }
        targetName = targetName || parsed.name;
        description = parsed.description;
        artworkUrl = parsed.artworkUrl;
        source = parsed.source;
        externalSourceId = parsed.externalSourceId;
        warnings = parsed.warnings;
        parsedTracks = parsed.tracks.map((tr, idx) => toPlaylistTrackRecord(tr, idx));
      }

      const existingRecord = playlistRecordsRef.current.find(
        (p) =>
          (externalSourceId && p.externalSourceId === externalSourceId) ||
          p.name.toLowerCase() === targetName.toLowerCase()
      );

      const finalRecord = existingRecord
        ? addTracksToPlaylistRecord(
            renameOrEditPlaylistRecord(existingRecord, {
              description: existingRecord.description || description,
              artworkUrl: existingRecord.artworkUrl || artworkUrl,
            }),
            parsedTracks
          )
        : createPlaylistRecord({
            ownerUid: uid,
            name: targetName,
            description,
            artworkUrl,
            source,
            externalSourceId,
            tracks: parsedTracks,
          });

      const importedTracks = parsedTracks.map((pt) =>
        playlistRecordItemToTrack(pt, finalRecord.name)
      );
      const nextMasterTracks = mergeTracksPreservingPlayability(
        [...musicList, ...importedTracks],
        [finalRecord]
      );
      const nextPlaylistNames = normalizePlaylistsList([...playlists, finalRecord.name]);

      setMusicList(nextMasterTracks);
      setPlaylists(nextPlaylistNames);
      persistLocalTracksAndPlaylists(nextMasterTracks, nextPlaylistNames);
      if (isAdmin) {
        saveLibraryToServer(nextMasterTracks, nextPlaylistNames);
      }

      await syncPlaylistRecordImmediately(finalRecord);
      setActivePlaylist(finalRecord.name);
      setCurrentTrackIndex(0);
      setHasUserInteracted(true);
      setImportInputText('');
      setImportPlaylistName('');

      const warningSuffix = warnings.length > 0 ? ` (${warnings.length} local/non-URL line(s) skipped)` : '';
      setImportStatus({
        text: `Imported ${parsedTracks.length} track(s) into "${finalRecord.name}"${warningSuffix}.`,
        type: 'success',
      });
      setTimeout(() => {
        setShowImportModal(false);
        setImportStatus(null);
      }, 1400);
    } catch (err: any) {
      setImportStatus({
        text: err?.message || 'Failed to parse external playlist.',
        type: 'error',
      });
    } finally {
      setIsImporting(false);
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

        // Also persist Google Drive folder playlists as permanent PersistedPlaylistRecords
        const uid = isPlaylistAuthUser(currentUserRef.current)
          ? currentUserRef.current!.uid
          : 'local_pending';
        for (const plName of mergedPlaylists) {
          if (plName === 'All' || plName === 'Favorite' || plName === 'Recent') continue;
          const folderTracks = combined
            .filter((t) => t.playlists?.includes(plName))
            .map((t, idx) => trackToPlaylistRecordItem(t, idx));
          const existing = playlistRecordsRef.current.find(
            (r) => r.name.toLowerCase() === plName.toLowerCase()
          );
          const rec = existing
            ? addTracksToPlaylistRecord(existing, folderTracks)
            : createPlaylistRecord({
                ownerUid: uid,
                name: plName,
                description: 'Synced from Google Drive Music folder',
                source: 'google_drive_folder',
                externalSourceId: `gdrive_folder_${plName.toLowerCase()}`,
                tracks: folderTracks,
              });
          await syncPlaylistRecordImmediately(rec);
        }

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
    const publicRecords = await loadPublicPlaylistsFromFirestore().catch(() => []);
    if (publicRecords.length > 0 && playlistRecordsRef.current.length === 0) {
      applyPlaylistRecordsUpdate(publicRecords);
    }

    try {
      const firestoreLib = await loadMusicLibraryFromFirestore().catch(() => null);
      if (firestoreLib && Array.isArray(firestoreLib.tracks) && firestoreLib.tracks.length > 0) {
        const merged = mergeTracksPreservingPlayability(
          firestoreLib.tracks,
          playlistRecordsRef.current
        );
        if (Array.isArray(firestoreLib.playlists) && firestoreLib.playlists.length > 0) {
          const normalized = normalizePlaylistsList([
            ...firestoreLib.playlists,
            ...playlists,
          ]);
          setPlaylists(normalized);
          persistLocalTracksAndPlaylists(merged, normalized);
        } else {
          persistLocalTracksAndPlaylists(merged);
        }
        setMusicList(merged);
        return;
      }
    } catch (_) {}

    try {
      const res = await fetch('/api/music/library');
      const contentType = res.headers.get('content-type') || '';
      if (res.ok && contentType.includes('application/json')) {
        const data = await res.json();
        if (data && Array.isArray(data.playlists) && data.playlists.length > 0) {
          const normalized = normalizePlaylistsList([...data.playlists, ...playlists]);
          setPlaylists(normalized);
          try {
            localStorage.setItem('shadow_music_playlists', JSON.stringify(normalized));
          } catch (_) {}
        }
        if (data && Array.isArray(data.tracks) && data.tracks.length > 0) {
          const loadedTracks = mergeTracksPreservingPlayability(
            data.tracks,
            playlistRecordsRef.current
          );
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
          const merged = mergeTracksPreservingPlayability(parsed, playlistRecordsRef.current);
          setMusicList(merged);
          autoFixUnresolvedTracks(merged);
          if (merged.every((t: Track) => t.id.startsWith('default-track-')) && isAdmin && getAccessToken()) {
            handleSyncGoogleDriveMusic(true);
          }
          return;
        }
      }
    } catch (_) {}

    const initialMerged = mergeTracksPreservingPlayability(
      DEFAULT_MUSIC_TRACKS,
      playlistRecordsRef.current
    );
    setMusicList(initialMerged);
    persistLocalTracksAndPlaylists(initialMerged);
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

  const activePlaylistRecord = useMemo(() => {
    if (activePlaylist === 'All') return undefined;
    if (activePlaylist === 'Favorite') {
      return playlistRecords.find((p) => p.id === 'sys_favorite' || p.name === 'Favorite');
    }
    if (activePlaylist === 'Recent') {
      return playlistRecords.find((p) => p.id === 'sys_recent' || p.name === 'Recent');
    }
    return playlistRecords.find(
      (p) => p.name.toLowerCase() === activePlaylist.trim().toLowerCase()
    );
  }, [playlistRecords, activePlaylist]);

  const filteredMusicList = useMemo(() => {
    let list: Track[] = musicList;
    const byKey = new Map<string, Track>();
    for (const t of musicList) {
      byKey.set(getTrackCanonicalKey(t), t);
      byKey.set(t.id, t);
    }

    if (activePlaylist === 'Recent') {
      const ids =
        recentTrackIds.length > 0
          ? recentTrackIds
          : activePlaylistRecord?.tracks.map((t) => t.id) || [];
      list = ids
        .map((id) => byKey.get(id) || (activePlaylistRecord?.tracks.find((rt) => rt.id === id) ? playlistRecordItemToTrack(activePlaylistRecord.tracks.find((rt) => rt.id === id)!, 'Recent') : undefined))
        .filter((t): t is Track => Boolean(t));
    } else if (activePlaylistRecord && Array.isArray(activePlaylistRecord.tracks)) {
      // Preserve exact original / rearranged song order from PersistedPlaylistRecord
      const ordered = [...activePlaylistRecord.tracks]
        .sort((a, b) => (a.orderIndex ?? 0) - (b.orderIndex ?? 0))
        .map((rec) => {
          const matched = byKey.get(getTrackCanonicalKey(rec)) || byKey.get(rec.id);
          return matched || playlistRecordItemToTrack(rec, activePlaylistRecord.name);
        });
      // Append any locally tagged tracks not yet present in record.tracks
      const seenKeys = new Set(ordered.map((t) => getTrackCanonicalKey(t)));
      const extra = musicList.filter(
        (t) =>
          t.playlists?.includes(activePlaylist) &&
          !seenKeys.has(getTrackCanonicalKey(t))
      );
      list = [...ordered, ...extra];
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
  }, [musicList, activePlaylist, activePlaylistRecord, searchQuery, recentTrackIds]);

  const activeTrack = useMemo(() => {
    return filteredMusicList[currentTrackIndex] || filteredMusicList[0] || musicList[0];
  }, [filteredMusicList, musicList, currentTrackIndex]);

  const isActiveTrackFavorited = useMemo(() => {
    if (!activeTrack) return false;
    const favRecord = playlistRecords.find((p) => p.id === 'sys_favorite' || p.name === 'Favorite');
    const inRecord = favRecord?.tracks?.some(
      (rt) => rt.id === activeTrack.id || getTrackCanonicalKey(rt) === getTrackCanonicalKey(activeTrack)
    );
    return Boolean(inRecord || activeTrack.playlists?.includes('Favorite'));
  }, [activeTrack, playlistRecords]);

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
    const prev = recentTrackIdsRef.current;
    if (prev[0] === trackId) return;
    const next = [trackId, ...prev.filter((id) => id !== trackId)].slice(0, 30);
    recentTrackIdsRef.current = next;
    setRecentTrackIds(next);
    try {
      localStorage.setItem('shadow_music_recent', JSON.stringify(next));
    } catch (_) {}

    const byId = new Map(musicListRef.current.map((t) => [t.id, t]));
    const recentRecords = next
      .map((id) => byId.get(id))
      .filter((t): t is Track => Boolean(t))
      .map((t, idx) => trackToPlaylistRecordItem(t, idx));
    if (recentRecords.length > 0) {
      const baseRec = getOrCreatePlaylistRecordByName('Recent');
      const nowIso = new Date().toISOString();
      syncPlaylistRecordImmediately({
        ...baseRec,
        tracks: recentRecords,
        trackCount: recentRecords.length,
        version: (baseRec.version || 1) + 1,
        clientUpdatedAt: nowIso,
        updatedAt: nowIso,
      });
    }
  };

  useEffect(() => {
    if (isPlaying && activeTrack?.id) {
      recordRecentTrack(activeTrack.id);
    }
  }, [isPlaying, activeTrack?.id]);

  const hasCustomOrRestoredTracks =
    musicList.length !== DEFAULT_MUSIC_TRACKS.length ||
    musicList.some((t) => !t.id.startsWith('default-track-'));

  const visibleTracks = filteredMusicList.slice(0, 5);
  const showDynamicQueueRows =
    hasUserInteracted ||
    hasCustomOrRestoredTracks ||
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

    const editedKey = getTrackCanonicalKey(editingTrack);
    for (const rec of playlistRecordsRef.current) {
      if (rec.tracks.some((rt) => rt.id === editingTrack.id || getTrackCanonicalKey(rt) === editedKey)) {
        const nextTracks = rec.tracks.map((rt) =>
          rt.id === editingTrack.id || getTrackCanonicalKey(rt) === editedKey
            ? { ...rt, title: cleanTitle, artist: cleanArtist }
            : rt
        );
        await syncPlaylistRecordImmediately({
          ...rec,
          tracks: nextTracks,
          version: (rec.version || 1) + 1,
          clientUpdatedAt: new Date().toISOString(),
        });
      }
    }
    setEditingTrack(null);
  };

  const handleDeleteTrack = async (trackId: string) => {
    if (!isAdmin) return;
    const target = musicList.find((t) => t.id === trackId);
    const updated = musicList.filter((t) => t.id !== trackId);
    setMusicList(updated);
    await saveLibraryToServer(updated, playlists, true);

    const targetKey = target ? getTrackCanonicalKey(target) : trackId;
    for (const rec of playlistRecordsRef.current) {
      if (rec.tracks.some((rt) => rt.id === trackId || getTrackCanonicalKey(rt) === targetKey)) {
        await syncPlaylistRecordImmediately(removeTrackFromPlaylistRecord(rec, targetKey));
      }
    }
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
    const canReorderInActivePlaylist =
      activePlaylist !== 'All' &&
      activePlaylist !== 'Recent' &&
      filteredMusicList.length > 1;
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

        {canReorderInActivePlaylist && (
          <div className="flex items-center gap-1 px-1 py-0.5">
            <button
              type="button"
              disabled={idxInFiltered === 0}
              onClick={() => {
                handleMoveTrackInPlaylist(activePlaylist, idxInFiltered, idxInFiltered - 1);
                setActiveTrackMenuId(null);
              }}
              className="flex-1 px-2 py-1 rounded-lg bg-white/5 hover:bg-cyan-500/20 disabled:opacity-40 flex items-center justify-center gap-1 text-[11px] cursor-pointer"
            >
              <ArrowUp size={11} className="text-cyan-300" />
              <span>Move Up</span>
            </button>
            <button
              type="button"
              disabled={idxInFiltered >= filteredMusicList.length - 1}
              onClick={() => {
                handleMoveTrackInPlaylist(activePlaylist, idxInFiltered, idxInFiltered + 1);
                setActiveTrackMenuId(null);
              }}
              className="flex-1 px-2 py-1 rounded-lg bg-white/5 hover:bg-cyan-500/20 disabled:opacity-40 flex items-center justify-center gap-1 text-[11px] cursor-pointer"
            >
              <ArrowDown size={11} className="text-cyan-300" />
              <span>Move Down</span>
            </button>
          </div>
        )}

        <div className="border-t border-white/10 my-1 pt-1 px-2 text-[10px] uppercase tracking-wider text-slate-400 font-bold">
          Playlists (Auto-Synced)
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
            className="absolute pointer-events-none flex flex-col items-center justify-center text-center px-2 bg-gradient-to-b from-[#07182d] via-[#061729] to-[#06172a] rounded-md"
            style={{ left: '13.60%', top: '65.10%', width: '23.00%', height: '6.80%' }}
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
            aria-label="Playlist Menu"
            title="Playlists"
            className="w-full h-full rounded-xl cursor-pointer transition-all hover:bg-white/[0.06] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
          />

          {playlistDropdownOpen && (
            <div
              onClick={(e) => e.stopPropagation()}
              className="absolute left-0 top-full mt-2 z-50 w-72 rounded-xl bg-[#09112b]/95 backdrop-blur-md border border-cyan-400/45 shadow-[0_14px_36px_rgba(0,0,0,0.92)] p-2.5 text-xs text-slate-100 space-y-1.5"
            >
              {customPlaylists.length === 0 ? (
                <div className="px-2 py-1.5 text-[11px] text-slate-400">
                  No playlists yet.
                </div>
              ) : (
                <div className="max-h-56 overflow-y-auto space-y-1">
                  {customPlaylists.map((p) => {
                    const rec = playlistRecords.find(
                      (r) => r.name.toLowerCase() === p.toLowerCase()
                    );
                    return (
                      <div
                        key={p}
                        onClick={() => {
                          setHasUserInteracted(true);
                          setActivePlaylist(p);
                          setCurrentTrackIndex(0);
                          queueListRef.current?.scrollTo({ top: 0 });
                          setPlaylistDropdownOpen(false);
                        }}
                        className={`group px-2 py-1.5 rounded-lg flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                          activePlaylist === p
                            ? 'bg-fuchsia-600/45 text-white font-semibold border border-fuchsia-400/50'
                            : 'hover:bg-white/10 text-slate-200'
                        }`}
                      >
                        <span className="flex items-center gap-2 min-w-0">
                          {rec?.artworkUrl &&
                          toSafeRemoteImageUrl(rec.artworkUrl) &&
                          !failedArtUrls[rec.artworkUrl] ? (
                            <img
                              src={rec.artworkUrl}
                              alt=""
                              onError={() => markArtFailed(rec.artworkUrl)}
                              className="w-5 h-5 rounded object-cover shrink-0 border border-white/15"
                            />
                          ) : (
                            <Folder size={13} className="text-fuchsia-300 shrink-0" />
                          )}
                          <span className="truncate">{p}</span>
                        </span>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={(e) => handleOpenEditPlaylist(p, e)}
                            className="opacity-70 hover:opacity-100 text-slate-300 hover:text-cyan-300 cursor-pointer p-0.5"
                            title="Rename / edit artwork & description"
                          >
                            <Edit3 size={12} />
                          </button>
                          <button
                            type="button"
                            onClick={(e) => handleDeletePlaylist(p, e)}
                            className="opacity-70 hover:opacity-100 text-slate-400 hover:text-red-400 cursor-pointer p-0.5"
                            title="Delete playlist"
                          >
                            <Trash2 size={12} />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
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
              onClick={() => {
                setTargetPlaylistForManage(activePlaylist);
                setPlaylistSearchQuery('');
                setShowManagePlaylistModal(true);
              }}
              title="Click to manage or reorder playlist songs"
              className="absolute rounded-xl bg-gradient-to-r from-[#5b1793]/90 to-[#7e22ce]/85 border border-fuchsia-400/75 px-2.5 flex items-center justify-between gap-1.5 text-[clamp(10px,0.95vw,14px)] font-semibold text-white shadow-[0_0_16px_rgba(217,70,239,0.45)] cursor-pointer hover:brightness-110"
              style={{ left: '49.60%', top: '62.20%', width: '15.20%', height: '5.80%' }}
            >
              <span className="truncate">{activePlaylist}</span>
              <Edit3 size={12} className="shrink-0 opacity-85" />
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
            className="absolute block bg-[#040d20]/[0.96] rounded-2xl p-2 border border-cyan-500/25 overflow-y-auto overscroll-contain shadow-[inset_0_0_24px_rgba(3,8,24,0.95)]"
            style={{ left: '65.60%', top: '45.80%', width: '30.80%', height: '35.20%' }}
          >
            {activePlaylist !== 'All' && (
              <div className="mb-1.5 px-2.5 py-1.5 rounded-xl bg-[#091638]/90 border border-cyan-400/20 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  {activePlaylistRecord?.artworkUrl &&
                    toSafeRemoteImageUrl(activePlaylistRecord.artworkUrl) &&
                    !failedArtUrls[activePlaylistRecord.artworkUrl] && (
                      <img
                        src={activePlaylistRecord.artworkUrl}
                        alt=""
                        onError={() => markArtFailed(activePlaylistRecord.artworkUrl)}
                        className="w-6 h-6 rounded-md object-cover shrink-0 border border-fuchsia-400/40"
                      />
                    )}
                  <div className="min-w-0">
                    <div className="text-[11px] font-bold text-white truncate">
                      {getPlaylistDisplayLabel(activePlaylist)} ({filteredMusicList.length})
                    </div>
                    {activePlaylistRecord?.description && (
                      <div className="text-[9px] text-slate-400 truncate">
                        {activePlaylistRecord.description}
                      </div>
                    )}
                  </div>
                </div>
                {activePlaylist !== 'Favorite' && activePlaylist !== 'Recent' && (
                  <button
                    type="button"
                    onClick={() => {
                      setTargetPlaylistForManage(activePlaylist);
                      setPlaylistSearchQuery('');
                      setShowManagePlaylistModal(true);
                    }}
                    className="shrink-0 text-[10px] font-bold text-cyan-300 hover:text-white px-2 py-0.5 rounded-lg bg-cyan-500/15 border border-cyan-400/30 cursor-pointer"
                  >
                    Manage
                  </button>
                )}
              </div>
            )}

            {filteredMusicList.length === 0 ? (
              <div className="w-full min-h-[160px] flex flex-col items-center justify-center text-center px-4 text-slate-300">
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
              <div className="w-full flex flex-col gap-1.5 pb-1">
                {filteredMusicList.map((track, idxInFiltered) => {
                  const isActive = activeTrack?.id === track.id;
                  const isMenuOpen = activeTrackMenuId === track.id;
                  const displayDuration =
                    isActive && durationFormatted !== '00:00'
                      ? durationFormatted
                      : track.duration && track.duration !== 'Play'
                        ? track.duration
                        : '03:45';
                  const safeArtUrl = toSafeRemoteImageUrl(track.image);
                  const hasCustomArt = Boolean(safeArtUrl && !failedArtUrls[safeArtUrl]);

                  return (
                    <div
                      key={track.id}
                      onClick={() => selectTrackAndPlay(idxInFiltered)}
                      className={`relative w-full shrink-0 min-h-[44px] px-2.5 py-1.5 rounded-xl flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                        isActive
                          ? 'bg-gradient-to-r from-[#2e1257]/95 via-[#43157d]/90 to-[#1f1346]/95 border border-fuchsia-400/80 shadow-[0_0_12px_rgba(192,38,211,0.3)]'
                          : 'bg-[#091433]/90 hover:bg-[#10204b] border border-cyan-500/20'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0 flex-1">
                        <div
                          className={`w-[clamp(24px,2.1vw,34px)] h-[clamp(24px,2.1vw,34px)] rounded-lg flex items-center justify-center shrink-0 overflow-hidden ${
                            isActive
                              ? 'bg-fuchsia-400/25 border border-fuchsia-300/60 text-white'
                              : 'bg-[#0d1a3d] border border-indigo-400/25 text-slate-200'
                          }`}
                        >
                          {hasCustomArt ? (
                            <img
                              src={safeArtUrl}
                              alt=""
                              onError={() => markArtFailed(safeArtUrl)}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <Music size={14} />
                          )}
                        </div>
                        <div className="min-w-0 flex-1 leading-tight">
                          <div className="text-[clamp(10px,0.95vw,14px)] font-bold text-white truncate">
                            {track.title}
                          </div>
                          <div className="text-[clamp(8px,0.75vw,12px)] text-slate-300/85 truncate">
                            {track.artist}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <span className="text-[clamp(9px,0.85vw,12px)] font-mono tabular-nums text-slate-200">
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

              <form onSubmit={handleCreatePlaylistSubmit} className="p-5 space-y-3.5">
                <div>
                  <label className="block text-xs font-bold uppercase text-purple-300 mb-1">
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
                </div>

                {playlistMsg && (
                  <p className="text-[11px] font-semibold text-red-400 flex items-center gap-1">
                    <AlertCircle size={12} />
                    {playlistMsg}
                  </p>
                )}

                <div className="flex items-center justify-end pt-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setShowPlaylistModal(false)}
                    className="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs rounded-xl cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 bg-gradient-to-r from-[#7c2ae8] to-[#d418ef] text-white font-bold text-xs rounded-xl cursor-pointer flex items-center gap-1.5"
                  >
                    <Plus size={14} />
                    <span>Create</span>
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* EDIT PLAYLIST METADATA MODAL (RENAME / ARTWORK / DESCRIPTION) */}
      <AnimatePresence>
        {editingPlaylistRecord && (
          <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-sm bg-[#0b0f26] border border-cyan-500/50 rounded-2xl shadow-2xl overflow-hidden flex flex-col text-neutral-100"
            >
              <div className="px-5 py-4 bg-purple-950/70 border-b border-purple-800/40 flex items-center justify-between shrink-0">
                <div className="flex items-center gap-2">
                  <Edit3 size={18} className="text-cyan-400" />
                  <h3 className="text-sm font-extrabold uppercase tracking-wide text-white">
                    Edit Playlist Info
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setEditingPlaylistRecord(null)}
                  className="p-1 rounded-lg text-purple-300 hover:text-white cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>

              <form onSubmit={handleSaveEditPlaylist} className="p-5 space-y-3.5">
                <div>
                  <label className="block text-xs font-bold uppercase text-purple-300 mb-1">
                    Playlist Name
                  </label>
                  <input
                    type="text"
                    value={editPlaylistName}
                    onChange={(e) => {
                      setEditPlaylistName(e.target.value);
                      setEditPlaylistMsg('');
                    }}
                    className="w-full px-3.5 py-2.5 bg-[#05091c] border border-purple-700/50 rounded-xl text-xs text-white outline-none focus:border-cyan-400"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-purple-300 mb-1">
                    Description
                  </label>
                  <input
                    type="text"
                    value={editPlaylistDesc}
                    onChange={(e) => setEditPlaylistDesc(e.target.value)}
                    placeholder="Playlist description..."
                    className="w-full px-3.5 py-2 bg-[#05091c] border border-purple-700/40 rounded-xl text-xs text-white outline-none focus:border-cyan-400"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-purple-300 mb-1">
                    Artwork URL
                  </label>
                  <input
                    type="url"
                    value={editPlaylistArtwork}
                    onChange={(e) => setEditPlaylistArtwork(e.target.value)}
                    placeholder="https://..."
                    className="w-full px-3.5 py-2 bg-[#05091c] border border-purple-700/40 rounded-xl text-xs text-white outline-none focus:border-cyan-400 font-mono"
                  />
                </div>
                {editPlaylistMsg && (
                  <p className="text-[11px] font-semibold text-red-400 flex items-center gap-1">
                    <AlertCircle size={12} />
                    {editPlaylistMsg}
                  </p>
                )}
                <div className="flex items-center justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setEditingPlaylistRecord(null)}
                    className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs rounded-xl cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 bg-gradient-to-r from-[#7c2ae8] to-[#d418ef] text-white font-bold text-xs rounded-xl cursor-pointer flex items-center gap-1.5"
                  >
                    <Check size={14} />
                    <span>Save Info</span>
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* IMPORT EXTERNAL PLAYLIST MODAL */}
      <AnimatePresence>
        {showImportModal && (
          <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-md bg-[#0b0f26] border border-cyan-500/50 rounded-2xl shadow-2xl overflow-hidden flex flex-col text-neutral-100"
            >
              <div className="px-5 py-4 bg-purple-950/70 border-b border-purple-800/40 flex items-center justify-between shrink-0">
                <div className="flex items-center gap-2">
                  <Upload size={18} className="text-cyan-400" />
                  <div>
                    <h3 className="text-sm font-extrabold uppercase tracking-wide text-white">
                      Import External Playlist
                    </h3>
                    <p className="text-[10px] text-purple-300">
                      M3U, M3U8, PLS, XSPF, JSON, CSV, Firebase Storage, or Google Drive Folder
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowImportModal(false)}
                  className="p-1 rounded-lg text-purple-300 hover:text-white cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>

              <form onSubmit={handleImportExternalPlaylistSubmit} className="p-5 space-y-3.5">
                {importStatus && (
                  <div
                    className={`p-3 rounded-xl text-xs font-semibold flex items-start gap-2 border ${
                      importStatus.type === 'error'
                        ? 'bg-red-950/80 border-red-500/40 text-red-200'
                        : 'bg-emerald-950/80 border-emerald-500/40 text-emerald-200'
                    }`}
                  >
                    <AlertCircle size={15} className="shrink-0 mt-0.5" />
                    <span>{importStatus.text}</span>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-bold uppercase text-purple-300 mb-1">
                    Playlist Name (Optional)
                  </label>
                  <input
                    type="text"
                    placeholder="Auto-detected from file or enter name..."
                    value={importPlaylistName}
                    onChange={(e) => setImportPlaylistName(e.target.value)}
                    className="w-full px-3.5 py-2 bg-[#05091c] border border-purple-700/40 rounded-xl text-xs text-white outline-none focus:border-cyan-400"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-xs font-bold uppercase text-purple-300">
                      Paste Playlist Data or Folder/Audio URLs
                    </label>
                    <label className="text-[11px] font-bold text-cyan-300 hover:text-cyan-200 cursor-pointer flex items-center gap-1">
                      <Upload size={12} />
                      <span>Upload File</span>
                      <input
                        type="file"
                        accept=".m3u,.m3u8,.pls,.xspf,.json,.csv,.txt"
                        className="hidden"
                        onChange={(ev) => {
                          const file = ev.target.files?.[0];
                          if (!file) return;
                          if (!importPlaylistName.trim()) {
                            setImportPlaylistName(
                              file.name.replace(/\.(m3u8?|pls|xspf|json|csv|txt)$/i, '')
                            );
                          }
                          const reader = new FileReader();
                          reader.onload = () => {
                            if (typeof reader.result === 'string') {
                              setImportInputText(reader.result);
                              setImportStatus(null);
                            }
                          };
                          reader.readAsText(file);
                        }}
                      />
                    </label>
                  </div>
                  <textarea
                    rows={5}
                    placeholder="#EXTM3U&#10;#EXTINF:210,Artist - Song Title&#10;https://example.com/song.mp3&#10;OR paste a Google Drive folder link..."
                    value={importInputText}
                    onChange={(e) => {
                      setImportInputText(e.target.value);
                      setImportStatus(null);
                    }}
                    className="w-full px-3.5 py-2.5 bg-[#05091c] border border-purple-700/40 rounded-xl text-xs text-white placeholder-slate-500 outline-none focus:border-cyan-400 font-mono"
                  />
                </div>

                <div className="flex items-center justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setShowImportModal(false)}
                    className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs rounded-xl cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isImporting}
                    className="px-4 py-2 bg-gradient-to-r from-[#7c2ae8] to-[#d418ef] text-white font-bold text-xs rounded-xl cursor-pointer flex items-center gap-1.5 disabled:opacity-50"
                  >
                    {isImporting ? <RefreshCw size={14} className="animate-spin" /> : <Check size={14} />}
                    <span>Import &amp; Sync to Firebase</span>
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* MANAGE & REORDER SONGS IN PLAYLIST MODAL */}
      <AnimatePresence>
        {showManagePlaylistModal && targetPlaylistForManage && (() => {
          const manageRecord = getOrCreatePlaylistRecordByName(targetPlaylistForManage);
          const orderedRecordTracks = [...manageRecord.tracks].sort(
            (a, b) => (a.orderIndex ?? 0) - (b.orderIndex ?? 0)
          );
          return (
            <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="w-full max-w-md bg-[#0b0f26] border border-purple-500/50 rounded-2xl shadow-2xl overflow-hidden flex flex-col text-neutral-100 max-h-[85vh]"
              >
                <div className="px-5 py-4 bg-purple-950/70 border-b border-purple-800/40 flex items-center justify-between shrink-0">
                  <div className="flex items-center gap-2 min-w-0">
                    <FolderPlus size={18} className="text-fuchsia-400 shrink-0" />
                    <div className="min-w-0">
                      <h3 className="text-sm font-extrabold uppercase tracking-wide text-white truncate">
                        Manage &ldquo;{targetPlaylistForManage}&rdquo;
                      </h3>
                      <p className="text-[10px] text-purple-300">
                        Select songs or reorder tracks • Auto-saves to Firebase
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={(e) => {
                        setShowManagePlaylistModal(false);
                        handleOpenEditPlaylist(targetPlaylistForManage, e);
                      }}
                      className="p-1.5 rounded-lg text-cyan-300 hover:text-white hover:bg-white/10 cursor-pointer"
                      title="Edit playlist name, description & artwork"
                    >
                      <Edit3 size={15} />
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowManagePlaylistModal(false)}
                      className="p-1 rounded-lg text-purple-300 hover:text-white cursor-pointer"
                    >
                      <X size={18} />
                    </button>
                  </div>
                </div>

                <div className="p-4 space-y-3 flex-1 overflow-hidden flex flex-col">
                  {orderedRecordTracks.length > 1 && (
                    <div className="shrink-0">
                      <div className="text-[10px] uppercase tracking-wider font-bold text-cyan-300 mb-1 px-1">
                        Playlist Song Order ({orderedRecordTracks.length})
                      </div>
                      <div className="max-h-36 overflow-y-auto space-y-1 border border-cyan-500/20 rounded-xl p-1.5 bg-[#05091c]">
                        {orderedRecordTracks.map((rt, idx) => (
                          <div
                            key={`${rt.id}-${idx}`}
                            className="px-2 py-1.5 rounded-lg bg-[#0b1332] border border-white/5 flex items-center justify-between gap-2 text-xs"
                          >
                            <span className="truncate text-slate-200">
                              <span className="text-cyan-400 font-mono mr-1.5">{idx + 1}.</span>
                              {rt.title}
                            </span>
                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                disabled={idx === 0}
                                onClick={() =>
                                  handleMoveTrackInPlaylist(targetPlaylistForManage, idx, idx - 1)
                                }
                                className="p-1 rounded bg-white/5 hover:bg-cyan-500/25 disabled:opacity-30 cursor-pointer"
                                title="Move song up"
                              >
                                <ArrowUp size={12} />
                              </button>
                              <button
                                type="button"
                                disabled={idx >= orderedRecordTracks.length - 1}
                                onClick={() =>
                                  handleMoveTrackInPlaylist(targetPlaylistForManage, idx, idx + 1)
                                }
                                className="p-1 rounded bg-white/5 hover:bg-cyan-500/25 disabled:opacity-30 cursor-pointer"
                                title="Move song down"
                              >
                                <ArrowDown size={12} />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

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
                      {orderedRecordTracks.length} of {musicList.length} selected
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
                        const isChecked =
                          orderedRecordTracks.some(
                            (rt) =>
                              rt.id === track.id ||
                              getTrackCanonicalKey(rt) === getTrackCanonicalKey(track)
                          ) ||
                          track.playlists?.includes(targetPlaylistForManage) ||
                          false;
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
                    <span>Done</span>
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
