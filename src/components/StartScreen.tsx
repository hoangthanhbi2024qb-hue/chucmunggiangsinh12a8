import React, { useRef } from 'react';
import { X } from 'lucide-react';
import { UploadedPhoto } from '../data/wishes';

interface StartScreenProps {
  photos: UploadedPhoto[];
  isProcessingPhotos: boolean;
  onAddPhotos: (files: FileList | null) => void;
  onRemovePhoto: (id: string) => void;
  onClearPhotos: () => void;
  onStart: () => void;
}

export const StartScreen: React.FC<StartScreenProps> = ({
  photos,
  isProcessingPhotos,
  onAddPhotos,
  onRemovePhoto,
  onClearPhotos,
  onStart,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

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

        <div className="mx-auto my-6 h-px w-28 bg-gradient-to-r from-transparent via-[#f4d06f]/50 to-transparent" />

        <p className="font-ui mx-auto max-w-md text-sm leading-relaxed text-slate-200/90 sm:text-[15px]">
          Dành một phút chậm lại giữa mùa đông cuối cấp để cùng đọc những lời chúc an lành và ngắm lại những khoảnh khắc đáng nhớ của chúng mình.
        </p>

        {/* Photo Uploader (supports 20-50+ photos & appending multiple batches) */}
        <div className="mt-7 flex flex-col items-center gap-3">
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
            disabled={isProcessingPhotos}
            className="font-ui inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-xl border border-[#f4d06f]/40 bg-[#112a4d]/85 px-5 py-2.5 text-sm font-medium text-[#fef3c7] transition-all duration-200 hover:border-[#f4d06f]/80 hover:bg-[#173663] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f4d06f] active:scale-[0.98] disabled:opacity-60"
          >
            <span>
              {isProcessingPhotos
                ? '⏳ Đang xử lý ảnh kỷ niệm...'
                : photos.length > 0
                ? '📷 Thêm tiếp ảnh kỷ niệm lớp 12A8'
                : '📷 Thêm ảnh kỷ niệm lớp 12A8'}
            </span>
          </button>

          {photos.length > 0 ? (
            <div className="flex flex-col items-center gap-2.5">
              <div className="flex items-center gap-2 text-xs font-medium sm:text-sm">
                <span className="font-ui text-[#a7f3d0]">
                  Đã chọn {photos.length} ảnh 12A8 ❄️
                </span>
                <span aria-hidden="true" className="text-slate-400">
                  ·
                </span>
                <button
                  type="button"
                  onClick={onClearPhotos}
                  className="font-ui cursor-pointer text-slate-300/85 underline-offset-2 transition-colors hover:text-rose-300 hover:underline"
                >
                  Xóa tất cả
                </button>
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
                    <button
                      type="button"
                      onClick={() => onRemovePhoto(photo.id)}
                      aria-label={`Xóa ảnh ${photo.name}`}
                      className="absolute inset-0 flex cursor-pointer items-center justify-center bg-slate-950/65 text-white opacity-0 transition-opacity duration-150 group-hover:opacity-100 focus-visible:opacity-100"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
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
              Có thể chọn nhiều ảnh cùng lúc (20–50+ ảnh) hoặc bấm thêm nhiều lần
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
