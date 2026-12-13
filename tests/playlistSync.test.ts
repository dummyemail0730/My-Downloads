import { describe, it, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';

import {
  detectExternalSourceAccess,
  extractDriveFileIdFromRef,
  extractDriveFolderIdFromRef,
  parseExternalPlaylistContent,
  parseJSONPlaylist,
  parseM3UPlaylist,
  parsePLSPlaylist,
  parseXSPFPlaylist,
} from '../src/lib/playlistImportExport';

import {
  PLAYLIST_CACHE_KEY,
  PLAYLIST_OUTBOX_KEY,
  addTracksToPlaylistRecord,
  collectLegacyAndBrowserPlaylists,
  createPlaylistRecord,
  deduplicateTracksPreserveOrder,
  enqueuePlaylistOutboxOp,
  getTrackCanonicalKey,
  loadCachedPlaylistsFromStorage,
  loadSyncOutbox,
  makePlaylistDocId,
  mergePlaylistRecords,
  persistPlaylistToFirebaseWithRetry,
  removeTrackFromPlaylistRecord,
  renameOrEditPlaylistRecord,
  reorderTracksInPlaylistRecord,
  saveCachedPlaylistsToStorage,
  saveSyncOutbox,
  toPlaylistTrackRecord,
} from '../src/lib/playlistSyncService';

function installMockBrowserGlobals(online = true) {
  const store = new Map<string, string>();
  const mockLocalStorage = {
    getItem(k: string) {
      return store.has(k) ? store.get(k)! : null;
    },
    setItem(k: string, v: string) {
      store.set(k, String(v));
    },
    removeItem(k: string) {
      store.delete(k);
    },
    clear() {
      store.clear();
    },
  };

  Object.defineProperty(globalThis, 'window', {
    value: { localStorage: mockLocalStorage },
    configurable: true,
    writable: true,
  });
  Object.defineProperty(globalThis, 'localStorage', {
    value: mockLocalStorage,
    configurable: true,
    writable: true,
  });
  Object.defineProperty(globalThis, 'navigator', {
    value: { onLine: online },
    configurable: true,
    writable: true,
  });

  return { store, mockLocalStorage };
}

describe('External Playlist Parser & Access Checks', () => {
  it('parses M3U/M3U8 metadata, ordering, artwork, and preserves HTTP/Firebase/Drive audio refs', () => {
    const m3u = [
      '#EXTM3U',
      '#PLAYLIST:Night Drive Synth',
      '#EXTIMG:https://cdn.example.com/night-cover.jpg',
      '#EXTINF:185,Kavinsky - Nightcall',
      'https://cdn.example.com/audio/nightcall.mp3',
      '#EXTINF:240,Midnight - Sunset',
      'https://firebasestorage.googleapis.com/v0/b/demo/o/sunset.mp3?alt=media',
      '#EXTINF:210,Shadow - Neon Drive',
      'https://drive.google.com/file/d/1AbCdEfGhIjKlMnOpQrStUvWxYz12/view',
      'C:\\Users\\Demo\\Music\\local-only.mp3',
    ].join('\n');

    const parsed = parseM3UPlaylist(m3u);
    assert.equal(parsed.name, 'Night Drive Synth');
    assert.equal(parsed.artworkUrl, 'https://cdn.example.com/night-cover.jpg');
    assert.equal(parsed.source, 'imported_m3u');
    assert.equal(parsed.tracks.length, 3);
    assert.equal(parsed.warnings.length, 1);

    assert.equal(parsed.tracks[0].artist, 'Kavinsky');
    assert.equal(parsed.tracks[0].title, 'Nightcall');
    assert.equal(parsed.tracks[0].duration, '03:05');
    assert.equal(parsed.tracks[0].streamUrl, 'https://cdn.example.com/audio/nightcall.mp3');

    assert.equal(parsed.tracks[1].protocol, 'FIREBASE_STORAGE');
    assert.match(parsed.tracks[1].streamUrl || '', /firebasestorage\.googleapis\.com/);

    assert.equal(parsed.tracks[2].isDrive, true);
    assert.equal(parsed.tracks[2].fileId, '1AbCdEfGhIjKlMnOpQrStUvWxYz12');
    assert.equal(parsed.tracks[2].streamUrl, '/api/drive/audio-stream?fileId=1AbCdEfGhIjKlMnOpQrStUvWxYz12');
  });

  it('parses PLS, XSPF, JSON, and CSV playlists in original track order', () => {
    const pls = [
      '[playlist]',
      'File2=https://example.com/two.mp3',
      'Title2=Artist Two - Song Two',
      'Length2=120',
      'File1=https://example.com/one.mp3',
      'Title1=Artist One - Song One',
      'Length1=95',
      'NumberOfEntries=2',
    ].join('\n');
    const plsRes = parsePLSPlaylist(pls, 'Radio PLS');
    assert.equal(plsRes.tracks.length, 2);
    assert.equal(plsRes.tracks[0].title, 'Song One');
    assert.equal(plsRes.tracks[0].duration, '01:35');
    assert.equal(plsRes.tracks[1].title, 'Song Two');

    const xspf = `<?xml version="1.0" encoding="UTF-8"?>
      <playlist version="1">
        <title>Anime Chill</title>
        <annotation>Late night study beats</annotation>
        <image>https://example.com/anime.png</image>
        <trackList>
          <track>
            <location>https://example.com/trackA.mp3</location>
            <title>Track A</title>
            <creator>Composer A</creator>
            <duration>180000</duration>
          </track>
        </trackList>
      </playlist>`;
    const xspfRes = parseXSPFPlaylist(xspf);
    assert.equal(xspfRes.name, 'Anime Chill');
    assert.equal(xspfRes.description, 'Late night study beats');
    assert.equal(xspfRes.artworkUrl, 'https://example.com/anime.png');
    assert.equal(xspfRes.tracks[0].duration, '03:00');
    assert.equal(xspfRes.tracks[0].artist, 'Composer A');

    const jsonRes = parseJSONPlaylist(
      JSON.stringify({
        id: 'ext-99',
        name: 'JSON Mix',
        artworkUrl: 'https://example.com/mix.jpg',
        tracks: [{ title: 'Alpha', artist: 'DJ', url: 'https://example.com/alpha.mp3', duration_ms: 215000 }],
      })
    );
    assert.equal(jsonRes.externalSourceId, 'ext-99');
    assert.equal(jsonRes.tracks[0].duration, '03:35');

    const csvRes = parseExternalPlaylistContent(
      'Title,Artist,URL\nSkyline,Shadow,https://example.com/skyline.mp3',
      'tracklist.csv'
    );
    assert.equal(csvRes.source, 'imported_csv');
    assert.equal(csvRes.tracks.length, 1);
    assert.equal(csvRes.tracks[0].title, 'Skyline');
  });

  it('detects Google Drive folders/files and explicitly reports unsupported streaming APIs', () => {
    assert.equal(
      extractDriveFolderIdFromRef('https://drive.google.com/drive/folders/1XYZFolderId987654321?usp=sharing'),
      '1XYZFolderId987654321'
    );
    assert.equal(
      extractDriveFileIdFromRef('https://drive.google.com/file/d/1FileIdAbCdEfGhIjKlMn/view'),
      '1FileIdAbCdEfGhIjKlMn'
    );

    for (const url of [
      'https://open.spotify.com/playlist/37i9dQZF1DXcBWIGoYBM5M',
      'https://music.apple.com/us/playlist/todays-hits/pl.f4d106fed2bd41149aaacabb233eb5eb',
      'https://soundcloud.com/user/sets/synth',
      'https://tidal.com/browse/playlist/abc-123',
      'https://music.youtube.com/playlist?list=PL12345',
    ]) {
      const check = detectExternalSourceAccess(url);
      assert.equal(check.supported, false);
      assert.equal(check.kind, 'inaccessible_external');
      assert.ok((check.reason || '').length > 20);
      assert.throws(() => parseExternalPlaylistContent(url), /not configured|not accessible|Export/i);
    }
  });
});

describe('Playlist Sync Service CRUD, Ordering, Conflict Merge, Outbox & Migration', () => {
  beforeEach(() => {
    installMockBrowserGlobals(true);
  });

  afterEach(() => {
    // Cleanup globals
    delete (globalThis as any).window;
    delete (globalThis as any).localStorage;
  });

  it('creates, renames/edits, deduplicates, reorders, and removes tracks cleanly', () => {
    const t1 = toPlaylistTrackRecord({
      id: 't1',
      title: 'First Song',
      artist: 'A',
      link: 'https://cdn.example.com/1.mp3',
    });
    const t1Dup = toPlaylistTrackRecord({
      id: 't1-duplicate',
      title: 'First Song Duplicate',
      artist: 'A',
      link: 'https://cdn.example.com/1.mp3',
    });
    const t2 = toPlaylistTrackRecord({
      id: 'gdrive-1AbCdEfGhIjKlMnOpQr',
      fileId: '1AbCdEfGhIjKlMnOpQr',
      title: 'Second Song',
      artist: 'B',
    });
    const t3 = toPlaylistTrackRecord({
      id: 't3',
      title: 'Third Song',
      artist: 'C',
      link: 'https://cdn.example.com/3.mp3',
    });

    let pl = createPlaylistRecord({
      ownerUid: 'user-123',
      name: 'Synth Favorites',
      description: 'Original desc',
      artworkUrl: 'https://cdn.example.com/art1.png',
      tracks: [t1, t1Dup, t2],
    });

    assert.equal(pl.id, makePlaylistDocId('Synth Favorites'));
    assert.equal(pl.trackCount, 2);
    assert.equal(pl.tracks[0].orderIndex, 0);
    assert.equal(pl.tracks[1].orderIndex, 1);
    assert.equal(pl.tracks[1].streamUrl, '/api/drive/audio-stream?fileId=1AbCdEfGhIjKlMnOpQr');

    pl = renameOrEditPlaylistRecord(pl, {
      name: 'Night Synth',
      description: 'Updated desc',
      artworkUrl: 'https://cdn.example.com/art2.png',
    });
    assert.equal(pl.name, 'Night Synth');
    assert.equal(pl.description, 'Updated desc');
    assert.equal(pl.artworkUrl, 'https://cdn.example.com/art2.png');
    assert.equal(pl.version, 2);

    pl = addTracksToPlaylistRecord(pl, [t3, t2]);
    assert.equal(pl.trackCount, 3);
    assert.deepEqual(
      pl.tracks.map((t) => t.title),
      ['First Song', 'Second Song', 'Third Song']
    );

    pl = reorderTracksInPlaylistRecord(pl, 2, 0);
    assert.deepEqual(
      pl.tracks.map((t) => t.title),
      ['Third Song', 'First Song', 'Second Song']
    );
    assert.deepEqual(
      pl.tracks.map((t) => t.orderIndex),
      [0, 1, 2]
    );

    pl = removeTrackFromPlaylistRecord(pl, t1.id);
    assert.deepEqual(
      pl.tracks.map((t) => t.title),
      ['Third Song', 'Second Song']
    );
    assert.deepEqual(
      pl.tracks.map((t) => t.orderIndex),
      [0, 1]
    );
  });

  it('resolves sync conflicts deterministically while preserving tracks from both sides', () => {
    const a = toPlaylistTrackRecord({ title: 'Track A', link: 'https://example.com/a.mp3' }, 0);
    const b = toPlaylistTrackRecord({ title: 'Track B', link: 'https://example.com/b.mp3' }, 1);
    const c = toPlaylistTrackRecord({ title: 'Track C', link: 'https://example.com/c.mp3' }, 2);

    const remote = {
      ...createPlaylistRecord({
        ownerUid: 'u1',
        name: 'Roadtrip',
        description: 'Remote desc',
        tracks: [a, b],
      }),
      version: 2,
      clientUpdatedAt: '2026-01-01T10:00:00.000Z',
    };

    const local = {
      ...createPlaylistRecord({
        ownerUid: 'u1',
        name: 'Roadtrip Renamed',
        artworkUrl: 'https://example.com/road.jpg',
        tracks: [b, c],
      }),
      id: remote.id,
      version: 3,
      clientUpdatedAt: '2026-01-01T10:05:00.000Z',
    };

    const merged = mergePlaylistRecords(local, remote);
    assert.equal(merged.name, 'Roadtrip Renamed');
    assert.equal(merged.artworkUrl, 'https://example.com/road.jpg');
    assert.equal(merged.description, 'Remote desc');
    assert.equal(merged.version, 3);
    // Primary (local) order B, C then missing A appended without duplicating B
    assert.deepEqual(
      merged.tracks.map((t) => t.title),
      ['Track B', 'Track C', 'Track A']
    );
    assert.deepEqual(
      merged.tracks.map((t) => t.orderIndex),
      [0, 1, 2]
    );

    // Ensure passing older version as local does NOT overwrite newer remote metadata/ordering
    const olderLocal = {
      ...remote,
      name: 'Roadtrip Outdated Local',
      version: 1,
      clientUpdatedAt: '2026-01-01T09:00:00.000Z',
    };
    const newerRemote = local;
    const preserveNewer = mergePlaylistRecords(olderLocal, newerRemote);
    assert.equal(preserveNewer.name, 'Roadtrip Renamed');
    assert.equal(preserveNewer.version, 3);
    assert.deepEqual(
      preserveNewer.tracks.map((t) => t.title),
      ['Track B', 'Track C', 'Track A']
    );
  });

  it('queues offline mutations in outbox when navigator.onLine is false and deduplicates by playlistId', async () => {
    installMockBrowserGlobals(false);
    const pl = createPlaylistRecord({
      ownerUid: 'user-offline',
      name: 'Offline Mix',
      tracks: [toPlaylistTrackRecord({ title: 'Offline Song', link: 'https://example.com/off.mp3' })],
    });

    const res = await persistPlaylistToFirebaseWithRetry('user-offline', pl);
    assert.equal(res.synced, false);
    assert.equal(res.queued, true);

    const outbox = loadSyncOutbox();
    assert.equal(outbox.length, 1);
    assert.equal(outbox[0].playlistId, pl.id);
    assert.equal(outbox[0].op, 'upsert');

    // Enqueue delete for same playlist replaces previous pending op rather than duplicating
    enqueuePlaylistOutboxOp({ op: 'delete', playlistId: pl.id, uid: 'user-offline' });
    const updatedOutbox = loadSyncOutbox();
    assert.equal(updatedOutbox.length, 1);
    assert.equal(updatedOutbox[0].op, 'delete');

    saveCachedPlaylistsToStorage([pl]);
    assert.equal(loadCachedPlaylistsFromStorage().length, 1);
    saveSyncOutbox([]);
    assert.equal(loadSyncOutbox().length, 0);

    // Zero-interaction placeholder UID offline queuing returns offline=true, failed=false
    const pendingRes = await persistPlaylistToFirebaseWithRetry('local_pending', pl);
    assert.equal(pendingRes.synced, false);
    assert.equal(pendingRes.queued, true);
    assert.equal(pendingRes.offline, true);
    assert.equal(pendingRes.failed, false);
    const pendingOutbox = loadSyncOutbox();
    assert.equal(pendingOutbox.length, 1);
    assert.equal(pendingOutbox[0].uid, 'local_pending');
    assert.equal(pendingOutbox[0].playlist?.ownerUid, 'local_pending');
    saveSyncOutbox([]);
  });

  it('collects and migrates browser-stored pre-Firebase playlists without duplicates', async () => {
    const gdriveId = '1MyDriveSongIdAbCdEfGhIjKl';
    localStorage.setItem('shadow_music_playlists', JSON.stringify(['All', 'Coding Beats']));
    localStorage.setItem(
      'shadow_gdrive_tracks',
      JSON.stringify([
        {
          id: `gdrive-${gdriveId}`,
          fileId: gdriveId,
          title: 'Deep Focus',
          artist: 'Shadow',
          playlists: ['Coding Beats', 'Favorite'],
        },
        {
          id: 'dup-same-drive',
          link: `https://drive.google.com/file/d/${gdriveId}/view`,
          title: 'Deep Focus Duplicate',
          artist: 'Shadow',
          playlists: ['Coding Beats'],
        },
      ])
    );
    localStorage.setItem('shadow_music_recent', JSON.stringify([`gdrive-${gdriveId}`]));
    localStorage.setItem(
      'shadow_custom_tracks_data',
      JSON.stringify([
        { id: '1PortalDriveFile123456789', name: 'Portal Intro', desc: 'Shadow', type: 'drive' },
      ])
    );

    const { playlists, sourcesScanned } = await collectLegacyAndBrowserPlaylists('user-migrated');
    assert.ok(sourcesScanned.includes('localStorage:shadow_gdrive_tracks'));
    assert.ok(sourcesScanned.includes('localStorage:shadow_music_playlists'));
    assert.ok(sourcesScanned.includes('localStorage:shadow_music_recent'));
    assert.ok(sourcesScanned.includes('localStorage:shadow_custom_tracks_data'));

    const coding = playlists.find((p) => p.name === 'Coding Beats');
    assert.ok(coding);
    assert.equal(coding.tracks.length, 1); // duplicate Drive track collapsed
    assert.equal(coding.tracks[0].streamUrl, `/api/drive/audio-stream?fileId=${gdriveId}`);

    const fav = playlists.find((p) => p.id === 'sys_favorite');
    assert.ok(fav);
    assert.equal(fav.tracks.length, 1);

    const recent = playlists.find((p) => p.id === 'sys_recent');
    assert.ok(recent);
    assert.equal(recent.tracks.length, 1);

    const portal = playlists.find((p) => p.name === 'Portal Soundtracks');
    assert.ok(portal);
    assert.equal(portal.tracks[0].streamUrl, '/api/drive/audio-stream?fileId=1PortalDriveFile123456789');

    // Also test canonical key consistency
    assert.equal(
      getTrackCanonicalKey(coding.tracks[0]),
      `gdrive:${gdriveId}`
    );
    const dedup = deduplicateTracksPreserveOrder([coding.tracks[0], coding.tracks[0]]);
    assert.equal(dedup.length, 1);
  });
});
