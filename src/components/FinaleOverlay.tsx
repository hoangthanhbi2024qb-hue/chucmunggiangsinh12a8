import React from 'react';
import { RotateCcw } from 'lucide-react';

interface FinaleOverlayProps {
  elapsed: number;
  onReplay: () => void;
}

export const FinaleOverlay: React.FC<FinaleOverlayProps> = ({
  elapsed,
  onReplay,
}) => {
  if (elapsed < 55) return null;

  const progress = Math.min(1, Math.max(0, (elapsed - 55) / 2.6));
  const eased = 1 - Math.pow(1 - progress, 3);
  const scale = 0.92 + 0.08 * eased;

  return (
    <div
      className="pointer-events-none fixed inset-0 z-20 flex items-center justify-center px-4 pb-16 pt-14"
      style={{ opacity: eased }}
    >
      <div
        className="pointer-events-auto w-full max-w-2xl rounded-2xl border border-[#f4d06f]/45 bg-[#081a33]/88 px-6 py-8 text-center shadow-[0_24px_80px_rgba(2,8,20,0.75)] backdrop-blur-md sm:px-12 sm:py-11"
        style={{ transform: `scale(${scale})` }}
      >
        <p className="font-ui text-xs font-semibold tracking-[0.18em] text-[#f4d06f] sm:text-sm">
          🎄 MERRY CHRISTMAS · LỚP 12A8 🎄
        </p>

        <h2
          className="font-display mt-4 text-2xl font-bold leading-snug text-[#fffdf7] sm:text-4xl"
          style={{ textWrap: 'balance' }}
        >
          🎄 Chúc Mừng Giáng Sinh Lớp 12A8!
        </h2>

        <p
          className="font-script mt-3 text-xl leading-relaxed text-[#fde68a] sm:text-3xl"
          style={{ textWrap: 'balance' }}
        >
          An Lành - Hạnh Phúc - Vững Bước Tương Lai ✨
        </p>

        <div className="mx-auto my-6 h-px w-32 bg-gradient-to-r from-transparent via-[#f4d06f]/60 to-transparent" />

        <p className="font-ui mx-auto max-w-lg text-sm leading-relaxed text-slate-200/90 sm:text-[15px]">
          Cảm ơn tất cả các thành viên 12A8 đã tạo nên một mùa đông và một quãng thanh xuân rực rỡ không thể nào quên.
        </p>

        <div className="mt-7 flex justify-center">
          <button
            type="button"
            onClick={onReplay}
            className="font-ui inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl border border-[#f4d06f]/50 bg-gradient-to-r from-[#b91c1c] to-[#dc2626] px-6 py-2.5 text-sm font-semibold text-[#fffdf7] shadow-[0_8px_24px_rgba(220,38,38,0.35)] transition-all duration-200 hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f4d06f] active:scale-[0.98]"
          >
            <RotateCcw className="h-4 w-4" />
            <span>Xem lại từ đầu</span>
          </button>
        </div>
      </div>
    </div>
  );
};
