import React, { useState, useEffect, useRef, MouseEvent } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import {
  auth,
  isFirebaseAdminUser,
  hasStrictAdminAuthority,
  getAdminIdToken,
  loadPublicCatalogFromFirestore,
  loadPrivateGlobalConfigsFromFirestore,
  loadMusicLibraryFromFirestore,
  syncPrivateGlobalConfigsToFirestore,
  flushAllLocalCatalogAndConfigsToFirestore,
  ensurePlaylistAuthUser,
} from './firebase';
import { restoreAndMigrateUserPlaylists } from './lib/playlistSyncService';
import { googleSignIn } from './lib/googleAuth';
import { motion, AnimatePresence } from 'motion/react';
import { Folder, RotateCcw, User, Copy, Check, X, Shield, Mail, Github, Phone, ChevronLeft, Terminal, Wrench, Lock, Unlock, AlertTriangle, ArrowLeft, Eye, EyeOff, Clock, ArrowRight, ShieldCheck, Clipboard, Calendar, Mic, MicOff, Loader2, RefreshCw } from './components/LucideIcons';
import ExpertiseView from './components/ExpertiseView';
import SupportView from './components/SupportView';
import TechArsenalView from './components/TechArsenalView';
import ShadowProject from './components/ShadowProject';
import ShadowLoreView from './components/ShadowLoreView';
import ShadowHubLanding from './components/ShadowHubLanding';
import ShadowDenPortal from './components/ShadowDenPortal';
import RedirectLoader from './components/RedirectLoader';
import LogUpdateModal from './components/LogUpdateModal';
import ChatWaitingGame from './components/ChatWaitingGame';
import shadowBg from './assets/images/shadow_master_atomic_1779279129608.webp';
import ownerIdPhoto from './assets/images/owner_id_photo_1779279731967.webp';
import shadowChibiAvatar from './assets/images/shadow_eminence_chibi_1779532936009.webp';
import { PROJECTS as STATIC_PROJECTS, TOOLS as STATIC_TOOLS } from './constants';

// TABS config for sidebar tabs
const TABS = [
  { id: 'SOFTWARE', label: 'Software' },
  { id: 'TOOLS', label: 'Tools' }
];

