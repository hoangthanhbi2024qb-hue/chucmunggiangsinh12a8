import React, { useRef } from 'react';
import { X } from 'lucide-react';
import { UploadedPhoto } from '../data/wishes';

interface StartScreenProps {
  photos: UploadedPhoto[];
  onAddPhotos: (files: FileList | null) => void;
  onRemovePhoto: (id: string) => void;
  onStart: () => void;
}

export const StartScreen: React.FC<StartScreenProps> = ({
  photos,
  onAddPhotos,
  onRemovePhoto,
  onStart,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  return (
    <main className="relative z-10 flex min-h-dvh w-full items-center justify-center px-4 py-16">
      <section
        aria-label="Màn hình bắt đầu Giáng Sinh Lớp 12A8"
        className="w-full max-w-xl rounded-2xl border border-[#f4d06f]/25 bg-[#091a32]/80 px-6 py-8 text-center shadow-[0_24px_64px_rgba(2,8,20,0.65)] backdrop-blur-md sm:px-10 sm:py-10"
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

        {/* Photo Uploader */}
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
            className="font-ui inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-xl border border-[#f4d06f]/40 bg-[#112a4d]/85 px-5 py-2.5 text-sm font-medium text-[#fef3c7] transition-all duration-200 hover:border-[#f4d06f]/80 hover:bg-[#173663] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f4d06f] active:scale-[0.98]"
          >
            <span>📷 Thêm ảnh kỷ niệm lớp 12A8</span>
          </button>

          {photos.length > 0 ? (
            <div className="flex flex-col items-center gap-2.5">
              <p className="font-ui text-xs font-medium text-[#a7f3d0] sm:text-sm">
                Đã chọn {photos.length} ảnh 12A8 ❄️
              </p>

              <div className="flex max-w-full flex-wrap items-center justify-center gap-2">
                {photos.slice(0, 6).map((photo) => (
                  <div
                    key={photo.id}
                    className="group relative h-11 w-11 overflow-hidden rounded-lg border border-white/20 bg-slate-900/60"
                  >
                    <img
                      src={photo.url}
                      alt={photo.name}
                      className="h-full w-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => onRemovePhoto(photo.id)}
                      aria-label={`Xóa ảnh ${photo.name}`}
                      className="absolute inset-0 flex items-center justify-center bg-slate-950/65 text-white opacity-0 transition-opacity duration-150 group-hover:opacity-100 focus-visible:opacity-100"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
                {photos.length > 6 && (
                  <span className="font-ui text-xs text-slate-300">
                    +{photos.length - 6} ảnh khác
                  </span>
                )}
              </div>
            </div>
          ) : (
            <p className="font-ui text-xs text-slate-300/75">
              Không bắt buộc · Có thể thêm ảnh trước hoặc trong khi trình chiếu
            </p>
          )}
        </div>

        {/* Primary Gift CTA */}
        <div className="mt-7">
          <button
            type="button"
            onClick={onStart}
            className="font-ui inline-flex min-h-[50px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#b91c1c] via-[#dc2626] to-[#b91c1c] px-7 py-3.5 text-base font-semibold text-[#fffdf7] shadow-[0_10px_28px_rgba(220,38,38,0.4)] ring-1 ring-[#f4d06f]/50 transition-all duration-200 hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f4d06f] active:scale-[0.98] sm:w-auto"
          >
            <span>🎁 Mở món quà Giáng Sinh 12A8</span>
          </button>
        </div>
      </section>
    </main>
  );
};
