import React from 'react';

interface FinaleOverlayProps {
  elapsed: number;
}

export const FinaleOverlay: React.FC<FinaleOverlayProps> = ({ elapsed }) => {
  if (elapsed < 55) return null;

  const progress = Math.min(1, Math.max(0, (elapsed - 55) / 2.6));
  const eased = 1 - Math.pow(1 - progress, 3);
  const scale = 0.92 + 0.08 * eased;

  return (
    <div
      className="pointer-events-none fixed inset-0 z-20 flex items-center justify-center px-4 py-14"
      style={{ opacity: eased }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="pointer-events-auto w-full max-w-2xl rounded-2xl border border-[#f4d06f]/45 bg-[#081a33]/88 px-6 py-9 text-center shadow-[0_24px_80px_rgba(2,8,20,0.75)] backdrop-blur-md sm:px-12 sm:py-12"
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
      </div>
    </div>
  );
};
