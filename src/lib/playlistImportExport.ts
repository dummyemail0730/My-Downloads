export interface ImportedPlaylistTrack {
  title: string;
  artist: string;
  duration: string;
  link: string;
  streamUrl?: string;
  fileId?: string;
  image?: string;
  isDrive?: boolean;
  protocol?: string;
  size?: string;
  quality?: string;
}

export interface ParsedExternalPlaylist {
  name: string;
  description: string;
  artworkUrl: string;
  source: string;
  externalSourceId?: string;
  tracks: ImportedPlaylistTrack[];
  warnings: string[];
}

export interface ExternalSourceAccessCheck {
  supported: boolean;
  kind: 'm3u' | 'pls' | 'xspf' | 'json' | 'csv' | 'gdrive_folder' | 'gdrive_file' | 'audio_url' | 'inaccessible_external';
  reason?: string;
}

export function extractDriveFileIdFromRef(input: string): string | null {
  if (!input || typeof input !== 'string') return null;
  const str = input.trim();
  if (str.startsWith('gdrive-')) {
    const raw = str.slice('gdrive-'.length);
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

export function extractDriveFolderIdFromRef(input: string): string | null {
  if (!input || typeof input !== 'string') return null;
  const str = input.trim();
  const match =
    str.match(/\/folders\/([a-zA-Z0-9_-]+)/) ||
    str.match(/[?&]folderId=([a-zA-Z0-9_-]+)/);
  if (match && match[1] && match[1].length > 8) {
    return match[1];
  }
  return null;
}

export function parseTitleAndArtistString(raw: string): { title: string; artist: string } {
  const cleaned = String(raw || '')
    .replace(/\.(mp3|flac|m4a|wav|ogg|aac|wma|opus|aiff)$/i, '')
    .replace(/^[0-9]{1,3}\s*[\.\-–—]\s*/, '')
    .trim();
  if (!cleaned) return { title: 'Untitled Track', artist: 'External Audio' };

  const dashParts = cleaned.split(/\s+[-–—]\s+/);
  if (dashParts.length >= 2) {
    return {
      artist: dashParts[0].trim() || 'External Audio',
      title: dashParts.slice(1).join(' - ').trim() || cleaned,
    };
  }
  return { title: cleaned, artist: 'External Audio' };
}

export function formatSecondsToDuration(secondsRaw: number | string | undefined): string {
  const sec = typeof secondsRaw === 'number' ? secondsRaw : parseInt(String(secondsRaw || ''), 10);
  if (!Number.isFinite(sec) || sec <= 0) return '03:45';
  const mins = Math.floor(sec / 60);
  const rem = Math.floor(sec % 60);
  return `${mins.toString().padStart(2, '0')}:${rem.toString().padStart(2, '0')}`;
}

export function detectExternalSourceAccess(rawInput: string): ExternalSourceAccessCheck {
  const trimmed = rawInput.trim();
  const lower = trimmed.toLowerCase();

  if (extractDriveFolderIdFromRef(trimmed)) {
    return { supported: true, kind: 'gdrive_folder' };
  }
  if (/open\.spotify\.com|spotify:playlist:/i.test(lower)) {
    return {
      supported: false,
      kind: 'inaccessible_external',
      reason:
        'Spotify playlist API access is not configured in this app. Export your Spotify playlist as JSON, CSV, or M3U and import the file or paste its contents here.',
    };
  }
  if (/music\.apple\.com|itunes\.apple\.com/i.test(lower)) {
    return {
      supported: false,
      kind: 'inaccessible_external',
      reason:
        'Apple Music library API is not accessible without Apple MusicKit credentials. Export the playlist as M3U, XML/XSPF, or JSON and import it here.',
    };
  }
  if (/soundcloud\.com|tidal\.com|deezer\.com|music\.youtube\.com\/playlist/i.test(lower)) {
    return {
      supported: false,
      kind: 'inaccessible_external',
      reason:
        'Direct external streaming service playlist API is not configured or accessible from the browser. Export your playlist as M3U/M3U8, PLS, XSPF, CSV, or JSON and import it here, or sync via Google Drive.',
    };
  }
  if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
    return { supported: true, kind: 'json' };
  }
  if (/#EXTM3U|#EXTINF/i.test(trimmed)) {
    return { supported: true, kind: 'm3u' };
  }
  if (/^\[playlist\]/im.test(trimmed)) {
    return { supported: true, kind: 'pls' };
  }
  if (/<playlist[\s>]/i.test(trimmed) && /<trackList>/i.test(trimmed)) {
    return { supported: true, kind: 'xspf' };
  }
  if (extractDriveFileIdFromRef(trimmed)) {
    return { supported: true, kind: 'gdrive_file' };
  }
  if (/^https?:\/\/.+/i.test(trimmed)) {
    return { supported: true, kind: 'audio_url' };
  }
  return { supported: true, kind: 'csv' };
}

function buildTrackFromUrl(
  rawUrl: string,
  overrides?: Partial<ImportedPlaylistTrack>
): ImportedPlaylistTrack {
  const cleanUrl = rawUrl.trim();
  const driveId = extractDriveFileIdFromRef(cleanUrl);
  const urlBase = cleanUrl.split('?')[0].split('/').pop() || cleanUrl;
  const decodedName = (() => {
    try {
      return decodeURIComponent(urlBase);
    } catch {
      return urlBase;
    }
  })();
  const fallbackParsed = parseTitleAndArtistString(decodedName);

  const isFirebaseStorage = /firebasestorage\.googleapis\.com|^gs:\/\//i.test(cleanUrl);
  const protocol = driveId
    ? 'GDRIVE_STREAM'
    : isFirebaseStorage
      ? 'FIREBASE_STORAGE'
      : 'EXTERNAL_AUDIO';

  return {
    title: (overrides?.title || fallbackParsed.title || 'Untitled Track').trim().slice(0, 200),
    artist: (overrides?.artist || fallbackParsed.artist || 'External Audio').trim().slice(0, 160),
    duration: (overrides?.duration || '03:45').trim().slice(0, 32),
    link: cleanUrl.slice(0, 512),
    streamUrl: driveId
      ? `/api/drive/audio-stream?fileId=${driveId}`
      : (overrides?.streamUrl || cleanUrl).slice(0, 512),
    fileId: driveId || overrides?.fileId,
    image: (overrides?.image || '').slice(0, 512),
    isDrive: Boolean(driveId),
    protocol,
    size: overrides?.size || (isFirebaseStorage ? 'Firebase Audio' : driveId ? 'Drive Audio' : 'External URL'),
    quality: overrides?.quality || 'MP3 [320KBPS]',
  };
}

export function parseM3UPlaylist(content: string, fallbackName = 'Imported M3U Playlist'): ParsedExternalPlaylist {
  const lines = content.split(/\r?\n/).map((l) => l.trim());
  const tracks: ImportedPlaylistTrack[] = [];
  const warnings: string[] = [];

  let playlistName = fallbackName;
  let playlistArt = '';
  let pendingTitle = '';
  let pendingArtist = '';
  let pendingDuration = '03:45';
  let pendingImage = '';

  for (const line of lines) {
    if (!line || line === '#EXTM3U') continue;
    if (line.startsWith('#PLAYLIST:')) {
      const n = line.slice('#PLAYLIST:'.length).trim();
      if (n) playlistName = n;
      continue;
    }
    if (line.startsWith('#EXTIMG:')) {
      const img = line.slice('#EXTIMG:'.length).trim();
      if (!playlistArt && img) playlistArt = img;
      pendingImage = img;
      continue;
    }
    if (line.startsWith('#EXTINF:')) {
      const body = line.slice('#EXTINF:'.length);
      const commaIdx = body.indexOf(',');
      const durPart = commaIdx >= 0 ? body.slice(0, commaIdx).trim().split(' ')[0] : '';
      const labelPart = commaIdx >= 0 ? body.slice(commaIdx + 1).trim() : '';
      const sec = parseInt(durPart, 10);
      pendingDuration = formatSecondsToDuration(sec);
      if (labelPart) {
        const parsed = parseTitleAndArtistString(labelPart);
        pendingTitle = parsed.title;
        pendingArtist = parsed.artist;
      }
      continue;
    }
    if (line.startsWith('#')) continue;

    if (/^(https?:\/\/|gs:\/\/|\/api\/|gdrive-)/i.test(line) || extractDriveFileIdFromRef(line)) {
      tracks.push(
        buildTrackFromUrl(line, {
          title: pendingTitle || undefined,
          artist: pendingArtist || undefined,
          duration: pendingDuration,
          image: pendingImage || undefined,
        })
      );
    } else {
      warnings.push(`Skipped local filesystem path "${line}" (no playable URL/Drive ID).`);
    }

    pendingTitle = '';
    pendingArtist = '';
    pendingDuration = '03:45';
    pendingImage = '';
  }

  return {
    name: playlistName.slice(0, 120),
    description: 'Imported from M3U/M3U8 playlist',
    artworkUrl: playlistArt.slice(0, 1024),
    source: 'imported_m3u',
    tracks,
    warnings,
  };
}

export function parsePLSPlaylist(content: string, fallbackName = 'Imported PLS Playlist'): ParsedExternalPlaylist {
  const lines = content.split(/\r?\n/).map((l) => l.trim());
  const fileMap = new Map<string, string>();
  const titleMap = new Map<string, string>();
  const lengthMap = new Map<string, string>();
  const warnings: string[] = [];

  for (const line of lines) {
    if (!line || line.startsWith('[') || line.startsWith(';')) continue;
    const eqIdx = line.indexOf('=');
    if (eqIdx === -1) continue;
    const key = line.slice(0, eqIdx).trim();
    const val = line.slice(eqIdx + 1).trim();

    const fileMatch = key.match(/^File(\d+)$/i);
    const titleMatch = key.match(/^Title(\d+)$/i);
    const lenMatch = key.match(/^Length(\d+)$/i);
    if (fileMatch) fileMap.set(fileMatch[1], val);
    else if (titleMatch) titleMap.set(titleMatch[1], val);
    else if (lenMatch) lengthMap.set(lenMatch[1], val);
  }

  const indices = Array.from(fileMap.keys()).sort((a, b) => Number(a) - Number(b));
  const tracks: ImportedPlaylistTrack[] = [];
  for (const idx of indices) {
    const fileUrl = fileMap.get(idx) || '';
    if (!/^(https?:\/\/|gs:\/\/|\/api\/|gdrive-)/i.test(fileUrl) && !extractDriveFileIdFromRef(fileUrl)) {
      warnings.push(`Skipped non-URL PLS entry #${idx}: "${fileUrl}"`);
      continue;
    }
    const rawTitle = titleMap.get(idx) || '';
    const parsed = rawTitle ? parseTitleAndArtistString(rawTitle) : undefined;
    tracks.push(
      buildTrackFromUrl(fileUrl, {
        title: parsed?.title,
        artist: parsed?.artist,
        duration: formatSecondsToDuration(lengthMap.get(idx)),
      })
    );
  }

  return {
    name: fallbackName.slice(0, 120),
    description: 'Imported from PLS playlist',
    artworkUrl: '',
    source: 'imported_pls',
    tracks,
    warnings,
  };
}

export function parseXSPFPlaylist(content: string, fallbackName = 'Imported XSPF Playlist'): ParsedExternalPlaylist {
  const extractTag = (xml: string, tag: string): string => {
    const m = xml.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)<\\/${tag}>`, 'i'));
    if (!m) return '';
    return m[1].replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1').trim();
  };

  const playlistName = extractTag(content, 'title') || fallbackName;
  const description = extractTag(content, 'annotation') || extractTag(content, 'info') || 'Imported from XSPF playlist';
  const artworkUrl = extractTag(content, 'image');

  const tracks: ImportedPlaylistTrack[] = [];
  const warnings: string[] = [];
  const trackMatches = content.match(/<track\b[^>]*>[\s\S]*?<\/track>/gi) || [];

  for (const block of trackMatches) {
    const location = extractTag(block, 'location');
    if (!location) continue;
    if (!/^(https?:\/\/|gs:\/\/|\/api\/|gdrive-)/i.test(location) && !extractDriveFileIdFromRef(location)) {
      warnings.push(`Skipped non-URL XSPF track location "${location}"`);
      continue;
    }
    const title = extractTag(block, 'title');
    const artist = extractTag(block, 'creator') || extractTag(block, 'album');
    const img = extractTag(block, 'image');
    const durMs = parseInt(extractTag(block, 'duration'), 10);
    tracks.push(
      buildTrackFromUrl(location, {
        title: title || undefined,
        artist: artist || undefined,
        duration: Number.isFinite(durMs) && durMs > 0 ? formatSecondsToDuration(Math.round(durMs / 1000)) : '03:45',
        image: img || undefined,
      })
    );
  }

  return {
    name: playlistName.slice(0, 120),
    description: description.slice(0, 500),
    artworkUrl: artworkUrl.slice(0, 1024),
    source: 'imported_xspf',
    tracks,
    warnings,
  };
}

export function parseJSONPlaylist(content: string, fallbackName = 'Imported JSON Playlist'): ParsedExternalPlaylist {
  const parsed = JSON.parse(content);
  const warnings: string[] = [];

  const rootObj = Array.isArray(parsed) ? { name: fallbackName, tracks: parsed } : parsed;
  const rawTracks: any[] = Array.isArray(rootObj?.tracks)
    ? rootObj.tracks
    : Array.isArray(rootObj?.items)
      ? rootObj.items
      : Array.isArray(rootObj?.songs)
        ? rootObj.songs
        : [];

  const name = String(rootObj?.name || rootObj?.title || fallbackName).trim() || fallbackName;
  const description = String(rootObj?.description || 'Imported from JSON playlist').trim();
  const artworkUrl = String(rootObj?.artworkUrl || rootObj?.artwork || rootObj?.image || rootObj?.cover || '').trim();
  const externalSourceId = rootObj?.id ? String(rootObj.id).slice(0, 256) : undefined;

  const tracks: ImportedPlaylistTrack[] = [];
  for (const entry of rawTracks) {
    if (!entry || typeof entry !== 'object') continue;
    const item = entry.track && typeof entry.track === 'object' ? entry.track : entry;
    const refUrl = String(item.streamUrl || item.link || item.url || item.src || item.location || (item.fileId ? `https://drive.google.com/file/d/${item.fileId}/view` : '')).trim();
    if (!refUrl) {
      if (item.title || item.name) {
        warnings.push(`Skipped "${item.title || item.name}" — no playable audio URL or Google Drive ID.`);
      }
      continue;
    }

    const artistName =
      typeof item.artist === 'string'
        ? item.artist
        : Array.isArray(item.artists)
          ? item.artists.map((a: any) => a?.name || a).filter(Boolean).join(', ')
          : 'External Audio';

    const durStr =
      typeof item.duration === 'string'
        ? item.duration
        : typeof item.duration_ms === 'number'
          ? formatSecondsToDuration(Math.round(item.duration_ms / 1000))
          : typeof item.duration === 'number'
            ? formatSecondsToDuration(item.duration)
            : '03:45';

    tracks.push(
      buildTrackFromUrl(refUrl, {
        title: String(item.title || item.name || '').trim() || undefined,
        artist: artistName || undefined,
        duration: durStr,
        image: String(item.image || item.artworkUrl || item.cover || '').trim() || undefined,
        fileId: item.fileId ? String(item.fileId) : undefined,
        quality: item.quality ? String(item.quality) : undefined,
        size: item.size ? String(item.size) : undefined,
      })
    );
  }

  return {
    name: name.slice(0, 120),
    description: description.slice(0, 500),
    artworkUrl: artworkUrl.slice(0, 1024),
    source: 'imported_json',
    externalSourceId,
    tracks,
    warnings,
  };
}

