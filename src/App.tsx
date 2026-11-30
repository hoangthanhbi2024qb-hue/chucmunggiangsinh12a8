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
import { StartScreen } from './components/StartScreen';
import { POLAROID_CAPTIONS, UploadedPhoto } from './data/wishes';

const SHOW_DURATION = 60;

async function processPhotoFile(
  file: File,
  captionIndex: number
): Promise<UploadedPhoto | null> {
  const objectUrl = URL.createObjectURL(file);

  const loadImg = (src: string): Promise<HTMLImageElement> =>
    new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error('Image load failed'));
      img.src = src;
    });

  try {
    let img: HTMLImageElement;
    try {
      img = await loadImg(objectUrl);
    } finally {
      URL.revokeObjectURL(objectUrl);
    }

    const srcW = img.naturalWidth || img.width;
    const srcH = img.naturalHeight || img.height;
    if (!srcW || !srcH) return null;

    // Pre-scale to max 580px for crisp 2x Polaroid rendering & tiny RAM footprint (50+ photos)
    const maxDim = 580;
    const scale = Math.min(1, maxDim / Math.max(srcW, srcH));
    const targetW = Math.max(1, Math.round(srcW * scale));
    const targetH = Math.max(1, Math.round(srcH * scale));

    const offscreen = document.createElement('canvas');
    offscreen.width = targetW;
    offscreen.height = targetH;
    const octx = offscreen.getContext('2d');
    if (octx) {
      octx.imageSmoothingEnabled = true;
      octx.imageSmoothingQuality = 'high';
      octx.drawImage(img, 0, 0, targetW, targetH);
    }

    // Tiny thumbnail for StartScreen preview strip
    const thumbSize = 96;
    const tScale = Math.min(1, thumbSize / Math.min(srcW, srcH));
    const thumbCanvas = document.createElement('canvas');
    thumbCanvas.width = Math.max(1, Math.round(srcW * tScale));
    thumbCanvas.height = Math.max(1, Math.round(srcH * tScale));
    const tctx = thumbCanvas.getContext('2d');
    if (tctx) {
      tctx.drawImage(
        offscreen,
        0,
        0,
        thumbCanvas.width,
        thumbCanvas.height
      );
    }
    const thumbUrl = thumbCanvas.toDataURL('image/jpeg', 0.72);

    return {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
      name: file.name,
      caption: POLAROID_CAPTIONS[captionIndex % POLAROID_CAPTIONS.length],
      thumbUrl,
      renderSource: offscreen,
    };
  } catch {
    return null;
  }
}

export default function App() {
  const [phase, setPhase] = useState<'start' | 'playing'>('start');
  const [elapsed, setElapsed] = useState<number>(0);
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [photos, setPhotos] = useState<UploadedPhoto[]>([]);
  const [isProcessingPhotos, setIsProcessingPhotos] = useState<boolean>(false);
  const [replayKey, setReplayKey] = useState<number>(0);

  const musicBoxRef = useRef<ChristmasMusicBox | null>(null);
  const photosRef = useRef<UploadedPhoto[]>([]);
  photosRef.current = photos;

  const elapsedRef = useRef<number>(elapsed);
  elapsedRef.current = elapsed;

  const isPausedRef = useRef<boolean>(isPaused);
  isPausedRef.current = isPaused;

  const isFinished = elapsed >= SHOW_DURATION;

  useEffect(() => {
    musicBoxRef.current = new ChristmasMusicBox();
    return () => {
      musicBoxRef.current?.dispose();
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
      if (target?.closest('button, input, a')) return;
      handleTogglePauseSilent();
    },
    [phase, handleTogglePauseSilent]
  );

  // Batch photo upload (supports 20-50+ images, always appends)
  const handleAddPhotos = useCallback(async (files: FileList | null) => {
    if (!files || files.length === 0) return;

    const imageFiles = Array.from(files).filter((file) =>
      file.type.startsWith('image/')
    );
    if (imageFiles.length === 0) return;

    setIsProcessingPhotos(true);
    const baseIndex = photosRef.current.length;
    const chunkSize = 6;
    const collected: UploadedPhoto[] = [];

    try {
      for (let i = 0; i < imageFiles.length; i += chunkSize) {
        const batch = imageFiles.slice(i, i + chunkSize);
        const results = await Promise.all(
          batch.map((file, idx) => processPhotoFile(file, baseIndex + i + idx))
        );
        for (const item of results) {
          if (item) collected.push(item);
        }
      }
      if (collected.length > 0) {
        setPhotos((prev) => [...prev, ...collected]);
      }
    } finally {
      setIsProcessingPhotos(false);
    }
  }, []);

  const handleRemovePhoto = useCallback((id: string) => {
    setPhotos((prev) => prev.filter((p) => p.id !== id));
  }, []);

  const handleClearPhotos = useCallback(() => {
    setPhotos([]);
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
    musicBoxRef.current?.start();
  }, [isMuted]);

  const handleReplay = useCallback(() => {
    setElapsed(0);
    elapsedRef.current = 0;
    setIsPaused(false);
    setReplayKey((k) => k + 1);
    setPhase('playing');
    musicBoxRef.current?.setMuted(isMuted);
    musicBoxRef.current?.start();
  }, [isMuted]);

  const handleToggleMute = useCallback(() => {
    setIsMuted((prev) => {
      const next = !prev;
      musicBoxRef.current?.setMuted(next);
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
          onAddPhotos={handleAddPhotos}
          onRemovePhoto={handleRemovePhoto}
          onClearPhotos={handleClearPhotos}
          onStart={handleStart}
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
