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
import { PinModal } from './components/PinModal';
import { PresetExportModal } from './components/PresetExportModal';
import { StartScreen } from './components/StartScreen';
import {
  compressFileToPresetEntry,
  loadImageElement,
  presetEntryToUploadedPhoto,
} from './data/photoStorage';
import { BAKED_PRESET_PHOTOS, PresetPhotoEntry } from './data/presetPhotos';
import { POLAROID_CAPTIONS, UploadedPhoto } from './data/wishes';

// ============================================================================
// ĐƯỜNG DẪN NHẠC NỀN CỐ ĐỊNH (`FIXED_MUSIC_URL`)
// Đặt file nhạc MP3 vào thư mục `public/music/` (vd: `public/music/giang-sinh-12a8.mp3`)
// hoặc dán trực tiếp URL MP3 HTTPS tại đây để nhạc luôn phát vĩnh viễn khi mở link.
// Nếu file chưa có hoặc không tải được, web sẽ tự động chuyển sang nhạc chuông Giáng Sinh tích hợp.
// ============================================================================
export const FIXED_MUSIC_URL = '/music/giang-sinh-12a8.mp3';

// ============================================================================
// DANH SÁCH ẢNH CỐ ĐỊNH TRONG THƯ MỤC `public/images/`
// Đặt các file ảnh vào thư mục `public/images/` rồi thêm/sửa đường dẫn ở đây.
// Các ảnh này và dữ liệu trong `public/preset-photos.json` luôn được giữ nguyên vĩnh viễn.
// ============================================================================
export const FIXED_PHOTO_URLS: string[] = [
  '/images/1.jpg',
  '/images/2.jpg',
  '/images/3.jpg',
  '/images/4.jpg',
  '/images/5.jpg',
  '/images/6.jpg',
  '/images/7.jpg',
  '/images/8.jpg',
  '/images/9.jpg',
  '/images/10.jpg',
  '/images/photo1.jpg',
  '/images/photo2.jpg',
  '/images/photo3.jpg',
];

// Mã bảo vệ 4 số để mở khóa tính năng "Thêm ảnh"
const UPLOAD_PIN = '2815';
const SHOW_DURATION = 60;