export function parseExternalPlaylistContent(
  rawContent: string,
  filenameOrHint = 'Imported Playlist'
): ParsedExternalPlaylist {
  const content = rawContent.trim();
  const baseName = filenameOrHint.replace(/\.(m3u8?|pls|xspf|json|csv|txt)$/i, '').trim() || 'Imported Playlist';

  const check = detectExternalSourceAccess(content);
  if (!check.supported) {
    throw new Error(check.reason || 'External playlist source is inaccessible.');
  }

  if (check.kind === 'json' || filenameOrHint.toLowerCase().endsWith('.json')) {
    return parseJSONPlaylist(content, baseName);
  }
  if (check.kind === 'm3u' || /\.m3u8?$/i.test(filenameOrHint)) {
    return parseM3UPlaylist(content, baseName);
  }
  if (check.kind === 'pls' || /\.pls$/i.test(filenameOrHint)) {
    return parsePLSPlaylist(content, baseName);
  }
  if (check.kind === 'xspf' || /\.xspf$/i.test(filenameOrHint)) {
    return parseXSPFPlaylist(content, baseName);
  }

  // Fallback: line-by-line URL / CSV list ("Title,Artist,URL" or one URL per line)
  const lines = content.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const tracks: ImportedPlaylistTrack[] = [];
  const warnings: string[] = [];

  for (const line of lines) {
    if (/^title\s*,\s*artist/i.test(line)) continue;
    const csvParts = line.includes(',') ? line.split(',').map((p) => p.trim()) : null;
    if (csvParts && csvParts.length >= 3 && /^(https?:\/\/|gs:\/\/|\/api\/)/i.test(csvParts[2])) {
      tracks.push(
        buildTrackFromUrl(csvParts[2], {
          title: csvParts[0],
          artist: csvParts[1],
        })
      );
      continue;
    }
    if (/^(https?:\/\/|gs:\/\/|\/api\/|gdrive-)/i.test(line) || extractDriveFileIdFromRef(line)) {
      tracks.push(buildTrackFromUrl(line));
    } else {
      warnings.push(`Skipped unrecognized line: "${line.slice(0, 60)}"`);
    }
  }

  return {
    name: baseName.slice(0, 120),
    description: 'Imported from text/CSV tracklist',
    artworkUrl: '',
    source: 'imported_csv',
    tracks,
    warnings,
  };
}
