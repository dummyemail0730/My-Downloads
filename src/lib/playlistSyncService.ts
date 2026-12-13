import {
  PersistedPlaylistRecord,
  PlaylistTrackRecord,
  loadUserPlaylistsFromFirestore,
  upsertUserPlaylistToFirestore,
  deleteUserPlaylistFromFirestore,
  loadPublicPlaylistsFromFirestore,
  upsertPublicPlaylistToFirestore,
  deletePublicPlaylistFromFirestore,
  loadMusicLibraryFromFirestore,
  hasStrictAdminAuthority,
  ensurePlaylistAuthUser,
  getLastPlaylistAuthError,
} from '../firebase';
import { extractDriveFileIdFromRef } from './playlistImportExport';

export const PLAYLIST_CACHE_KEY = 'shadow_playlists_v2_cache';
export const PLAYLIST_OUTBOX_KEY = 'shadow_playlist_outbox_v2';
export const PLAYLIST_MIGRATION_DONE_KEY = 'shadow_playlist_migration_v2_uid';
export const PENDING_UID_PLACEHOLDERS = new Set(['', 'guest', 'local_pending']);

export type SyncHealthState = 'idle' | 'syncing' | 'synced' | 'offline_queued' | 'error';

export interface PlaylistSyncOutboxOp {
  op: 'upsert' | 'delete';
  playlistId: string;
  uid: string;
  playlist?: PersistedPlaylistRecord;
  queuedAt: string;
  attempts: number;
  lastError?: string;
}

export interface MigrationReport {
  migratedCount: number;
  skippedDuplicates: number;
  sourcesScanned: string[];
  errors: string[];
}

export function hashStringShort(input: string): string {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(36);
}

export function makePlaylistDocId(name: string, externalSourceId?: string): string {
  const normalizedName = name.trim().toLowerCase();
  if (normalizedName === 'all' || normalizedName === 'all playlist') return 'sys_all';
  if (normalizedName === 'favorite' || normalizedName === 'favorites') return 'sys_favorite';
  if (normalizedName === 'recent') return 'sys_recent';

  const seed = externalSourceId ? `${externalSourceId}::${normalizedName}` : normalizedName;
  const slug = normalizedName
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 48);
  const suffix = hashStringShort(seed);
  return `pl_${slug || 'playlist'}_${suffix}`.slice(0, 128);
}

export function getTrackCanonicalKey(track: Partial<PlaylistTrackRecord>): string {
  const driveId =
    track.fileId ||
    extractDriveFileIdFromRef(track.link || track.streamUrl || track.id || '');
  if (driveId) return `gdrive:${driveId}`;
  const url = String(track.streamUrl || track.link || '').trim().toLowerCase();
  if (url) return `url:${url}`;
  const title = String(track.title || '').trim().toLowerCase();
  const artist = String(track.artist || '').trim().toLowerCase();
  if (title) return `meta:${title}::${artist}`;
  return `id:${String(track.id || '')}`;
}

export function toPlaylistTrackRecord(raw: any, index = 0): PlaylistTrackRecord {
  const driveId =
    raw?.fileId ||
    extractDriveFileIdFromRef(raw?.link || raw?.streamUrl || raw?.id || '') ||
    undefined;
  const rawLink = String(
    raw?.link ||
      (driveId ? `https://drive.google.com/file/d/${driveId}/view` : raw?.streamUrl || '')
  ).trim();
  const rawStream = String(
    raw?.streamUrl ||
      (driveId ? `/api/drive/audio-stream?fileId=${driveId}` : rawLink)
  ).trim();

  return {
    id: String(raw?.id || (driveId ? `gdrive-${driveId}` : `track_${hashStringShort(rawLink || raw?.title || String(index))}`)),
    fileId: driveId || '',
    title: String(raw?.title || raw?.name || 'Untitled Track').trim() || 'Untitled Track',
    artist: String(raw?.artist || raw?.desc || 'Unknown Artist').trim() || 'Unknown Artist',
    duration: String(raw?.duration || '03:45').trim(),
    quality: String(raw?.quality || 'MP3 [320KBPS]').trim(),
    size: String(raw?.size || (driveId ? 'Drive Audio' : 'External Audio')).trim(),
    link: rawLink,
    streamUrl: rawStream,
    image: String(raw?.image || '').trim(),
    isDrive: Boolean(driveId || raw?.isDrive),
    protocol: String(raw?.protocol || (driveId ? 'GDRIVE_STREAM' : 'EXTERNAL_AUDIO')),
    orderIndex: index,
    addedAt: String(raw?.addedAt || new Date().toISOString()),
  };
}