async function loadFixedUrlPhoto(
  url: string,
  index: number
): Promise<UploadedPhoto | null> {
  const normalizedUrl = url.startsWith('/') ? url : `/${url}`;
  try {
    const img = await loadImageElement(normalizedUrl);
    if (!img.naturalWidth || !img.naturalHeight) return null;
    const fileName = normalizedUrl.split('/').pop() || `photo-${index + 1}`;
    return {
      id: `fixed-${index}-${normalizedUrl}`,
      name: fileName,
      caption: POLAROID_CAPTIONS[index % POLAROID_CAPTIONS.length],
      thumbUrl: normalizedUrl,
      dataUrl: normalizedUrl,
      renderSource: img,
      sourceType: 'preset',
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
  const [isLoadingPreset, setIsLoadingPreset] = useState<boolean>(true);
  const [isUploadUnlocked, setIsUploadUnlocked] = useState<boolean>(false);
  const [showPinModal, setShowPinModal] = useState<boolean>(false);
  const [showExportModal, setShowExportModal] = useState<boolean>(false);
  const [customAudioUrl, setCustomAudioUrl] = useState<string | null>(null);
  const [customAudioName, setCustomAudioName] = useState<string | null>(null);
  const [replayKey, setReplayKey] = useState<number>(0);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const musicBoxRef = useRef<ChristmasMusicBox | null>(null);
  const useWebAudioFallbackRef = useRef<boolean>(false);
  const userInteractedRef = useRef<boolean>(false);
  const customAudioUrlRef = useRef<string | null>(null);
  customAudioUrlRef.current = customAudioUrl;
  const hasMountedAudioRef = useRef<boolean>(false);

  const photosRef = useRef<UploadedPhoto[]>([]);
  photosRef.current = photos;

  const elapsedRef = useRef<number>(elapsed);
  elapsedRef.current = elapsed;

  const isPausedRef = useRef<boolean>(isPaused);
  isPausedRef.current = isPaused;

  const isMutedRef = useRef<boolean>(isMuted);
  isMutedRef.current = isMuted;

  const isFinished = elapsed >= SHOW_DURATION;

  const activateWebAudioFallback = useCallback((shouldStartNow: boolean) => {
    useWebAudioFallbackRef.current = true;
    const audio = audioRef.current;
    if (audio && !audio.paused) {
      audio.pause();
    }
    const musicBox = musicBoxRef.current;
    if (!musicBox) return;
    musicBox.setMuted(isMutedRef.current);
    if (shouldStartNow && !isPausedRef.current && !musicBox.hasStarted()) {
      musicBox.start(true);
    }
  }, []);

  const ensurePlaybackActive = useCallback(
    (resetTrack = false) => {
      const musicBox = musicBoxRef.current;
      const audio = audioRef.current;

      if (useWebAudioFallbackRef.current || !audio) {
        if (!musicBox) return;
        musicBox.setMuted(isMutedRef.current);
        if (isPausedRef.current) return;
        if (resetTrack || !musicBox.hasStarted()) {
          musicBox.start(true);
        } else {
          musicBox.resume();
        }
        return;
      }

      audio.muted = isMutedRef.current;
      audio.volume = 0.72;
      if (resetTrack) {
        try {
          audio.currentTime = 0;
        } catch {
          // Bỏ qua nếu metadata chưa tải xong
        }
      }

      if (isPausedRef.current) return;

      if (audio.paused || resetTrack) {
        void audio.play().catch((err: unknown) => {
          const errorName = err instanceof Error ? err.name : '';
          if (errorName === 'NotAllowedError') {
            return;
          }
          activateWebAudioFallback(userInteractedRef.current);
        });
      }
    },
    [activateWebAudioFallback]
  );

  // Khởi tạo nhạc nền FIXED_MUSIC_URL (+ fallback Web Audio API) & tải ảnh cố định
  useEffect(() => {
    const musicBox = new ChristmasMusicBox();
    musicBoxRef.current = musicBox;

    let detachGestureUnlock = () => {};

    const unlockOnFirstGesture = () => {
      userInteractedRef.current = true;
      detachGestureUnlock();
      if (!isPausedRef.current) {
        ensurePlaybackActive(false);
      }
    };

    detachGestureUnlock = () => {
      window.removeEventListener('pointerdown', unlockOnFirstGesture, true);
      window.removeEventListener('keydown', unlockOnFirstGesture, true);
    };

    window.addEventListener('pointerdown', unlockOnFirstGesture, {
      once: true,
      capture: true,
    });
    window.addEventListener('keydown', unlockOnFirstGesture, {
      once: true,
      capture: true,
    });

    // Thử tự động phát nhẹ nhàng FIXED_MUSIC_URL ngay khi mở trang
    const audio = audioRef.current;
    if (audio) {
      audio.volume = 0.72;
      audio.muted = isMutedRef.current;
      void audio.play().catch((err: unknown) => {
        const errorName = err instanceof Error ? err.name : '';
        if (errorName === 'NotAllowedError') {
          // Trình duyệt yêu cầu thao tác chạm/click đầu tiên để mở khóa âm thanh
          return;
        }
        // Chỉ fallback sang Web Audio API nếu FIXED_MUSIC_URL lỗi hoặc không khả dụng
        activateWebAudioFallback(false);
      });
    }

    let cancelled = false;
    const loadPermanentPhotos = async () => {
      try {
        // 1. Tải ảnh từ FIXED_PHOTO_URLS (public/images/)
        const fixedResults = await Promise.all(
          FIXED_PHOTO_URLS.map((url, idx) => loadFixedUrlPhoto(url, idx))
        );
        const fixedPhotos = fixedResults.filter(
          (item): item is UploadedPhoto => item !== null
        );

        // 2. Tải thêm ảnh cố định từ public/preset-photos.json & BAKED_PRESET_PHOTOS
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
          // Bỏ qua nếu không đọc được JSON
        }

        const seenIds = new Set<string>(fixedPhotos.map((p) => p.id));
        const presetEntries: PresetPhotoEntry[] = [];
        for (const entry of [...BAKED_PRESET_PHOTOS, ...jsonEntries]) {
          if (!seenIds.has(entry.id)) {
            seenIds.add(entry.id);
            presetEntries.push(entry);
          }
        }

        const presetPhotos: UploadedPhoto[] = [];
        const chunkSize = 8;
        for (let i = 0; i < presetEntries.length; i += chunkSize) {
          const batch = presetEntries.slice(i, i + chunkSize);
          const decoded = await Promise.all(
            batch.map((entry) => presetEntryToUploadedPhoto(entry, 'preset'))
          );
          for (const photo of decoded) {
            if (photo) presetPhotos.push(photo);
          }
        }

        const allPermanent = [...fixedPhotos, ...presetPhotos];
        if (!cancelled && allPermanent.length > 0) {
          setPhotos(allPermanent);
        }
      } finally {
        if (!cancelled) {
          setIsLoadingPreset(false);
        }
      }
    };

    void loadPermanentPhotos();

    return () => {
      cancelled = true;
      detachGestureUnlock();
      if (customAudioUrlRef.current) {
        URL.revokeObjectURL(customAudioUrlRef.current);
      }
      musicBox.dispose();
      musicBoxRef.current = null;
    };
  }, [activateWebAudioFallback, ensurePlaybackActive]);

  // Đồng bộ nguồn nhạc khi người dùng chọn/huỷ file MP3 tạm thời
  useEffect(() => {
    if (!hasMountedAudioRef.current) {
      hasMountedAudioRef.current = true;
      return;
    }

    useWebAudioFallbackRef.current = false;
    musicBoxRef.current?.stop();

    const audio = audioRef.current;
    if (!audio) return;

    audio.load();
    audio.volume = 0.72;
    audio.muted = isMutedRef.current;

    if (!isPausedRef.current) {
      void audio.play().catch((err: unknown) => {
        const errorName = err instanceof Error ? err.name : '';
        if (errorName === 'NotAllowedError') {
          return;
        }
        activateWebAudioFallback(userInteractedRef.current);
      });
    }
  }, [customAudioUrl, activateWebAudioFallback]);

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  // Vòng lặp timeline 60 giây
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
    userInteractedRef.current = true;
    const next = !isPausedRef.current;
    isPausedRef.current = next;
    setIsPaused(next);

    if (next) {
      if (useWebAudioFallbackRef.current) {
        musicBoxRef.current?.pause();
      } else {
        audioRef.current?.pause();
      }
    } else {
      ensurePlaybackActive(false);
    }
  }, [ensurePlaybackActive]);

  // Phím Space tạm dừng / tiếp tục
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

  // Chạm / click bất kỳ đâu trên màn hình để tạm dừng / tiếp tục
  const handleStageClick = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      if (phase !== 'playing') return;
      const target = e.target as HTMLElement | null;
      if (target?.closest('button, input, a, [role="dialog"]')) return;
      handleTogglePauseSilent();
    },
    [phase, handleTogglePauseSilent]
  );

  // Kiểm tra PIN 2815 trước khi cho mở trình chọn ảnh
  const handleRequestAddPhotos = useCallback(() => {
    if (isUploadUnlocked) {
      fileInputRef.current?.click();
    } else {
      setShowPinModal(true);
    }
  }, [isUploadUnlocked]);

  const handleUnlockAndOpenPicker = useCallback(() => {
    setIsUploadUnlocked(true);
    setShowPinModal(false);
    fileInputRef.current?.click();
  }, []);

  // Thêm ảnh trong phiên hiện tại (append vào danh sách, không ghi đè ảnh cố định)
  const handleAddPhotos = useCallback(
    async (files: FileList | null) => {
      if (!isUploadUnlocked || !files || files.length === 0) return;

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
          setPhotos((prev) => [...prev, ...newPhotos]);
        }
      } finally {
        setIsProcessingPhotos(false);
      }
    },
    [isUploadUnlocked]
  );

  const handleRemovePhoto = useCallback((id: string) => {
    setPhotos((prev) =>
      prev.filter((p) => p.sourceType === 'preset' || p.id !== id)
    );
  }, []);

  const handleClearLocalPhotos = useCallback(() => {
    setPhotos((prev) => prev.filter((p) => p.sourceType === 'preset'));
  }, []);

  const handleSelectAudioFile = useCallback((file: File | null) => {
    userInteractedRef.current = true;
    if (customAudioUrlRef.current) {
      URL.revokeObjectURL(customAudioUrlRef.current);
    }
    if (!file) {
      setCustomAudioUrl(null);
      setCustomAudioName(null);
      return;
    }
    const objectUrl = URL.createObjectURL(file);
    setCustomAudioUrl(objectUrl);
    setCustomAudioName(file.name);
  }, []);

  const handleAudioError = useCallback(() => {
    if (customAudioUrlRef.current) {
      URL.revokeObjectURL(customAudioUrlRef.current);
      setCustomAudioUrl(null);
      setCustomAudioName(null);
      return;
    }
    activateWebAudioFallback(userInteractedRef.current);
  }, [activateWebAudioFallback]);

  const handleStart = useCallback(() => {
    userInteractedRef.current = true;
    const rootEl = document.documentElement;
    if (rootEl.requestFullscreen && !document.fullscreenElement) {
      rootEl.requestFullscreen().catch(() => {});
    }

    setElapsed(0);
    elapsedRef.current = 0;
    setIsPaused(false);
    isPausedRef.current = false;
    setReplayKey((k) => k + 1);
    setPhase('playing');
    ensurePlaybackActive(false);
  }, [ensurePlaybackActive]);

  const handleReplay = useCallback(() => {
    userInteractedRef.current = true;
    setElapsed(0);
    elapsedRef.current = 0;
    setIsPaused(false);
    isPausedRef.current = false;
    setReplayKey((k) => k + 1);
    setPhase('playing');
    ensurePlaybackActive(true);
  }, [ensurePlaybackActive]);

  const handleToggleMute = useCallback(() => {
    userInteractedRef.current = true;
    const next = !isMutedRef.current;
    isMutedRef.current = next;
    setIsMuted(next);

    if (audioRef.current) {
      audioRef.current.muted = next;
    }
    musicBoxRef.current?.setMuted(next);

    if (!next && !isPausedRef.current) {
      ensurePlaybackActive(false);
    }
  }, [ensurePlaybackActive]);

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
      {/* Trình phát nhạc nền cố định FIXED_MUSIC_URL (tự động fallback sang Web Audio API nếu lỗi) */}
      <audio
        ref={audioRef}
        src={customAudioUrl || FIXED_MUSIC_URL}
        loop
        preload="auto"
        playsInline
        muted={isMuted}
        onError={handleAudioError}
        className="hidden"
      />

      {/* Nền trời đêm mùa đông, tuyết rơi, đèn nhấp nháy & các làn lời chúc/ảnh */}
      <ChristmasCanvas
        phase={phase}
        elapsed={elapsed}
        isPaused={isPaused}
        photos={photos}
        replayKey={replayKey}
      />

      {/* Tiêu đề & nút bật/tắt âm thanh ở góc trên */}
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

      {/* Màn hình bắt đầu */}
      {phase === 'start' && (
        <StartScreen
          photos={photos}
          isProcessingPhotos={isProcessingPhotos}
          isLoadingPreset={isLoadingPreset}
          isUploadUnlocked={isUploadUnlocked}
          customAudioName={customAudioName}
          fileInputRef={fileInputRef}
          onAddPhotos={handleAddPhotos}
          onRequestAddPhotos={handleRequestAddPhotos}
          onRemovePhoto={handleRemovePhoto}
          onClearLocalPhotos={handleClearLocalPhotos}
          onSelectAudioFile={handleSelectAudioFile}
          onOpenExportModal={() => setShowExportModal(true)}
          onStart={handleStart}
        />
      )}

      {/* Hộp thoại mã PIN 4 số (2815) để mở khóa Thêm ảnh */}
      {showPinModal && (
        <PinModal
          expectedPin={UPLOAD_PIN}
          onUnlockAndOpenPicker={handleUnlockAndOpenPicker}
          onClose={() => setShowPinModal(false)}
        />
      )}

      {/* Hộp thoại xuất preset */}
      {showExportModal && (
        <PresetExportModal
          photos={photos.filter((p) => p.sourceType === 'local')}
          onClose={() => setShowExportModal(false)}
        />
      )}

      {/* Màn kết Giáng Sinh (55s - 60s) */}
      {phase === 'playing' && <FinaleOverlay elapsed={elapsed} />}

      {/* Nút xem lại nhỏ ở góc dưới bên phải khi kết thúc 60s */}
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
