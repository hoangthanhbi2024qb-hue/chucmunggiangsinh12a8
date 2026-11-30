import React, { useMemo, useState } from 'react';
import { Check, Copy, Download, X } from 'lucide-react';
import { buildPresetTsCode, PresetPhotoEntry } from '../data/presetPhotos';
import { UploadedPhoto } from '../data/wishes';

interface PresetExportModalProps {
  photos: UploadedPhoto[];
  onClose: () => void;
}

export const PresetExportModal: React.FC<PresetExportModalProps> = ({
  photos,
  onClose,
}) => {
  const [copiedTs, setCopiedTs] = useState(false);

  const entries: PresetPhotoEntry[] = useMemo(
    () =>
      photos.map((p) => ({
        id: p.id,
        name: p.name,
        caption: p.caption,
        dataUrl: p.dataUrl,
      })),
    [photos]
  );

  const totalSizeLabel = useMemo(() => {
    const bytes = entries.reduce((sum, item) => sum + item.dataUrl.length, 0);
    if (bytes < 1024 * 1024) {
      return `${Math.max(1, Math.round(bytes / 1024))} KB`;
    }
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  }, [entries]);

  const triggerDownload = (filename: string, content: string, mime: string) => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleDownloadJson = () => {
    triggerDownload(
      'preset-photos.json',
      JSON.stringify(entries, null, 2),
      'application/json'
    );
  };

  const handleDownloadTs = () => {
    triggerDownload(
      'presetPhotos.ts',
      buildPresetTsCode(entries),
      'text/typescript'
    );
  };

  const handleCopyTs = async () => {
    try {
      await navigator.clipboard.writeText(buildPresetTsCode(entries));
      setCopiedTs(true);
      window.setTimeout(() => setCopiedTs(false), 2200);
    } catch {
      handleDownloadTs();
    }
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/70 px-4 py-6 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="export-preset-title"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg rounded-2xl border border-[#f4d06f]/35 bg-[#081a33] p-6 text-left shadow-[0_24px_72px_rgba(2,8,20,0.85)] sm:p-7"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2
              id="export-preset-title"
              className="font-display text-xl font-bold text-[#fffdf7] sm:text-2xl"
            >
              Lưu & Xuất Preset Ảnh 12A8
            </h2>
            <p className="font-ui mt-1 text-xs text-[#a7f3d0] tabular-nums sm:text-sm">
              {photos.length} ảnh đã nén (tối đa 900px) · Dung lượng: {totalSizeLabel}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng hộp thoại"
            className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-white/15 bg-white/5 text-slate-200 transition-colors hover:bg-white/15"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="font-ui mt-4 text-xs leading-relaxed text-slate-200/85 sm:text-sm">
          Để mọi bạn trong lớp mở link Vercel đều thấy sẵn toàn bộ ảnh này mà không cần tải lại, hãy chọn một trong hai cách sau rồi đẩy lên GitHub:
        </p>

        <div className="mt-5 space-y-4">
          {/* Method 1: Drop JSON into public/preset-photos.json */}
          <div className="rounded-xl border border-white/12 bg-[#0c2342]/80 p-4">
            <p className="font-ui text-sm font-semibold text-[#fde68a]">
              Cách 1 (Khuyên dùng): Tải file JSON cấu hình
            </p>
            <p className="font-ui mt-1 text-xs leading-relaxed text-slate-300">
              Tải file này và đặt vào đường dẫn{' '}
              <code className="rounded bg-slate-900/80 px-1.5 py-0.5 text-[#a7f3d0]">
                public/preset-photos.json
              </code>{' '}
              trong repo GitHub của bạn.
            </p>
            <button
              type="button"
              onClick={handleDownloadJson}
              className="font-ui mt-3 inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-lg bg-[#f4d06f] px-4 py-2 text-xs font-semibold text-[#071324] transition-all hover:brightness-105"
            >
              <Download className="h-4 w-4" />
              <span>Tải preset-photos.json</span>
            </button>
          </div>

          {/* Method 2: Bake directly into src/data/presetPhotos.ts */}
          <div className="rounded-xl border border-white/12 bg-[#0c2342]/80 p-4">
            <p className="font-ui text-sm font-semibold text-[#fffdf7]">
              Cách 2: Nhúng trực tiếp vào mã nguồn
            </p>
            <p className="font-ui mt-1 text-xs leading-relaxed text-slate-300">
              Thay nội dung file{' '}
              <code className="rounded bg-slate-900/80 px-1.5 py-0.5 text-[#a7f3d0]">
                src/data/presetPhotos.ts
              </code>{' '}
              bằng dữ liệu ảnh đã nén.
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleCopyTs}
                className="font-ui inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-lg border border-white/20 bg-white/10 px-3.5 py-2 text-xs font-medium text-[#fffdf7] transition-colors hover:bg-white/20"
              >
                {copiedTs ? (
                  <>
                    <Check className="h-4 w-4 text-[#6ee7b7]" />
                    <span>Đã sao chép code!</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4 text-[#fde68a]" />
                    <span>Sao chép code presetPhotos.ts</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={handleDownloadTs}
                className="font-ui inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-lg border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-medium text-slate-200 transition-colors hover:bg-white/15"
              >
                <Download className="h-4 w-4 text-[#fde68a]" />
                <span>Tải presetPhotos.ts</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