export function deduplicateTracksPreserveOrder(tracks: PlaylistTrackRecord[]): PlaylistTrackRecord[] {
  const seen = new Set<string>();
  const result: PlaylistTrackRecord[] = [];
  for (const t of tracks) {
    if (!t) continue;
    const key = getTrackCanonicalKey(t);
    if (seen.has(key)) continue;
    seen.add(key);
    result.push({
      ...t,
      orderIndex: result.length,
    });
  }
  return result;
}

export function resequenceTracks(tracks: PlaylistTrackRecord[]): PlaylistTrackRecord[] {
  return tracks.map((t, index) => ({
    ...t,
    orderIndex: index,
  }));
}

export function createPlaylistRecord(params: {
  id?: string;
  ownerUid: string;
  name: string;
  description?: string;
  artworkUrl?: string;
  source?: string;
  externalSourceId?: string;
  isSystem?: boolean;
  tracks?: PlaylistTrackRecord[];
}): PersistedPlaylistRecord {
  const cleanName = params.name.trim() || 'Untitled Playlist';
  const docId = params.id || makePlaylistDocId(cleanName, params.externalSourceId);
  const deduped = deduplicateTracksPreserveOrder(
    (params.tracks || []).map((t, i) => toPlaylistTrackRecord(t, i))
  );
  const nowIso = new Date().toISOString();

  return {
    id: docId,
    ownerUid: params.ownerUid || 'guest',
    name: cleanName.slice(0, 120),
    description: String(params.description || '').trim().slice(0, 500),
    artworkUrl: String(params.artworkUrl || '').trim().slice(0, 1024),
    source: String(params.source || 'app').trim().slice(0, 64),
    externalSourceId: params.externalSourceId,
    isSystem: Boolean(params.isSystem),
    tracks: deduped,
    trackCount: deduped.length,
    version: 1,
    clientUpdatedAt: nowIso,
    createdAt: nowIso,
    updatedAt: nowIso,
  };
}

export function renameOrEditPlaylistRecord(
  playlist: PersistedPlaylistRecord,
  patch: { name?: string; description?: string; artworkUrl?: string }
): PersistedPlaylistRecord {
  const nowIso = new Date().toISOString();
  return {
    ...playlist,
    name: patch.name !== undefined ? patch.name.trim().slice(0, 120) || playlist.name : playlist.name,
    description:
      patch.description !== undefined
        ? patch.description.trim().slice(0, 500)
        : playlist.description,
    artworkUrl:
      patch.artworkUrl !== undefined
        ? patch.artworkUrl.trim().slice(0, 1024)
        : playlist.artworkUrl,
    version: (playlist.version || 1) + 1,
    clientUpdatedAt: nowIso,
    updatedAt: nowIso,
  };
}

export function addTracksToPlaylistRecord(
  playlist: PersistedPlaylistRecord,
  incomingTracks: PlaylistTrackRecord[],
  prepend = false
): PersistedPlaylistRecord {
  const normalizedIncoming = incomingTracks.map((t, i) => toPlaylistTrackRecord(t, i));
  const combined = prepend
    ? [...normalizedIncoming, ...playlist.tracks]
    : [...playlist.tracks, ...normalizedIncoming];
  const deduped = deduplicateTracksPreserveOrder(combined);
  const nowIso = new Date().toISOString();
  return {
    ...playlist,
    tracks: deduped,
    trackCount: deduped.length,
    version: (playlist.version || 1) + 1,
    clientUpdatedAt: nowIso,
    updatedAt: nowIso,
  };
}

export function removeTrackFromPlaylistRecord(
  playlist: PersistedPlaylistRecord,
  trackKeyOrId: string
): PersistedPlaylistRecord {
  const nextTracks = resequenceTracks(
    playlist.tracks.filter(
      (t) => t.id !== trackKeyOrId && getTrackCanonicalKey(t) !== trackKeyOrId
    )
  );
  const nowIso = new Date().toISOString();
  return {
    ...playlist,
    tracks: nextTracks,
    trackCount: nextTracks.length,
    version: (playlist.version || 1) + 1,
    clientUpdatedAt: nowIso,
    updatedAt: nowIso,
  };
}

