import React, { useRef } from 'react';
import { ImagePlus, Pause, Play, RotateCcw } from 'lucide-react';

interface ControlBarProps {
  elapsed: number;
  duration: number;
  isPaused: boolean;
  isFinished: boolean;
  photoCount: number;
  onTogglePause: () => void;
  onReplay: () => void;
  onAddPhotos: (files: FileList | null) => void;
}

function formatTime(seconds: number): string {
  const clamped = Math.max(0, Math.min(60, Math.floor(seconds)));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export const ControlBar: React.FC<ControlBarProps> = ({
  elapsed,
  duration,
  isPaused,
  isFinished,
  photoCount,
  onTogglePause,
  onReplay,
  onAddPhotos,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const progressPct = Math.min(100, Math.max(0, (elapsed / duration) * 100));

  return (
    <div className="fixed inset-x-0 bottom-3 z-30 flex justify-center px-3 sm:bottom-5 sm:px-6">
      <div
        role="region"
        aria-label="Bảng điều khiển trình chiếu Giáng Sinh"
        className="w-full max-w-3xl rounded-2xl border border-[#f4d06f]/25 bg-[#071426]/85 px-3 py-2 shadow-[0_12px_32px_rgba(2,8,20,0.6)] backdrop-blur-md sm:px-5 sm:py-2.5"
      >
        {/* Slim golden progress track */}
        <div className="mb-2 h-1 w-full overflow-hidden rounded-full bg-white/10">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#f4d06f] via-[#fde68a] to-[#34d399] transition-[width] duration-150 ease-linear"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        <div className="flex items-center justify-between gap-2 sm:gap-4">
          {/* Left group: Pause/Resume & Replay */}
          <div className="flex items-center gap-1.5 sm:gap-2.5">
            {!isFinished ? (
              <button
                type="button"
                onClick={onTogglePause}
                className="font-ui inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-xl border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-medium text-[#fffdf7] transition-colors duration-150 hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f4d06f] sm:px-4 sm:text-sm"
              >
                {isPaused ? (
                  <>
                    <Play className="h-3.5 w-3.5 fill-current text-[#fde68a]" />
                    <span>Tiếp tục</span>
                  </>
                ) : (
                  <>
                    <Pause className="h-3.5 w-3.5 text-[#fde68a]" />
                    <span>Tạm dừng</span>
                  </>
                )}
              </button>
            ) : (
              <button
                type="button"
                onClick={onReplay}
                className="font-ui inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-xl border border-[#f4d06f]/40 bg-[#b91c1c]/85 px-3 py-1.5 text-xs font-medium text-[#fffdf7] transition-colors duration-150 hover:bg-[#dc2626] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f4d06f] sm:px-4 sm:text-sm"
              >
                <Play className="h-3.5 w-3.5 fill-current" />
                <span>Phát lại</span>
              </button>
            )}

            <button
              type="button"
              onClick={onReplay}
              className="font-ui inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-xl border border-white/15 bg-white/5 px-2.5 py-1.5 text-xs font-medium text-slate-100 transition-colors duration-150 hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f4d06f] sm:px-3.5 sm:text-sm"
            >
              <RotateCcw className="h-3.5 w-3.5 text-[#f4d06f]" />
              <span className="hidden sm:inline">Xem lại từ đầu</span>
              <span className="sm:hidden">Xem lại</span>
            </button>
          </div>

          {/* Center: Timer */}
          <div className="font-ui tabular-nums text-xs font-semibold tracking-wide text-[#fde68a] whitespace-nowrap sm:text-sm">
            {formatTime(elapsed)} / {formatTime(duration)}
          </div>

          {/* Right: Quick + Thêm ảnh */}
          <div className="flex items-center">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              multiple
              className="hidden"
              onChange={(e) => {
                onAddPhotos(e.target.files);
                e.target.value = '';
              }}
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              title="Thêm ảnh kỷ niệm lớp 12A8"
              className="font-ui inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-xl border border-[#f4d06f]/35 bg-[#122d52]/85 px-2.5 py-1.5 text-xs font-medium text-[#fef3c7] transition-colors duration-150 hover:bg-[#193b69] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f4d06f] sm:px-3.5 sm:text-sm"
            >
              <ImagePlus className="h-3.5 w-3.5 text-[#f4d06f]" />
              <span>+ Thêm ảnh</span>
              {photoCount > 0 && (
                <span className="tabular-nums text-[11px] text-[#a7f3d0]">
                  ({photoCount})
                </span>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
