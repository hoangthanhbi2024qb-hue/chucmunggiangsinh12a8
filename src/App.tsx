import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Maximize2, Minimize2, Volume2, VolumeX } from 'lucide-react';
import { ChristmasMusicBox } from './audio/musicBox';
import { ChristmasCanvas } from './components/ChristmasCanvas';
import { ControlBar } from './components/ControlBar';
import { FinaleOverlay } from './components/FinaleOverlay';
import { StartScreen } from './components/StartScreen';
import { POLAROID_CAPTIONS, UploadedPhoto } from './data/wishes';

const SHOW_DURATION = 60;

export default function App() {
  const [phase, setPhase] = useState<'start' | 'playing'>('start');
  const [elapsed, setElapsed] = useState<number>(0);
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [photos, setPhotos] = useState<UploadedPhoto[]>([]);
  const [replayKey, setReplayKey] = useState<number>(0);

  const musicBoxRef = useRef<ChristmasMusicBox | null>(null);
  const photosRef = useRef<UploadedPhoto[]>([]);
  photosRef.current = photos;

  const isFinished = elapsed >= SHOW_DURATION;

  // Initialize and clean up music box + object URLs
  useEffect(() => {
    musicBoxRef.current = new ChristmasMusicBox();
    return () => {
      musicBoxRef.current?.dispose();
      musicBoxRef.current = null;
      for (const photo of photosRef.current) {
        URL.revokeObjectURL(photo.url);
      }
    };
  }, []);

  // Track browser fullscreen state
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
        if (next >= SHOW_DURATION) {
          return SHOW_DURATION;
        }
        return next;
      });

      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [phase, isPaused, elapsed >= SHOW_DURATION]);

  const handleAddPhotos = useCallback((files: FileList | null) => {
    if (!files || files.length === 0) return;

    const imageFiles = Array.from(files).filter((file) =>
      file.type.startsWith('image/')
    );
    if (imageFiles.length === 0) return;

    const currentCount = photosRef.current.length;

    imageFiles.forEach((file, idx) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        const photoEntry: UploadedPhoto = {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
          url,
          name: file.name,
          caption:
            POLAROID_CAPTIONS[(currentCount + idx) % POLAROID_CAPTIONS.length],
          imgElement: img,
        };
        setPhotos((prev) => [...prev, photoEntry]);
      };
      img.onerror = () => {
        // Fallback via FileReader if object URL fails
        URL.revokeObjectURL(url);
        const reader = new FileReader();
        reader.onload = () => {
          if (typeof reader.result !== 'string') return;
          const fallbackImg = new Image();
          const dataUrl = reader.result;
          fallbackImg.onload = () => {
            const photoEntry: UploadedPhoto = {
              id: `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
              url: dataUrl,
              name: file.name,
              caption:
                POLAROID_CAPTIONS[
                  (currentCount + idx) % POLAROID_CAPTIONS.length
                ],
              imgElement: fallbackImg,
            };
            setPhotos((prev) => [...prev, photoEntry]);
          };
          fallbackImg.src = dataUrl;
        };
        reader.readAsDataURL(file);
      };
      img.src = url;
    });
  }, []);

  const handleRemovePhoto = useCallback((id: string) => {
    setPhotos((prev) => {
      const target = prev.find((p) => p.id === id);
      if (target && target.url.startsWith('blob:')) {
        URL.revokeObjectURL(target.url);
      }
      return prev.filter((p) => p.id !== id);
    });
  }, []);

  const handleStart = useCallback(() => {
    // Request fullscreen gently if supported
    const rootEl = document.documentElement;
    if (rootEl.requestFullscreen && !document.fullscreenElement) {
      rootEl.requestFullscreen().catch(() => {
        // Ignore fullscreen rejection in restricted embeds
      });
    }

    setElapsed(0);
    setIsPaused(false);
    setReplayKey((k) => k + 1);
    setPhase('playing');
    musicBoxRef.current?.setMuted(isMuted);
    musicBoxRef.current?.start();
  }, [isMuted]);

  const handleTogglePause = useCallback(() => {
    if (elapsed >= SHOW_DURATION) return;
    setIsPaused((prev) => {
      const next = !prev;
      if (next) {
        musicBoxRef.current?.pause();
      } else {
        musicBoxRef.current?.resume();
      }
      return next;
    });
  }, [elapsed]);

  const handleReplay = useCallback(() => {
    setElapsed(0);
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
    <div className="relative h-dvh w-full overflow-hidden select-none">
      {/* Winter Night Canvas */}
      <ChristmasCanvas
        phase={phase}
        elapsed={elapsed}
        isPaused={isPaused}
        photos={photos}
        replayKey={replayKey}
      />

      {/* Top Header & Audio Corner Controls */}
      <header className="pointer-events-none fixed inset-x-0 top-0 z-30 flex items-center justify-between px-4 pt-10 sm:px-8 sm:pt-11">
        <div className="min-w-0">
          {phase === 'playing' && (
            <h1 className="font-ui truncate text-xs font-semibold tracking-[0.15em] text-[#fde68a] drop-shadow-[0_2px_8px_rgba(0,0,0,0.7)] sm:text-sm">
              🎄 MERRY CHRISTMAS - LỚP 12A8 🎄
            </h1>
          )}
        </div>

        <div className="pointer-events-auto flex items-center gap-2 shrink-0">
          {supportsFullscreen && (
            <button
              type="button"
              onClick={handleToggleFullscreen}
              aria-label={
                isFullscreen ? 'Thoát toàn màn hình' : 'Toàn màn hình'
              }
              title={isFullscreen ? 'Thoát toàn màn hình' : 'Toàn màn hình'}
              className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl border border-white/15 bg-[#08172b]/75 text-slate-100 backdrop-blur-md transition-colors duration-150 hover:bg-[#10294a] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f4d06f]"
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
            className="font-ui inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-xl border border-white/15 bg-[#08172b]/75 px-3 text-xs font-medium text-slate-100 backdrop-blur-md transition-colors duration-150 hover:bg-[#10294a] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f4d06f]"
          >
            {isMuted ? (
              <>
                <VolumeX className="h-4 w-4 text-rose-300" />
                <span className="hidden sm:inline">Đã tắt nhạc</span>
              </>
            ) : (
              <>
                <Volume2 className="h-4 w-4 text-[#fde68a]" />
                <span className="hidden sm:inline">Nhạc Giáng Sinh</span>
              </>
            )}
          </button>
        </div>
      </header>

      {/* Start Screen */}
      {phase === 'start' && (
        <StartScreen
          photos={photos}
          onAddPhotos={handleAddPhotos}
          onRemovePhoto={handleRemovePhoto}
          onStart={handleStart}
        />
      )}

      {/* Paused Badge Indicator during Show (accessible visual feedback) */}
      {phase === 'playing' && isPaused && !isFinished && (
        <div className="pointer-events-none fixed inset-x-0 top-20 z-20 flex justify-center sm:top-24">
          <p className="font-ui rounded-xl border border-[#f4d06f]/35 bg-[#071426]/80 px-4 py-1.5 text-xs font-medium tracking-wider text-[#fde68a] backdrop-blur-md">
            Đang tạm dừng · Nhấn Tiếp tục để xem tiếp
          </p>
        </div>
      )}

      {/* Finale Greeting Card (55s - 60s) */}
      {phase === 'playing' && (
        <FinaleOverlay elapsed={elapsed} onReplay={handleReplay} />
      )}

      {/* Always-Visible Bottom Control Bar during Show */}
      {phase === 'playing' && (
        <ControlBar
          elapsed={elapsed}
          duration={SHOW_DURATION}
          isPaused={isPaused}
          isFinished={isFinished}
          photoCount={photos.length}
          onTogglePause={handleTogglePause}
          onReplay={handleReplay}
          onAddPhotos={handleAddPhotos}
        />
      )}
    </div>
  );
}