export function reorderTracksInPlaylistRecord(
  playlist: PersistedPlaylistRecord,
  fromIndex: number,
  toIndex: number
): PersistedPlaylistRecord {
  if (
    fromIndex < 0 ||
    toIndex < 0 ||
    fromIndex >= playlist.tracks.length ||
    toIndex >= playlist.tracks.length ||
    fromIndex === toIndex
  ) {
    return playlist;
  }
  const copy = [...playlist.tracks];
  const [moved] = copy.splice(fromIndex, 1);
  copy.splice(toIndex, 0, moved);
  const resequenced = resequenceTracks(copy);
  const nowIso = new Date().toISOString();
  return {
    ...playlist,
    tracks: resequenced,
    trackCount: resequenced.length,
    version: (playlist.version || 1) + 1,
    clientUpdatedAt: nowIso,
    updatedAt: nowIso,
  };
}

export function mergePlaylistRecords(
  local: PersistedPlaylistRecord,
  remote: PersistedPlaylistRecord
): PersistedPlaylistRecord {
  const localTime = Date.parse(local.clientUpdatedAt || local.updatedAt || '') || 0;
  const remoteTime = Date.parse(remote.clientUpdatedAt || remote.updatedAt || '') || 0;
  const preferLocal =
    local.version > remote.version ||
    (local.version === remote.version && localTime >= remoteTime);

  const primary = preferLocal ? local : remote;
  const secondary = preferLocal ? remote : local;

  // Preserve primary order and append any missing tracks from secondary without duplicates
  const mergedTracks = deduplicateTracksPreserveOrder([
    ...primary.tracks,
    ...secondary.tracks,
  ]);

  return {
    ...primary,
    ownerUid: remote.ownerUid || local.ownerUid,
    artworkUrl: primary.artworkUrl || secondary.artworkUrl || '',
    description: primary.description || secondary.description || '',
    tracks: mergedTracks,
    trackCount: mergedTracks.length,
    version: Math.max(local.version || 1, remote.version || 1),
    createdAt: remote.createdAt || local.createdAt,
  };
}

export function loadCachedPlaylistsFromStorage(): PersistedPlaylistRecord[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(PLAYLIST_CACHE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveCachedPlaylistsToStorage(playlists: PersistedPlaylistRecord[]): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(PLAYLIST_CACHE_KEY, JSON.stringify(playlists));
  } catch {}
}

export function loadSyncOutbox(): PlaylistSyncOutboxOp[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(PLAYLIST_OUTBOX_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveSyncOutbox(ops: PlaylistSyncOutboxOp[]): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(PLAYLIST_OUTBOX_KEY, JSON.stringify(ops));
  } catch {}
}

export function enqueuePlaylistOutboxOp(op: Omit<PlaylistSyncOutboxOp, 'queuedAt' | 'attempts'>): void {
  const queue = loadSyncOutbox().filter(
    (item) => !(item.uid === op.uid && item.playlistId === op.playlistId)
  );
  queue.push({
    ...op,
    queuedAt: new Date().toISOString(),
    attempts: 0,
  });
  saveSyncOutbox(queue);
}

export async function withExponentialRetry<T>(
  fn: () => Promise<T>,
  retries = 3,
  baseDelayMs = 250
): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt < retries; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastError = err;
      // Do not retry deterministic permission/validation errors
      const msg = err instanceof Error ? err.message : String(err);
      if (/permission|insufficient|invalid-argument/i.test(msg)) {
        throw err;
      }
      if (attempt < retries - 1) {
        await new Promise((res) => setTimeout(res, baseDelayMs * Math.pow(2, attempt)));
      }
    }
  }
  throw lastError;
}

