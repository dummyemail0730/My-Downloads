export interface AppBrandSpec {
  id: string;
  keywords: string[];
  domain?: string;
  localThumbnail?: string;
  badgeCode: string;
  primaryColor: string;
  secondaryColor: string;
  emblemType?: 'windows' | 'office' | 'adobe' | 'utorrent' | 'cpu' | 'gpu' | 'usb' | 'ram' | 'toolkit' | 'code' | 'cms' | 'chip' | 'monogram';
}

export interface ResolvedAppThumbnail {
  primarySrc: string;
  officialLogoSrc: string | null;
  fallbackSvgSrc: string;
  isArtworkHero: boolean;
  primaryColor: string;
  secondaryColor: string;
  badgeCode: string;
}

const GENERIC_FILE_HOST_DOMAINS = new Set([
  'drive.google.com',
  'docs.google.com',
  'mega.nz',
  'mediafire.com',
  'www.mediafire.com',
  'dropbox.com',
  'www.dropbox.com',
  '1drv.ms',
  'onedrive.live.com',
  'pixeldrain.com',
  'gofile.io',
  'terabox.com',
  'workupload.com',
  'github.com',
]);

const LEGACY_WALLPAPER_FILENAMES = [
  'shadow_on_roof',
  'shadow_dark_blade',
  'shadow_mysterious_aura',
  'shadow_moon_rain',
  'shadow_neon_electricity',
  'shadow_clock_tower',
];

