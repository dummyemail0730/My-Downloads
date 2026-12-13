import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { BookOpen, X, ArrowLeft } from './LucideIcons';

export type StoryCategory = 'NOVEL' | 'E-BOOK' | 'WRITING';

export interface StoryEntry {
  id: string;
  title: string;
  category: StoryCategory;
  synopsis: string;
  content: string;
  fileName?: string;
  pdfDataUrl?: string;
  updatedAt: number;
}

const SHADOW_DEN_STORY_ART = '/assets/aistudio/10_9db41aaf.webp';
const SIGHCO_UNDER_CREATION_MODAL_ART = '/assets/aistudio/image_c17da801.webp';
const STORAGE_KEY = 'shadow_den_stories_v1';

const SIGHCO_METADATA = {
  title: 'Sighco',
  category: 'E-BOOK' as StoryCategory,
  tags: ['E-BOOK', 'PSYCHOLOGICAL', 'SLICE OF LIFE'],
  synopsis:
    'Sighco is a psychological slice-of-life e-book that explores the quiet struggles of the mind, emotional recovery, and the search for balance in everyday life. A personal and reflective story about dealing with inner conflicts, mental health, and finding meaning again.',
};

interface StoryViewProps {
  isAdmin?: boolean;
  onGoHome?: () => void;
}