export async function persistPlaylistToFirebaseWithRetry(
  uid: string,
  playlist: PersistedPlaylistRecord
): Promise<{ synced: boolean; queued: boolean; offline?: boolean; failed?: boolean; error?: string }> {
  let effectiveUid = PENDING_UID_PLACEHOLDERS.has(uid) ? '' : uid;

  const buildPayload = (owner: string): PersistedPlaylistRecord => ({
    ...playlist,
    ownerUid: owner || 'local_pending',
    tracks: resequenceTracks(playlist.tracks),
    trackCount: playlist.tracks.length,
  });

  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    const payload = buildPayload(effectiveUid || 'local_pending');
    enqueuePlaylistOutboxOp({
      op: 'upsert',
      playlistId: payload.id,
      uid: effectiveUid || 'local_pending',
      playlist: payload,
    });
    return {
      synced: false,
      queued: true,
      offline: true,
      failed: false,
      error: 'Offline — Changes Pending',
    };
  }

  if (!effectiveUid) {
    const anonOrSignedIn = await ensurePlaylistAuthUser();
    if (anonOrSignedIn?.uid) {
      effectiveUid = anonOrSignedIn.uid;
    }
  }

  if (!effectiveUid) {
    const payload = buildPayload('local_pending');
    const authErr = getLastPlaylistAuthError() || 'Background Firebase sign-in failed.';
    enqueuePlaylistOutboxOp({
      op: 'upsert',
      playlistId: payload.id,
      uid: 'local_pending',
      playlist: payload,
      lastError: authErr,
    });
    return {
      synced: false,
      queued: true,
      offline: false,
      failed: true,
      error: authErr,
    };
  }

  const payload = buildPayload(effectiveUid);

  try {
    const ok = await withExponentialRetry(() => upsertUserPlaylistToFirestore(effectiveUid, payload));
    if (!ok) {
      const authErr = getLastPlaylistAuthError() || 'Firestore playlist save could not be verified.';
      enqueuePlaylistOutboxOp({
        op: 'upsert',
        playlistId: payload.id,
        uid: effectiveUid,
        playlist: payload,
        lastError: authErr,
      });
      return { synced: false, queued: true, offline: false, failed: true, error: authErr };
    }
    if (hasStrictAdminAuthority()) {
      upsertPublicPlaylistToFirestore({ ...payload, isPublic: true }).catch(() => {});
    }
    const remaining = loadSyncOutbox().filter(
      (item) =>
        !(
          (item.uid === effectiveUid || PENDING_UID_PLACEHOLDERS.has(item.uid)) &&
          item.playlistId === payload.id
        )
    );
    saveSyncOutbox(remaining);
    return { synced: true, queued: false, offline: false, failed: false };
  } catch (err: any) {
    const msg = err?.message || String(err);
    const isOfflineErr =
      (typeof navigator !== 'undefined' && navigator.onLine === false) ||
      /offline|network/i.test(msg);
    enqueuePlaylistOutboxOp({
      op: 'upsert',
      playlistId: payload.id,
      uid: effectiveUid,
      playlist: payload,
      lastError: msg,
    });
    return {
      synced: false,
      queued: true,
      offline: isOfflineErr,
      failed: !isOfflineErr,
      error: msg,
    };
  }
}

export async function deletePlaylistFromFirebaseWithRetry(
  uid: string,
  playlistId: string
): Promise<{ synced: boolean; queued: boolean; offline?: boolean; failed?: boolean; error?: string }> {
  let effectiveUid = PENDING_UID_PLACEHOLDERS.has(uid) ? '' : uid;

  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    enqueuePlaylistOutboxOp({
      op: 'delete',
      playlistId,
      uid: effectiveUid || 'local_pending',
    });
    return { synced: false, queued: true, offline: true, failed: false };
  }

  if (!effectiveUid) {
    const ensured = await ensurePlaylistAuthUser();
    if (ensured?.uid) effectiveUid = ensured.uid;
  }

  if (!effectiveUid) {
    const authErr = getLastPlaylistAuthError() || 'Background Firebase sign-in failed.';
    enqueuePlaylistOutboxOp({
      op: 'delete',
      playlistId,
      uid: 'local_pending',
      lastError: authErr,
    });
    return { synced: false, queued: true, offline: false, failed: true, error: authErr };
  }

  try {
    const ok = await withExponentialRetry(() => deleteUserPlaylistFromFirestore(effectiveUid, playlistId));
    if (!ok) {
      const authErr = getLastPlaylistAuthError() || 'Firestore delete could not be verified.';
      enqueuePlaylistOutboxOp({ op: 'delete', playlistId, uid: effectiveUid, lastError: authErr });
      return { synced: false, queued: true, offline: false, failed: true, error: authErr };
    }
    if (hasStrictAdminAuthority()) {
      deletePublicPlaylistFromFirestore(playlistId).catch(() => {});
    }
    const remaining = loadSyncOutbox().filter(
      (item) =>
        !(
          (item.uid === effectiveUid || PENDING_UID_PLACEHOLDERS.has(item.uid)) &&
          item.playlistId === playlistId
        )
    );
    saveSyncOutbox(remaining);
    return { synced: true, queued: false, offline: false, failed: false };
  } catch (err: any) {
    const msg = err?.message || String(err);
    const isOfflineErr =
      (typeof navigator !== 'undefined' && navigator.onLine === false) ||
      /offline|network/i.test(msg);
    enqueuePlaylistOutboxOp({
      op: 'delete',
      playlistId,
      uid: effectiveUid,
      lastError: msg,
    });
    return { synced: false, queued: true, offline: isOfflineErr, failed: !isOfflineErr, error: msg };
  }
}