const APP_BRAND_CATALOG: AppBrandSpec[] = [
  // Built-in Software
  {
    id: 'win11',
    keywords: ['windows 11', 'win11', 'w11'],
    domain: 'microsoft.com',
    localThumbnail: '/assets/thumbnails/sw-win11.webp',
    badgeCode: 'W11',
    primaryColor: '#00a4ef',
    secondaryColor: '#2563eb',
    emblemType: 'windows',
  },
  {
    id: 'win10',
    keywords: ['windows 10', 'win10', 'w10'],
    domain: 'microsoft.com',
    localThumbnail: '/assets/thumbnails/sw-win10.webp',
    badgeCode: 'W10',
    primaryColor: '#0078d4',
    secondaryColor: '#06b6d4',
    emblemType: 'windows',
  },
  {
    id: 'office',
    keywords: ['microsoft office', 'office', 'word', 'excel', 'powerpoint'],
    domain: 'office.com',
    localThumbnail: '/assets/thumbnails/sw-office.webp',
    badgeCode: 'M365',
    primaryColor: '#eb3c00',
    secondaryColor: '#f59e0b',
    emblemType: 'office',
  },
  {
    id: 'omniscript',
    keywords: ['omni script', 'omniscript'],
    localThumbnail: '/assets/thumbnails/sw-omniscript.webp',
    badgeCode: '</>',
    primaryColor: '#a855f7',
    secondaryColor: '#6366f1',
    emblemType: 'code',
  },
  {
    id: 'aethercms',
    keywords: ['aether cms', 'aethercms'],
    localThumbnail: '/assets/thumbnails/sw-aethercms.webp',
    badgeCode: 'CMS',
    primaryColor: '#22d3ee',
    secondaryColor: '#3b82f6',
    emblemType: 'cms',
  },
  {
    id: 'photoshop',
    keywords: ['photoshop', 'adobe photoshop'],
    domain: 'adobe.com',
    localThumbnail: '/assets/thumbnails/sw-photoshop.webp',
    badgeCode: 'Ps',
    primaryColor: '#31a8ff',
    secondaryColor: '#001e36',
    emblemType: 'adobe',
  },

  // Built-in Tools
  {
    id: 'utorrent',
    keywords: ['utorrent', 'utorrent web'],
    domain: 'utorrent.com',
    localThumbnail: '/assets/thumbnails/tool-utorrent-web.webp',
    badgeCode: 'µT',
    primaryColor: '#22c55e',
    secondaryColor: '#10b981',
    emblemType: 'utorrent',
  },
  {
    id: 'technical-toolkit',
    keywords: ['technical toolkit', 'winpe', 'maintenance toolkit'],
    localThumbnail: '/assets/thumbnails/tool-technical-toolkit.webp',
    badgeCode: 'PE',
    primaryColor: '#06b6d4',
    secondaryColor: '#3b82f6',
    emblemType: 'toolkit',
  },
  {
    id: 'cpu-z',
    keywords: ['cpu-z', 'cpuz', 'cpuid'],
    domain: 'cpuid.com',
    localThumbnail: '/assets/thumbnails/tool-cpu-z.webp',
    badgeCode: 'CPU',
    primaryColor: '#a855f7',
    secondaryColor: '#6366f1',
    emblemType: 'cpu',
  },
  {
    id: 'ddu',
    keywords: ['ddu', 'display driver uninstaller', 'wagnardsoft'],
    domain: 'wagnardsoft.com',
    localThumbnail: '/assets/thumbnails/tool-ddu.webp',
    badgeCode: 'DDU',
    primaryColor: '#22d3ee',
    secondaryColor: '#10b981',
    emblemType: 'gpu',
  },
  {
    id: 'rufus',
    keywords: ['rufus', 'bootable usb'],
    domain: 'rufus.ie',
    localThumbnail: '/assets/thumbnails/tool-rufus.webp',
    badgeCode: 'RUF',
    primaryColor: '#38bdf8',
    secondaryColor: '#1d4ed8',
    emblemType: 'usb',
  },
  {
    id: 'memtest86',
    keywords: ['memtest86', 'memtest'],
    domain: 'memtest86.com',
    localThumbnail: '/assets/thumbnails/tool-memtest86.webp',
    badgeCode: 'RAM',
    primaryColor: '#e879f9',
    secondaryColor: '#22d3ee',
    emblemType: 'ram',
  },
  {
    id: '3dp-chip',
    keywords: ['3dp chip', '3dp'],
    domain: '3dpchip.com',
    badgeCode: '3DP',
    primaryColor: '#38bdf8',
    secondaryColor: '#0ea5e9',
    emblemType: 'chip',
  },

  // Popular Software & Utilities for Newly Added Apps
  { id: 'chrome', keywords: ['chrome', 'google chrome'], domain: 'google.com', badgeCode: 'CHR', primaryColor: '#4285f4', secondaryColor: '#34a853' },
  { id: 'firefox', keywords: ['firefox', 'mozilla'], domain: 'mozilla.org', badgeCode: 'FF', primaryColor: '#ff7139', secondaryColor: '#9059ff' },
  { id: 'brave', keywords: ['brave'], domain: 'brave.com', badgeCode: 'BRV', primaryColor: '#fb542b', secondaryColor: '#a855f7' },
  { id: 'edge', keywords: ['microsoft edge', 'edge'], domain: 'microsoft.com', badgeCode: 'EDG', primaryColor: '#0078d4', secondaryColor: '#22d3ee' },
  { id: 'opera', keywords: ['opera'], domain: 'opera.com', badgeCode: 'OPR', primaryColor: '#ff1b2d', secondaryColor: '#a855f7' },
  { id: 'vlc', keywords: ['vlc', 'videolan'], domain: 'videolan.org', badgeCode: 'VLC', primaryColor: '#ff8800', secondaryColor: '#f59e0b' },
  { id: 'obs', keywords: ['obs', 'obs studio'], domain: 'obsproject.com', badgeCode: 'OBS', primaryColor: '#38bdf8', secondaryColor: '#6366f1' },
  { id: 'discord', keywords: ['discord'], domain: 'discord.com', badgeCode: 'DSC', primaryColor: '#5865f2', secondaryColor: '#818cf8' },
  { id: 'steam', keywords: ['steam'], domain: 'steampowered.com', badgeCode: 'STM', primaryColor: '#1b2838', secondaryColor: '#66c0f4' },
  { id: 'epic', keywords: ['epic games'], domain: 'epicgames.com', badgeCode: 'EPC', primaryColor: '#38bdf8', secondaryColor: '#64748b' },
  { id: 'spotify', keywords: ['spotify'], domain: 'spotify.com', badgeCode: 'SPT', primaryColor: '#1db954', secondaryColor: '#10b981' },
  { id: 'vscode', keywords: ['vs code', 'vscode', 'visual studio code'], domain: 'code.visualstudio.com', badgeCode: 'VSC', primaryColor: '#007acc', secondaryColor: '#38bdf8' },
  { id: 'visualstudio', keywords: ['visual studio'], domain: 'visualstudio.microsoft.com', badgeCode: 'VS', primaryColor: '#a855f7', secondaryColor: '#6366f1' },
  { id: 'git', keywords: ['git for windows', 'git'], domain: 'git-scm.com', badgeCode: 'GIT', primaryColor: '#f05032', secondaryColor: '#fb923c' },
  { id: 'python', keywords: ['python'], domain: 'python.org', badgeCode: 'PY', primaryColor: '#3776ab', secondaryColor: '#ffd343' },
  { id: 'nodejs', keywords: ['node.js', 'nodejs', 'node'], domain: 'nodejs.org', badgeCode: 'JS', primaryColor: '#5fa04e', secondaryColor: '#22c55e' },
  { id: 'winrar', keywords: ['winrar', 'rarlab'], domain: 'win-rar.com', badgeCode: 'RAR', primaryColor: '#a855f7', secondaryColor: '#3b82f6' },
  { id: '7zip', keywords: ['7-zip', '7zip'], domain: '7-zip.org', badgeCode: '7z', primaryColor: '#38bdf8', secondaryColor: '#0284c7' },
  { id: 'ccleaner', keywords: ['ccleaner'], domain: 'ccleaner.com', badgeCode: 'CC', primaryColor: '#e11d48', secondaryColor: '#fb7185' },
  { id: 'malwarebytes', keywords: ['malwarebytes'], domain: 'malwarebytes.com', badgeCode: 'MB', primaryColor: '#0066ff', secondaryColor: '#38bdf8' },
  { id: 'hwmonitor', keywords: ['hwmonitor'], domain: 'cpuid.com', badgeCode: 'HWM', primaryColor: '#0ea5e9', secondaryColor: '#6366f1', emblemType: 'cpu' },
  { id: 'hwinfo', keywords: ['hwinfo'], domain: 'hwinfo.com', badgeCode: 'HWI', primaryColor: '#22d3ee', secondaryColor: '#3b82f6', emblemType: 'cpu' },
  { id: 'gpu-z', keywords: ['gpu-z', 'gpuz', 'techpowerup'], domain: 'techpowerup.com', badgeCode: 'GPU', primaryColor: '#ef4444', secondaryColor: '#f97316', emblemType: 'gpu' },
  { id: 'crystaldisk', keywords: ['crystaldisk', 'crystal disk'], domain: 'crystalmark.info', badgeCode: 'CDI', primaryColor: '#06b6d4', secondaryColor: '#3b82f6' },
  { id: 'speccy', keywords: ['speccy'], domain: 'ccleaner.com', badgeCode: 'SPC', primaryColor: '#10b981', secondaryColor: '#22d3ee' },
  { id: 'anydesk', keywords: ['anydesk'], domain: 'anydesk.com', badgeCode: 'AD', primaryColor: '#ef443b', secondaryColor: '#f87171' },
  { id: 'teamviewer', keywords: ['teamviewer'], domain: 'teamviewer.com', badgeCode: 'TV', primaryColor: '#008ff8', secondaryColor: '#38bdf8' },
  { id: 'parsec', keywords: ['parsec'], domain: 'parsec.app', badgeCode: 'PRS', primaryColor: '#2563eb', secondaryColor: '#ec4899' },
  { id: 'gimp', keywords: ['gimp'], domain: 'gimp.org', badgeCode: 'GMP', primaryColor: '#f59e0b', secondaryColor: '#78716c' },
  { id: 'blender', keywords: ['blender'], domain: 'blender.org', badgeCode: 'BLD', primaryColor: '#ea7600', secondaryColor: '#3b82f6' },
  { id: 'audacity', keywords: ['audacity'], domain: 'audacityteam.org', badgeCode: 'AUD', primaryColor: '#38bdf8', secondaryColor: '#f59e0b' },
  { id: 'handbrake', keywords: ['handbrake'], domain: 'handbrake.fr', badgeCode: 'HB', primaryColor: '#f97316', secondaryColor: '#38bdf8' },
  { id: 'qbittorrent', keywords: ['qbittorrent'], domain: 'qbittorrent.org', badgeCode: 'qBT', primaryColor: '#3b82f6', secondaryColor: '#60a5fa' },
  { id: 'notepadpp', keywords: ['notepad++', 'notepad plus'], domain: 'notepad-plus-plus.org', badgeCode: 'N++', primaryColor: '#84cc16', secondaryColor: '#22c55e' },
  { id: 'sublime', keywords: ['sublime'], domain: 'sublimetext.com', badgeCode: 'ST', primaryColor: '#f97316', secondaryColor: '#fb923c' },
  { id: 'virtualbox', keywords: ['virtualbox'], domain: 'virtualbox.org', badgeCode: 'VBox', primaryColor: '#1d4ed8', secondaryColor: '#38bdf8' },
  { id: 'vmware', keywords: ['vmware'], domain: 'vmware.com', badgeCode: 'VMW', primaryColor: '#0ea5e9', secondaryColor: '#6366f1' },
  { id: 'docker', keywords: ['docker'], domain: 'docker.com', badgeCode: 'DCK', primaryColor: '#2496ed', secondaryColor: '#38bdf8' },
  { id: 'postman', keywords: ['postman'], domain: 'postman.com', badgeCode: 'PM', primaryColor: '#ff6c37', secondaryColor: '#fb923c' },
  { id: 'illustrator', keywords: ['illustrator', 'adobe illustrator'], domain: 'adobe.com', badgeCode: 'Ai', primaryColor: '#ff9a00', secondaryColor: '#330000', emblemType: 'adobe' },
  { id: 'premiere', keywords: ['premiere', 'premiere pro'], domain: 'adobe.com', badgeCode: 'Pr', primaryColor: '#9999ff', secondaryColor: '#00005b', emblemType: 'adobe' },
  { id: 'aftereffects', keywords: ['after effects'], domain: 'adobe.com', badgeCode: 'Ae', primaryColor: '#9999ff', secondaryColor: '#00005b', emblemType: 'adobe' },
  { id: 'acrobat', keywords: ['acrobat', 'adobe acrobat'], domain: 'adobe.com', badgeCode: 'PDF', primaryColor: '#ef4444', secondaryColor: '#dc2626', emblemType: 'adobe' },
  { id: 'nvidia', keywords: ['nvidia', 'geforce', 'cuda'], domain: 'nvidia.com', badgeCode: 'NV', primaryColor: '#76b900', secondaryColor: '#22c55e', emblemType: 'gpu' },
  { id: 'amd', keywords: ['amd', 'radeon', 'adrenalin', 'ryzen'], domain: 'amd.com', badgeCode: 'AMD', primaryColor: '#ed1c24', secondaryColor: '#f97316', emblemType: 'cpu' },
  { id: 'intel', keywords: ['intel'], domain: 'intel.com', badgeCode: 'INT', primaryColor: '#0068b5', secondaryColor: '#38bdf8', emblemType: 'cpu' },
  { id: 'ventoy', keywords: ['ventoy'], domain: 'ventoy.net', badgeCode: 'VNT', primaryColor: '#22d3ee', secondaryColor: '#3b82f6', emblemType: 'usb' },
  { id: 'etcher', keywords: ['balena', 'etcher'], domain: 'etcher.balena.io', badgeCode: 'BAL', primaryColor: '#1496e1', secondaryColor: '#22d3ee', emblemType: 'usb' },
  { id: 'powertoys', keywords: ['powertoys'], domain: 'microsoft.com', badgeCode: 'PT', primaryColor: '#38bdf8', secondaryColor: '#a855f7', emblemType: 'windows' },
  { id: 'sharex', keywords: ['sharex'], domain: 'getsharex.com', badgeCode: 'SX', primaryColor: '#0284c7', secondaryColor: '#22d3ee' },
  { id: 'revo', keywords: ['revo uninstaller', 'revo'], domain: 'revouninstaller.com', badgeCode: 'REV', primaryColor: '#0ea5e9', secondaryColor: '#ef4444' },
  { id: 'wiztree', keywords: ['wiztree'], domain: 'diskanalyzer.com', badgeCode: 'WIZ', primaryColor: '#38bdf8', secondaryColor: '#818cf8' },
  { id: 'everything', keywords: ['everything search', 'voidtools'], domain: 'voidtools.com', badgeCode: 'EVR', primaryColor: '#f97316', secondaryColor: '#fbbf24' },
  { id: 'bitdefender', keywords: ['bitdefender'], domain: 'bitdefender.com', badgeCode: 'BD', primaryColor: '#ed1c24', secondaryColor: '#a855f7' },
  { id: 'kaspersky', keywords: ['kaspersky'], domain: 'kaspersky.com', badgeCode: 'KSP', primaryColor: '#00a88e', secondaryColor: '#10b981' },
  { id: 'eset', keywords: ['eset', 'nod32'], domain: 'eset.com', badgeCode: 'EST', primaryColor: '#00a19b', secondaryColor: '#22d3ee' },
  { id: 'idm', keywords: ['internet download manager', 'idm'], domain: 'internetdownloadmanager.com', badgeCode: 'IDM', primaryColor: '#2563eb', secondaryColor: '#22c55e' },
  { id: 'telegram', keywords: ['telegram'], domain: 'telegram.org', badgeCode: 'TG', primaryColor: '#26a5e4', secondaryColor: '#38bdf8' },
  { id: 'zoom', keywords: ['zoom'], domain: 'zoom.us', badgeCode: 'ZM', primaryColor: '#2d8cff', secondaryColor: '#38bdf8' },
  { id: 'notion', keywords: ['notion'], domain: 'notion.so', badgeCode: 'NTN', primaryColor: '#e2e8f0', secondaryColor: '#64748b' },
  { id: 'figma', keywords: ['figma'], domain: 'figma.com', badgeCode: 'FIG', primaryColor: '#a259ff', secondaryColor: '#0acf83' },
  { id: 'davinci', keywords: ['davinci', 'resolve'], domain: 'blackmagicdesign.com', badgeCode: 'DVR', primaryColor: '#38bdf8', secondaryColor: '#f43f5e' },
];

