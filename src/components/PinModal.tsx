import React, { useEffect, useRef, useState } from 'react';
import { Lock, X } from 'lucide-react';

interface PinModalProps {
  expectedPin: string;
  onUnlockAndOpenPicker: () => void;
  onClose: () => void;
}

export const PinModal: React.FC<PinModalProps> = ({
  expectedPin,
  onUnlockAndOpenPicker,
  onClose,
}) => {
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const digitsOnly = e.target.value.replace(/\D/g, '').slice(0, 4);
    setPin(digitsOnly);
    if (error) setError('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (pin === expectedPin) {
      onUnlockAndOpenPicker();
    } else {
      setError('Mã 4 số chưa đúng');
      setPin('');
      inputRef.current?.focus();
    }
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/70 px-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="pin-modal-title"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-sm rounded-2xl border border-[#f4d06f]/35 bg-[#081a33] p-6 text-center shadow-[0_24px_72px_rgba(2,8,20,0.85)]"
      >
        <div className="flex items-center justify-between">
          <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[#f4d06f]/15 text-[#fde68a]">
            <Lock className="h-4 w-4" />
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng hộp thoại mã bảo vệ"
            className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-white/15 bg-white/5 text-slate-200 transition-colors hover:bg-white/15"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <h2
          id="pin-modal-title"
          className="font-display mt-3 text-xl font-bold text-[#fffdf7]"
        >
          Nhập mã 4 số để thêm ảnh
        </h2>
        <p className="font-ui mt-1.5 text-xs leading-relaxed text-slate-300">
          Vui lòng nhập mật khẩu 4 chữ số của lớp 12A8 để mở khóa tính năng thêm ảnh mới.
        </p>

        <form onSubmit={handleSubmit} className="mt-5">
          <input
            ref={inputRef}
            type="password"
            inputMode="numeric"
            pattern="[0-9]*"
            maxLength={4}
            value={pin}
            onChange={handleChange}
            placeholder="••••"
            aria-label="Mã PIN 4 số"
            className="font-ui tabular-nums w-full rounded-xl border border-[#f4d06f]/35 bg-[#0d2444] px-4 py-3 text-center text-2xl font-bold tracking-[0.5em] text-[#fffdf7] placeholder:tracking-[0.4em] placeholder:text-slate-500 focus:border-[#f4d06f] focus:outline-none"
          />

          {error && (
            <p
              role="alert"
              className="font-ui mt-2.5 text-xs font-medium text-rose-300"
            >
              {error}
            </p>
          )}

          <div className="mt-5 flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="font-ui min-h-[42px] flex-1 cursor-pointer rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-xs font-medium text-slate-200 transition-colors hover:bg-white/15"
            >
              Hủy
            </button>
            <button
              type="submit"
              className="font-ui min-h-[42px] flex-1 cursor-pointer rounded-xl bg-[#f4d06f] px-4 py-2 text-xs font-semibold text-[#071324] transition-all hover:brightness-105"
            >
              Mở khóa & Chọn ảnh
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