export async function flushPlaylistOutbox(uid: string): Promise<{ flushed: number; remaining: number }> {
  const allOps = loadSyncOutbox();
  if (allOps.length === 0) return { flushed: 0, remaining: 0 };
  if (PENDING_UID_PLACEHOLDERS.has(uid)) {
    return { flushed: 0, remaining: allOps.length };
  }

  const keepOps: PlaylistSyncOutboxOp[] = [];
  let flushed = 0;

  for (const op of allOps) {
    const isForThisOrPending = op.uid === uid || PENDING_UID_PLACEHOLDERS.has(op.uid);
    if (!isForThisOrPending) {
      keepOps.push(op);
      continue;
    }
    try {
      if (op.op === 'upsert' && op.playlist) {
        const rebound: PersistedPlaylistRecord = { ...op.playlist, ownerUid: uid };
        const ok = await upsertUserPlaylistToFirestore(uid, rebound);
        if (ok) {
          flushed++;
          if (hasStrictAdminAuthority()) {
            upsertPublicPlaylistToFirestore({ ...rebound, isPublic: true }).catch(() => {});
          }
          continue;
        }
      } else if (op.op === 'delete') {
        const ok = await deleteUserPlaylistFromFirestore(uid, op.playlistId);
        if (ok) {
          flushed++;
          if (hasStrictAdminAuthority()) {
            deletePublicPlaylistFromFirestore(op.playlistId).catch(() => {});
          }
          continue;
        }
      }
      keepOps.push({ ...op, uid, attempts: op.attempts + 1 });
    } catch (err: any) {
      keepOps.push({
        ...op,
        uid,
        attempts: op.attempts + 1,
        lastError: err?.message || String(err),
      });
    }
  }

  saveSyncOutbox(keepOps);
  return {
    flushed,
    remaining: keepOps.filter((o) => o.uid === uid || PENDING_UID_PLACEHOLDERS.has(o.uid)).length,
  };
}