// Helper to extract passcode from messages for guest auto-login shortcut
const extractPasscode = (text: string): string | null => {
  if (!text) return null;
  // 1. Check for text inside backticks first, e.g. `ABC12345`
  const backtickMatch = text.match(/`([^`]+)`/);
  if (backtickMatch && backtickMatch[1]) {
    return backtickMatch[1].trim();
  }
  // 2. Look for pattern like "password: CODE" or "passcode: CODE" or "G.S-..."
  const codeLabelMatch = text.match(/(?:password|passcode|key|code):\s*([a-zA-Z0-9\-]+)/i);
  if (codeLabelMatch && codeLabelMatch[1]) {
    return codeLabelMatch[1].trim();
  }
  // 3. Look for 8-char uppercase alphanumeric sequence
  const wordMatch = text.match(/\b([A-Z0-9]{8})\b/);
  if (wordMatch && wordMatch[1]) {
    return wordMatch[1].trim();
  }
  return null;
};

// A small interactive button component to copy code to clipboard with success feedback
const CopyCodeButton = ({ code }: { code: string }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = (e: any) => {
    e.stopPropagation();
    try {
      navigator.clipboard.writeText(code);
    } catch (err) {
      console.warn("Clipboard copy blocked:", err);
    }
    try {
      (window as any).lastShadowCopiedText = code;
      localStorage.setItem('copied_passcode_buffer', code);
    } catch (err) {
      console.error("Cache copy error:", err);
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      title={copied ? "Copied!" : "Copy passcode to clipboard"}
      className="ml-1 p-1 hover:bg-purple-900/45 text-purple-400 hover:text-purple-200 rounded transition-all cursor-pointer inline-flex items-center justify-center active:scale-90"
    >
      {copied ? (
        <Check size={10.5} className="text-emerald-400" />
      ) : (
        <Copy size={10.5} />
      )}
    </button>
  );
};

// Render the chat bubbles inserting the copy button right next to the detected passcode
const renderMessageContent = (msgText: string, sender: string) => {
  if (sender !== 'bot') return msgText;
  const code = extractPasscode(msgText);
  if (!code) return msgText;

  const index = msgText.indexOf(code);
  if (index === -1) return msgText;

  const before = msgText.substring(0, index);
  const after = msgText.substring(index + code.length);

  return (
    <span>
      {before}
      <span className="inline-flex items-center gap-0.5 bg-[#0e0a24] border border-purple-500/40 text-purple-300 px-1.5 py-0.5 rounded-md font-mono text-[11px] font-bold select-all shadow-[0_0_8px_rgba(168,85,247,0.25)]">
        {code}
        <CopyCodeButton code={code} />
      </span>
      {after}
    </span>
  );
};

export default function App() {
  const mainContainerRef = useRef<HTMLDivElement>(null);
  const [audioApproved, setAudioApproved] = useState<boolean | null>(true);

  // Soundtrack / Background audio states
  const STATIC_PLAYLIST = [
    { id: '1zUW4zza5mVJYG2DETaSEHVPUq26mLPqT', name: 'Our Garden Theme', desc: 'Custom requested page background track', type: 'drive' as const },
    { id: 'ATHTNyLK2TM', name: 'School Life', desc: 'Main soundtrack of this page', type: 'youtube' as const },
    { id: 'T9MLjIsfUOU', name: 'Xado Theme Orchestral', desc: 'Pre-load soundtrack frequency', type: 'youtube' as const },
    { id: '9iQVgj4z-I4', name: 'Shadow Garden Lofi Chill', desc: 'Background ambiance of the shadows', type: 'youtube' as const }
  ];

  const [customTracks, setCustomTracks] = useState<Array<{ id: string; name: string; desc: string; type?: 'youtube' | 'drive' }>>(() => {
    try {
      const saved = localStorage.getItem('shadow_custom_tracks_data');
      return saved ? JSON.parse(saved) : [];
    } catch (_) {
      return [];
    }
  });

  const playlist = [...STATIC_PLAYLIST, ...customTracks];

  const [currentTrackIndex, setCurrentTrackIndex] = useState(() => {
    try {
      const saved = localStorage.getItem('shadow_soundtrack_active_index');
      return saved ? Number(saved) : 0;
    } catch (_) {
      return 0;
    }
  });

  const [isPlaying, setIsPlaying] = useState(false);
  const [localAudioActive, setLocalAudioActive] = useState(false);

  useEffect(() => {
    if (audioApproved === true) {
      setLocalAudioActive(true);
      setIsPlaying(true);
    } else if (audioApproved === false) {
      setLocalAudioActive(false);
      setIsPlaying(false);
    }
  }, [audioApproved]);

  useEffect(() => {
    // Purge legacy persistent chat_boss_mode from localStorage & sessionStorage so refreshing starts with a fresh guest state
    localStorage.removeItem('chat_boss_mode');
    sessionStorage.removeItem('chat_boss_mode');
  }, []);

  // Disable F12, Right-click, and DevTools keyboard shortcuts globally
  useEffect(() => {
    const handleContextMenu = (e: MouseEvent) => {
      e.preventDefault();
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      // 1. Prevent F12
      if (e.key === 'F12' || e.keyCode === 123) {
        e.preventDefault();
        return false;
      }

      // 2. Prevent Ctrl+Shift+I / Cmd+Opt+I (Inspect)
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && (e.key === 'I' || e.key === 'i' || e.keyCode === 73)) {
        e.preventDefault();
        return false;
      }

      // 3. Prevent Ctrl+Shift+J / Cmd+Opt+J (Console)
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && (e.key === 'J' || e.key === 'j' || e.keyCode === 74)) {
        e.preventDefault();
        return false;
      }

      // 4. Prevent Ctrl+Shift+C / Cmd+Opt+C (Element Selector)
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && (e.key === 'C' || e.key === 'c' || e.keyCode === 67)) {
        e.preventDefault();
        return false;
      }

      // 5. Prevent Ctrl+U / Cmd+Opt+U (View Source)
      if ((e.ctrlKey || e.metaKey) && (e.key === 'U' || e.key === 'u' || e.keyCode === 85)) {
        e.preventDefault();
        return false;
      }

      // 6. Prevent Ctrl+Shift+K / Cmd+Opt+K (Firefox/Safari Console/Network)
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && (e.key === 'K' || e.key === 'k' || e.keyCode === 75)) {
        e.preventDefault();
        return false;
      }
    };

    window.addEventListener('contextmenu', handleContextMenu, { capture: true });
    window.addEventListener('keydown', handleKeyDown, { capture: true });

    return () => {
      window.removeEventListener('contextmenu', handleContextMenu, { capture: true });
      window.removeEventListener('keydown', handleKeyDown, { capture: true });
    };
  }, []);

  const activeTrack = playlist[currentTrackIndex] || playlist[0] || STATIC_PLAYLIST[0];

  const [isAuthorized, setIsAuthorized] = useState<boolean>(false);
  const [firebaseAdminConnected, setFirebaseAdminConnected] = useState<boolean>(() => isFirebaseAdminUser());
  const [isSyncingFirebaseAdmin, setIsSyncingFirebaseAdmin] = useState<boolean>(false);
  const [passcode, setPasscode] = useState('');
  const [authError, setAuthError] = useState('');
  const [showOverrideInput, setShowOverrideInput] = useState(false);
  const [showGuestPopup, setShowGuestPopup] = useState(false);
  const [guestPasscode, setGuestPasscode] = useState('');
  const [guestAuthError, setGuestAuthError] = useState('');
  
  const [availablePasscodes, setAvailablePasscodes] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem('chatbot_generated_passwords');
      return raw ? JSON.parse(raw) : [];
    } catch (_) {
      return [];
    }
  });

  const handleDirectGuestLogin = (code: string) => {
    const enteredOriginal = code.trim();
    const enteredLower = enteredOriginal.toLowerCase();
    
    // Check match criteria
    const isGeneratedMatch = generatedGuestPasscode && (enteredOriginal === generatedGuestPasscode || enteredLower === generatedGuestPasscode.toLowerCase());
    
    let isChatbotMatch = false;
    let matchedChatbotCode: string | null = null;
    try {
      const chatbotRaw = localStorage.getItem('chatbot_generated_passwords');
      if (chatbotRaw) {
        const chatbotCodes: string[] = JSON.parse(chatbotRaw);
        const found = chatbotCodes.find(c => 
          c && (enteredOriginal === c || enteredLower === c.toLowerCase())
        );
        if (found) {
          isChatbotMatch = true;
          matchedChatbotCode = found;
        }
      }
    } catch (err) {
      console.error(err);
    }

    const isSkip = enteredLower === 'skip' || enteredLower.replace(/[^a-z]/g, '') === 'skip';

    if (enteredLower === 'guest' || isSkip || isGeneratedMatch || isChatbotMatch) {
      setIsAuthorized(true);
      setIsGuestMode(true);
      if (isGeneratedMatch) {
        setIsTimedGuestSession(true);
        localStorage.setItem('is_timed_guest_session', 'true');
      } else {
        setIsTimedGuestSession(false);
        localStorage.setItem('is_timed_guest_session', 'false');
      }
      const now = Date.now();
      setGuestLoginTime(now);
      localStorage.setItem('guest_login_time', now.toString());
      localStorage.setItem('is_guest_mode', 'true');

      // Consume (remove) the used chatbot password so it cannot be used again
      if (isChatbotMatch && matchedChatbotCode) {
        try {
          const chatbotRaw = localStorage.getItem('chatbot_generated_passwords');
          if (chatbotRaw) {
            const chatbotCodes: string[] = JSON.parse(chatbotRaw);
            const updatedList = chatbotCodes.filter(c => c !== matchedChatbotCode);
            localStorage.setItem('chatbot_generated_passwords', JSON.stringify(updatedList));
            setAvailablePasscodes(updatedList);
          }
        } catch (err) {
          console.error("Failed to update chatbot_generated_passwords after login", err);
        }
      }

      setShowGuestPopup(false);
      setGuestAuthError('');
      return true;
    }
    return false;
  };
  
  // Custom Chatbox States (Connected to Cloudflare Worker -> Telegram Bot "Shadow")
  const [chatMessages, setChatMessages] = useState<Array<{
    id: string;
    sender: 'user' | 'bot';
    text: string;
    timestamp: Date;
    isAppointmentRequest?: boolean;
  }>>([]);
  const [chatInput, setChatInput] = useState('');
  const [chatLoading, setChatLoading] = useState(false);
  const [isSendingChat, setIsSendingChat] = useState(false);
  const [isReplySyncLoading, setIsReplySyncLoading] = useState(false);
  const [chatConnectionError, setChatConnectionError] = useState<string | null>(null);
  const [failedSendText, setFailedSendText] = useState<string | null>(null);
  const isSubmittingChatRef = useRef(false);
  const [isFloatingChatOpen, setIsFloatingChatOpen] = useState(false);
  const [isChatGameOpen, setIsChatGameOpen] = useState(false);
  const [hasUnreadGameReply, setHasUnreadGameReply] = useState(false);
  const prevBotMsgCountRef = useRef(0);
  const [chatSessionId] = useState<string>(() => {
    const storageKey = 'shadow_chat_session_id';
    try {
      const existing = localStorage.getItem(storageKey);
      if (existing && /^[A-Za-z0-9]{8,32}$/.test(existing)) {
        return existing;
      }
    } catch {}
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    const bytes = new Uint8Array(16);
    try {
      crypto.getRandomValues(bytes);
    } catch {
      for (let i = 0; i < bytes.length; i++) {
        bytes[i] = Math.floor(Math.random() * 256);
      }
    }
    const id = Array.from(bytes, (b) => chars[b % chars.length]).join('');
    try {
      localStorage.setItem(storageKey, id);
    } catch {}
    return id;
  });


  // Synchronize and persist chatbot dialogue live to localStorage under user number
  useEffect(() => {
    let userNumStr = localStorage.getItem('shadow_user_number');
    if (!userNumStr) {
      userNumStr = 'User 01';
    }
    const numPart = userNumStr.replace(/\D/g, '');
    const formattedUser = 'User ' + numPart.padStart(2, '0');
    try {
      localStorage.setItem(`shadow_chat_history_${formattedUser}`, JSON.stringify(chatMessages));
      // Dispatch sync update event so that open admin consoles can immediately update lists
      window.dispatchEvent(new Event('shadow_sync_update'));
    } catch (e) {
      console.error("Failed to save chat history to local storage", e);
    }
  }, [chatMessages]);

  // Load chat history of current user on startup if exists
  useEffect(() => {
    // Pre-fetch Music Library and restore persistent playlists automatically via zero-interaction Firebase Auth
    (async () => {
      try {
        const mergePlaylistNamesSafely = (incomingNames?: string[]) => {
          if (!Array.isArray(incomingNames) || incomingNames.length === 0) return;
          let existing: string[] = [];
          try {
            const raw = localStorage.getItem('shadow_music_playlists');
            const parsed = raw ? JSON.parse(raw) : [];
            if (Array.isArray(parsed)) existing = parsed;
          } catch {}
          localStorage.setItem(
            'shadow_music_playlists',
            JSON.stringify(Array.from(new Set(['All', ...existing, ...incomingNames])))
          );
        };

        const fsLib = await loadMusicLibraryFromFirestore().catch(() => null);
        if (fsLib && Array.isArray(fsLib.tracks) && fsLib.tracks.length > 0) {
          localStorage.setItem('shadow_gdrive_tracks', JSON.stringify(fsLib.tracks));
          mergePlaylistNamesSafely(fsLib.playlists);
        } else {
          const res = await fetch('/api/music/library');
          const data = await res.json().catch(() => null);
          if (data && data.tracks && data.tracks.length > 0) {
            localStorage.setItem('shadow_gdrive_tracks', JSON.stringify(data.tracks));
            mergePlaylistNamesSafely(data.playlists);
          }
        }

        const user = await ensurePlaylistAuthUser();
        if (user?.uid) {
          await restoreAndMigrateUserPlaylists(user.uid).catch(() => {});
        }
      } catch (err) {
        console.warn('Background portal music sync:', err);
      }
    })();

    let userNumStr = localStorage.getItem('shadow_user_number');
    if (userNumStr) {
      const numPart = userNumStr.replace(/\D/g, '');
      const formattedUser = 'User ' + numPart.padStart(2, '0');
      const saved = localStorage.getItem(`shadow_chat_history_${formattedUser}`);
      if (saved) {
        try {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed) && parsed.length > 0) {
            setChatMessages(
              parsed
                .filter((m: any) => m && m.id !== 'welcome' && !String(m.id || '').startsWith('bot-'))
                .map((m: any) => ({
                  ...m,
                  timestamp: m.timestamp ? new Date(m.timestamp) : new Date()
                }))
            );
          }
        } catch (e) {
          console.error("Failed to restore saved chat messages", e);
        }
      }
    }
  }, []);

  // Speech to Text state and refs
  const [isListening, setIsListening] = useState(false);
  const [speechHelperText, setSpeechHelperText] = useState('');
  const recognitionRef = useRef<any>(null);

  const startListening = () => {
    const SpeechRecognitionAPI = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognitionAPI) {
      setSpeechHelperText("Speech recognition not supported in this browser.");
      setTimeout(() => setSpeechHelperText(''), 3000);
      return;
    }

    try {
      const recognition = new SpeechRecognitionAPI();
      recognition.continuous = false;
      recognition.interimResults = false;
      recognition.lang = 'fil-PH'; // Native fil-PH handles English & Tagalog perfectly

      recognition.onstart = () => {
        setIsListening(true);
        setSpeechHelperText("Listening... Magsalita na po.");
      };

      recognition.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript;
        if (transcript) {
          setChatInput((prev) => prev ? prev + ' ' + transcript : transcript);
          setSpeechHelperText(`Narinig: "${transcript}"`);
          setTimeout(() => setSpeechHelperText(''), 3000);
        }
      };

      recognition.onerror = (event: any) => {
        console.error("Speech recognition error", event.error);
        setIsListening(false);
        if (event.error === 'not-allowed') {
          setSpeechHelperText("Paki-allow po ng mic permission.");
        } else {
          setSpeechHelperText(`Error: ${event.error}`);
        }
        setTimeout(() => setSpeechHelperText(''), 3000);
      };

      recognition.onend = () => {
        setIsListening(false);
      };

      recognitionRef.current = recognition;
      recognition.start();
    } catch (err) {
      console.error(err);
      setIsListening(false);
    }
  };

  const stopListening = () => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch (e) {
        console.error(e);
      }
    }
    setIsListening(false);
    setSpeechHelperText('');
  };

  const toggleListening = () => {
    if (isListening) {
      stopListening();
    } else {
      startListening();
    }
  };

  // Chat scroll anchor ref
  const chatEndRef = useRef<HTMLDivElement>(null);

  // Auto-scroll chat window when new messages arrive
  useEffect(() => {
    if (chatEndRef.current) {
      chatEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [chatMessages, chatLoading]);

  // Alert waiting-game players when Shadow replies from Telegram, and clear unread state when returning to chat
  useEffect(() => {
    const botCount = chatMessages.filter((m) => m.sender === 'bot').length;
    if (isChatGameOpen && botCount > prevBotMsgCountRef.current) {
      setHasUnreadGameReply(true);
    }
    prevBotMsgCountRef.current = botCount;
  }, [chatMessages, isChatGameOpen]);

  useEffect(() => {
    if (!isChatGameOpen) {
      setHasUnreadGameReply(false);
    }
  }, [isChatGameOpen]);

  useEffect(() => {
    if (!isFloatingChatOpen && isChatGameOpen) {
      setIsChatGameOpen(false);
    }
  }, [isFloatingChatOpen, isChatGameOpen]);

  const [generatedGuestPasscode, setGeneratedGuestPasscode] = useState<string | null>(() => {
    return localStorage.getItem('generated_guest_passcode') || null;
  });
  const [isGuestMode, setIsGuestMode] = useState<boolean>(false);
  const [showAdminPasscode, setShowAdminPasscode] = useState(false);
  const [showGuestPasscode, setShowGuestPasscode] = useState(false);
  const [isChatBossMode, setIsChatBossMode] = useState<boolean>(false);
  const [showLogUpdateModal, setShowLogUpdateModal] = useState(false);

  const [generatedGuestPasscodeDuration, setGeneratedGuestPasscodeDuration] = useState<number>(() => {
    const stored = localStorage.getItem('generated_guest_passcode_duration');
    return stored ? parseInt(stored, 10) : 90; // Fallback to 90 minutes
  });
  const [generatedGuestPasscodeTime, setGeneratedGuestPasscodeTime] = useState<number | null>(() => {
    const stored = localStorage.getItem('generated_guest_passcode_time');
    return stored ? parseInt(stored, 10) : null;
  });
  const [guestLoginTime, setGuestLoginTime] = useState<number | null>(() => {
    const stored = localStorage.getItem('guest_login_time');
    return stored ? parseInt(stored, 10) : null;
  });
  const [isTimedGuestSession, setIsTimedGuestSession] = useState<boolean>(() => {
    return localStorage.getItem('is_timed_guest_session') === 'true';
  });
  const [guestSessionExpired, setGuestSessionExpired] = useState(false);

  // Track Firebase Admin Google Auth session and automatically flush local edits upon verified admin login
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      setFirebaseAdminConnected(isFirebaseAdminUser(user));
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    const handleAdminAuth = () => {
      setIsGuestMode(false);
      setIsAuthorized(true);
    };
    window.addEventListener('shadow_admin_authenticated', handleAdminAuth);
    return () => window.removeEventListener('shadow_admin_authenticated', handleAdminAuth);
  }, []);

  useEffect(() => {
    if (isAuthorized && !isGuestMode && firebaseAdminConnected) {
      flushAllLocalCatalogAndConfigsToFirestore().catch(() => {});
    }
  }, [isAuthorized, isGuestMode, firebaseAdminConnected]);

  // Periodic read-only synchronization from Firebase Firestore (and authenticated Express fallback)
  useEffect(() => {
    const writeNativeLocal = (k: string, v: string) => {
      if ((window as any)._origSetItem) {
        (window as any)._origSetItem.call(localStorage, k, v);
      } else {
        localStorage.setItem(k, v);
      }
    };

    const fetchConfigs = async () => {
      try {
        const isStrictAdmin = hasStrictAdminAuthority();
        const idToken = isStrictAdmin ? await getAdminIdToken() : null;

        const [fsPublic, fsPrivate, serverData] = await Promise.all([
          loadPublicCatalogFromFirestore().catch(() => null),
          isStrictAdmin ? loadPrivateGlobalConfigsFromFirestore().catch(() => null) : Promise.resolve(null),
          fetch('/api/configs', {
            headers: idToken ? { Authorization: `Bearer ${idToken}` } : {},
          })
            .then((res) => (res.ok ? res.json() : null))
            .catch(() => null),
        ]);

        // Authoritative hierarchy: Server fallback -> Firestore Private (admin only) -> Firestore Public Catalog
        const merged: Record<string, any> = {
          ...(serverData && typeof serverData === 'object' ? serverData : {}),
          ...(fsPrivate && typeof fsPrivate === 'object' ? fsPrivate : {}),
          ...(fsPublic && typeof fsPublic === 'object'
            ? Object.fromEntries(Object.entries(fsPublic).filter(([, val]) => val !== undefined))
            : {}),
        };

        if (Object.keys(merged).length === 0) return;

        let hasAnyDiff = false;

        if (typeof merged.admin_console_link === 'string' && merged.admin_console_link.trim()) {
          const currentVal = localStorage.getItem('admin_console_link');
          if (currentVal !== merged.admin_console_link) {
            writeNativeLocal('admin_console_link', merged.admin_console_link);
            hasAnyDiff = true;
          }
        }

        const deletedList: string[] = Array.isArray(merged.deleted_item_ids)
          ? merged.deleted_item_ids.map(String)
          : [];
        if (Array.isArray(merged.deleted_item_ids)) {
          const deletedStr = JSON.stringify(deletedList);
          if (localStorage.getItem('deleted_item_ids') !== deletedStr) {
            writeNativeLocal('deleted_item_ids', deletedStr);
            hasAnyDiff = true;
          }
        }

        const publicSyncKeys = [
          'custom_projects',
          'custom_anime',
          'custom_games',
          'shadow_master_tutorials',
          'custom_tools',
        ];

        for (const key of publicSyncKeys) {
          const serverVal = merged[key];
          if (Array.isArray(serverVal)) {
            const cleanedList = serverVal.filter((item: any) => {
              if (!item) return false;
              const id = item.id !== undefined ? String(item.id) : String(item.name || item.title || '');
              return !id || !deletedList.includes(id);
            });
            const nextStr = JSON.stringify(cleanedList);
            if (localStorage.getItem(key) !== nextStr) {
              writeNativeLocal(key, nextStr);
              hasAnyDiff = true;
            }
          }
        }

        if (isStrictAdmin) {
          const privateSyncMap: Record<string, string> = {
            user_suggestions: 'shadow_suggestions',
            user_appointments: 'shadow_appointments',
            user_shout_outs: 'shadow_shout_outs_v3',
            user_activity_logs: 'shadow_user_movements',
          };
          for (const [remoteKey, localKey] of Object.entries(privateSyncMap)) {
            const remoteVal = merged[remoteKey];
            if (Array.isArray(remoteVal)) {
              const filteredRemote =
                localKey === 'shadow_user_movements'
                  ? remoteVal.filter((log: any) => !(log?.text && log.text.toLowerCase().includes('kgab0730')))
                  : remoteVal;
              const nextStr = JSON.stringify(filteredRemote);
              if (localStorage.getItem(localKey) !== nextStr) {
                writeNativeLocal(localKey, nextStr);
                hasAnyDiff = true;
              }
            }
          }
        }

        if (hasAnyDiff) {
          window.dispatchEvent(new Event('shadow_sync_update'));
        }
      } catch (_) {
        // Silent fallback during background polling
      }
    };

    fetchConfigs();
    const pollInterval = setInterval(fetchConfigs, 3000); // Poll Firestore/backend every 3s cleanly without pushing visitor local state

    // Listen to native browser tab-to-tab localStorage modification events
    const handleStorageSync = (e: StorageEvent) => {
      const syncKeys = [
        'admin_console_link',
        'custom_projects',
        'custom_anime',
        'custom_games',
        'shadow_master_tutorials',
        'custom_tools',
        'deleted_item_ids'
      ];
      if (e.key && syncKeys.includes(e.key)) {
        window.dispatchEvent(new Event('shadow_sync_update'));
      }
    };
    window.addEventListener('storage', handleStorageSync);

    return () => {
      clearInterval(pollInterval);
      window.removeEventListener('storage', handleStorageSync);
    };
  }, []);

  // Sync session structures
  useEffect(() => {
    try {
      // 1. Process custom_projects
      const saved = localStorage.getItem('custom_projects');
      let projectsList = saved ? JSON.parse(saved) : [...STATIC_PROJECTS];
      if (Array.isArray(projectsList)) {
        // Filter out Episode 16 and Episode 18 from custom projects list as requested by the user
        projectsList = projectsList.filter((p: any) => {
          const normTitle = p.title?.toLowerCase() || '';
          return !normTitle.includes('episode 16') && !normTitle.includes('episode 18');
        });

        // Merge static projects if they are not in projectsList to prevent blank initialization
        const existingIds = new Set(projectsList.map((p: any) => p.id));
        for (const staticProj of STATIC_PROJECTS) {
          if (!existingIds.has(staticProj.id)) {
            projectsList.push(staticProj);
          }
        }

        // Clean specific W11 duplicates
        let w11CustomIdx = projectsList.findIndex((p: any) => 
          p.title && p.id !== '1' && (
            p.title.toLowerCase().includes('custom os') || 
            p.title.toLowerCase().includes('w11 custom') ||
            p.title.toLowerCase().includes('tinycore') ||
            p.title.toLowerCase().includes('tiny11') ||
            p.title.toLowerCase().includes('tiny core')
          )
        );
        while (w11CustomIdx !== -1) {
          const customLink = projectsList[w11CustomIdx].link;
          const customDesc = projectsList[w11CustomIdx].description;
          const targetIdx = projectsList.findIndex((p: any) => p.id === '1' || p.title === 'G.S. W11 ISO');
          
          if (targetIdx !== -1) {
            if (customLink) projectsList[targetIdx].link = customLink;
            if (customDesc) projectsList[targetIdx].description = customDesc;
            projectsList[targetIdx].title = 'G.S. W11 ISO / TINYCORE11';
          } else {
            projectsList.push({
              id: '1',
              title: 'G.S. W11 ISO / TINYCORE11',
              description: customDesc || 'all-in-one, bootable Windows Preinstallation Environment (WinPE)',
              link: customLink || 'https://drive.google.com/file/d/1JPS3xKOMEzrKTg0Ux0JZDe3TJoHtnBxY/view?usp=sharing'
            });
          }
          projectsList.splice(w11CustomIdx, 1);
          w11CustomIdx = projectsList.findIndex((p: any) => 
            p.title && p.id !== '1' && (
              p.title.toLowerCase().includes('custom os') || 
              p.title.toLowerCase().includes('w11 custom') ||
              p.title.toLowerCase().includes('tinycore') ||
              p.title.toLowerCase().includes('tiny11') ||
              p.title.toLowerCase().includes('tiny core')
            )
          );
        }

        // Clean specific W10 duplicates
        let w10CustomIdx = projectsList.findIndex((p: any) => 
          p.title && p.id !== '2' && (
            p.title.toLowerCase().replace(/[\s\.]/g, '').includes('w10')
          )
        );
        while (w10CustomIdx !== -1) {
          const customLink = projectsList[w10CustomIdx].link;
          const customDesc = projectsList[w10CustomIdx].description;
          const customTags = projectsList[w10CustomIdx].tags;
          const targetIdx = projectsList.findIndex((p: any) => p.id === '2' || p.title === 'G.S W10 ISO');
          
          if (targetIdx !== -1) {
            if (customLink) projectsList[targetIdx].link = customLink;
            if (customDesc) projectsList[targetIdx].description = customDesc;
            if (customTags) projectsList[targetIdx].tags = customTags;
          } else {
            projectsList.push({
              id: '2',
              title: 'G.S W10 ISO',
              description: customDesc || 'Ghost Spectre ISO',
              link: customLink || '',
              tags: customTags || ['OS', 'Utility', 'Windows']
            });
          }
          projectsList.splice(w10CustomIdx, 1);
          w10CustomIdx = projectsList.findIndex((p: any) => 
            p.title && p.id !== '2' && (
              p.title.toLowerCase().replace(/[\s\.]/g, '').includes('w10')
            )
          );
        }

        // Generic Name-Based Deduplication for Software/Projects
        for (const staticProj of STATIC_PROJECTS) {
          const dupIdx = projectsList.findIndex((p: any) => 
            p.id !== staticProj.id && 
            p.title && 
            p.title.toLowerCase().trim() === staticProj.title.toLowerCase().trim()
          );
          
          if (dupIdx !== -1) {
            const dupItem = projectsList[dupIdx];
            const targetIdx = projectsList.findIndex((p: any) => p.id === staticProj.id);
            if (targetIdx !== -1) {
              if (dupItem.link) projectsList[targetIdx].link = dupItem.link;
              if (dupItem.description) projectsList[targetIdx].description = dupItem.description;
              if (dupItem.tags) projectsList[targetIdx].tags = dupItem.tags;
              if (dupItem.image) projectsList[targetIdx].image = dupItem.image;
            } else {
              projectsList.push({
                ...staticProj,
                link: dupItem.link || '',
                description: dupItem.description || staticProj.description,
                tags: dupItem.tags || staticProj.tags
              });
            }
            projectsList.splice(dupIdx, 1);
          }
        }

        // Ensure Microsoft Office (id '3') has its permanent correct link in local storage
        const msofficeIdx = projectsList.findIndex((p: any) => p.id === '3' || (p.title && p.title.toLowerCase().includes('microsoft office')));
        if (msofficeIdx !== -1) {
          if (!projectsList[msofficeIdx].link || projectsList[msofficeIdx].link.includes('1PQ2CG9r')) {
            projectsList[msofficeIdx].link = 'https://drive.google.com/file/d/1JOkYke7BPH_i8A6biBkw3hclsnAwFrOv/view?usp=sharing';
          }
        }

        // Ensure G.S W10 ISO (id '2') has its permanent correct link in local storage
        const w10Idx = projectsList.findIndex((p: any) => p.id === '2' || (p.title && p.title.toLowerCase().includes('w10')));
        if (w10Idx !== -1) {
          if (!projectsList[w10Idx].link) {
            projectsList[w10Idx].link = 'https://drive.google.com/file/d/1-eZazHgsDtT0xAW94L2woWfK4sbFPC71/view?usp=sharing';
          }
        }

        localStorage.setItem('custom_projects', JSON.stringify(projectsList));
      }

      // 2. Process custom_tools generic duplicate detection & automatic consolidation
      const savedTools = localStorage.getItem('custom_tools');
      let toolsList = savedTools ? JSON.parse(savedTools) : [...STATIC_TOOLS];
      if (Array.isArray(toolsList)) {
        let hasMadeChanges = false;
        for (const staticTool of STATIC_TOOLS) {
          const dupIdx = toolsList.findIndex((t: any) => 
            t.id !== staticTool.id && 
            t.name && 
            t.name.toLowerCase().trim() === staticTool.name.toLowerCase().trim()
          );
          
          if (dupIdx !== -1) {
            const dupItem = toolsList[dupIdx];
            const targetIdx = toolsList.findIndex((t: any) => t.id === staticTool.id);
            if (targetIdx !== -1) {
              if (dupItem.link) toolsList[targetIdx].link = dupItem.link;
              if (dupItem.description) toolsList[targetIdx].description = dupItem.description;
              if (dupItem.category) toolsList[targetIdx].category = dupItem.category;
            } else {
              toolsList.push({
                ...staticTool,
                link: dupItem.link || '',
                description: dupItem.description || staticTool.description,
                category: dupItem.category || staticTool.category
              });
            }
            toolsList.splice(dupIdx, 1);
            hasMadeChanges = true;
          }
        }

        // Force update the tool ID '7' to match MEMTEST86 (replacing NOVA DASHBOARD) if it exists with older content
        const memtestIdx = toolsList.findIndex((t: any) => t.id === '7');
        if (memtestIdx !== -1) {
          const t = toolsList[memtestIdx];
          if (t.name !== 'MEMTEST86' || t.category !== 'MEMORY') {
            toolsList[memtestIdx] = {
              ...t,
              name: 'MEMTEST86',
              category: 'MEMORY',
              description: 'The absolute standard for system memory diagnostics and RAM stability testing.'
            };
            hasMadeChanges = true;
          }
        }

        if (hasMadeChanges) {
          localStorage.setItem('custom_tools', JSON.stringify(toolsList));
        }
      }
    } catch (e) {
      console.error('Migration error:', e);
    }

    if (guestLoginTime) {
      localStorage.setItem('guest_login_time', guestLoginTime.toString());
    } else {
      localStorage.removeItem('guest_login_time');
    }
  }, [guestLoginTime]);

  // Guest active session watchdog timer
  useEffect(() => {
    if (!isAuthorized || !isGuestMode || !isTimedGuestSession || !guestLoginTime || !generatedGuestPasscodeDuration) {
      setGuestSessionExpired(false);
      return;
    }

    const checkExpiration = () => {
      const elapsed = Date.now() - guestLoginTime;
      if (elapsed >= generatedGuestPasscodeDuration * 60 * 1000) {
        setGuestSessionExpired(true);
      }
    };

    checkExpiration();
    const interval = setInterval(checkExpiration, 1000);
    return () => clearInterval(interval);
  }, [isAuthorized, isGuestMode, isTimedGuestSession, guestLoginTime, generatedGuestPasscodeDuration]);

  const getGuestTimeRemainingStr = () => {
    if (!isTimedGuestSession || !guestLoginTime || !generatedGuestPasscodeDuration) return '';
    const elapsed = Date.now() - guestLoginTime;
    const remaining = Math.max(0, (generatedGuestPasscodeDuration * 60 * 1000) - elapsed);
    const totalSeconds = Math.floor(remaining / 1000);
    const h = Math.floor(totalSeconds / 3600);
    const m = Math.floor((totalSeconds % 3600) / 60);
    const s = totalSeconds % 60;
    if (h > 0) {
      return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
    }
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const handleLogout = () => {
    setIsAuthorized(false);
    setActivePortal('hub');
    setShowArchive(false);
    setIsGuestMode(false);
    setIsTimedGuestSession(false);
    setGuestLoginTime(null);
    setGuestSessionExpired(false);
    localStorage.removeItem('guest_login_time');
    localStorage.removeItem('is_timed_guest_session');
    localStorage.setItem('is_guest_mode', 'false');
    sessionStorage.removeItem('is_authorized');
    sessionStorage.removeItem('is_admin_mode');
  };

  const handleSessionExpiredLogout = () => {
    handleLogout();
  };

  // Clear any legacy authorized states or stored session marks on mount to require guest and admin login on every reset / re-entry
  useEffect(() => {
    localStorage.removeItem('shadow_sys_authorized');
    localStorage.removeItem('guest_login_time');
    localStorage.removeItem('is_timed_guest_session');
    localStorage.setItem('is_guest_mode', 'false');
    sessionStorage.removeItem('is_authorized');
    sessionStorage.removeItem('is_admin_mode');
  }, []);

  const handleSetGeneratedGuestPasscode = (code: string | null) => {
    setGeneratedGuestPasscode(code);
    if (code) {
      const now = Date.now();
      setGeneratedGuestPasscodeTime(now);
      localStorage.setItem('generated_guest_passcode_time', now.toString());
      localStorage.setItem('generated_guest_passcode', code);
    } else {
      setGeneratedGuestPasscodeTime(null);
      localStorage.removeItem('generated_guest_passcode_time');
      localStorage.removeItem('generated_guest_passcode');
    }
  };

  // Sync remaining key codes/settings to stay persist-safe
  useEffect(() => {
    localStorage.setItem('is_guest_mode', isGuestMode.toString());
  }, [isGuestMode]);

  const [activePortal, setActivePortal] = useState<'hub' | 'shadow_tech' | 'shadow_den'>('hub');

  const triggerImmediatePollRef = useRef<(() => void) | null>(null);

  const lastUnkeyedPollTextsRef = useRef<string[]>([]);

  // Poll Telegram replies from Cloudflare Worker every 2.5 seconds while the chat window is open
  useEffect(() => {
    if (!isAuthorized || activePortal === 'shadow_den' || !isFloatingChatOpen) {
      triggerImmediatePollRef.current = null;
      setIsReplySyncLoading(false);
      return;
    }

    let cancelled = false;
    let isPolling = false;
    let timeoutId: number | null = null;
    let activeController: AbortController | null = null;
    let isFirstPoll = true;
    let consecutiveFailures = 0;

    const extractReplyText = (r: any): string => {
      if (typeof r === 'string') return r.trim();
      if (r && typeof r === 'object') {
        const candidate = r.text ?? r.reply ?? r.message ?? r.body;
        if (typeof candidate === 'string') return candidate.trim();
      }
      return '';
    };

    const extractReplyExternalId = (r: any): string | null => {
      if (!r || typeof r !== 'object') return null;
      const rawId = r.id ?? r.message_id ?? r.update_id ?? r.createdAt ?? r.created_at ?? r.timestamp ?? r.ts;
      return rawId != null && String(rawId).trim() !== '' ? String(rawId) : null;
    };

    const scheduleNext = (delayMs: number) => {
      if (cancelled) return;
      if (timeoutId !== null) {
        window.clearTimeout(timeoutId);
      }
      timeoutId = window.setTimeout(() => {
        timeoutId = null;
        void pollReplies();
      }, delayMs);
    };

    const pollReplies = async () => {
      if (cancelled || isPolling) return;
      if (!chatSessionId) {
        setChatConnectionError('Visitor session unavailable. Please refresh the page.');
        return;
      }
      if (timeoutId !== null) {
        window.clearTimeout(timeoutId);
        timeoutId = null;
      }
      if (typeof navigator !== 'undefined' && navigator.onLine === false) {
        consecutiveFailures += 1;
        setIsReplySyncLoading(false);
        setChatConnectionError('Internet connection unavailable. Waiting to reconnect...');
        scheduleNext(3000);
        return;
      }

      isPolling = true;
      if (isFirstPoll) {
        setIsReplySyncLoading(true);
      }
      const controller = new AbortController();
      activeController = controller;
      const requestTimeoutId = window.setTimeout(() => controller.abort(), 8000);

      try {
        const res = await fetch(
          `https://shadow.adriangabionza1990.workers.dev/replies?session=${encodeURIComponent(chatSessionId)}&_=${Date.now()}`,
          { signal: controller.signal }
        );
        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`);
        }
        const data = await res.json().catch(() => null);
        if (!data || typeof data !== 'object' || (data as any).ok === false) {
          const workerErr =
            data && typeof (data as any).error === 'string' && (data as any).error.trim()
              ? (data as any).error.trim()
              : 'Unexpected reply response from server.';
          throw new Error(workerErr);
        }

        consecutiveFailures = 0;
        if (!cancelled) {
          setChatConnectionError((prev) =>
            prev &&
            (prev.startsWith('Connection error') || prev.startsWith('Internet connection unavailable'))
              ? null
              : prev
          );
        }

        const rawReplies = Array.isArray(data)
          ? data
          : Array.isArray((data as any).replies)
          ? (data as any).replies
          : Array.isArray((data as any).messages)
          ? (data as any).messages
          : [];

        if (cancelled) return;

        const parsedReplies = rawReplies
          .map((r: any, idx: number) => ({
            externalId: extractReplyExternalId(r),
            text: extractReplyText(r),
            idx,
          }))
          .filter((item: { text: string }) => item.text.length > 0);

        const unkeyedItems = parsedReplies.filter((item) => !item.externalId);
        const currUnkeyedTexts = unkeyedItems.map((item) => item.text);
        const prevUnkeyedTexts = lastUnkeyedPollTextsRef.current;

        let newUnkeyedItems = unkeyedItems;
        if (currUnkeyedTexts.length === 0) {
          lastUnkeyedPollTextsRef.current = [];
        } else {
          const isCumulativeMatch =
            prevUnkeyedTexts.length > 0 &&
            currUnkeyedTexts.length >= prevUnkeyedTexts.length &&
            prevUnkeyedTexts.every((t, i) => currUnkeyedTexts[i] === t);
          if (isCumulativeMatch) {
            newUnkeyedItems = unkeyedItems.slice(prevUnkeyedTexts.length);
          }
          lastUnkeyedPollTextsRef.current = currUnkeyedTexts;
        }

        const keyedItems = parsedReplies.filter((item) => Boolean(item.externalId));
        const itemsToAppend = [...keyedItems, ...newUnkeyedItems];

        if (itemsToAppend.length === 0) return;

        setChatMessages((prev) => {
          const existingIds = new Set(prev.map((m) => m.id));
          const additions: Array<{
            id: string;
            sender: 'bot';
            text: string;
            timestamp: Date;
          }> = [];

          for (const item of itemsToAppend) {
            const id = item.externalId
              ? `agent-reply-${item.externalId}`
              : `agent-reply-${Date.now()}-${item.idx}-${Math.random().toString(36).slice(2, 6)}`;
            if (!existingIds.has(id)) {
              existingIds.add(id);
              additions.push({
                id,
                sender: 'bot',
                text: item.text,
                timestamp: new Date(),
              });
            }
          }

          return additions.length > 0 ? [...prev, ...additions] : prev;
        });
      } catch (err: any) {
        if (cancelled) return;
        consecutiveFailures += 1;
        if (consecutiveFailures >= 2) {
          const msg =
            err?.name === 'AbortError'
              ? 'Connection error: reply check timed out. Retrying...'
              : 'Connection error while checking for replies. Retrying...';
          setChatConnectionError(msg);
        }
      } finally {
        window.clearTimeout(requestTimeoutId);
        if (activeController === controller) {
          activeController = null;
        }
        isPolling = false;
        if (isFirstPoll) {
          isFirstPoll = false;
          if (!cancelled) {
            setIsReplySyncLoading(false);
          }
        }
        if (!cancelled) {
          scheduleNext(2500);
        }
      }
    };

    const triggerImmediatePoll = () => {
      if (cancelled || isPolling) return;
      if (timeoutId !== null) {
        window.clearTimeout(timeoutId);
        timeoutId = null;
      }
      void pollReplies();
    };

    triggerImmediatePollRef.current = triggerImmediatePoll;
    void pollReplies();

    const handleVisibilityOrFocus = () => {
      if (!document.hidden && !isPolling) {
        triggerImmediatePoll();
      }
    };
    window.addEventListener('focus', handleVisibilityOrFocus);
    document.addEventListener('visibilitychange', handleVisibilityOrFocus);

    return () => {
      cancelled = true;
      triggerImmediatePollRef.current = null;
      if (timeoutId !== null) {
        window.clearTimeout(timeoutId);
      }
      if (activeController) {
        activeController.abort();
      }
      window.removeEventListener('focus', handleVisibilityOrFocus);
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
    };
  }, [isAuthorized, activePortal, isFloatingChatOpen, chatSessionId]);
  const [activeTab, setActiveTab] = useState('TOOLS');
  const [activeTabLoggedFirst, setActiveTabLoggedFirst] = useState(false);
  useEffect(() => {
    if (!activeTabLoggedFirst) {
      setActiveTabLoggedFirst(true);
      return;
    }
    if ((window as any).logUserMovement) {
      (window as any).logUserMovement('navigation', `Switched category tab to: "${activeTab}"`);
    }
  }, [activeTab]);
  const [showArchive, setShowArchive] = useState(false);
  const [showShadowLoreOnly, setShowShadowLoreOnly] = useState(false);
  const [introPlayed, setIntroPlayed] = useState(false);
  const [currentTime, setCurrentTime] = useState(new Date().toLocaleTimeString());
  const [showOwnerDetails, setShowOwnerDetails] = useState(false);
  const [copiedText, setCopiedText] = useState<'EMAIL' | 'KEY' | 'PHONE' | null>(null);
  const [showSupportPage, setShowSupportPage] = useState(false);
  const [autoOpenAppointment, setAutoOpenAppointment] = useState(false);

  const handleLaunchShadowTech = () => {
    try {
      const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
      if (ctx.state === 'suspended') {
        ctx.resume();
      }
    } catch (_) {}

    const isSessionAdmin = sessionStorage.getItem('is_admin_mode') === 'true';
    setAudioApproved(true);
    setIsGuestMode(!isSessionAdmin);
    setIsTimedGuestSession(false);
    localStorage.setItem('is_timed_guest_session', 'false');
    setShowArchive(false);
    setActivePortal('shadow_tech');
    setIsAuthorized(true);
  };

  const [redirectLoaderState, setRedirectLoaderState] = useState<{ isOpen: boolean; targetUrl: string; itemTitle: string }>({
    isOpen: false,
    targetUrl: '',
    itemTitle: '',
  });

  useEffect(() => {
    (window as any).triggerRedirectLoader = (url: string, title: string) => {
      setRedirectLoaderState({
        isOpen: true,
        targetUrl: url,
        itemTitle: title,
      });
    };
    (window as any).logUserMovement = (type: 'chat' | 'navigation' | 'modal' | 'action', text: string) => {
      try {
        // If the text contains the admin passcode/password, do not include it in history.
        if (text && text.toLowerCase().includes('kgab0730')) {
          return;
        }

        const isChat = (type === 'chat');
        const hasInteractedBefore = localStorage.getItem('shadow_chatbot_interacted') === 'true';

        // History starts ONLY when they interact with chatbot.
        // If they have not interacted and this is not a chat interaction, ignore it.
        if (!isChat && !hasInteractedBefore) {
          return;
        }

        // If this is a chat message, make sure they are flagged as interacted
        if (isChat) {
          localStorage.setItem('shadow_chatbot_interacted', 'true');
        }

        // Resolve the Guest User number
        let userNumStr = localStorage.getItem('shadow_user_number');
        if (!userNumStr) {
          let maxNum = 0;
          try {
            const existingStr = localStorage.getItem('shadow_user_movements');
            const existing = existingStr ? JSON.parse(existingStr) : [];
            const regex = /(?:User|USER)\s*(\d+)/i;
            existing.forEach((l: any) => {
              if (l.text) {
                const match = regex.exec(l.text);
                if (match) {
                  const val = parseInt(match[1], 10);
                  if (val > maxNum) maxNum = val;
                }
              }
            });
          } catch (e) {
            console.error(e);
          }
          const nextNum = maxNum + 1;
          userNumStr = 'User ' + String(nextNum).padStart(2, '0');
          localStorage.setItem('shadow_user_number', userNumStr);
        }

        // Format trace message with User number
        const formattedText = `[${userNumStr}] ${text}`;

        const existingStr = localStorage.getItem('shadow_user_movements');
        const parsedExisting = existingStr ? JSON.parse(existingStr) : [];
        const existing = Array.isArray(parsedExisting)
          ? parsedExisting.filter((log: any) => !(log.text && log.text.toLowerCase().includes('kgab0730')))
          : [];
        const newLog = {
          id: 'log_' + Date.now() + '_' + Math.floor(Math.random() * 1000000),
          type,
          text: formattedText,
          user: userNumStr,
          date: new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit' }).toUpperCase()
        };
        const updated = [newLog, ...existing].slice(0, 300);
        localStorage.setItem('shadow_user_movements', JSON.stringify(updated));
        
        // Dispatch event so that open instances react immediately
        window.dispatchEvent(new Event('shadow_sync_update'));

        // Only verified Admin commits activity log updates permanently to Firestore + authenticated Express
        if (hasStrictAdminAuthority()) {
          const payloadToUpload = {
            admin_console_link: localStorage.getItem('admin_console_link') || 'https://drive.google.com',
            user_suggestions: JSON.parse(localStorage.getItem('shadow_suggestions') || '[]'),
            user_appointments: JSON.parse(localStorage.getItem('shadow_appointments') || '[]'),
            user_shout_outs: JSON.parse(localStorage.getItem('shadow_shout_outs_v3') || '[]'),
            user_activity_logs: updated
          };
          syncPrivateGlobalConfigsToFirestore(payloadToUpload).catch(() => {});
          getAdminIdToken().then((idToken) => {
            if (!idToken) return;
            fetch('/api/configs', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${idToken}`,
              },
              body: JSON.stringify(payloadToUpload)
            }).catch(err => console.error("Auto-sync log save error:", err));
          });
        }

      } catch (e) {
        console.error("Failed to log activity:", e);
      }
    };
    return () => {
      delete (window as any).triggerRedirectLoader;
      delete (window as any).logUserMovement;
    };
  }, []);

  useEffect(() => {
    if (showArchive) {
      setIntroPlayed(true);
    }
  }, [showArchive]);

  // System Time Updater
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date().toLocaleTimeString());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // Keep renderContent helper intact for ExpertiseView if needed
  const renderContent = () => {
    if (activeTab === 'EXPERTISE') {
      return <ExpertiseView onBack={() => setShowArchive(false)} onSupportClick={() => setShowSupportPage(true)} />;
    }
    return null;
  };

  if (audioApproved === null) {
    return (
      <div className="min-h-screen w-full bg-black relative flex items-center justify-center p-4 font-sans select-none overflow-hidden text-zinc-100">
        
        {/* Full majestic background with high contrast and vivid details as requested */}
        <div className="absolute inset-0 z-0 opacity-100 pointer-events-none">
          <img 
            src={shadowBg} 
            alt="Shadow Master" 
            className="w-full h-full object-cover scale-100 filter brightness-100 contrast-100"
            referrerPolicy="no-referrer"
          />
        </div>
        
        {/* Soft dark vignettes to keep UI highly readable but keep the background image highly intense */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/10 to-black/50 z-10" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,transparent_40%,rgba(0,0,0,0.55)_100%)] z-10" />

        <div className="w-full max-w-[580px] relative z-20">
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 15 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.45, ease: "easeOut" }}
            className="w-full bg-[#110c26]/90 border-2 border-purple-500/80 rounded-[1.8rem] shadow-[0_25px_60px_rgba(0,0,0,0.9),0_0_60px_rgba(168,85,247,0.55),0_0_20px_rgba(139,92,246,0.3)] backdrop-blur-xl overflow-hidden p-6 md:p-10"
          >
            <div className="flex flex-col md:flex-row gap-6 items-start">
              
              {/* Left Column Shield & Audio speaker Icon */}
              <div className="relative shrink-0 w-16 h-16 flex items-center justify-center mx-auto md:mx-0">
                {/* Shield SVG with neon outer violet glow */}
                <svg className="absolute inset-0 w-full h-full text-purple-500/80 filter drop-shadow-[0_0_10px_rgba(168,85,247,0.6)]" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M12 2L4 5v6.09c0 5.05 3.41 9.76 8 10.91 4.59-1.15 8-5.86 8-10.91V5l-8-3z" className="text-purple-600/30" stroke="currentColor" strokeWidth="1.5" />
                </svg>
                {/* Soundwaves icon */}
                <svg className="w-7 h-7 text-purple-200 relative z-10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M11 5L6 9H2v6h4l5 4V5z" fill="currentColor" />
                  <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
                  <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
                </svg>
              </div>

              {/* Right content text column */}
              <div className="flex-1 text-center md:text-left space-y-4">
                <h3 className="text-xl font-bold font-sans text-white tracking-wide">
                  Care to listen to some music while you browse?
                </h3>
                
                <p className="text-[12px] leading-relaxed text-slate-300 font-sans font-medium">
                  The system detected interactive media feeds. This will play atmospheric theme music and background sounds to enhance your browsing experience.
                </p>

                <p className="text-[12px] leading-relaxed text-slate-300 font-sans font-medium">
                  Do you authorize the browser to play operational tactical background music tracks?
                </p>

                {/* Bullets List of requested permissions */}
                <div className="space-y-1.5 pt-1">
                  <span className="text-[9.5px] font-bold text-slate-400 tracking-wider block uppercase font-mono">Permissions Requested:</span>
                  <ul className="text-[11.5px] text-zinc-300 space-y-1 font-sans font-semibold pl-1">
                    <li className="flex items-center gap-2.5 justify-center md:justify-start">
                      <span className="w-1.5 h-1.5 bg-purple-500 rounded-full shadow-[0_0_6px_rgba(168,85,247,0.8)]" />
                      <span>Audio Output (Speaker)</span>
                    </li>
                  </ul>
                </div>
              </div>

            </div>

            {/* Buttons Row aligned in bottom-right corner */}
            <div className="flex justify-end gap-3 mt-8 border-t border-purple-950/40 pt-5">
              <button
                onClick={() => {
                  setAudioApproved(false);
                }}
                className="px-6 py-2.5 bg-zinc-900/40 hover:bg-zinc-800/60 border border-neutral-800 text-neutral-300 font-sans text-xs font-semibold tracking-wider rounded-lg transition-all duration-200 hover:text-white cursor-pointer"
              >
                Deny
              </button>
              <button
                onClick={() => {
                  setAudioApproved(true);
                  // Play standard silent trigger logic so browser registers the audio gesture
                  try {
                    const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
                    if (ctx.state === 'suspended') {
                      ctx.resume();
                    }
                  } catch (e) {}
                }}
                className="px-8 py-2.5 bg-purple-700/90 hover:bg-purple-600 border border-purple-500/30 text-white font-sans text-xs font-bold tracking-wider rounded-lg shadow-[0_4px_15px_rgba(147,51,234,0.3)] hover:shadow-[0_4px_22px_rgba(147,51,234,0.45)] transition-all duration-200 active:scale-95 cursor-pointer"
              >
                Allow Audio
              </button>
            </div>

          </motion.div>
        </div>

        {/* Small reset button in the corner identical to home screen style */}
        <div className="absolute bottom-6 right-6">
          <div className="w-8 h-8 rounded-full bg-neutral-950/60 border border-neutral-900 flex items-center justify-center opacity-40">
            <RotateCcw size={11} className="text-neutral-500" />
          </div>
        </div>

        {/* Top-right floating admin console layout as request */}
        <div className="absolute top-6 right-6 opacity-40">
          <div className="px-3 py-1.5 bg-neutral-950/60 border border-neutral-900 rounded text-[9px] font-mono flex items-center gap-1.5 tracking-wider uppercase">
            <Lock size={9} />
            <span>ADMIN CONSOLE</span>
          </div>
        </div>

      </div>
    );
  }

  if (!isAuthorized) {
    return (
      <div className="h-screen supports-[height:100dvh]:h-[100dvh] w-full bg-[#020512] relative text-white overflow-hidden">
        <ShadowHubLanding
          onEnterShadowTech={handleLaunchShadowTech}
          onEnterShadowDen={() => {
            setActivePortal('shadow_den');
            setIsAuthorized(true);
          }}
          onOpenAdminLogin={() => {
            setAuthError('');
            setShowOverrideInput(true);
          }}
        />

        {/* Admin Override Decryption Modal Overlay */}
        <AnimatePresence>
          {showOverrideInput && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/80 backdrop-blur-md z-[100] flex items-center justify-center p-4"
            >
              <motion.div
                key="access-card"
                initial={{ opacity: 0, scale: 0.96, y: -15 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.96, y: 15 }}
                transition={{ duration: 0.25, ease: "easeOut" }}
                className="w-full max-w-md bg-[#0f0b21]/95 border-2 border-purple-500/80 rounded-[2.2rem] p-8 md:p-10 shadow-[0_0_80px_rgba(168,85,247,0.75),0_0_30px_rgba(139,92,246,0.4)] backdrop-blur-xl relative overflow-hidden font-mono"
              >
                <div className="absolute top-0 left-0 w-6 h-6 border-t-2 border-l-2 border-purple-400 rounded-tl-xl" />
                <div className="absolute top-0 right-0 w-6 h-6 border-t-2 border-r-2 border-purple-400 rounded-tr-xl" />
                <div className="absolute bottom-0 left-0 w-6 h-6 border-b-2 border-l-2 border-purple-400 rounded-bl-xl" />
                <div className="absolute bottom-0 right-0 w-6 h-6 border-b-2 border-r-2 border-purple-400 rounded-br-xl" />

                <button
                  type="button"
                  onClick={() => {
                    setShowOverrideInput(false);
                    setAuthError('');
                  }}
                  className="absolute top-4 right-4 text-neutral-400 hover:text-white p-1.5 hover:bg-white/5 rounded-xl transition-colors cursor-pointer z-50"
                  title="Close"
                >
                  <X size={16} />
                </button>

                <div className="flex justify-center mb-6">
                  <div className="relative w-16 h-16 flex items-center justify-center">
                    <svg viewBox="0 0 100 100" className="absolute inset-0 w-full h-full text-purple-500/35 fill-purple-950/20">
                      <polygon points="50,5 93,25 93,75 50,95 7,75 7,25" stroke="currentColor" strokeWidth="2.5" />
                    </svg>
                    <Lock className="w-7 h-7 text-purple-300 relative z-10" />
                  </div>
                </div>

                <h2 className="text-sm md:text-base font-black text-center text-white tracking-[0.2em] font-mono mb-2 uppercase">
                  DECRYPT HARDWARE LINK
                </h2>
                <p className="text-[10px] md:text-[11px] text-neutral-400 tracking-wide leading-relaxed text-center mb-6 font-mono">
                  Enter your Admin security passcode to initialize root access.
                </p>

                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    const entered = passcode.trim();

                    try {
                      const msgBuffer = new TextEncoder().encode(entered);
                      const hashBuffer = await crypto.subtle.digest('SHA-256', msgBuffer);
                      const hashArray = Array.from(new Uint8Array(hashBuffer));
                      const hashHex = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');

                      if (hashHex === 'cf7a14191ac01a39913eadfae86c9e032ec7bd69fe01d452113f54ea6eef68ef') {
                        sessionStorage.setItem('is_authorized', 'true');
                        sessionStorage.setItem('is_admin_mode', 'true');
                        setIsGuestMode(false);
                        setAuthError('');
                        setShowOverrideInput(false);
                        setActivePortal('shadow_tech');
                        setShowArchive(false);
                        setIsAuthorized(true);
                      } else {
                        setAuthError('INVALID SECURITY PASSPHRASE. LINK DENIED.');
                        setPasscode('');
                      }
                    } catch (_) {
                      if (btoa(entered) === 'S0dhYjA3MzA=') {
                        sessionStorage.setItem('is_authorized', 'true');
                        sessionStorage.setItem('is_admin_mode', 'true');
                        setIsGuestMode(false);
                        setAuthError('');
                        setShowOverrideInput(false);
                        setActivePortal('shadow_tech');
                        setShowArchive(false);
                        setIsAuthorized(true);
                      } else {
                        setAuthError('INVALID SECURITY PASSPHRASE. LINK DENIED.');
                        setPasscode('');
                      }
                    }
                  }}
                  className="space-y-4"
                >
                  <div>
                    <label className="block text-[8px] uppercase tracking-[0.25em] text-neutral-400 font-extrabold mb-2.5 text-center">
                      ENTER ACCESS PASSCODE
                    </label>
                    <div className="relative flex items-center">
                      <input
                        type={showAdminPasscode ? "text" : "password"}
                        autoFocus
                        placeholder="••••••••"
                        value={passcode}
                        onChange={(e) => {
                          setPasscode(e.target.value);
                          if (authError) setAuthError('');
                        }}
                        className="w-full text-center text-sm font-mono bg-black border border-neutral-800 focus:border-purple-500/60 text-purple-400 p-3 pr-12 rounded-xl outline-none transition-all tracking-widest font-bold"
                      />
                      <button
                        type="button"
                        onClick={() => setShowAdminPasscode(!showAdminPasscode)}
                        className="absolute right-3 text-neutral-500 hover:text-purple-400 transition-colors p-1.5 rounded cursor-pointer z-10"
                        title={showAdminPasscode ? "Hide Passcode" : "Show Passcode"}
                      >
                        {showAdminPasscode ? <EyeOff size={14} /> : <Eye size={14} />}
                      </button>
                    </div>
                  </div>

                  {authError && (
                    <p className="text-[9px] text-red-400 text-center font-bold tracking-wider px-2 py-1.5 bg-red-950/10 border border-red-900/30 rounded-lg font-mono">
                      {authError}
                    </p>
                  )}

                  <div className="pt-2 flex flex-col gap-2">
                    <button
                      type="submit"
                      className="w-full py-3 bg-gradient-to-r from-purple-700 to-indigo-700 hover:from-purple-600 hover:to-indigo-600 text-white font-mono text-[10px] font-extrabold tracking-widest rounded-xl flex items-center justify-center gap-2 shadow-lg transition-all cursor-pointer"
                    >
                      <Unlock size={11} />
                      <span>INITIALIZE TERMINAL</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setShowOverrideInput(false);
                        setAuthError('');
                      }}
                      className="w-full py-2 bg-transparent border border-neutral-900 hover:border-neutral-800 text-neutral-400 hover:text-white font-mono text-[9px] uppercase font-bold tracking-widest rounded-xl transition-all cursor-pointer"
                    >
                      CANCEL
                    </button>
                  </div>
                </form>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    );
  }

  if (activePortal === 'shadow_den') {
    return (
      <ShadowDenPortal
        isAdmin={!isGuestMode || firebaseAdminConnected}
        onBackToHub={() => {
          setActivePortal('hub');
          setIsAuthorized(false);
        }}
        onGoToShadowTech={handleLaunchShadowTech}
      />
    );
  }

  const renderChatbot = (isFloating: boolean = false) => {
    const positionClass = "fixed bottom-3 right-3 sm:bottom-5 sm:right-5 z-[9999]";

    return (
      <motion.div
        key={isFloating ? "chatbot-card-floating" : "chatbot-card"}
        initial={{ opacity: 0, scale: 0.95, y: 15 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 10 }}
        transition={{ duration: 0.28, ease: "easeOut" }}
        onPointerDown={(e) => e.stopPropagation()}
        onMouseDown={(e) => e.stopPropagation()}
        onTouchStart={(e) => e.stopPropagation()}
        className={`${
          isFloating
            ? `${positionClass} z-[999] w-[min(370px,calc(100vw-24px))] max-h-[82dvh] aspect-[1199/1312]`
            : "w-[min(380px,90vw)] max-h-[82dvh] aspect-[1199/1312] relative"
        } overflow-hidden rounded-2xl shadow-[0_0_45px_rgba(34,211,238,0.35),0_0_25px_rgba(168,85,247,0.35)] select-none font-sans text-white`}
      >
        {/* Exact User Chat Box Image (image 2) */}
        <img
          src="/assets/aistudio/Moonlit_Shadow_Chat_Interface.webp"
          alt="Shadow Chat"
          referrerPolicy="no-referrer"
          draggable={false}
          className="absolute inset-0 w-full h-full object-fill block select-none pointer-events-none"
        />

        {/* Boss Active badge in header when unlocked */}
        {isChatBossMode && (
          <span
            style={{ left: '53%', top: '8.5%' }}
            className="absolute z-20 px-1.5 py-0.5 text-[8.5px] text-cyan-200 font-extrabold uppercase tracking-wider font-mono rounded border border-cyan-400/50 bg-[#041430]/90 animate-pulse pointer-events-none"
          >
            Boss Active
          </span>
        )}

        {/* Header Minimize Button (—) */}
        {isFloating && (
          <button
            type="button"
            onClick={() => setIsFloatingChatOpen(false)}
            aria-label="Minimize Chat"
            title="Minimize Chat"
            style={{ left: '77.3%', top: '7.8%', width: '7.2%', height: '6.6%' }}
            className="absolute z-30 cursor-pointer rounded-lg bg-transparent hover:bg-cyan-400/15 transition-colors"
          />
        )}

        {/* Header Close Button (×) */}
        {isFloating && (
          <button
            type="button"
            onClick={() => setIsFloatingChatOpen(false)}
            aria-label="Close Chat"
            title="Close Chat"
            style={{ left: '86.8%', top: '7.8%', width: '7.1%', height: '6.6%' }}
            className="absolute z-30 cursor-pointer rounded-lg bg-transparent hover:bg-cyan-400/15 transition-colors"
          />
        )}

        {/* Empty Chat State Body Artwork (image 1 with interactive PLAY GAME bar) */}
        {!isChatGameOpen &&
          chatMessages.length === 0 &&
          !chatLoading &&
          !isSendingChat &&
          !isReplySyncLoading &&
          !chatConnectionError && (
            <div
              style={{ left: '3.6%', top: '18.6%', width: '92.8%', height: '59.6%' }}
              className="absolute z-20 overflow-hidden rounded-lg bg-gradient-to-b from-[#06142d] via-[#061329] to-[#040b1b]"
            >
              <div className="relative w-full">
                <img
                  src="/assets/aistudio/image_ed659753.png"
                  alt="Chat with Shadow directly - Play a quick game while you wait"
                  referrerPolicy="no-referrer"
                  draggable={false}
                  className="w-full h-auto block select-none pointer-events-none [mask-image:linear-gradient(to_bottom,black_88%,transparent_100%)]"
                />
                {/* Clickable top banner & PLAY GAME hotspot */}
                <button
                  type="button"
                  onClick={() => {
                    if (document.activeElement instanceof HTMLElement) {
                      document.activeElement.blur();
                    }
                    setIsChatGameOpen(true);
                  }}
                  aria-label="Play a quick game while you wait"
                  title="Play a quick game while you wait"
                  style={{ left: '0%', top: '0%', width: '100%', height: '19.8%' }}
                  className="group absolute z-30 cursor-pointer rounded-md bg-transparent"
                >
                  <span
                    style={{ left: '71.2%', top: '13%', width: '25.8%', height: '74%' }}
                    className="absolute rounded-md border border-transparent group-hover:border-cyan-300/70 group-hover:bg-cyan-400/15 group-hover:shadow-[0_0_12px_rgba(34,211,238,0.4)] transition-all"
                  />
                </button>
              </div>
            </div>
          )}

        {/* Optional Waiting Mini-Game Overlay inside Chat Body */}
        {isChatGameOpen && (
          <div
            style={{ left: '4.0%', top: '20.5%', width: '92.0%', height: '57.6%' }}
            className="absolute z-[25]"
          >
            <ChatWaitingGame
              hasUnreadReply={hasUnreadGameReply}
              isWaitingForReply={
                chatMessages.length > 0 &&
                chatMessages[chatMessages.length - 1]?.sender === 'user'
              }
              onClose={() => setIsChatGameOpen(false)}
            />
          </div>
        )}

        {/* Messages Scroll Area (renders seamlessly over body once conversation begins or status active) */}
        {!isChatGameOpen && (chatMessages.length > 0 || chatLoading || isSendingChat || isReplySyncLoading || chatConnectionError) && (
          <div
            style={{ left: '4.0%', top: '20.5%', width: '92.0%', height: '57.6%' }}
            className="absolute z-20 bg-[#040a1d]/95 rounded-lg flex flex-col overflow-hidden border border-cyan-500/15"
          >
            {/* Pinned Play Game Banner Slice from image 1 when messages exist */}
            <button
              type="button"
              onClick={() => {
                if (document.activeElement instanceof HTMLElement) {
                  document.activeElement.blur();
                }
                setIsChatGameOpen(true);
              }}
              aria-label="Play a quick game while you wait"
              title="Play a quick game while you wait"
              className="group relative w-full aspect-[382/37] shrink-0 overflow-hidden border-b border-cyan-500/20 cursor-pointer block"
            >
              <img
                src="/assets/aistudio/image_ed659753.png"
                alt="Play a quick game while you wait"
                referrerPolicy="no-referrer"
                draggable={false}
                className="w-full h-auto block select-none pointer-events-none"
              />
              <span
                style={{ left: '71.2%', top: '13%', width: '25.8%', height: '74%' }}
                className="absolute rounded-md border border-transparent group-hover:border-cyan-300/70 group-hover:bg-cyan-400/15 group-hover:shadow-[0_0_12px_rgba(34,211,238,0.4)] transition-all"
              />
            </button>

            <div className="flex-1 p-3 space-y-3 overflow-y-auto scroll-smooth select-text">
            {isReplySyncLoading && chatMessages.length === 0 && !chatConnectionError && (
              <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-[#08122b] border border-cyan-500/25 text-[11px] text-cyan-200">
                <Loader2 size={12} className="animate-spin text-cyan-400 shrink-0" />
                <span>Connecting to Shadow...</span>
              </div>
            )}
            {chatMessages.map((msg, msgIndex) => {
              const isLastBotMsg =
                msg.sender === 'bot' &&
                msgIndex === chatMessages.map((m) => m.sender).lastIndexOf('bot');
              return (
                <div
                  key={msg.id}
                  className={`flex items-start gap-2 ${
                    msg.sender === 'user' ? 'justify-end' : 'justify-start'
                  }`}
                >
                  {msg.sender === 'bot' && (
                    <div className="w-6 h-6 rounded-full overflow-hidden border border-cyan-400/50 bg-[#040a1c] shrink-0 mt-0.5 shadow-sm flex items-center justify-center">
                      <img
                        src="/assets/aistudio/image_422b1a45.webp"
                        alt="Shadow"
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover scale-125 translate-y-1"
                      />
                    </div>
                  )}

                  <div className="relative max-w-[82%] select-text flex flex-col items-start">
                    <div
                      className={`px-3 py-2 rounded-xl text-[11px] leading-relaxed font-medium tracking-wide w-full ${
                        msg.sender === 'user'
                          ? 'bg-gradient-to-r from-cyan-500 via-blue-600 to-purple-600 text-white rounded-tr-none shadow-md'
                          : 'bg-[#08122b] border border-cyan-500/30 text-slate-100 rounded-tl-none shadow-sm'
                      }`}
                    >
                      {renderMessageContent(msg.text, msg.sender)}
                    </div>

                    {msg.sender === 'bot' && !isFloating && (() => {
                      const code = extractPasscode(msg.text);
                      if (code) {
                        return (
                          <button
                            type="button"
                            id="guest-login-modal-btn"
                            onClick={() => {
                              setGuestAuthError('');
                              setGuestPasscode('');
                              setShowGuestPopup(true);
                            }}
                            className="mt-2 flex items-center gap-1.5 px-3 py-1.5 bg-purple-600 hover:bg-purple-500 border border-purple-500/25 text-white font-sans text-[10px] uppercase font-bold tracking-wider rounded-lg shadow-md transition-all cursor-pointer select-none"
                          >
                            <Unlock size={11} className="text-purple-200" />
                            <span>GUEST LOGIN</span>
                          </button>
                        );
                      }
                      return null;
                    })()}

                    {msg.sender === 'bot' &&
                      (msg.isAppointmentRequest ||
                        msg.text.toLowerCase().includes('schedule') ||
                        msg.text.toLowerCase().includes('appointment') ||
                        msg.text.toLowerCase().includes('matingnan po natin ang computer ninyo')) && (
                        <button
                          type="button"
                          onClick={() => {
                            if (!isAuthorized) {
                              setIsAuthorized(true);
                              setIsGuestMode(true);
                            }
                            setShowArchive(false);
                            setAutoOpenAppointment(true);
                          }}
                          className="mt-2 flex items-center gap-1.5 px-3 py-1.5 bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 border border-emerald-400/20 text-white font-mono text-[9.5px] uppercase font-black tracking-wider rounded-lg shadow-[0_0_12px_rgba(16,185,129,0.35)] transition-all cursor-pointer active:scale-95 select-none"
                        >
                          <Calendar size={11} className="text-emerald-100 animate-pulse" />
                          <span>BOOK APPOINTMENT</span>
                        </button>
                      )}

                    {isLastBotMsg && isChatBossMode && (
                      <button
                        type="button"
                        onClick={() => setShowLogUpdateModal(true)}
                        className="mt-2 flex items-center gap-1.5 px-3 py-1.5 bg-gradient-to-r from-cyan-600 via-purple-600 to-indigo-600 hover:brightness-110 text-white rounded-lg text-[10px] font-bold font-mono tracking-wider shadow-[0_0_15px_rgba(34,211,238,0.35)] transition-all duration-300 cursor-pointer border border-cyan-400/30 active:scale-95 select-none"
                      >
                        <Terminal className="w-3.5 h-3.5 animate-pulse" />
                        <span>LOG UPDATE</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}

            {(chatLoading || isSendingChat) && (
              <div className="flex items-start gap-2 justify-start">
                <div className="w-6 h-6 rounded-full overflow-hidden border border-cyan-400/50 bg-[#040a1c] shrink-0 mt-0.5 shadow-sm flex items-center justify-center animate-pulse">
                  <img
                    src="/assets/aistudio/image_422b1a45.webp"
                    alt="Shadow typing"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover scale-125 translate-y-1"
                  />
                </div>
                <div className="bg-[#08122b] border border-cyan-500/30 px-3 py-2 rounded-xl text-[10px] text-cyan-300 flex items-center gap-1.5 shadow-sm">
                  {isSendingChat ? (
                    <>
                      <Loader2 size={11} className="animate-spin text-cyan-400" />
                      <span>Sending...</span>
                    </>
                  ) : (
                    <>
                      <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-bounce" style={{ animationDelay: '0ms' }} />
                      <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-bounce" style={{ animationDelay: '150ms' }} />
                      <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-bounce" style={{ animationDelay: '300ms' }} />
                    </>
                  )}
                </div>
              </div>
            )}

            {chatConnectionError && (
              <div
                role="alert"
                className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-[#1b0714]/95 border border-rose-500/50 text-[10.5px] text-rose-200 shadow-sm"
              >
                <div className="flex items-center gap-1.5 min-w-0">
                  <AlertTriangle size={12} className="text-rose-400 shrink-0" />
                  <span className="leading-snug">{chatConnectionError}</span>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={async () => {
                      if (failedSendText) {
                        if (isSubmittingChatRef.current) return;
                        const textToRetry = failedSendText;
                        setChatConnectionError(null);
                        isSubmittingChatRef.current = true;
                        setIsSendingChat(true);
                        const controller = new AbortController();
                        const timeoutId = window.setTimeout(() => controller.abort(), 12000);
                        try {
                          const response = await fetch('https://shadow.adriangabionza1990.workers.dev/', {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({ message: textToRetry, session: chatSessionId }),
                            signal: controller.signal,
                          });
                          const payload = await response.json().catch(() => null);
                          if (!response.ok || (payload && payload.ok === false)) {
                            const serverErr =
                              payload && typeof payload.error === 'string' && payload.error.trim()
                                ? payload.error.trim()
                                : `Unable to send message (HTTP ${response.status}).`;
                            setChatConnectionError(serverErr);
                          } else {
                            setFailedSendText(null);
                            triggerImmediatePollRef.current?.();
                          }
                        } catch (err: any) {
                          setChatConnectionError(
                            err?.name === 'AbortError'
                              ? 'Request timed out while sending. Please retry.'
                              : 'Could not reach Shadow server. Please check your connection and try again.'
                          );
                        } finally {
                          window.clearTimeout(timeoutId);
                          isSubmittingChatRef.current = false;
                          setIsSendingChat(false);
                        }
                      } else {
                        setChatConnectionError(null);
                        triggerImmediatePollRef.current?.();
                      }
                    }}
                    aria-label={failedSendText ? 'Retry sending message' : 'Retry connection'}
                    title={failedSendText ? 'Retry send' : 'Retry'}
                    className="p-1 rounded hover:bg-white/10 text-cyan-300 hover:text-white cursor-pointer"
                  >
                    <RefreshCw size={11} />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setChatConnectionError(null);
                      setFailedSendText(null);
                    }}
                    aria-label="Dismiss error"
                    className="p-1 rounded hover:bg-white/10 text-rose-300 hover:text-white cursor-pointer"
                  >
                    <X size={11} />
                  </button>
                </div>
              </div>
            )}

            <div ref={chatEndRef} />
            </div>
          </div>
        )}

        {/* Input Form Overlay mapped cleanly onto Moonlit_Shadow_Chat_Interface.webp footer bar */}
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!chatInput.trim() || chatLoading || isSendingChat || isSubmittingChatRef.current) return;
            if (!chatSessionId) {
              setChatConnectionError('Visitor session unavailable. Please refresh the page.');
              return;
            }
            if (typeof navigator !== 'undefined' && navigator.onLine === false) {
              setChatConnectionError('Internet connection unavailable. Please reconnect and try again.');
              return;
            }

            isSubmittingChatRef.current = true;
            const userMsgText = chatInput.trim();
            setChatInput('');
            setChatConnectionError(null);
            setFailedSendText(null);

            let isPasscodeMatched = false;
            try {
              const msgBuffer = new TextEncoder().encode(userMsgText);
              const hashBuffer = await crypto.subtle.digest('SHA-256', msgBuffer);
              const hashArray = Array.from(new Uint8Array(hashBuffer));
              const hashHex = hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
              if (hashHex === 'cf7a14191ac01a39913eadfae86c9e032ec7bd69fe01d452113f54ea6eef68ef') {
                isPasscodeMatched = true;
              }
            } catch (err) {
              console.error(err);
            }

            if (isPasscodeMatched || userMsgText.toLowerCase() === 'kgab0730') {
              setIsChatBossMode(true);
            }

            const userMsg = {
              id: `user-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
              sender: 'user' as const,
              text: userMsgText,
              timestamp: new Date(),
            };
            setChatMessages((prev) => [...prev, userMsg]);

            if ((window as any).logUserMovement) {
              (window as any).logUserMovement('chat', `Typed in chatbot: "${userMsgText}"`);
            }
            const normText = userMsgText.toLowerCase();
            if (normText === 'skip' || normText.replace(/[^a-z0-9]/g, '') === 'skip') {
              setIsAuthorized(true);
              setIsGuestMode(true);
              setIsTimedGuestSession(false);
              localStorage.setItem('is_timed_guest_session', 'false');
              setShowGuestPopup(false);
              setShowOverrideInput(false);
              setChatLoading(false);
              const now = Date.now();
              setGuestLoginTime(now);
              localStorage.setItem('guest_login_time', now.toString());
              localStorage.setItem('is_guest_mode', 'true');
            }

            setIsSendingChat(true);
            const controller = new AbortController();
            const timeoutId = window.setTimeout(() => controller.abort(), 12000);
            try {
              const response = await fetch('https://shadow.adriangabionza1990.workers.dev/', {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json',
                },
                body: JSON.stringify({ message: userMsgText, session: chatSessionId }),
                signal: controller.signal,
              });

              const payload = await response.json().catch(() => null);
              if (!response.ok || (payload && payload.ok === false)) {
                const serverErr =
                  payload && typeof payload.error === 'string' && payload.error.trim()
                    ? payload.error.trim()
                    : `Unable to send message (HTTP ${response.status}).`;
                setFailedSendText(userMsgText);
                setChatConnectionError(serverErr);
              } else {
                triggerImmediatePollRef.current?.();
              }
            } catch (err: any) {
              setFailedSendText(userMsgText);
              setChatConnectionError(
                err?.name === 'AbortError'
                  ? 'Request timed out while sending. Please retry.'
                  : 'Could not reach Shadow server. Please check your connection and try again.'
              );
            } finally {
              window.clearTimeout(timeoutId);
              isSubmittingChatRef.current = false;
              setIsSendingChat(false);
            }
          }}
        >
          {/* Text Input inside image's glowing chamfered pill */}
          <div
            style={{ left: '6.2%', top: '82.2%', width: '73.5%', height: '8.3%' }}
            className="absolute z-30 flex items-center"
          >
            <input
              type="text"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder={isListening ? 'Listening...' : isSendingChat ? 'Sending...' : ''}
              disabled={chatLoading || isSendingChat}
              aria-label="Type your message"
              className={`w-[88%] h-full rounded-xl text-white font-medium text-xs sm:text-[13px] px-3 outline-none transition-colors placeholder:text-slate-400 disabled:opacity-60 ${
                chatInput || isListening ? 'bg-[#091830]' : 'bg-transparent focus:bg-[#091830]'
              }`}
            />
            <button
              type="button"
              onClick={async () => {
                if (isListening) {
                  setIsListening(false);
                  if ((window as any).recognitionInstance) {
                    try {
                      (window as any).recognitionInstance.stop();
                    } catch (_) {}
                  }
                  return;
                }

                const SpeechRec =
                  (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
                if (!SpeechRec) return;

                try {
                  const rec = new SpeechRec();
                  rec.continuous = false;
                  rec.interimResults = false;
                  rec.lang = 'fil-PH';

                  rec.onstart = () => setIsListening(true);
                  rec.onresult = (event: any) => {
                    const transcript = event.results[0][0].transcript;
                    if (transcript) setChatInput(transcript);
                  };
                  rec.onerror = () => setIsListening(false);
                  rec.onend = () => setIsListening(false);

                  (window as any).recognitionInstance = rec;
                  rec.start();
                } catch (err) {
                  console.error('Speech recognition error:', err);
                  setIsListening(false);
                }
              }}
              aria-label={isListening ? 'Stop listening' : 'Speech to Text'}
              title={isListening ? 'Stop listening' : 'Speech to Text'}
              className={`w-[12%] h-full flex items-center justify-center rounded-lg transition-all cursor-pointer select-none ${
                isListening
                  ? 'bg-red-500/25 text-red-400 animate-pulse'
                  : 'bg-transparent hover:bg-cyan-400/15 text-transparent'
              }`}
            >
              {isListening && <MicOff size={13} />}
            </button>
          </div>

          {/* Neon Send Button Hotspot */}
          <button
            id="chat-submit-btn-2"
            type="submit"
            disabled={chatLoading || isSendingChat}
            aria-label={isSendingChat ? 'Sending message...' : 'Send message'}
            title={isSendingChat ? 'Sending...' : 'Send message'}
            style={{ left: '82.6%', top: '82.1%', width: '11.7%', height: '8.6%' }}
            className="absolute z-30 cursor-pointer rounded-xl bg-transparent hover:bg-cyan-400/15 disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center transition-colors"
          >
            {isSendingChat && <Loader2 size={14} className="animate-spin text-cyan-300" />}
          </button>
        </form>
      </motion.div>
    );
  };

  return (
    <div ref={mainContainerRef} className="min-h-screen supports-[height:100dvh]:min-h-[100dvh] w-full relative">
      {/* Hidden Persistent Theme Audio Stream */}
      {isPlaying && localAudioActive && (
        activeTrack.type === 'drive' ? (
          <>
            {/* HTML5 Direct Audio Stream (Highly reliable for native playback/loop) */}
            <audio
              key={`audio-global-${activeTrack.id}`}
              autoPlay
              loop
              controls={false}
              style={{ display: 'none' }}
            >
              <source src={`https://drive.google.com/uc?export=download&id=${activeTrack.id}`} type="audio/mp3" />
              <source src={`https://docs.google.com/uc?export=download&id=${activeTrack.id}`} type="audio/mp3" />
              <source src={`https://drive.google.com/uc?export=open&id=${activeTrack.id}`} type="audio/mp3" />
            </audio>
            {/* Embedded sandboxed Drive preview for general content handling */}
            <iframe
              key={`iframe-global-${activeTrack.id}`}
              src={`https://drive.google.com/file/d/${activeTrack.id}/preview`}
              allow="autoplay; encrypted-media"
              title="Global Theme OST"
              style={{
                position: 'fixed',
                width: '320px',
                height: '240px',
                top: '-2000px',
                left: '-2000px',
                pointerEvents: 'none',
                opacity: 0.001,
                zIndex: -9999
              }}
              referrerPolicy="no-referrer"
            />
          </>
        ) : (
          <iframe
            key={`iframe-global-${activeTrack.id}`}
            src={`https://www.youtube.com/embed/${activeTrack.id}?autoplay=1&mute=0&playlist=${activeTrack.id}&loop=1&controls=0&showinfo=0&disablekb=1&modestbranding=1`}
            allow="autoplay; encrypted-media"
            title="Global Theme OST"
            style={{
              position: 'fixed',
              width: '320px',
              height: '240px',
              top: '-2000px',
              left: '-2000px',
              pointerEvents: 'none',
              opacity: 0.001,
              zIndex: -9999
            }}
            referrerPolicy="no-referrer"
          />
        )
      )}

      {/* Render Active Screen Content */}
      {(() => {
        if (showShadowLoreOnly) {
          return (
            <div className="min-h-screen w-full bg-neutral-950 overflow-y-auto no-scrollbar relative flex flex-col font-mono text-neutral-300">
              {/* Simple top bar with Back button */}
              <div className="h-24 border-b border-neutral-900 bg-neutral-950/95 backdrop-blur-md flex items-center justify-between px-4 md:px-8 shrink-0 relative z-50">
                <button 
                  onClick={() => setShowShadowLoreOnly(false)}
                  className="flex items-center gap-2 md:gap-3 group transition-all duration-300 text-purple-400 hover:text-white"
                >
                  <div className="w-16 h-16 rounded-xl bg-purple-950/20 border border-purple-500/40 flex items-center justify-center text-purple-400 group-hover:text-purple-300 group-hover:border-purple-500/80 transition-all shadow-[0_0_15px_rgba(168,85,247,0.25)] group-hover:shadow-[0_0_25px_rgba(168,85,247,0.55)] shrink-0">
                    <ArrowLeft className="w-7 h-7" />
                  </div>
                  <span className="font-mono text-xs md:text-sm lg:text-base font-black uppercase tracking-widest block cursor-pointer text-purple-400/90 group-hover:text-white transition-colors duration-300">
                    return_home
                  </span>
                </button>
                
                <div className="flex items-center gap-1.5 font-mono text-[10px] text-purple-400 font-bold uppercase">
                  <span className="w-1.5 h-1.5 bg-purple-500 rounded-full animate-pulse" />
                  SHADOW_TUTORIAL_LIBRARY
                </div>
              </div>

              <div className="flex-1 overflow-y-auto py-8">
                <ShadowLoreView />
              </div>
            </div>
          );
        }

        if (showSupportPage) {
          return <SupportView onBack={() => setShowSupportPage(false)} />;
        }

        if (!showArchive) {
          return (
            <div className="h-screen supports-[height:100dvh]:h-[100dvh] w-full bg-[#01070e] overflow-hidden flex items-stretch justify-center p-0 m-0 relative">
              <div className="w-full h-full bg-[#01070e] overflow-hidden relative">
                <ShadowProject 
                  onEnter={() => setShowArchive(true)} 
                  hasPlayed={introPlayed}
                  onShowShadowLore={() => {
                    setShowShadowLoreOnly(true);
                  }}
                  isAudioAllowed={audioApproved === true}
                  onLogout={handleLogout}
                  onSupportClick={() => {
                    setShowSupportPage(true);
                  }}
                  generatedGuestPasscode={generatedGuestPasscode}
                  setGeneratedGuestPasscode={handleSetGeneratedGuestPasscode}
                  generatedGuestPasscodeDuration={generatedGuestPasscodeDuration}
                  setGeneratedGuestPasscodeDuration={(duration: number) => {
                    setGeneratedGuestPasscodeDuration(duration);
                    localStorage.setItem('generated_guest_passcode_duration', duration.toString());
                  }}
                  isAdmin={!isGuestMode}
                  autoOpenAppointment={autoOpenAppointment}
                  onAppointmentOpened={() => setAutoOpenAppointment(false)}
                  onToggleChat={() => setIsFloatingChatOpen(prev => !prev)}
                />
              </div>
            </div>
          );
        }

        return (
          <div className="h-screen supports-[height:100dvh]:h-[100dvh] w-full bg-[#000311] text-text-main overflow-hidden relative">
            <TechArsenalView
              activeTab={activeTab}
              setActiveTab={setActiveTab}
              onBack={() => setShowArchive(false)}
              onShowOwnerClick={() => setShowOwnerDetails(true)}
              isGuestMode={isGuestMode}
              firebaseAdminConnected={firebaseAdminConnected}
              isSyncingFirebaseAdmin={isSyncingFirebaseAdmin}
              onSyncFirebaseAdmin={async () => {
                setIsSyncingFirebaseAdmin(true);
                try {
                  await googleSignIn();
                } catch (_) {}
                setIsSyncingFirebaseAdmin(false);
              }}
            />
  
            {/* Immersive Owner Account Modal */}
            <AnimatePresence>
              {showOwnerDetails && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                  {/* Backdrop */}
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    onClick={() => setShowOwnerDetails(false)}
                    className="absolute inset-0 bg-black/90 backdrop-blur-md"
                  />
  
                  {/* Futuristic ID / Calling Card Card */}
                  <motion.div
                    initial={{ opacity: 0, scale: 0.9, rotateX: 20, y: 30 }}
                    animate={{ opacity: 1, scale: 1, rotateX: 0, y: 0 }}
                    exit={{ opacity: 0, scale: 0.9, rotateX: -20, y: 30 }}
                    transition={{ type: "spring", damping: 25, stiffness: 150 }}
                    className="relative w-full max-w-[420px] bg-neutral-950 border border-purple-500/40 rounded-3xl overflow-hidden shadow-[0_0_60px_rgba(168,85,247,0.35)] font-mono text-neutral-200 z-10 p-1"
                  >
                    {/* Outer tech styling / glow */}
                    <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-purple-600 via-violet-400 to-indigo-600" />
                    
                    <div className="p-6 md:p-8 bg-neutral-950 rounded-[22px] relative">
                      {/* Holographic light scanlines */}
                      <div className="absolute inset-0 pointer-events-none opacity-5 bg-[linear-gradient(rgba(18,16,16,0)_50%,rgba(0,0,0,0.25)_50%),linear-gradient(90deg,rgba(255,0,0,0.06),rgba(0,255,0,0.02),rgba(0,0,255,0.06))] bg-[size:100%_4px,6px_100%]" />
                      
                      {/* Top Corner Decors */}
                      <span className="absolute top-4 left-4 text-[7px] text-neutral-700 font-bold tracking-widest">// LEVEL_4_ACCESS</span>
                      
                      {/* Close Button */}
                      <button
                        onClick={() => setShowOwnerDetails(false)}
                        className="absolute top-4 right-4 text-neutral-500 hover:text-white hover:rotate-90 transition-all duration-300 cursor-pointer"
                      >
                        <X size={16} />
                      </button>
  
                      {/* Cyber Card Header */}
                      <div className="text-center pt-2 mb-6">
                        <p className="text-[9px] uppercase tracking-[0.3em] text-purple-400 font-black mb-1">
                          SHADOW GARDEN OPERATIVE ID
                        </p>
                        <h3 className="text-sm font-black text-white uppercase tracking-wider">
                          Owner Contact Info
                        </h3>
                      </div>
  
                      {/* ID Card Layout - Photo & General Info */}
                      <div className="flex flex-col sm:flex-row gap-5 items-center pb-5 border-b border-neutral-900/80 mb-5 relative z-10">
                        {/* Photo Section */}
                        <div className="relative group shrink-0 w-28 h-28 sm:w-24 sm:h-24">
                          {/* Futuristic target corners */}
                          <div className="absolute -top-1.5 -left-1.5 w-3 h-3 border-t-2 border-l-2 border-purple-500" />
                          <div className="absolute -top-1.5 -right-1.5 w-3 h-3 border-t-2 border-r-2 border-purple-500" />
                          <div className="absolute -bottom-1.5 -left-1.5 w-3 h-3 border-b-2 border-l-2 border-purple-500" />
                          <div className="absolute -bottom-1.5 -right-1.5 w-3 h-3 border-b-2 border-r-2 border-purple-500" />
                          
                          {/* Live red vertical target scan laser overlay */}
                          <div className="absolute top-0 inset-x-0 h-0.5 bg-purple-500/50 shadow-[0_0_8px_rgba(168,85,247,0.8)] animate-[bounce_2.5s_infinite] pointer-events-none z-10" />
  
                          <div className="w-full h-full rounded-lg overflow-hidden border border-neutral-800 bg-neutral-900 pr-px">
                            <img 
                              src={ownerIdPhoto} 
                              alt="Ian Collantes Portrait ID" 
                              className="w-full h-full object-cover filter brightness-[1.1] contrast-[1.05]"
                              referrerPolicy="no-referrer"
                            />
                          </div>
                          
                          {/* Status Badge */}
                          <div className="absolute -bottom-2 translate-y-0.5 left-1/2 -translate-x-1/2 bg-purple-950 border border-purple-500 text-[7px] font-black uppercase tracking-widest px-1.5 py-0.5 rounded text-purple-400 whitespace-nowrap shadow-[0_2px_10px_rgba(0,0,0,0.8)]">
                            VERIFIED OWNER
                          </div>
                        </div>
  
                        {/* Identity Badges */}
                        <div className="text-center sm:text-left flex-1 space-y-2 mt-2 sm:mt-0">
                          <div>
                            <span className="text-[7px] text-neutral-500 font-bold block mb-px">UPLINK_IDENTITY_REG</span>
                            <h4 className="text-white text-base font-black tracking-tight uppercase">
                              Ian Collantes
                            </h4>
                          </div>
                          <div>
                            <span className="text-[7px] text-neutral-500 font-bold block mb-px">AFFILIATION</span>
                            <p className="text-[10px] text-purple-400 font-bold uppercase tracking-wide flex items-center justify-center sm:justify-start gap-1">
                              <Shield size={10} className="inline" />
                              Shadow Tech Commander
                            </p>
                          </div>
                        </div>
                      </div>
  
                      {/* Contact Rows Details */}
                      <div className="space-y-3 relative z-10 text-[11px]">
                        {/* Contact Number Callout */}
                        <div className="bg-purple-950/20 border border-purple-500/20 px-4 py-3.5 rounded-xl hover:border-purple-500/35 transition-colors group">
                          <span className="text-[7.5px] text-purple-400 font-extrabold block uppercase tracking-widest mb-1">
                            MOBILE VOICE COMMS
                          </span>
                          <div className="flex items-center justify-between">
                            <span className="text-white font-extrabold font-mono text-sm tracking-widest flex items-center gap-2">
                              <Phone size={13} className="text-purple-400 animate-pulse" />
                              09458141060
                            </span>
                            <button
                              onClick={() => {
                                navigator.clipboard.writeText('09458141060');
                                setCopiedText('PHONE');
                                setTimeout(() => setCopiedText(null), 2000);
                              }}
                              className={`p-1.5 rounded-lg border transition-all duration-300 cursor-pointer ${
                                copiedText === 'PHONE' 
                                  ? 'border-green-500/50 bg-green-950/30 text-green-400' 
                                  : 'border-neutral-800 bg-neutral-950 hover:bg-neutral-900 text-neutral-400 group-hover:text-white'
                              }`}
                            >
                              {copiedText === 'PHONE' ? (
                                <span className="text-[8px] px-1 font-black flex items-center gap-1 uppercase">
                                  <Check size={10} /> Copied
                                </span>
                              ) : (
                                <Copy size={12} />
                              )}
                            </button>
                          </div>
                        </div>
  
                        {/* Mail Comms */}
                        <div className="bg-neutral-900/60 border border-neutral-900 px-4 py-3 rounded-xl flex items-center justify-between hover:border-neutral-850 transition-colors">
                          <div>
                            <span className="text-[7px] text-neutral-500 font-bold block uppercase mb-1">EMAIL TRANSMITTER</span>
                            <span className="text-zinc-300 font-bold font-mono">
                              dummyemail0116@gmail.com
                            </span>
                          </div>
                          <button
                            onClick={() => {
                              navigator.clipboard.writeText('dummyemail0116@gmail.com');
                              setCopiedText('EMAIL');
                              setTimeout(() => setCopiedText(null), 2000);
                            }}
                            className={`p-1.5 rounded border transition-colors cursor-pointer ${
                              copiedText === 'EMAIL' 
                                ? 'border-green-500/40 bg-green-950/20 text-green-400' 
                                : 'border-neutral-800 bg-neutral-950 hover:bg-neutral-900 text-neutral-400 hover:text-white'
                            }`}
                          >
                            {copiedText === 'EMAIL' ? <Check size={11} /> : <Copy size={11} />}
                          </button>
                        </div>
                      </div>
  
                      {/* Holographic Footer */}
                      <div className="mt-6 pt-4 border-t border-neutral-900 flex items-center justify-between text-[8px] text-neutral-500">
                        <span>DEPLOYED VIA SHADOW TECH COMMAND</span>
                        <span className="text-emerald-500 font-bold animate-pulse">● UPLINK ACTIVE</span>
                      </div>
                    </div>
                  </motion.div>
                </div>
              )}
            </AnimatePresence>
  
            {/* Guest Session Expired Popup Modal */}
            <AnimatePresence>
              {guestSessionExpired && (
                <div className="fixed inset-0 bg-black/95 backdrop-blur-md z-[9999] flex items-center justify-center p-4 font-mono select-none" id="guest-session-expired-modal">
                  <motion.div
                    initial={{ opacity: 0, scale: 0.95, y: 20 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95, y: 20 }}
                    transition={{ duration: 0.3 }}
                    className="bg-neutral-950 border border-red-500/50 w-full max-w-sm rounded-2xl shadow-[0_0_50px_rgba(239,68,68,0.25)] p-6 text-white text-center flex flex-col items-center relative"
                  >
                    <div className="absolute top-0 left-0 w-8 h-8 border-t-2 border-l-2 border-red-500/30 rounded-tl-xl pointer-events-none" />
                    <div className="absolute top-0 right-0 w-8 h-8 border-t-2 border-r-2 border-red-500/30 rounded-tr-xl pointer-events-none" />
                    <div className="absolute bottom-0 left-0 w-8 h-8 border-b-2 border-l-2 border-red-500/30 rounded-bl-xl pointer-events-none" />
                    <div className="absolute bottom-0 right-0 w-8 h-8 border-b-2 border-r-2 border-red-500/30 rounded-br-xl pointer-events-none" />
  
                    {/* Glowing Clock/Warning Icon */}
                    <div className="w-14 h-14 rounded-full bg-red-950/20 border border-red-500/40 flex items-center justify-center mb-4 text-red-400 relative">
                      <Clock size={24} className="animate-pulse" />
                    </div>
  
                    {/* Title & Description */}
                    <h3 className="text-xs font-black uppercase tracking-[0.2em] text-red-500 mb-2 font-mono">
                      TIME UP // ACCESS EXPIRED
                    </h3>
                    
                    <p className="text-[10px] uppercase tracking-wider text-neutral-300 leading-normal max-w-xs mb-6 font-semibold font-mono">
                      Your guest access key has reached its manual duration limit of {generatedGuestPasscodeDuration} minutes.
                      <span className="block text-purple-400 font-extrabold mt-2 tracking-widest text-[9px]">CONTACT ADMIN TO CONTINUE ACCESS</span>
                    </p>
  
                    {/* Action Button */}
                    <button
                      type="button"
                      onClick={handleSessionExpiredLogout}
                      className="w-full py-2.5 bg-red-950/40 hover:bg-red-900/45 border border-red-500/60 hover:border-red-400 text-red-200 hover:text-white font-mono text-[9px] uppercase font-bold tracking-widest rounded-xl transition-all cursor-pointer active:scale-95 shadow-md flex items-center justify-center gap-1.5"
                    >
                      <span>DISCONNECT GATEWAY</span>
                      <ArrowRight size={10} />
                    </button>
                  </motion.div>
                </div>
              )}
            </AnimatePresence>
          </div>
        );
      })()}

      {/* Global Redirect Interceptor Loader modal */}
      <RedirectLoader
        isOpen={redirectLoaderState.isOpen}
        targetUrl={redirectLoaderState.targetUrl}
        itemTitle={redirectLoaderState.itemTitle}
        onClose={() => setRedirectLoaderState(prev => ({ ...prev, isOpen: false }))}
      />

      {/* Boss Logs Portal Update Modal */}
      <LogUpdateModal
        isOpen={showLogUpdateModal}
        onClose={() => setShowLogUpdateModal(false)}
      />


      <AnimatePresence>
        {isFloatingChatOpen && renderChatbot(true)}
      </AnimatePresence>
    </div>
  );
}

