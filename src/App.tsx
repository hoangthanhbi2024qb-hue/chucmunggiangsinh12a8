import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Maximize2,
  Minimize2,
  RotateCcw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { ChristmasMusicBox } from './audio/musicBox';
import { ChristmasCanvas } from './components/ChristmasCanvas';
import { FinaleOverlay } from './components/FinaleOverlay';
import { PresetExportModal } from './components/PresetExportModal';
import { StartScreen } from './components/StartScreen';
import {
  clearLocalPhotosDb,
  compressFileToPresetEntry,
  loadLocalPhotosFromDb,
  presetEntryToUploadedPhoto,
  saveLocalPhotosToDb,
} from './data/photoStorage';
import { BAKED_PRESET_PHOTOS, PresetPhotoEntry } from './data/presetPhotos';
import { UploadedPhoto } from './data/wishes';

const SHOW_DURATION = 60;

export default function App() {
  const [phase, setPhase] = useState<'start' | 'playing'>('start');
  const [elapsed, setElapsed] = useState<number>(0);
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [photos, setPhotos] = useState<UploadedPhoto[]>([]);
  const [isProcessingPhotos, setIsProcessingPhotos] = useState<boolean>(false);
  const [isLoadingPreset, setIsLoadingPreset] = useState<boolean>(true);
  const [showExportModal, setShowExportModal] = useState<boolean>(false);
  const [customAudioName, setCustomAudioName] = useState<string | null>(null);
  const [replayKey, setReplayKey] = useState<number>(0);

  const musicBoxRef = useRef<ChristmasMusicBox | null>(null);
  const photosRef = useRef<UploadedPhoto[]>([]);
  photosRef.current = photos;

  const elapsedRef = useRef<number>(elapsed);
  elapsedRef.current = elapsed;

  const isPausedRef = useRef<boolean>(isPaused);
  isPausedRef.current = isPaused;

  const isMutedRef = useRef<boolean>(isMuted);
  isMutedRef.current = isMuted;

  const isFinished = elapsed >= SHOW_DURATION;

  // Initialize audio + gentle autoplay / first-gesture unlock, and load preset + IndexedDB photos
  useEffect(() => {
    const musicBox = new ChristmasMusicBox();
    musicBoxRef.current = musicBox;

    let unlocked = false;
    let detachGestureUnlock = () => {};

    const unlockOnGesture = () => {
      if (unlocked) return;
      unlocked = true;
      detachGestureUnlock();
      if (!isMutedRef.current && !musicBox.hasStarted()) {
        musicBox.setMuted(false);
        musicBox.start(true);
      }
    };

    detachGestureUnlock = () => {
      window.removeEventListener('pointerdown', unlockOnGesture);
      window.removeEventListener('keydown', unlockOnGesture);
    };

    void musicBox.tryAutoplay().then((started) => {
      if (started) {
        unlocked = true;
      } else {
        window.addEventListener('pointerdown', unlockOnGesture, { once: true });
        window.addEventListener('keydown', unlockOnGesture, { once: true });
      }
    });

    // Load baked preset + /preset-photos.json + locally saved IndexedDB photos
    let cancelled = false;
    const loadAllSavedPhotos = async () => {
      try {
        let jsonEntries: PresetPhotoEntry[] = [];
        try {
          const res = await fetch('/preset-photos.json', { cache: 'no-store' });
          if (res.ok) {
            const parsed = (await res.json()) as unknown;
            if (Array.isArray(parsed)) {
              jsonEntries = parsed.filter(
                (item): item is PresetPhotoEntry =>
                  Boolean(
                    item &&
                      typeof item === 'object' &&
                      typeof (item as PresetPhotoEntry).dataUrl === 'string'
                  )
              );
            }
          }
        } catch {
          // No external preset JSON present
        }

        const localEntries = await loadLocalPhotosFromDb();

        const seenIds = new Set<string>();
        const combined: Array<{
          entry: PresetPhotoEntry;
          sourceType: 'preset' | 'local';
        }> = [];

        for (const entry of [...BAKED_PRESET_PHOTOS, ...jsonEntries]) {
          if (!seenIds.has(entry.id)) {
            seenIds.add(entry.id);
            combined.push({ entry, sourceType: 'preset' });
          }
        }
        for (const entry of localEntries) {
          if (!seenIds.has(entry.id)) {
            seenIds.add(entry.id);
            combined.push({ entry, sourceType: 'local' });
          }
        }

        const loaded: UploadedPhoto[] = [];
        const chunkSize = 8;
        for (let i = 0; i < combined.length; i += chunkSize) {
          const batch = combined.slice(i, i + chunkSize);
          const decoded = await Promise.all(
            batch.map(({ entry, sourceType }) =>
              presetEntryToUploadedPhoto(entry, sourceType)
            )
          );
          for (const photo of decoded) {
            if (photo) loaded.push(photo);
          }
        }

        if (!cancelled && loaded.length > 0) {
          setPhotos(loaded);
        }
      } finally {
        if (!cancelled) {
          setIsLoadingPreset(false);
        }
      }
    };

    void loadAllSavedPhotos();

    return () => {
      cancelled = true;
      detachGestureUnlock();
      musicBox.dispose();
      musicBoxRef.current = null;
    };
  }, []);

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  // 60-second timeline loop
  useEffect(() => {
    if (phase !== 'playing' || isPaused || elapsed >= SHOW_DURATION) {
      return;
    }

    let lastTime = performance.now();
    let rafId = 0;

    const step = (now: number) => {
      const dt = Math.min(0.1, Math.max(0, (now - lastTime) / 1000));
      lastTime = now;

      setElapsed((prev) => {
        const next = prev + dt;
        return next >= SHOW_DURATION ? SHOW_DURATION : next;
      });

      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [phase, isPaused, elapsed >= SHOW_DURATION]);

  const handleTogglePauseSilent = useCallback(() => {
    if (elapsedRef.current >= SHOW_DURATION) return;
    const next = !isPausedRef.current;
    setIsPaused(next);
    if (next) {
      musicBoxRef.current?.pause();
    } else {
      musicBoxRef.current?.resume();
    }
  }, []);

  // Keyboard Space to silently pause/resume during show
  useEffect(() => {
    if (phase !== 'playing') return;
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'BUTTON') return;
      if (e.code === 'Space') {
        e.preventDefault();
        handleTogglePauseSilent();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [phase, handleTogglePauseSilent]);

  // Silent tap/click anywhere on screen to pause/resume
  const handleStageClick = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      if (phase !== 'playing') return;
      const target = e.target as HTMLElement | null;
      if (target?.closest('button, input, a, [role="dialog"]')) return;
      handleTogglePauseSilent();
    },
    [phase, handleTogglePauseSilent]
  );

  // Compress (900px, JPEG 0.72), append, and persist locally in IndexedDB
  const handleAddPhotos = useCallback(async (files: FileList | null) => {
    if (!files || files.length === 0) return;

    const imageFiles = Array.from(files).filter((file) =>
      file.type.startsWith('image/')
    );
    if (imageFiles.length === 0) return;

    setIsProcessingPhotos(true);
    const baseIndex = photosRef.current.length;
    const chunkSize = 5;
    const newPhotos: UploadedPhoto[] = [];

    try {
      for (let i = 0; i < imageFiles.length; i += chunkSize) {
        const batch = imageFiles.slice(i, i + chunkSize);
        const compressed = await Promise.all(
          batch.map((file, idx) =>
            compressFileToPresetEntry(file, baseIndex + i + idx)
          )
        );
        const decoded = await Promise.all(
          compressed.map((entry) =>
            entry ? presetEntryToUploadedPhoto(entry, 'local') : null
          )
        );
        for (const item of decoded) {
          if (item) newPhotos.push(item);
        }
      }

      if (newPhotos.length > 0) {
        const nextPhotos = [...photosRef.current, ...newPhotos];
        setPhotos(nextPhotos);

        const localEntries: PresetPhotoEntry[] = nextPhotos
          .filter((p) => p.sourceType === 'local')
          .map((p) => ({
            id: p.id,
            name: p.name,
            caption: p.caption,
            dataUrl: p.dataUrl,
          }));
        void saveLocalPhotosToDb(localEntries);
      }
    } finally {
      setIsProcessingPhotos(false);
    }
  }, []);

  const handleRemovePhoto = useCallback((id: string) => {
    setPhotos((prev) => {
      const next = prev.filter((p) => p.id !== id);
      const localEntries: PresetPhotoEntry[] = next
        .filter((p) => p.sourceType === 'local')
        .map((p) => ({
          id: p.id,
          name: p.name,
          caption: p.caption,
          dataUrl: p.dataUrl,
        }));
      void saveLocalPhotosToDb(localEntries);
      return next;
    });
  }, []);

  const handleClearLocalPhotos = useCallback(() => {
    setPhotos((prev) => prev.filter((p) => p.sourceType === 'preset'));
    void clearLocalPhotosDb();
  }, []);

  const handleSelectAudioFile = useCallback((file: File | null) => {
    const name = musicBoxRef.current?.setCustomAudioFile(file) ?? null;
    setCustomAudioName(name);
  }, []);

  const handleStart = useCallback(() => {
    const rootEl = document.documentElement;
    if (rootEl.requestFullscreen && !document.fullscreenElement) {
      rootEl.requestFullscreen().catch(() => {});
    }

    setElapsed(0);
    setIsPaused(false);
    setReplayKey((k) => k + 1);
    setPhase('playing');
    musicBoxRef.current?.setMuted(isMuted);
    if (!musicBoxRef.current?.hasStarted()) {
      musicBoxRef.current?.start(true);
    }
  }, [isMuted]);

  const handleReplay = useCallback(() => {
    setElapsed(0);
    elapsedRef.current = 0;
    setIsPaused(false);
    setReplayKey((k) => k + 1);
    setPhase('playing');
    musicBoxRef.current?.setMuted(isMuted);
    musicBoxRef.current?.start(true);
  }, [isMuted]);

  const handleToggleMute = useCallback(() => {
    setIsMuted((prev) => {
      const next = !prev;
      musicBoxRef.current?.setMuted(next);
      if (!next && !musicBoxRef.current?.hasStarted()) {
        musicBoxRef.current?.start(true);
      }
      return next;
    });
  }, []);

  const handleToggleFullscreen = useCallback(() => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  }, []);

  const supportsFullscreen =
    typeof document !== 'undefined' &&
    Boolean(document.documentElement?.requestFullscreen);

  return (
    <div
      onClick={handleStageClick}
      className="relative h-dvh w-full overflow-hidden select-none"
    >
      {/* Clean Full-Screen Winter Canvas */}
      <ChristmasCanvas
        phase={phase}
        elapsed={elapsed}
        isPaused={isPaused}
        photos={photos}
        replayKey={replayKey}
      />

      {/* Minimal Top Header & Top-Corner Audio Toggle */}
      <header className="pointer-events-none fixed inset-x-0 top-0 z-30 flex items-center justify-between px-4 pt-10 sm:px-8 sm:pt-11">
        <div className="min-w-0">
          {phase === 'playing' && (
            <h1 className="font-ui truncate text-xs font-semibold tracking-[0.15em] text-[#fde68a] drop-shadow-[0_2px_8px_rgba(0,0,0,0.7)] sm:text-sm">
              🎄 MERRY CHRISTMAS - LỚP 12A8 🎄
            </h1>
          )}
        </div>

        <div
          className="pointer-events-auto flex items-center gap-2 shrink-0"
          onClick={(e) => e.stopPropagation()}
        >
          {supportsFullscreen && (
            <button
              type="button"
              onClick={handleToggleFullscreen}
              aria-label={
                isFullscreen ? 'Thoát toàn màn hình' : 'Toàn màn hình'
              }
              title={isFullscreen ? 'Thoát toàn màn hình' : 'Toàn màn hình'}
              className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border border-white/10 bg-[#08172b]/45 text-slate-100/80 backdrop-blur-sm transition-all duration-150 hover:bg-[#10294a]/80 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f4d06f]"
            >
              {isFullscreen ? (
                <Minimize2 className="h-4 w-4 text-[#fde68a]" />
              ) : (
                <Maximize2 className="h-4 w-4 text-[#fde68a]" />
              )}
            </button>
          )}

          <button
            type="button"
            onClick={handleToggleMute}
            aria-label={isMuted ? 'Bật nhạc nền' : 'Tắt nhạc nền'}
            title={isMuted ? 'Bật nhạc nền' : 'Tắt nhạc nền'}
            className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border border-white/10 bg-[#08172b]/45 text-slate-100/80 backdrop-blur-sm transition-all duration-150 hover:bg-[#10294a]/80 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f4d06f]"
          >
            {isMuted ? (
              <VolumeX className="h-4 w-4 text-rose-300" />
            ) : (
              <Volume2 className="h-4 w-4 text-[#fde68a]" />
            )}
          </button>
        </div>
      </header>

      {/* Start Screen */}
      {phase === 'start' && (
        <StartScreen
          photos={photos}
          isProcessingPhotos={isProcessingPhotos}
          isLoadingPreset={isLoadingPreset}
          customAudioName={customAudioName}
          onAddPhotos={handleAddPhotos}
          onRemovePhoto={handleRemovePhoto}
          onClearLocalPhotos={handleClearLocalPhotos}
          onSelectAudioFile={handleSelectAudioFile}
          onOpenExportModal={() => setShowExportModal(true)}
          onStart={handleStart}
        />
      )}

      {/* Export Preset Modal */}
      {showExportModal && (
        <PresetExportModal
          photos={photos}
          onClose={() => setShowExportModal(false)}
        />
      )}

      {/* Finale Greeting Card (55s - 60s) */}
      {phase === 'playing' && <FinaleOverlay elapsed={elapsed} />}

      {/* Tiny, barely noticeable Replay button at the very end when 60s finishes */}
      {phase === 'playing' && isFinished && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            handleReplay();
          }}
          aria-label="Xem lại từ đầu"
          title="Xem lại từ đầu"
          className="font-ui fixed bottom-4 right-4 z-30 inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-white/10 bg-[#071426]/45 px-2.5 py-1.5 text-[11px] font-medium text-slate-200/70 backdrop-blur-sm transition-all duration-200 hover:border-[#f4d06f]/40 hover:bg-[#071426]/80 hover:text-[#fde68a] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f4d06f]"
        >
          <RotateCcw className="h-3 w-3" />
          <span>Xem lại</span>
        </button>
      )}
    </div>
  );
}