export async function collectLegacyAndBrowserPlaylists(ownerUid: string): Promise<{
  playlists: PersistedPlaylistRecord[];
  sourcesScanned: string[];
}> {
  const collected = new Map<string, PersistedPlaylistRecord>();
  const sourcesScanned: string[] = [];

  const registerPlaylist = (pl: PersistedPlaylistRecord) => {
    const existing = collected.get(pl.id);
    if (!existing) {
      collected.set(pl.id, pl);
    } else {
      collected.set(pl.id, mergePlaylistRecords(pl, existing));
    }
  };

  // 1. Cached v2 playlists (if created locally before login)
  for (const cached of loadCachedPlaylistsFromStorage()) {
    if (cached && cached.id && cached.name) {
      registerPlaylist({
        ...cached,
        ownerUid: ownerUid || cached.ownerUid || 'guest',
      });
    }
  }
  if (typeof window !== 'undefined' && loadCachedPlaylistsFromStorage().length > 0) {
    sourcesScanned.push('local_v2_cache');
  }

  // 2. Browser-stored pre-Firebase playlists (`shadow_music_playlists` + `shadow_gdrive_tracks`)
  let localTracks: any[] = [];
  let localPlaylistNames: string[] = [];
  let localRecentIds: string[] = [];

  if (typeof window !== 'undefined') {
    try {
      const rawTracks = localStorage.getItem('shadow_gdrive_tracks');
      if (rawTracks) {
        const parsed = JSON.parse(rawTracks);
        if (Array.isArray(parsed)) {
          localTracks = parsed;
          sourcesScanned.push('localStorage:shadow_gdrive_tracks');
        }
      }
    } catch {}

    try {
      const rawNames = localStorage.getItem('shadow_music_playlists');
      if (rawNames) {
        const parsed = JSON.parse(rawNames);
        if (Array.isArray(parsed)) {
          localPlaylistNames = parsed.filter((n) => typeof n === 'string' && n.trim());
          sourcesScanned.push('localStorage:shadow_music_playlists');
        }
      }
    } catch {}

    try {
      const rawRecent = localStorage.getItem('shadow_music_recent');
      if (rawRecent) {
        const parsed = JSON.parse(rawRecent);
        if (Array.isArray(parsed)) {
          localRecentIds = parsed.filter((id) => typeof id === 'string');
          sourcesScanned.push('localStorage:shadow_music_recent');
        }
      }
    } catch {}

    // Also scan legacy App.tsx custom soundtrack list (`shadow_custom_tracks_data`)
    try {
      const rawAppTracks = localStorage.getItem('shadow_custom_tracks_data');
      if (rawAppTracks) {
        const parsed = JSON.parse(rawAppTracks);
        if (Array.isArray(parsed) && parsed.length > 0) {
          sourcesScanned.push('localStorage:shadow_custom_tracks_data');
          const mapped = parsed.map((item: any, idx: number) =>
            toPlaylistTrackRecord(
              {
                id: `legacy-app-${item.id || idx}`,
                title: item.name || item.title,
                artist: item.desc || 'Shadow Soundtrack',
                link:
                  item.type === 'drive'
                    ? `https://drive.google.com/file/d/${item.id}/view`
                    : `https://www.youtube.com/watch?v=${item.id}`,
                streamUrl:
                  item.type === 'drive'
                    ? `/api/drive/audio-stream?fileId=${item.id}`
                    : `https://www.youtube.com/watch?v=${item.id}`,
                fileId: item.type === 'drive' ? item.id : undefined,
              },
              idx
            )
          );
          registerPlaylist(
            createPlaylistRecord({
              ownerUid,
              name: 'Portal Soundtracks',
              description: 'Migrated from Shadow Portal custom audio deck',
              source: 'localStorage',
              externalSourceId: 'shadow_custom_tracks_data',
              tracks: mapped,
            })
          );
        }
      }
    } catch {}

    // Scan other legacy browser playlist keys if present
    for (const legacyKey of ['playlists', 'music_playlists', 'shadow_playlists_v1']) {
      try {
        const raw = localStorage.getItem(legacyKey);
        if (!raw) continue;
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          sourcesScanned.push(`localStorage:${legacyKey}`);
          for (const entry of parsed) {
            if (typeof entry === 'string' && entry.trim() && entry !== 'All') {
              registerPlaylist(
                createPlaylistRecord({
                  ownerUid,
                  name: entry,
                  description: `Migrated from legacy browser key ${legacyKey}`,
                  source: 'localStorage',
                  tracks: [],
                })
              );
            } else if (entry && typeof entry === 'object' && entry.name && Array.isArray(entry.tracks)) {
              registerPlaylist(
                createPlaylistRecord({
                  ownerUid,
                  name: String(entry.name),
                  description: String(entry.description || `Migrated from ${legacyKey}`),
                  artworkUrl: String(entry.artworkUrl || entry.image || ''),
                  source: 'localStorage',
                  externalSourceId: entry.id ? String(entry.id) : undefined,
                  tracks: entry.tracks.map((t: any, i: number) => toPlaylistTrackRecord(t, i)),
                })
              );
            }
          }
        }
      } catch {}
    }
  }

  // 3. Legacy Firestore `portalSettings/musicLibrary`
  let legacyFsLib: { tracks: any[]; playlists?: string[] } | null = null;
  try {
    legacyFsLib = await loadMusicLibraryFromFirestore().catch(() => null);
    if (legacyFsLib && (legacyFsLib.tracks.length > 0 || (legacyFsLib.playlists && legacyFsLib.playlists.length > 0))) {
      sourcesScanned.push('firestore:portalSettings/musicLibrary');
    }
  } catch {}

  // 4. Express server `/api/music/library`
  let serverLib: { tracks?: any[]; playlists?: string[] } | null = null;
  if (typeof fetch === 'function') {
    try {
      const res = await fetch('/api/music/library');
      if (res.ok && (res.headers.get('content-type') || '').includes('application/json')) {
        serverLib = await res.json();
        if (serverLib?.tracks?.length || serverLib?.playlists?.length) {
          sourcesScanned.push('api:/api/music/library');
        }
      }
    } catch {}
  }

  // Combine legacy tracks and playlist memberships
  const combinedLegacyTracksRaw = [
    ...(legacyFsLib?.tracks || []),
    ...(serverLib?.tracks || []),
    ...localTracks,
  ];

  // Deduplicate tracks while merging `playlists` membership arrays
  const trackMap = new Map<string, { track: PlaylistTrackRecord; memberships: Set<string> }>();
  for (const raw of combinedLegacyTracksRaw) {
    if (!raw || typeof raw !== 'object') continue;
    const tr = toPlaylistTrackRecord(raw, trackMap.size);
    const key = getTrackCanonicalKey(tr);
    const existing = trackMap.get(key);
    const memberships = new Set<string>(
      Array.isArray(raw.playlists) ? raw.playlists.filter((p: any) => typeof p === 'string' && p.trim()) : []
    );
    if (!existing) {
      trackMap.set(key, { track: tr, memberships });
    } else {
      memberships.forEach((m) => existing.memberships.add(m));
    }
  }

  const allPlaylistNames = new Set<string>([
    ...localPlaylistNames,
    ...(legacyFsLib?.playlists || []),
    ...(serverLib?.playlists || []),
  ]);
  for (const entry of trackMap.values()) {
    entry.memberships.forEach((m) => allPlaylistNames.add(m));
  }

  // Ensure Favorite playlist always extracts tracks tagged with 'Favorite'
  const favoriteTracks: PlaylistTrackRecord[] = [];
  for (const entry of trackMap.values()) {
    if (entry.memberships.has('Favorite') || entry.memberships.has('Favorites')) {
      favoriteTracks.push(entry.track);
    }
  }
  if (favoriteTracks.length > 0) {
    registerPlaylist(
      createPlaylistRecord({
        id: 'sys_favorite',
        ownerUid,
        name: 'Favorite',
        description: 'Favorited tracks synced across sessions',
        source: 'system_favorite',
        isSystem: true,
        tracks: favoriteTracks,
      })
    );
  }

  if (localRecentIds.length > 0) {
    const byId = new Map<string, PlaylistTrackRecord>();
    for (const entry of trackMap.values()) {
      byId.set(entry.track.id, entry.track);
    }
    const recentTracks = localRecentIds
      .map((id) => byId.get(id))
      .filter((t): t is PlaylistTrackRecord => Boolean(t));
    if (recentTracks.length > 0) {
      registerPlaylist(
        createPlaylistRecord({
          id: 'sys_recent',
          ownerUid,
          name: 'Recent',
          description: 'Recently played tracks',
          source: 'system_recent',
          isSystem: true,
          tracks: recentTracks,
        })
      );
    }
  }

  for (const name of allPlaylistNames) {
    const clean = name.trim();
    if (!clean || clean === 'All' || clean === 'All Playlist' || clean === 'Favorite' || clean === 'Favorites' || clean === 'Recent') {
      continue;
    }
    const memberTracks: PlaylistTrackRecord[] = [];
    for (const entry of trackMap.values()) {
      if (entry.memberships.has(clean)) {
        memberTracks.push(entry.track);
      }
    }
    registerPlaylist(
      createPlaylistRecord({
        ownerUid,
        name: clean,
        description: 'Migrated playlist',
        source: 'legacy_music_library',
        tracks: memberTracks,
      })
    );
  }

  return {
    playlists: Array.from(collected.values()),
    sourcesScanned,
  };
}

