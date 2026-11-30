import React from 'react';
import { Download, Lock, Music, X } from 'lucide-react';
import { UploadedPhoto } from '../data/wishes';

interface StartScreenProps {
  photos: UploadedPhoto[];
  isProcessingPhotos: boolean;
  isLoadingPreset: boolean;
  isUploadUnlocked: boolean;
  customAudioName: string | null;
  fileInputRef: React.RefObject<HTMLInputElement | null>;
  onAddPhotos: (files: FileList | null) => void;
  onRequestAddPhotos: () => void;
  onRemovePhoto: (id: string) => void;
  onClearLocalPhotos: () => void;
  onSelectAudioFile: (file: File | null) => void;
  onOpenExportModal: () => void;
  onStart: () => void;
}

export const StartScreen: React.FC<StartScreenProps> = ({
  photos,
  isProcessingPhotos,
  isLoadingPreset,
  isUploadUnlocked,
  customAudioName,
  fileInputRef,
  onAddPhotos,
  onRequestAddPhotos,
  onRemovePhoto,
  onClearLocalPhotos,
  onSelectAudioFile,
  onOpenExportModal,
  onStart,
}) => {
  const audioInputRef = React.useRef<HTMLInputElement | null>(null);
  const hasLocalPhotos = photos.some((p) => p.sourceType === 'local');

  return (
    <main className="relative z-10 flex min-h-dvh w-full items-center justify-center px-4 py-14">
      <section
        aria-label="Màn hình bắt đầu Giáng Sinh Lớp 12A8"
        className="w-full max-w-xl rounded-2xl border border-[#f4d06f]/25 bg-[#091a32]/82 px-6 py-8 text-center shadow-[0_24px_64px_rgba(2,8,20,0.65)] backdrop-blur-md sm:px-10 sm:py-10"
      >
        <p className="font-ui text-xs font-semibold tracking-[0.16em] text-[#f4d06f] sm:text-sm">
          🎄 MERRY CHRISTMAS - LỚP 12A8 🎄
        </p>

        <h1
          className="font-display mt-4 text-3xl font-bold leading-tight text-[#fffdf7] sm:text-4xl"
          style={{ textWrap: 'balance' }}
        >
          Mùa Đông Ấm Áp Bên Nhau
        </h1>

        <p className="font-script mt-2 text-xl text-[#fde68a] sm:text-2xl">
          Gửi trọn yêu thương đến tập thể 12A8
        </p>

        <div className="mx-auto my-5 h-px w-28 bg-gradient-to-r from-transparent via-[#f4d06f]/50 to-transparent" />

        <p className="font-ui mx-auto max-w-md text-sm leading-relaxed text-slate-200/90 sm:text-[15px]">
          Dành một phút chậm lại giữa mùa đông cuối cấp để cùng đọc những lời chúc an lành và ngắm lại những khoảnh khắc đáng nhớ của chúng mình.
        </p>

        {/* Photo Uploader (PIN-protected) & Optional Audio Picker */}
        <div className="mt-6 flex flex-col items-center gap-3">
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
          <input
            ref={audioInputRef}
            type="file"
            accept="audio/*"
            className="hidden"
            onChange={(e) => {
              onSelectAudioFile(e.target.files?.[0] || null);
              e.target.value = '';
            }}
          />

          <div className="flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              onClick={onRequestAddPhotos}
              disabled={isProcessingPhotos}
              className="font-ui inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-xl border border-[#f4d06f]/40 bg-[#112a4d]/85 px-5 py-2.5 text-sm font-medium text-[#fef3c7] transition-all duration-200 hover:border-[#f4d06f]/80 hover:bg-[#173663] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f4d06f] active:scale-[0.98] disabled:opacity-60"
            >
              {!isUploadUnlocked && (
                <Lock className="h-3.5 w-3.5 text-[#f4d06f]" />
              )}
              <span>
                {isProcessingPhotos
                  ? '⏳ Đang nén & thêm ảnh...'
                  : '📷 Thêm ảnh kỷ niệm lớp 12A8'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => audioInputRef.current?.click()}
              title="Chọn file nhạc MP3 riêng (nếu không chọn sẽ dùng nhạc mặc định)"
              className="font-ui inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3.5 py-2.5 text-xs font-medium text-slate-200 transition-colors hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f4d06f]"
            >
              <Music className="h-4 w-4 text-[#fde68a]" />
              <span>{customAudioName ? 'Đổi nhạc MP3' : 'Chọn nhạc MP3'}</span>
            </button>
          </div>

          {customAudioName && (
            <div className="flex items-center gap-2 text-xs text-[#fde68a]">
              <span className="max-w-[240px] truncate">🎵 {customAudioName}</span>
              <button
                type="button"
                onClick={() => onSelectAudioFile(null)}
                className="cursor-pointer text-slate-300 underline-offset-2 hover:text-rose-300 hover:underline"
              >
                Dùng nhạc mặc định
              </button>
            </div>
          )}

          {isLoadingPreset ? (
            <p className="font-ui text-xs text-slate-300">
              Đang tải ảnh kỷ niệm lớp 12A8...
            </p>
          ) : photos.length > 0 ? (
            <div className="flex flex-col items-center gap-2.5">
              <div className="flex flex-wrap items-center justify-center gap-2 text-xs font-medium sm:text-sm">
                <span className="font-ui text-[#a7f3d0]">
                  Đã sẵn sàng {photos.length} ảnh 12A8 ❄️
                </span>

                {hasLocalPhotos && (
                  <>
                    <span aria-hidden="true" className="text-slate-400">
                      ·
                    </span>
                    <button
                      type="button"
                      onClick={onOpenExportModal}
                      className="font-ui inline-flex cursor-pointer items-center gap-1 text-[#fde68a] underline-offset-2 transition-colors hover:underline"
                    >
                      <Download className="h-3.5 w-3.5" />
                      <span>Xuất Preset cố định</span>
                    </button>
                    <span aria-hidden="true" className="text-slate-400">
                      ·
                    </span>
                    <button
                      type="button"
                      onClick={onClearLocalPhotos}
                      className="font-ui cursor-pointer text-slate-300/85 underline-offset-2 transition-colors hover:text-rose-300 hover:underline"
                    >
                      Xóa ảnh tạm
                    </button>
                  </>
                )}
              </div>

              <div className="flex max-w-full flex-wrap items-center justify-center gap-2">
                {photos.slice(0, 7).map((photo) => (
                  <div
                    key={photo.id}
                    className="group relative h-11 w-11 overflow-hidden rounded-lg border border-white/20 bg-slate-900/60"
                  >
                    <img
                      src={photo.thumbUrl}
                      alt={photo.name}
                      className="h-full w-full object-cover"
                    />
                    {photo.sourceType === 'local' && (
                      <button
                        type="button"
                        onClick={() => onRemovePhoto(photo.id)}
                        aria-label={`Xóa ảnh ${photo.name}`}
                        className="absolute inset-0 flex cursor-pointer items-center justify-center bg-slate-950/65 text-white opacity-0 transition-opacity duration-150 group-hover:opacity-100 focus-visible:opacity-100"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                ))}
                {photos.length > 7 && (
                  <span className="font-ui text-xs text-slate-300">
                    +{photos.length - 7} ảnh khác
                  </span>
                )}
              </div>
            </div>
          ) : (
            <p className="font-ui text-xs text-slate-300/75">
              Đặt ảnh vào <code className="text-[#fde68a]">public/images/</code> hoặc nhập mã 4 số để thêm ảnh tạm
            </p>
          )}
        </div>

        {/* Primary Gift CTA */}
        <div className="mt-7">
          <button
            type="button"
            onClick={onStart}
            disabled={isProcessingPhotos}
            className="font-ui inline-flex min-h-[50px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#b91c1c] via-[#dc2626] to-[#b91c1c] px-7 py-3.5 text-base font-semibold text-[#fffdf7] shadow-[0_10px_28px_rgba(220,38,38,0.4)] ring-1 ring-[#f4d06f]/50 transition-all duration-200 hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f4d06f] active:scale-[0.98] disabled:opacity-60 sm:w-auto"
          >
            <span>🎁 Mở món quà Giáng Sinh 12A8</span>
          </button>
        </div>
      </section>
    </main>
  );
};