export default function StoryView({ onGoHome }: StoryViewProps) {
  const [stories] = useState<StoryEntry[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  const [isAboutSighcoOpen, setIsAboutSighcoOpen] = useState(false);
  const [isSighcoReaderOpen, setIsSighcoReaderOpen] = useState(false);
  const [activeStoryId, setActiveStoryId] = useState<string | null>(null);
  const [fontSize, setFontSize] = useState<'sm' | 'md' | 'lg'>('md');

  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (activeStoryId) {
          setActiveStoryId(null);
        } else if (isSighcoReaderOpen) {
          setIsSighcoReaderOpen(false);
        } else if (isAboutSighcoOpen) {
          setIsAboutSighcoOpen(false);
        }
      }
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [activeStoryId, isSighcoReaderOpen, isAboutSighcoOpen]);

  const sighcoEntry =
    stories.find((s) => s.title.trim().toLowerCase() === 'sighco') || null;
  const activeStory = stories.find((s) => s.id === activeStoryId) || null;

  const handleOpenReadSighco = () => {
    setIsAboutSighcoOpen(false);
    if (sighcoEntry) {
      setActiveStoryId(sighcoEntry.id);
    } else {
      setIsSighcoReaderOpen(true);
    }
  };

  const clearStoryOverlays = () => {
    setIsAboutSighcoOpen(false);
    setIsSighcoReaderOpen(false);
    setActiveStoryId(null);
  };

  return (
    <main className="flex-1 min-h-0 w-full relative overflow-hidden bg-[#040717] flex items-center justify-center">
      {/* Ambient blurred backdrop shown only on tall portrait screens */}
      <img
        src={SHADOW_DEN_STORY_ART}
        alt=""
        aria-hidden="true"
        className="hidden portrait:block absolute inset-0 w-full h-full object-cover scale-110 blur-2xl opacity-45 pointer-events-none select-none"
      />

      {/* Responsive Full-Image Stage: exact 1792x784 aspect on portrait, edge-to-edge on landscape */}
      <div className="relative w-full landscape:h-full portrait:aspect-[1792/784] portrait:max-h-full overflow-hidden">
        <img
          src={SHADOW_DEN_STORY_ART}
          alt="Shadow Den Story Library — Sighco"
          className="w-full h-full object-fill block select-none pointer-events-none"
          draggable={false}
        />

        {/* Seamless dark cover mask removing the Search, Filter Tabs, and + Publish Story bar */}
        <div
          aria-hidden="true"
          className="absolute bg-[#00020d] pointer-events-none select-none"
          style={{ left: '45.50%', top: '15.95%', width: '54.40%', height: '11.20%' }}
        />

        {/* Top Bar Hotspots: HOME | STORY */}
        <button
          type="button"
          onClick={() => onGoHome?.()}
          aria-label="Home — Return to Shadow Den"
          title="Home"
          className="absolute rounded-lg cursor-pointer transition-all duration-150 hover:bg-cyan-400/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
          style={{ left: '39.60%', top: '1.40%', width: '8.80%', height: '7.80%' }}
        />

        <button
          type="button"
          onClick={clearStoryOverlays}
          aria-label="Story"
          title="Story"
          aria-current="page"
          className="absolute rounded-lg cursor-pointer transition-all duration-150 hover:bg-cyan-400/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
          style={{ left: '52.80%', top: '1.40%', width: '10.60%', height: '7.80%' }}
        />

        {/* Read Sighco > Hotspot */}
        <button
          type="button"
          onClick={handleOpenReadSighco}
          aria-label="Read Sighco"
          title="Read Sighco"
          className="absolute rounded-xl cursor-pointer transition-all duration-150 hover:bg-white/10 hover:shadow-[0_0_28px_rgba(217,70,239,0.45)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fuchsia-400"
          style={{ left: '51.34%', top: '73.85%', width: '16.55%', height: '9.00%' }}
        />

        {/* About the Story Hotspot */}
        <button
          type="button"
          onClick={() => setIsAboutSighcoOpen(true)}
          aria-label="About the Story"
          title="About the Story"
          className="absolute rounded-xl cursor-pointer transition-all duration-150 hover:bg-cyan-400/10 hover:shadow-[0_0_20px_rgba(34,211,238,0.28)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
          style={{ left: '87.25%', top: '74.70%', width: '10.40%', height: '6.75%' }}
        />
      </div>

      {/* ================================================================== */}
      {/* ABOUT THE STORY MODAL (Sighco)                                     */}
      {/* ================================================================== */}
      <AnimatePresence>
        {isAboutSighcoOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setIsAboutSighcoOpen(false)}
            className="fixed inset-0 z-50 bg-[#020512]/85 backdrop-blur-md flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-xl rounded-2xl bg-[#090f26] border border-cyan-400/40 p-6 sm:p-7 shadow-[0_0_48px_rgba(34,211,238,0.22)] text-white space-y-5"
            >
              <div className="flex items-start justify-between gap-3 border-b border-white/10 pb-4">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-widest text-cyan-400">
                    About the Story
                  </span>
                  <h2
                    className="text-2xl sm:text-3xl font-black italic text-white mt-1"
                    style={{ fontFamily: 'var(--font-display)' }}
                  >
                    {SIGHCO_METADATA.title}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setIsAboutSighcoOpen(false)}
                  aria-label="Close About the Story"
                  className="p-1.5 rounded-lg hover:bg-white/10 text-slate-300 hover:text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="flex flex-wrap gap-2">
                {SIGHCO_METADATA.tags.map((tag) => (
                  <span
                    key={tag}
                    className="px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-400/35 text-cyan-200 text-[11px] font-bold uppercase tracking-wider"
                  >
                    {tag}
                  </span>
                ))}
              </div>

              <p className="text-sm text-slate-200 leading-relaxed border-l-2 border-cyan-400/70 pl-4">
                {SIGHCO_METADATA.synopsis}
              </p>

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setIsAboutSighcoOpen(false)}
                  className="px-4 py-2 rounded-xl border border-white/15 bg-white/5 hover:bg-white/10 text-xs font-bold uppercase tracking-wider text-slate-200 cursor-pointer"
                >
                  Close
                </button>
                <button
                  type="button"
                  onClick={handleOpenReadSighco}
                  className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-gradient-to-r from-cyan-500 to-fuchsia-600 hover:brightness-110 text-xs font-bold uppercase tracking-wider text-white shadow-[0_0_20px_rgba(217,70,239,0.35)] cursor-pointer"
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  <span>Read Sighco</span>
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ================================================================== */}
      {/* SIGHCO READER MODAL                                                */}
      {/* ================================================================== */}
      <AnimatePresence>
        {isSighcoReaderOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setIsSighcoReaderOpen(false)}
            className="fixed inset-0 z-50 bg-[#020512]/88 backdrop-blur-md flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-2xl aspect-[1866/843] rounded-2xl overflow-hidden shadow-[0_0_52px_rgba(217,70,239,0.25)]"
            >
              <img
                src={SIGHCO_UNDER_CREATION_MODAL_ART}
                alt="Sighco is currently under creation and will be uploaded soon."
                className="w-full h-full object-fill block select-none pointer-events-none"
                draggable={false}
              />

              <button
                type="button"
                onClick={() => setIsSighcoReaderOpen(false)}
                aria-label="Close modal"
                title="Close"
                className="absolute rounded-lg cursor-pointer transition-colors hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
                style={{ left: '92.00%', top: '9.50%', width: '4.10%', height: '8.20%' }}
              />

              <button
                type="button"
                onClick={() => setIsSighcoReaderOpen(false)}
                aria-label="Close"
                title="Close"
                className="absolute rounded-xl cursor-pointer transition-colors hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
                style={{ left: '82.90%', top: '76.80%', width: '12.60%', height: '11.40%' }}
              />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ================================================================== */}
      {/* STORY READER MODAL (When reading saved Sighco file)                */}
      {/* ================================================================== */}
      <AnimatePresence>
        {activeStory && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setActiveStoryId(null)}
            className="fixed inset-0 z-50 bg-[#020512]/90 backdrop-blur-md flex items-center justify-center p-4 sm:p-6 overflow-y-auto"
          >
            <motion.div
              initial={{ scale: 0.96, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.96, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-4xl max-h-[88vh] rounded-2xl bg-[#090d22] border border-cyan-500/35 shadow-[0_0_50px_rgba(34,211,238,0.18)] flex flex-col overflow-hidden text-white"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 border-b border-cyan-500/20">
                <button
                  type="button"
                  onClick={() => setActiveStoryId(null)}
                  className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-cyan-400/30 text-cyan-200 text-xs font-bold uppercase tracking-wider transition-all cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Back to Story</span>
                </button>

                {!activeStory.pdfDataUrl && (
                  <div className="inline-flex items-center gap-1 bg-white/[0.04] p-1 rounded-xl border border-white/10">
                    {(['sm', 'md', 'lg'] as const).map((sz) => (
                      <button
                        key={sz}
                        type="button"
                        onClick={() => setFontSize(sz)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold uppercase transition-all cursor-pointer ${
                          fontSize === sz
                            ? 'bg-cyan-500 text-slate-950'
                            : 'text-slate-300 hover:text-white'
                        }`}
                      >
                        {sz === 'sm' ? 'A-' : sz === 'md' ? 'A' : 'A+'}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex-1 overflow-y-auto p-6 sm:p-10">
                <div className="mb-6 pb-6 border-b border-white/10">
                  <span className="inline-block px-2.5 py-0.5 rounded-md bg-cyan-500/15 border border-cyan-400/35 text-cyan-300 text-[10px] font-bold uppercase tracking-widest mb-3">
                    {activeStory.category}
                  </span>
                  <h1
                    className="text-2xl sm:text-4xl font-black italic tracking-wide text-white"
                    style={{ fontFamily: 'var(--font-display)' }}
                  >
                    {activeStory.title}
                  </h1>
                  {activeStory.synopsis && (
                    <p className="text-sm text-slate-300 mt-2 leading-relaxed">
                      {activeStory.synopsis}
                    </p>
                  )}
                </div>

                {activeStory.pdfDataUrl ? (
                  <div className="w-full h-[65vh] rounded-xl overflow-hidden border border-white/10 bg-black">
                    <iframe
                      src={activeStory.pdfDataUrl}
                      title={activeStory.title}
                      className="w-full h-full border-0"
                    />
                  </div>
                ) : (
                  <div
                    className={`whitespace-pre-wrap text-slate-200 leading-relaxed font-sans ${
                      fontSize === 'sm'
                        ? 'text-sm'
                        : fontSize === 'lg'
                        ? 'text-lg sm:text-xl leading-loose'
                        : 'text-base leading-relaxed'
                    }`}
                  >
                    {activeStory.content}
                  </div>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </main>
  );
}
