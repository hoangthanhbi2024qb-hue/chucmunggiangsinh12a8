import React, { useEffect, useRef } from 'react';
import { CORE_WISHES, UploadedPhoto, WishItem } from '../data/wishes';

interface ChristmasCanvasProps {
  phase: 'start' | 'playing';
  elapsed: number;
  isPaused: boolean;
  photos: UploadedPhoto[];
  replayKey: number;
}

interface Snowflake {
  x: number;
  y: number;
  radius: number;
  speedY: number;
  speedX: number;
  opacity: number;
  swayPhase: number;
  swaySpeed: number;
  layer: 0 | 1 | 2;
}

interface BgStar {
  x: number;
  y: number;
  radius: number;
  phase: number;
  speed: number;
}

interface FloatingWish {
  id: number;
  wish: WishItem;
  lines: string[];
  x: number; // center x
  y: number; // top y
  width: number;
  height: number;
  speedY: number;
  swayPhase: number;
  swayAmp: number;
  opacity: number;
  fontSize: number;
  lineHeight: number;
}

interface FloatingPhoto {
  id: number;
  photo: UploadedPhoto;
  x: number; // center x
  y: number; // top y
  cardW: number;
  cardH: number;
  speedY: number;
  rotation: number;
  swayPhase: number;
  swayAmp: number;
  opacity: number;
}

interface Sparkle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  color: string;
  life: number;
  maxLife: number;
}

const ACCENT_STYLES: Record<
  WishItem['accent'],
  { border: string; glow: string; ornament: string }
> = {
  gold: {
    border: 'rgba(244, 208, 111, 0.42)',
    glow: 'rgba(244, 208, 111, 0.16)',
    ornament: '#f4d06f',
  },
  emerald: {
    border: 'rgba(74, 222, 128, 0.36)',
    glow: 'rgba(52, 211, 153, 0.14)',
    ornament: '#6ee7b7',
  },
  crimson: {
    border: 'rgba(248, 113, 113, 0.38)',
    glow: 'rgba(248, 113, 113, 0.14)',
    ornament: '#fca5a5',
  },
};

const FAIRY_COLORS = ['#ffd166', '#fff3b0', '#34d399', '#f87171', '#fde68a'];
const SPARKLE_COLORS = ['#ffd166', '#fff3b0', '#34d399', '#f87171', '#ffffff'];