const escapeXml = (str: string): string =>
  str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');

const deriveBadgeCode = (title: string): string => {
  const cleaned = title.replace(/[^a-zA-Z0-9\s]/g, ' ').trim();
  if (!cleaned) return 'APP';
  const words = cleaned.split(/\s+/).filter(Boolean);
  if (words.length >= 2) {
    return (words[0][0] + words[1][0] + (words[2]?.[0] || '')).toUpperCase().slice(0, 3);
  }
  return words[0].slice(0, 3).toUpperCase();
};

const extractOfficialDomain = (link?: string): string | null => {
  if (!link) return null;
  try {
    const url = new URL(link);
    const host = url.hostname.toLowerCase();
    if (!host || host === 'localhost') return null;
    if (GENERIC_FILE_HOST_DOMAINS.has(host)) return null;
    return host.replace(/^www\./, '');
  } catch {
    return null;
  }
};

const isUsableCustomImage = (image?: string): image is string => {
  if (!image || typeof image !== 'string') return false;
  const trimmed = image.trim();
  if (!trimmed) return false;
  if (LEGACY_WALLPAPER_FILENAMES.some((legacy) => trimmed.includes(legacy))) {
    return false;
  }
  return true;
};

const buildEmblemSvgFragment = (
  emblemType: AppBrandSpec['emblemType'],
  badgeCode: string,
  primary: string,
  secondary: string
): string => {
  switch (emblemType) {
    case 'windows':
      return `
        <g transform="translate(118, 40)">
          <rect x="0" y="0" width="38" height="38" rx="4" fill="${primary}" />
          <rect x="44" y="0" width="38" height="38" rx="4" fill="${primary}" />
          <rect x="0" y="44" width="38" height="38" rx="4" fill="${secondary}" />
          <rect x="44" y="44" width="38" height="38" rx="4" fill="${secondary}" />
        </g>`;
    case 'office':
      return `
        <g transform="translate(115, 34)">
          <rect x="0" y="18" width="38" height="38" rx="7" fill="#2b579a" stroke="#60a5fa" stroke-width="1.5"/>
          <text x="19" y="43" text-anchor="middle" fill="#fff" font-family="system-ui, sans-serif" font-weight="800" font-size="18">W</text>
          <rect x="26" y="42" width="38" height="38" rx="7" fill="#217346" stroke="#4ade80" stroke-width="1.5"/>
          <text x="45" y="67" text-anchor="middle" fill="#fff" font-family="system-ui, sans-serif" font-weight="800" font-size="18">X</text>
          <rect x="52" y="22" width="38" height="38" rx="7" fill="#d24726" stroke="#fb923c" stroke-width="1.5"/>
          <text x="71" y="47" text-anchor="middle" fill="#fff" font-family="system-ui, sans-serif" font-weight="800" font-size="18">P</text>
        </g>`;
    case 'adobe':
      return `
        <g transform="translate(118, 38)">
          <rect x="0" y="0" width="84" height="84" rx="16" fill="${secondary}" stroke="${primary}" stroke-width="3.5" />
          <text x="42" y="55" text-anchor="middle" fill="${primary}" font-family="system-ui, sans-serif" font-weight="900" font-size="38">${escapeXml(badgeCode)}</text>
        </g>`;
    case 'utorrent':
      return `
        <g transform="translate(120, 40)">
          <circle cx="40" cy="40" r="38" fill="${primary}" fill-opacity="0.2" stroke="${primary}" stroke-width="3.5"/>
          <text x="40" y="54" text-anchor="middle" fill="#4ade80" font-family="system-ui, sans-serif" font-weight="900" font-size="40">µ</text>
        </g>`;
    case 'cpu':
    case 'chip':
      return `
        <g transform="translate(116, 36)">
          <rect x="14" y="14" width="60" height="60" rx="8" fill="#0b1736" stroke="${primary}" stroke-width="3"/>
          <rect x="25" y="25" width="38" height="38" rx="4" fill="${secondary}" fill-opacity="0.28" stroke="${secondary}" stroke-width="1.8"/>
          <text x="44" y="50" text-anchor="middle" fill="#f8fafc" font-family="monospace" font-weight="800" font-size="14">${escapeXml(badgeCode)}</text>
        </g>`;
    case 'gpu':
      return `
        <g transform="translate(104, 46)">
          <rect x="0" y="0" width="112" height="62" rx="10" fill="#09152e" stroke="${primary}" stroke-width="2.5"/>
          <circle cx="34" cy="31" r="19" fill="#050b1c" stroke="${primary}" stroke-width="2.2"/>
          <circle cx="78" cy="31" r="19" fill="#050b1c" stroke="${secondary}" stroke-width="2.2"/>
          <circle cx="34" cy="31" r="5" fill="${primary}"/>
          <circle cx="78" cy="31" r="5" fill="${secondary}"/>
        </g>`;
    case 'usb':
      return `
        <g transform="translate(112, 46)">
          <rect x="0" y="16" width="26" height="30" rx="3" fill="#cbd5e1"/>
          <rect x="26" y="8" width="76" height="46" rx="8" fill="#081533" stroke="${primary}" stroke-width="2.5"/>
          <text x="64" y="36" text-anchor="middle" fill="#f8fafc" font-family="system-ui, sans-serif" font-weight="800" font-size="14">${escapeXml(badgeCode)}</text>
        </g>`;
    case 'ram':
      return `
        <g transform="translate(102, 44)">
          <rect x="0" y="6" width="116" height="50" rx="6" fill="#0b1430" stroke="${primary}" stroke-width="2.5"/>
          <rect x="6" y="6" width="104" height="7" rx="3" fill="${secondary}"/>
          <text x="58" y="40" text-anchor="middle" fill="#f8fafc" font-family="monospace" font-weight="800" font-size="15">${escapeXml(badgeCode)}</text>
        </g>`;
    case 'code':
      return `
        <g transform="translate(114, 38)">
          <rect x="0" y="0" width="92" height="80" rx="14" fill="#140c36" stroke="${primary}" stroke-width="3"/>
          <text x="46" y="51" text-anchor="middle" fill="#e9d5ff" font-family="monospace" font-weight="900" font-size="30">&lt;/&gt;</text>
        </g>`;
    case 'cms':
      return `
        <g transform="translate(108, 40)">
          <rect x="0" y="0" width="104" height="74" rx="10" fill="#071a38" stroke="${primary}" stroke-width="2.5"/>
          <rect x="10" y="12" width="84" height="12" rx="3" fill="${primary}" fill-opacity="0.35"/>
          <rect x="10" y="32" width="38" height="30" rx="4" fill="${secondary}" fill-opacity="0.35"/>
          <rect x="54" y="32" width="40" height="30" rx="4" fill="${primary}" fill-opacity="0.22"/>
        </g>`;
    case 'toolkit':
      return `
        <g transform="translate(114, 40)">
          <rect x="4" y="14" width="84" height="58" rx="9" fill="#081a3a" stroke="${primary}" stroke-width="2.8"/>
          <path d="M30 14 V6 H62 V14" fill="none" stroke="${primary}" stroke-width="3"/>
          <line x1="4" y1="36" x2="88" y2="36" stroke="${secondary}" stroke-width="2"/>
          <text x="46" y="57" text-anchor="middle" fill="#cffafe" font-family="monospace" font-weight="800" font-size="15">TOOLKIT</text>
        </g>`;
    default:
      return `
        <g transform="translate(118, 38)">
          <rect x="0" y="0" width="84" height="84" rx="20" fill="#061635" stroke="${primary}" stroke-width="3"/>
          <rect x="8" y="8" width="68" height="68" rx="14" fill="${secondary}" fill-opacity="0.18"/>
          <text x="42" y="53" text-anchor="middle" fill="#f8fafc" font-family="system-ui, sans-serif" font-weight="900" font-size="${badgeCode.length > 2 ? '24' : '30'}">${escapeXml(badgeCode)}</text>
        </g>`;
  }
};

