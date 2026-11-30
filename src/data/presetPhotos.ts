export interface PresetPhotoEntry {
  id: string;
  name: string;
  caption: string;
  dataUrl: string;
}

/**
 * DANH SÁCH ẢNH KỶ NIỆM LỚP 12A8 ĐƯỢC NHÚNG SẴN VÀO CODE
 * Bạn có thể dùng nút "💾 Xuất Preset Ảnh" trên màn hình bắt đầu để sao chép
 * code hoặc tải file JSON (đặt vào public/preset-photos.json) rồi push lên GitHub/Vercel.
 */
export const BAKED_PRESET_PHOTOS: PresetPhotoEntry[] = [];

export function buildPresetTsCode(entries: PresetPhotoEntry[]): string {
  const serialized = JSON.stringify(entries, null, 2);
  return `export interface PresetPhotoEntry {
  id: string;
  name: string;
  caption: string;
  dataUrl: string;
}

export const BAKED_PRESET_PHOTOS: PresetPhotoEntry[] = ${serialized};

export function buildPresetTsCode(entries: PresetPhotoEntry[]): string {
  return \`export const BAKED_PRESET_PHOTOS = \${JSON.stringify(entries, null, 2)};\`;
}
`;
}
