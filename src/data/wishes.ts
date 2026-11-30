export interface WishItem {
  text: string;
  accent: 'gold' | 'emerald' | 'crimson';
  style: 'serif' | 'script';
}

export const CORE_WISHES: WishItem[] = [
  {
    text: '🎄 Giáng Sinh an lành và ấm áp nhé cả nhà 12A8!',
    accent: 'gold',
    style: 'serif',
  },
  {
    text: 'Chúc tập thể 12A8 một mùa Noel thật nhiều niềm vui và tiếng cười ❄️',
    accent: 'emerald',
    style: 'serif',
  },
  {
    text: 'Chúc các thành viên 12A8 luôn mạnh khỏe, bình an và giữ mãi năng lượng tích cực.',
    accent: 'gold',
    style: 'serif',
  },
  {
    text: 'Sắp khép lại hành trình cấp 3 rồi, chúc 12A8 luôn gắn kết và rực rỡ! ✨',
    accent: 'crimson',
    style: 'serif',
  },
  {
    text: 'Chúc kỳ thi sắp tới của 12A8 thật tự tin, bứt phá và đạt điểm cao như mong ước.',
    accent: 'gold',
    style: 'serif',
  },
  {
    text: 'Cảm ơn vì đã là một phần thanh xuân đẹp của nhau dưới mái nhà 12A8 ❤️',
    accent: 'crimson',
    style: 'serif',
  },
  {
    text: 'Merry Christmas 12A8 - Thanh xuân rực rỡ nhất của chúng mình 🎅🎁',
    accent: 'emerald',
    style: 'script',
  },
  {
    text: 'Noel này ngoài trời có thể se lạnh, nhưng tình bạn 12A8 luôn rực ấm như ánh đèn ✨',
    accent: 'gold',
    style: 'serif',
  },
  {
    text: 'Giữ trọn từng khoảnh khắc bên nhau trong mùa đông cuối cấp này nhé 12A8 🌟',
    accent: 'emerald',
    style: 'serif',
  },
  {
    text: 'Chúc thầy cô và toàn thể 12A8 một mùa Giáng Sinh trọn vẹn yêu thương 🕯️',
    accent: 'crimson',
    style: 'serif',
  },
  {
    text: 'Dù sau này mỗi người một phương, 12A8 vẫn mãi là gia đình nhỏ đáng nhớ nhất ❄️',
    accent: 'gold',
    style: 'serif',
  },
  {
    text: 'Chúc mọi điều ước đêm Giáng Sinh của 12A8 đều sớm trở thành hiện thực 🎁',
    accent: 'emerald',
    style: 'serif',
  },
];

export const POLAROID_CAPTIONS: string[] = [
  'Kỷ niệm 12A8',
  'Thanh xuân rực rỡ',
  'Mùa đông 12A8',
  'Noel bên nhau',
  'Gia đình 12A8',
  'Khoảnh khắc 12A8',
];

export interface UploadedPhoto {
  id: string;
  name: string;
  caption: string;
  thumbUrl: string;
  dataUrl: string;
  renderSource: HTMLCanvasElement | HTMLImageElement;
  sourceType: 'preset' | 'local';
}