export const buildOfficialLogoSvgDataUri = (
  title: string,
  badgeCode: string,
  primary: string,
  secondary: string,
  emblemType?: AppBrandSpec['emblemType']
): string => {
  const emblem = buildEmblemSvgFragment(emblemType, badgeCode, primary, secondary);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 180">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#040d24"/>
      <stop offset="55%" stop-color="#071636"/>
      <stop offset="100%" stop-color="#110829"/>
    </linearGradient>
    <radialGradient id="glow" cx="50%" cy="46%" r="52%">
      <stop offset="0%" stop-color="${primary}" stop-opacity="0.34"/>
      <stop offset="60%" stop-color="${secondary}" stop-opacity="0.14"/>
      <stop offset="100%" stop-color="#040d24" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="320" height="180" fill="url(#bg)"/>
  <rect width="320" height="180" fill="url(#glow)"/>
  <path d="M0 36 H320 M0 90 H320 M0 144 H320 M64 0 V180 M160 0 V180 M256 0 V180" stroke="#38bdf8" stroke-opacity="0.07" stroke-width="1"/>
  ${emblem}
  <text x="160" y="156" text-anchor="middle" fill="#cbd5e1" fill-opacity="0.88" font-family="system-ui, sans-serif" font-weight="700" font-size="13" letter-spacing="0.8">${escapeXml(title.slice(0, 26).toUpperCase())}</text>
</svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
};