export async function restoreAndMigrateUserPlaylists(
  uid: string
): Promise<{ playlists: PersistedPlaylistRecord[]; migration: MigrationReport }> {
  const migration: MigrationReport = {
    migratedCount: 0,
    skippedDuplicates: 0,
    sourcesScanned: [],
    errors: [],
  };

  // 1. Flush any pending offline changes first (never discard queued ops)
  if (!PENDING_UID_PLACEHOLDERS.has(uid)) {
    await flushPlaylistOutbox(uid).catch((err: any) => {
      migration.errors.push(err?.message || 'Pending outbox flush deferred.');
    });
  }

  const pendingOps = loadSyncOutbox();
  const pendingDeleteIds = new Set(
    pendingOps
      .filter((o) => o.op === 'delete' && (o.uid === uid || PENDING_UID_PLACEHOLDERS.has(o.uid)))
      .map((o) => o.playlistId)
  );

  // 2. Load authoritative playlists from Firestore `/users/{uid}/playlists` + `/publicPlaylists`
  let remoteReadFailed = false;
  const [remoteUserPlaylists, remotePublicPlaylists] = await Promise.all([
    PENDING_UID_PLACEHOLDERS.has(uid)
      ? Promise.resolve<PersistedPlaylistRecord[]>([])
      : loadUserPlaylistsFromFirestore(uid).catch((err: any) => {
          remoteReadFailed = true;
          migration.errors.push(err?.message || 'Could not reach Firebase playlists.');
          return [] as PersistedPlaylistRecord[];
        }),
    loadPublicPlaylistsFromFirestore().catch(() => [] as PersistedPlaylistRecord[]),
  ]);

  const byId = new Map<string, PersistedPlaylistRecord>();
  for (const r of remoteUserPlaylists) {
    if (!pendingDeleteIds.has(r.id)) {
      byId.set(r.id, r);
    }
  }
  for (const pub of remotePublicPlaylists) {
    if (!byId.has(pub.id) && !pendingDeleteIds.has(pub.id)) {
      byId.set(pub.id, { ...pub, ownerUid: uid });
    }
  }

  // 3. Collect all accessible pre-Firebase / browser-stored / legacy playlists
  const { playlists: legacyPlaylists, sourcesScanned } = await collectLegacyAndBrowserPlaylists(uid);
  migration.sourcesScanned = sourcesScanned;

  const toUpload: PersistedPlaylistRecord[] = [];
  for (const leg of legacyPlaylists) {
    if (pendingDeleteIds.has(leg.id)) continue;
    const existing = byId.get(leg.id);
    if (!existing) {
      const normalized = { ...leg, ownerUid: uid };
      byId.set(leg.id, normalized);
      toUpload.push(normalized);
      migration.migratedCount++;
    } else {
      const existingKeys = new Set(existing.tracks.map((t) => getTrackCanonicalKey(t)));
      const hasNewTracks = leg.tracks.some((t) => !existingKeys.has(getTrackCanonicalKey(t)));
      const legTime = Date.parse(leg.clientUpdatedAt || leg.updatedAt || '') || 0;
      const remoteTime = Date.parse(existing.clientUpdatedAt || existing.updatedAt || '') || 0;
      const legIsNewerVersion =
        (leg.version || 1) > (existing.version || 1) ||
        ((leg.source === 'app' || leg.source?.startsWith('imported')) &&
          (leg.version || 1) === (existing.version || 1) &&
          legTime > remoteTime);

      if (hasNewTracks || legIsNewerVersion) {
        const merged = mergePlaylistRecords(leg, existing);
        byId.set(leg.id, merged);
        toUpload.push(merged);
        migration.migratedCount++;
      } else {
        migration.skippedDuplicates++;
      }
    }
  }

  // 4. Persist any newly migrated/newer playlists to Firestore (queued automatically if offline)
  for (const pl of toUpload) {
    const res = await persistPlaylistToFirebaseWithRetry(uid, pl);
    if (!res.synced && res.error) {
      migration.errors.push(`${pl.name}: ${res.error}`);
    }
  }

  const finalPlaylists = Array.from(byId.values());
  saveCachedPlaylistsToStorage(finalPlaylists);
  if (typeof window !== 'undefined') {
    try {
      const customNames = finalPlaylists
        .filter((p) => !p.isSystem && p.id !== 'sys_all' && p.id !== 'sys_favorite' && p.id !== 'sys_recent')
        .map((p) => p.name);
      localStorage.setItem('shadow_music_playlists', JSON.stringify(Array.from(new Set(['All', ...customNames]))));
      if (!remoteReadFailed && !PENDING_UID_PLACEHOLDERS.has(uid)) {
        localStorage.setItem(PLAYLIST_MIGRATION_DONE_KEY, uid);
      }
    } catch {}
  }

  return { playlists: finalPlaylists, migration };
}