function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function wrapLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.split(' ');
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width <= maxWidth) {
      current = test;
    } else {
      if (current) lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

export const ChristmasCanvas: React.FC<ChristmasCanvasProps> = ({
  phase,
  elapsed,
  isPaused,
  photos,
  replayKey,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Sync latest React props into refs for 60fps animation loop without rebinding canvas
  const stateRef = useRef({
    phase,
    elapsed,
    isPaused,
    photos,
  });
  stateRef.current = { phase, elapsed, isPaused, photos };

  // Simulation mutable state
  const simRef = useRef<{
    width: number;
    height: number;
    dpr: number;
    animClock: number;
    snow: Snowflake[];
    stars: BgStar[];
    wishes: FloatingWish[];
    floatingPhotos: FloatingPhoto[];
    sparkles: Sparkle[];
    nextEntityId: number;
    wishIndex: number;
    photoIndex: number;
    lastWishSpawnTime: number;
    lastPhotoSpawnTime: number;
    burstTriggered: boolean;
    knownPhotoIds: Set<string>;
    priorityPhotoQueue: UploadedPhoto[];
  }>({
    width: 1280,
    height: 720,
    dpr: 1,
    animClock: 0,
    snow: [],
    stars: [],
    wishes: [],
    floatingPhotos: [],
    sparkles: [],
    nextEntityId: 1,
    wishIndex: 0,
    photoIndex: 0,
    lastWishSpawnTime: -10,
    lastPhotoSpawnTime: -10,
    burstTriggered: false,
    knownPhotoIds: new Set<string>(),
    priorityPhotoQueue: [],
  });

  // Track newly added photos mid-show so they appear promptly
  useEffect(() => {
    const sim = simRef.current;
    for (const p of photos) {
      if (!sim.knownPhotoIds.has(p.id)) {
        sim.knownPhotoIds.add(p.id);
        if (stateRef.current.phase === 'playing') {
          sim.priorityPhotoQueue.push(p);
        }
      }
    }
    // Remove deleted photos from priority queue
    const activeIds = new Set(photos.map((p) => p.id));
    sim.priorityPhotoQueue = sim.priorityPhotoQueue.filter((p) => activeIds.has(p.id));
  }, [photos]);

  // Reset timeline simulation when replaying or starting fresh
  useEffect(() => {
    const sim = simRef.current;
    sim.wishes = [];
    sim.floatingPhotos = [];
    sim.sparkles = [];
    sim.wishIndex = 0;
    sim.photoIndex = 0;
    sim.lastWishSpawnTime = -10;
    sim.lastPhotoSpawnTime = -10;
    sim.burstTriggered = false;
    sim.priorityPhotoQueue = [];
    sim.knownPhotoIds = new Set(stateRef.current.photos.map((p) => p.id));
  }, [replayKey]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const initParticles = (w: number, h: number) => {
      const sim = simRef.current;
      const snowCount = w < 640 ? 68 : 115;
      sim.snow = Array.from({ length: snowCount }, (_, idx) => {
        const layer = (idx % 3) as 0 | 1 | 2;
        const radius =
          layer === 0 ? 1.1 + Math.random() * 1.2 : layer === 1 ? 1.8 + Math.random() * 1.6 : 2.8 + Math.random() * 2.2;
        const speedY =
          layer === 0 ? 16 + Math.random() * 12 : layer === 1 ? 26 + Math.random() * 16 : 36 + Math.random() * 20;
        return {
          x: Math.random() * w,
          y: Math.random() * h,
          radius,
          speedY,
          speedX: (Math.random() - 0.5) * 8,
          opacity: layer === 0 ? 0.35 + Math.random() * 0.25 : layer === 1 ? 0.5 + Math.random() * 0.3 : 0.25 + Math.random() * 0.35,
          swayPhase: Math.random() * Math.PI * 2,
          swaySpeed: 0.6 + Math.random() * 0.8,
          layer,
        };
      });

      const starCount = w < 640 ? 32 : 58;
      sim.stars = Array.from({ length: starCount }, () => ({
        x: Math.random() * w,
        y: 48 + Math.random() * (h * 0.65),
        radius: 0.7 + Math.random() * 1.3,
        phase: Math.random() * Math.PI * 2,
        speed: 0.8 + Math.random() * 1.5,
      }));
    };

    const handleResize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = window.innerWidth;
      const h = window.innerHeight;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const hadInit = simRef.current.snow.length > 0;
      simRef.current.width = w;
      simRef.current.height = h;
      simRef.current.dpr = dpr;
      if (!hadInit) {
        initParticles(w, h);
      } else {
        // Keep particles inside resized bounds
        for (const s of simRef.current.snow) {
          if (s.x > w) s.x = Math.random() * w;
          if (s.y > h) s.y = Math.random() * h;
        }
        for (const st of simRef.current.stars) {
          if (st.x > w) st.x = Math.random() * w;
          if (st.y > h * 0.72) st.y = 48 + Math.random() * (h * 0.65);
        }
      }
    };

    handleResize();
    window.addEventListener('resize', handleResize);

    const hasCollision = (
      x: number,
      y: number,
      w: number,
      h: number,
      paddingX: number,
      paddingY: number
    ): boolean => {
      const sim = simRef.current;
      const checkBox = (bx: number, by: number, bw: number, bh: number) => {
        const horizOverlap = Math.abs(x - bx) < (w + bw) / 2 + paddingX;
        const vertOverlap =
          y < by + bh + paddingY && y + h + paddingY > by;
        return horizOverlap && vertOverlap;
      };

      for (const fw of sim.wishes) {
        if (checkBox(fw.x, fw.y, fw.width, fw.height)) return true;
      }
      for (const fp of sim.floatingPhotos) {
        if (checkBox(fp.x, fp.y, fp.cardW, fp.cardH)) return true;
      }
      return false;
    };

    const spawnWish = (nowElapsed: number) => {
      const sim = simRef.current;
      const w = sim.width;
      const h = sim.height;
      const isMobile = w < 640;

      const wish = CORE_WISHES[sim.wishIndex % CORE_WISHES.length];
      sim.wishIndex += 1;

      const fontSize = isMobile ? 16 : w < 1024 ? 19 : 21;
      const lineHeight = Math.round(fontSize * 1.48);
      const maxCardW = isMobile ? Math.min(w - 36, 330) : Math.min(440, w * 0.42);
      const padX = isMobile ? 22 : 28;
      const padY = isMobile ? 16 : 20;

      ctx.save();
      ctx.font =
        wish.style === 'script'
          ? `400 ${fontSize + 1}px 'Pacifico', cursive`
          : `600 ${fontSize}px 'Playfair Display', Georgia, serif`;
      const lines = wrapLines(ctx, wish.text, maxCardW - padX * 2);
      let maxLineW = 0;
      for (const line of lines) {
        maxLineW = Math.max(maxLineW, ctx.measureText(line).width);
      }
      ctx.restore();

      const cardW = Math.max(isMobile ? 240 : 290, Math.min(maxCardW, maxLineW + padX * 2));
      const cardH = lines.length * lineHeight + padY * 2 + 10;

      const marginX = cardW / 2 + (isMobile ? 14 : 36);
      const usableW = Math.max(20, w - marginX * 2);

      // Prefer non-overlapping lanes
      const candidateFractions = isMobile
        ? [0.5, 0.35, 0.65, 0.25, 0.75]
        : [0.24, 0.76, 0.5, 0.34, 0.66, 0.18, 0.82];

      let chosenX = marginX + usableW * 0.5;
      const spawnY = h - 78;

      let foundCleanSlot = false;
      for (let attempt = 0; attempt < candidateFractions.length; attempt++) {
        const frac =
          candidateFractions[(sim.wishIndex + attempt) % candidateFractions.length];
        const jitter = (Math.random() - 0.5) * (isMobile ? 24 : 55);
        const testX = Math.max(marginX, Math.min(w - marginX, marginX + usableW * frac + jitter));
        if (!hasCollision(testX, spawnY, cardW, cardH, isMobile ? 10 : 22, 26)) {
          chosenX = testX;
          foundCleanSlot = true;
          break;
        }
      }

      if (!foundCleanSlot && sim.wishes.length >= (isMobile ? 2 : 4)) {
        return; // Wait briefly so cards never stack on top of each other
      }

      const baseSpeed = isMobile ? 21 : 25;
      sim.wishes.push({
        id: sim.nextEntityId++,
        wish,
        lines,
        x: chosenX,
        y: spawnY,
        width: cardW,
        height: cardH,
        speedY: baseSpeed + Math.random() * 5,
        swayPhase: Math.random() * Math.PI * 2,
        swayAmp: isMobile ? 6 : 12,
        opacity: 0,
        fontSize,
        lineHeight,
      });
      sim.lastWishSpawnTime = nowElapsed;
    };

    const spawnPhoto = (nowElapsed: number) => {
      const sim = simRef.current;
      const { photos: currentPhotos } = stateRef.current;
      if (currentPhotos.length === 0) return;

      const photo =
        sim.priorityPhotoQueue.length > 0
          ? sim.priorityPhotoQueue.shift()!
          : currentPhotos[sim.photoIndex % currentPhotos.length];
      sim.photoIndex += 1;

      const w = sim.width;
      const h = sim.height;
      const isMobile = w < 640;

      const cardW = isMobile ? 138 : w < 1024 ? 172 : 196;
      const cardH = Math.round(cardW * 1.22);

      const marginX = cardW / 2 + (isMobile ? 14 : 34);
      const usableW = Math.max(20, w - marginX * 2);
      const spawnY = h - 70;

      // Side-biased lanes so photos drift gracefully alongside wishes
      const lanes = isMobile ? [0.24, 0.76, 0.5] : [0.15, 0.85, 0.36, 0.64, 0.5];
      let chosenX = marginX + usableW * lanes[sim.photoIndex % lanes.length];
      let found = false;

      for (let i = 0; i < lanes.length; i++) {
        const frac = lanes[(sim.photoIndex + i) % lanes.length];
        const testX = Math.max(
          marginX,
          Math.min(w - marginX, marginX + usableW * frac + (Math.random() - 0.5) * 32)
        );
        if (!hasCollision(testX, spawnY, cardW, cardH, 16, 24)) {
          chosenX = testX;
          found = true;
          break;
        }
      }

      if (!found && sim.floatingPhotos.length >= (isMobile ? 1 : 3)) {
        return;
      }

      sim.floatingPhotos.push({
        id: sim.nextEntityId++,
        photo,
        x: chosenX,
        y: spawnY,
        cardW,
        cardH,
        speedY: (isMobile ? 19 : 23) + Math.random() * 4,
        rotation: (Math.random() - 0.5) * 0.17,
        swayPhase: Math.random() * Math.PI * 2,
        swayAmp: isMobile ? 7 : 13,
        opacity: 0,
      });
      sim.lastPhotoSpawnTime = nowElapsed;
    };

    const triggerFinaleBurst = () => {
      const sim = simRef.current;
      const cx = sim.width / 2;
      const cy = sim.height / 2;
      const count = sim.width < 640 ? 64 : 110;

      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.3;
        const speed = 45 + Math.random() * 190;
        sim.sparkles.push({
          x: cx + (Math.random() - 0.5) * 60,
          y: cy + (Math.random() - 0.5) * 40,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 20,
          radius: 1.5 + Math.random() * 3.2,
          color: SPARKLE_COLORS[i % SPARKLE_COLORS.length],
          life: 0,
          maxLife: 2.2 + Math.random() * 2.4,
        });
      }
    };

    let lastTimestamp = performance.now();
    let rafId = 0;

    const drawBackground = (w: number, h: number, clock: number) => {
      // Deep winter night gradient (#071324 -> #0d2542 -> #163a5f)
      const bgGrad = ctx.createLinearGradient(0, 0, 0, h);
      bgGrad.addColorStop(0, '#071324');
      bgGrad.addColorStop(0.52, '#0d2542');
      bgGrad.addColorStop(1, '#163a5f');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, w, h);

      // Subtle warm atmospheric winter glow near horizon
      const glow = ctx.createRadialGradient(
        w * 0.5,
        h * 0.88,
        20,
        w * 0.5,
        h * 0.88,
        Math.max(w, h) * 0.65
      );
      glow.addColorStop(0, 'rgba(244, 208, 111, 0.08)');
      glow.addColorStop(0.45, 'rgba(29, 78, 122, 0.12)');
      glow.addColorStop(1, 'rgba(7, 19, 36, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, w, h);

      // Background twinkling stars
      for (const st of simRef.current.stars) {
        const alpha = 0.25 + 0.55 * (0.5 + 0.5 * Math.sin(clock * st.speed + st.phase));
        ctx.fillStyle = `rgba(255, 250, 230, ${alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(st.x, st.y, st.radius, 0, Math.PI * 2);
        ctx.fill();
      }

      // Soft distant snow hills & pine ridge at bottom edge
      ctx.save();
      ctx.fillStyle = 'rgba(6, 17, 33, 0.58)';
      ctx.beginPath();
      ctx.moveTo(0, h);
      ctx.lineTo(0, h - 42);
      ctx.quadraticCurveTo(w * 0.22, h - 78, w * 0.48, h - 46);
      ctx.quadraticCurveTo(w * 0.76, h - 18, w, h - 56);
      ctx.lineTo(w, h);
      ctx.closePath();
      ctx.fill();

      // Subtle pine tree silhouettes along bottom ridge
      const treeSpacing = w < 640 ? 52 : 68;
      const treeCount = Math.ceil(w / treeSpacing) + 1;
      ctx.fillStyle = 'rgba(8, 25, 44, 0.72)';
      for (let i = 0; i < treeCount; i++) {
        const tx = i * treeSpacing + (i % 2 === 0 ? 12 : -8);
        const th = 26 + ((i * 19) % 26);
        const tw = th * 0.55;
        const baseY = h - 22;
        ctx.beginPath();
        ctx.moveTo(tx, baseY - th);
        ctx.lineTo(tx - tw / 2, baseY);
        ctx.lineTo(tx + tw / 2, baseY);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    };

    const drawFairyLights = (w: number, clock: number) => {
      const garlands = w < 640 ? 3 : 5;
      const segmentW = w / garlands;
      const baseTop = 10;
      const sag = w < 640 ? 20 : 28;

      // Garlands wire
      ctx.save();
      ctx.strokeStyle = 'rgba(203, 213, 225, 0.25)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      for (let g = 0; g < garlands; g++) {
        const startX = g * segmentW;
        const endX = (g + 1) * segmentW;
        const midX = (startX + endX) / 2;
        if (g === 0) ctx.moveTo(startX, baseTop);
        ctx.quadraticCurveTo(midX, baseTop + sag * 2, endX, baseTop);
      }
      ctx.stroke();

      // Bulbs along the wire
      const bulbsPerGarland = w < 640 ? 6 : 8;
      let bulbIdx = 0;
      for (let g = 0; g < garlands; g++) {
        const startX = g * segmentW;
        const endX = (g + 1) * segmentW;
        const midX = (startX + endX) / 2;

        for (let b = 0; b < bulbsPerGarland; b++) {
          const t = (b + 0.5) / bulbsPerGarland;
          const omt = 1 - t;
          const bx = omt * omt * startX + 2 * omt * t * midX + t * t * endX;
          const by =
            omt * omt * baseTop +
            2 * omt * t * (baseTop + sag * 2) +
            t * t * baseTop;

          const color = FAIRY_COLORS[bulbIdx % FAIRY_COLORS.length];
          const twinkle =
            0.48 + 0.52 * (0.5 + 0.5 * Math.sin(clock * 2.2 + bulbIdx * 1.15));

          // Soft outer light halo
          const halo = ctx.createRadialGradient(bx, by + 4, 1, bx, by + 4, 18 + twinkle * 8);
          halo.addColorStop(0, color);
          halo.addColorStop(0.28, `${color}66`);
          halo.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.globalAlpha = twinkle * 0.72;
          ctx.fillStyle = halo;
          ctx.beginPath();
          ctx.arc(bx, by + 4, 24, 0, Math.PI * 2);
          ctx.fill();

          // Bulb socket & core
          ctx.globalAlpha = 0.85;
          ctx.fillStyle = '#334155';
          ctx.fillRect(bx - 1.5, by - 1, 3, 4);

          ctx.globalAlpha = 0.65 + twinkle * 0.35;
          ctx.fillStyle = color;
          ctx.beginPath();
          ctx.arc(bx, by + 5, 3.3, 0, Math.PI * 2);
          ctx.fill();

          bulbIdx++;
        }
      }
      ctx.restore();
    };

    const drawSnowLayer = (layerFilter: 0 | 1 | 2) => {
      for (const s of simRef.current.snow) {
        if (s.layer !== layerFilter) continue;
        ctx.fillStyle = `rgba(248, 252, 255, ${s.opacity.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.radius, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    const drawFloatingPhoto = (fp: FloatingPhoto, clock: number) => {
      const swayX = Math.sin(clock * 0.7 + fp.swayPhase) * fp.swayAmp;
      const cx = fp.x + swayX;
      const cy = fp.y + fp.cardH / 2;
      const tilt = fp.rotation + Math.sin(clock * 0.45 + fp.swayPhase) * 0.025;

      ctx.save();
      ctx.globalAlpha = fp.opacity;
      ctx.translate(cx, cy);
      ctx.rotate(tilt);

      const hw = fp.cardW / 2;
      const hh = fp.cardH / 2;
      const pad = Math.round(fp.cardW * 0.075);
      const bottomCaptionH = Math.round(fp.cardW * 0.22);

      // Soft shadow
      ctx.shadowColor = 'rgba(3, 9, 20, 0.55)';
      ctx.shadowBlur = 22;
      ctx.shadowOffsetY = 10;

      // Cream Polaroid frame
      ctx.fillStyle = '#fbf7ef';
      roundRectPath(ctx, -hw, -hh, fp.cardW, fp.cardH, 8);
      ctx.fill();

      ctx.shadowBlur = 0;
      ctx.shadowOffsetY = 0;

      // Subtle inner gold hairline
      ctx.strokeStyle = 'rgba(212, 168, 79, 0.35)';
      ctx.lineWidth = 1;
      roundRectPath(ctx, -hw, -hh, fp.cardW, fp.cardH, 8);
      ctx.stroke();

      // Photo area (object-cover crop)
      const imgX = -hw + pad;
      const imgY = -hh + pad;
      const imgW = fp.cardW - pad * 2;
      const imgH = fp.cardH - pad - bottomCaptionH;

      ctx.save();
      roundRectPath(ctx, imgX, imgY, imgW, imgH, 4);
      ctx.clip();

      const img = fp.photo.imgElement;
      if (img && img.naturalWidth > 0 && img.naturalHeight > 0) {
        const imgAspect = img.naturalWidth / img.naturalHeight;
        const boxAspect = imgW / imgH;
        let sx = 0;
        let sy = 0;
        let sw = img.naturalWidth;
        let sh = img.naturalHeight;

        if (imgAspect > boxAspect) {
          sw = img.naturalHeight * boxAspect;
          sx = (img.naturalWidth - sw) / 2;
        } else {
          sh = img.naturalWidth / boxAspect;
          sy = (img.naturalHeight - sh) / 2;
        }
        ctx.drawImage(img, sx, sy, sw, sh, imgX, imgY, imgW, imgH);
      } else {
        ctx.fillStyle = '#1e3a5f';
        ctx.fillRect(imgX, imgY, imgW, imgH);
      }
      ctx.restore();

      // Subtle festive corner pin
      ctx.fillStyle = '#d94848';
      ctx.beginPath();
      ctx.arc(0, -hh + 6, 3.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fde68a';
      ctx.beginPath();
      ctx.arc(-1, -hh + 5, 1.2, 0, Math.PI * 2);
      ctx.fill();

      // Handwritten Polaroid caption
      ctx.fillStyle = '#334155';
      ctx.font = `400 ${fp.cardW < 150 ? 12 : 14}px 'Pacifico', cursive`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(fp.photo.caption, 0, hh - bottomCaptionH / 2 + 1, imgW);

      ctx.restore();
    };

    const drawFloatingWish = (fw: FloatingWish, clock: number) => {
      const swayX = Math.sin(clock * 0.65 + fw.swayPhase) * fw.swayAmp;
      const cx = fw.x + swayX;
      const left = cx - fw.width / 2;
      const top = fw.y;
      const style = ACCENT_STYLES[fw.wish.accent];

      ctx.save();
      ctx.globalAlpha = fw.opacity;

      // Soft ambient lantern glow behind card
      const aura = ctx.createRadialGradient(
        cx,
        top + fw.height / 2,
        12,
        cx,
        top + fw.height / 2,
        fw.width * 0.72
      );
      aura.addColorStop(0, style.glow);
      aura.addColorStop(1, 'rgba(7, 19, 36, 0)');
      ctx.fillStyle = aura;
      ctx.fillRect(
        left - 40,
        top - 30,
        fw.width + 80,
        fw.height + 60
      );

      // Deep winter glass lantern card
      ctx.shadowColor = 'rgba(3, 10, 22, 0.5)';
      ctx.shadowBlur = 18;
      ctx.shadowOffsetY = 6;
      ctx.fillStyle = 'rgba(9, 25, 48, 0.78)';
      roundRectPath(ctx, left, top, fw.width, fw.height, 16);
      ctx.fill();

      ctx.shadowBlur = 0;
      ctx.shadowOffsetY = 0;

      // Delicate glowing border
      ctx.strokeStyle = style.border;
      ctx.lineWidth = 1.25;
      roundRectPath(ctx, left, top, fw.width, fw.height, 16);
      ctx.stroke();

      // Subtle top golden star/dash ornament
      ctx.fillStyle = style.ornament;
      ctx.beginPath();
      ctx.arc(cx, top + 11, 2.2, 0, Math.PI * 2);
      ctx.fill();

      // Wish text
      ctx.fillStyle = '#fffdf7';
      ctx.font =
        fw.wish.style === 'script'
          ? `400 ${fw.fontSize + 1}px 'Pacifico', cursive`
          : `600 ${fw.fontSize}px 'Playfair Display', Georgia, serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';

      const totalTextH = fw.lines.length * fw.lineHeight;
      const startTextY = top + (fw.height - totalTextH) / 2 + 4;

      for (let i = 0; i < fw.lines.length; i++) {
        ctx.fillText(fw.lines[i], cx, startTextY + i * fw.lineHeight);
      }

      ctx.restore();
    };

    const drawSparkles = () => {
      for (const sp of simRef.current.sparkles) {
        const t = sp.life / sp.maxLife;
        const alpha = Math.max(0, 1 - t);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = sp.color;
        ctx.shadowColor = sp.color;
        ctx.shadowBlur = 8;
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, sp.radius * (1 - t * 0.4), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    };

    const tick = (now: number) => {
      const rawDt = Math.min(0.05, Math.max(0, (now - lastTimestamp) / 1000));
      lastTimestamp = now;

      const { phase: curPhase, elapsed: curElapsed, isPaused: curPaused, photos: curPhotos } =
        stateRef.current;
      const sim = simRef.current;

      // Freeze motion cleanly when paused during the show
      const activeDt = curPhase === 'playing' && curPaused ? 0 : rawDt;
      sim.animClock += activeDt;

      // Deceleration factor between 55s and 60s
      let driftSpeedMultiplier = 1;
      let finaleFadeMultiplier = 1;
      if (curPhase === 'playing' && curElapsed >= 55) {
        const finaleProgress = Math.min(1, (curElapsed - 55) / 5);
        driftSpeedMultiplier = Math.max(0.14, 1 - finaleProgress * 0.86);
        finaleFadeMultiplier = Math.max(0, 1 - finaleProgress * 1.15);
      }

      // Update snow
      for (const s of sim.snow) {
        s.y += s.speedY * activeDt * (curPhase === 'playing' && curElapsed >= 55 ? 0.65 : 1);
        s.x +=
          (s.speedX + Math.sin(sim.animClock * s.swaySpeed + s.swayPhase) * 10) *
          activeDt;
        if (s.y > sim.height + 10) {
          s.y = -10;
          s.x = Math.random() * sim.width;
        }
        if (s.x > sim.width + 12) s.x = -12;
        if (s.x < -12) s.x = sim.width + 12;
      }

      // Spawning & updating floating wishes and photos during 0s - 55s
      if (curPhase === 'playing' && !curPaused) {
        if (curElapsed < 54.2) {
          const wishInterval = sim.width < 640 ? 4.3 : 3.5;
          if (
            sim.wishes.length === 0 ||
            curElapsed - sim.lastWishSpawnTime >= wishInterval
          ) {
            spawnWish(curElapsed);
          }

          if (curPhotos.length > 0) {
            const photoInterval = sim.width < 640 ? 5.6 : 4.2;
            const initialPhotoDelay = 0.7;
            if (
              curElapsed >= initialPhotoDelay &&
              (sim.floatingPhotos.length === 0 ||
                sim.priorityPhotoQueue.length > 0 ||
                curElapsed - sim.lastPhotoSpawnTime >= photoInterval)
            ) {
              if (curElapsed - sim.lastPhotoSpawnTime >= 1.8 || sim.floatingPhotos.length === 0) {
                spawnPhoto(curElapsed);
              }
            }
          }
        }

        // Trigger finale burst at 55s
        if (curElapsed >= 55 && !sim.burstTriggered) {
          sim.burstTriggered = true;
          triggerFinaleBurst();
        }

        // Subtle ongoing ambient sparkles during finale (55s - 60s)
        if (curElapsed >= 55 && Math.random() < 0.25) {
          sim.sparkles.push({
            x: sim.width * (0.2 + Math.random() * 0.6),
            y: sim.height * (0.25 + Math.random() * 0.5),
            vx: (Math.random() - 0.5) * 24,
            vy: -14 - Math.random() * 24,
            radius: 1.2 + Math.random() * 2.1,
            color: SPARKLE_COLORS[Math.floor(Math.random() * SPARKLE_COLORS.length)],
            life: 0,
            maxLife: 1.4 + Math.random() * 1.4,
          });
        }
      }

      // Update floating photos
      const topCutoff = 54;
      for (let i = sim.floatingPhotos.length - 1; i >= 0; i--) {
        const fp = sim.floatingPhotos[i];
        fp.y -= fp.speedY * driftSpeedMultiplier * activeDt;

        // Smooth fade in from bottom & fade out near top fairy lights
        const bottomFade = Math.min(1, (sim.height - 60 - fp.y) / 90);
        const topFade = Math.min(1, (fp.y - topCutoff) / 110);
        fp.opacity =
          Math.max(0, Math.min(1, bottomFade, topFade)) * finaleFadeMultiplier;

        if (fp.y + fp.cardH < topCutoff - 20 || (finaleFadeMultiplier <= 0.01 && fp.opacity <= 0.01)) {
          sim.floatingPhotos.splice(i, 1);
        }
      }

      // Update floating wishes
      for (let i = sim.wishes.length - 1; i >= 0; i--) {
        const fw = sim.wishes[i];
        fw.y -= fw.speedY * driftSpeedMultiplier * activeDt;

        const bottomFade = Math.min(1, (sim.height - 65 - fw.y) / 85);
        const topFade = Math.min(1, (fw.y - topCutoff) / 110);
        fw.opacity =
          Math.max(0, Math.min(1, bottomFade, topFade)) * finaleFadeMultiplier;

        if (fw.y + fw.height < topCutoff - 20 || (finaleFadeMultiplier <= 0.01 && fw.opacity <= 0.01)) {
          sim.wishes.splice(i, 1);
        }
      }

      // Update finale sparkles
      for (let i = sim.sparkles.length - 1; i >= 0; i--) {
        const sp = sim.sparkles[i];
        sp.life += activeDt;
        sp.x += sp.vx * activeDt;
        sp.y += sp.vy * activeDt;
        sp.vx *= Math.pow(0.45, activeDt);
        sp.vy = sp.vy * Math.pow(0.45, activeDt) + 12 * activeDt;
        if (sp.life >= sp.maxLife) {
          sim.sparkles.splice(i, 1);
        }
      }

      // Render frame
      drawBackground(sim.width, sim.height, sim.animClock);
      drawSnowLayer(0);
      drawSnowLayer(1);

      if (curPhase === 'playing') {
        for (const fp of sim.floatingPhotos) {
          drawFloatingPhoto(fp, sim.animClock);
        }
        for (const fw of sim.wishes) {
          drawFloatingWish(fw, sim.animClock);
        }
        drawSparkles();
      }

      drawSnowLayer(2);
      drawFairyLights(sim.width, sim.animClock);

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 w-full h-full pointer-events-none select-none"
      aria-hidden="true"
    />
  );
};