export const resolveAppThumbnail = (item: {
  id: string;
  title: string;
  subtitle?: string;
  category?: string;
  link?: string;
  image?: string;
  type: 'software' | 'tool';
}): ResolvedAppThumbnail => {
  const haystack = `${item.title} ${item.subtitle || ''} ${item.category || ''}`.toLowerCase();

  const matchedBrand = APP_BRAND_CATALOG.find((brand) =>
    brand.keywords.some((kw) => haystack.includes(kw))
  );

  const linkDomain = extractOfficialDomain(item.link);
  const officialDomain = matchedBrand?.domain || linkDomain || null;
  const officialLogoSrc = officialDomain
    ? `https://www.google.com/s2/favicons?domain=${encodeURIComponent(officialDomain)}&sz=256`
    : null;

  const badgeCode = matchedBrand?.badgeCode || deriveBadgeCode(item.title);
  const primaryColor =
    matchedBrand?.primaryColor || (item.type === 'tool' ? '#a855f7' : '#22d3ee');
  const secondaryColor =
    matchedBrand?.secondaryColor || (item.type === 'tool' ? '#38bdf8' : '#6366f1');

  const fallbackSvgSrc = buildOfficialLogoSvgDataUri(
    item.title,
    badgeCode,
    primaryColor,
    secondaryColor,
    matchedBrand?.emblemType
  );

  if (isUsableCustomImage(item.image)) {
    return {
      primarySrc: item.image,
      officialLogoSrc,
      fallbackSvgSrc,
      isArtworkHero: true,
      primaryColor,
      secondaryColor,
      badgeCode,
    };
  }

  if (matchedBrand?.localThumbnail) {
    return {
      primarySrc: matchedBrand.localThumbnail,
      officialLogoSrc,
      fallbackSvgSrc,
      isArtworkHero: true,
      primaryColor,
      secondaryColor,
      badgeCode,
    };
  }

  if (officialLogoSrc) {
    return {
      primarySrc: officialLogoSrc,
      officialLogoSrc: null,
      fallbackSvgSrc,
      isArtworkHero: false,
      primaryColor,
      secondaryColor,
      badgeCode,
    };
  }

  return {
    primarySrc: fallbackSvgSrc,
    officialLogoSrc: null,
    fallbackSvgSrc,
    isArtworkHero: true,
    primaryColor,
    secondaryColor,
    badgeCode,
  };
};
