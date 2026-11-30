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

interface LaneWish {
  id: number;
  laneIndex: number;
  wish: WishItem;
  x: number;
  y: number;
  width: number;
  height: number;
  speedX: number;
  opacity: number;
  fontSize: number;
}

interface LanePhoto {
  id: number;
  laneIndex: number;
  photo: UploadedPhoto;
  x: number;
  y: number;
  cardW: number;
  cardH: number;
  speedX: number;
  rotation: number;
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
  { border: string; glow: string; dot: string }
> = {
  gold: {
    border: 'rgba(244, 208, 111, 0.44)',
    glow: 'rgba(244, 208, 111, 0.14)',
    dot: '#f4d06f',
  },
  emerald: {
    border: 'rgba(74, 222, 128, 0.38)',
    glow: 'rgba(52, 211, 153, 0.12)',
    dot: '#6ee7b7',
  },
  crimson: {
    border: 'rgba(248, 113, 113, 0.4)',
    glow: 'rgba(248, 113, 113, 0.12)',
    dot: '#fca5a5',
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

function shuffleArray<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export const ChristmasCanvas: React.FC<ChristmasCanvasProps> = ({
  phase,
  elapsed,
  isPaused,
  photos,
  replayKey,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const stateRef = useRef({
    phase,
    elapsed,
    isPaused,
    photos,
  });
  stateRef.current = { phase, elapsed, isPaused, photos };

  const simRef = useRef<{
    width: number;
    height: number;
    dpr: number;
    animClock: number;
    snow: Snowflake[];
    stars: BgStar[];
    wishes: LaneWish[];
    floatingPhotos: LanePhoto[];
    sparkles: Sparkle[];
    nextEntityId: number;
    wishCursor: number;
    wishLaneCursor: number;
    photoLaneCursor: number;
    photoDeck: UploadedPhoto[];
    lastShownPhotoId: string | null;
    knownPhotoIds: Set<string>;
    lastWishSpawnClock: number;
    lastPhotoSpawnClock: number;
    burstTriggered: boolean;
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
    wishCursor: 0,
    wishLaneCursor: 0,
    photoLaneCursor: 0,
    photoDeck: [],
    lastShownPhotoId: null,
    knownPhotoIds: new Set<string>(),
    lastWishSpawnClock: -10,
    lastPhotoSpawnClock: -10,
    burstTriggered: false,
  });

  // Sync newly added photos cleanly into the shuffled queue without overwriting
  useEffect(() => {
    const sim = simRef.current;
    const activeIds = new Set(photos.map((p) => p.id));

    // Remove deleted photos from deck
    sim.photoDeck = sim.photoDeck.filter((p) => activeIds.has(p.id));

    // Queue newly uploaded photos so every single one gets displayed
    const newlyAdded: UploadedPhoto[] = [];
    for (const p of photos) {
      if (!sim.knownPhotoIds.has(p.id)) {
        sim.knownPhotoIds.add(p.id);
        newlyAdded.push(p);
      }
    }
    if (newlyAdded.length > 0) {
      sim.photoDeck = [...newlyAdded, ...sim.photoDeck];
    }

    for (const id of Array.from(sim.knownPhotoIds)) {
      if (!activeIds.has(id)) {
        sim.knownPhotoIds.delete(id);
      }
    }
  }, [photos]);

  // Reset timeline on replay or start
  useEffect(() => {
    const sim = simRef.current;
    sim.wishes = [];
    sim.floatingPhotos = [];
    sim.sparkles = [];
    sim.wishCursor = 0;
    sim.wishLaneCursor = 0;
    sim.photoLaneCursor = 0;
    sim.lastWishSpawnClock = -10;
    sim.lastPhotoSpawnClock = -10;
    sim.burstTriggered = false;
    sim.lastShownPhotoId = null;
    sim.photoDeck = shuffleArray(stateRef.current.photos);
    sim.knownPhotoIds = new Set(stateRef.current.photos.map((p) => p.id));
  }, [replayKey]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const getLaneLayout = (w: number, h: number, photoCount: number) => {
      const isMobile = w < 640;
      const isTablet = w >= 640 && w < 1024;

      const topSafe = isMobile ? 82 : 90;
      const bottomSafe = h - (isMobile ? 40 : 46);
      const availH = Math.max(240, bottomSafe - topSafe);

      const wishH = isMobile ? 38 : 44;

      if (photoCount === 0) {
        const totalWishLanes = isMobile ? 5 : 6;
        const laneH = availH / totalWishLanes;
        const wishYs = Array.from(
          { length: totalWishLanes },
          (_, i) => topSafe + (i + 0.5) * laneH
        );
        return {
          isMobile,
          wishH,
          wishYs,
          photoYs: [] as number[],
          cardW: 0,
          cardH: 0,
        };
      }

      // Large, clear Polaroid dimensions: 240-310px desktop, 175-215px mobile
      const desiredCardW = isMobile
        ? Math.min(212, Math.max(174, Math.round(w * 0.48)))
        : isTablet
        ? 236
        : photoCount >= 36
        ? 250
        : 278;
      const desiredCardH = Math.round(desiredCardW * (isMobile ? 0.9 : 0.86));

      // Check if 2 large photo lanes + 3 wish rows fit cleanly with zero overlap
      const minBandGap = isMobile ? 12 : 16;
      const twoPhotoNeed = desiredCardH * 2 + wishH * 3 + minBandGap * 4;

      if (availH >= twoPhotoNeed) {
        const extra = availH - (desiredCardH * 2 + wishH * 3);
        const gap = extra / 6;
        const yWish0 = topSafe + gap + wishH / 2;
        const yPhoto0 = topSafe + gap * 2 + wishH + desiredCardH / 2;
        const yWish1 = topSafe + gap * 3 + wishH + desiredCardH + wishH / 2;
        const yPhoto1 =
          topSafe + gap * 4 + wishH * 2 + desiredCardH + desiredCardH / 2;
        const yWish2 =
          topSafe + gap * 5 + wishH * 2 + desiredCardH * 2 + wishH / 2;

        return {
          isMobile,
          wishH,
          wishYs: [yWish0, yWish1, yWish2],
          photoYs: [yPhoto0, yPhoto1],
          cardW: desiredCardW,
          cardH: desiredCardH,
        };
      }

      // Compact height fallback: 1 huge photo lane + 3 wish rows (never overlaps)
      const clampedCardH = Math.min(
        desiredCardH,
        Math.max(138, availH - wishH * 3 - minBandGap * 4)
      );
      const clampedCardW = Math.round(clampedCardH / (isMobile ? 0.9 : 0.86));
      const extra = Math.max(20, availH - (clampedCardH + wishH * 3));
      const gap = extra / 5;

      const yWish0 = topSafe + gap + wishH / 2;
      const yWish1 = topSafe + gap * 2 + wishH + wishH / 2;
      const yPhoto0 = topSafe + gap * 3 + wishH * 2 + clampedCardH / 2;
      const yWish2 = topSafe + gap * 4 + wishH * 2 + clampedCardH + wishH / 2;

      return {
        isMobile,
        wishH,
        wishYs: [yWish0, yWish1, yWish2],
        photoYs: [yPhoto0],
        cardW: clampedCardW,
        cardH: clampedCardH,
      };
    };

    const getWishSpeed = (laneIdx: number, isMobile: boolean): number => {
      const desktop = [64, 58, 68, 60, 66, 56];
      const mobile = [52, 47, 55, 49, 53];
      const list = isMobile ? mobile : desktop;
      return list[laneIdx % list.length];
    };

    const getPhotoSpeed = (
      laneIdx: number,
      isMobile: boolean,
      photoCount: number,
      photoLaneCount: number
    ): number => {
      // Scale speed gently when 20-50+ photos are uploaded so ALL photos cycle cleanly within 55s
      const base = isMobile ? 54 : 68;
      if (photoCount <= 12) {
        return base + (laneIdx % 2) * 5;
      }
      // Target showing all photos across 53 seconds with comfortable spacing
      const cardEst = isMobile ? 195 : 265;
      const gapEst = isMobile ? 42 : 68;
      const pitch = cardEst + gapEst;
      const neededRate = photoCount / 52 / Math.max(1, photoLaneCount);
      const targetSpeed = Math.max(base, Math.min(isMobile ? 105 : 145, pitch * neededRate));
      return targetSpeed + (laneIdx % 2) * 4;
    };

    const drawNextPhotoFromDeck = (): UploadedPhoto | null => {
      const sim = simRef.current;
      const allPhotos = stateRef.current.photos;
      if (allPhotos.length === 0) return null;

      if (sim.photoDeck.length === 0) {
        const fresh = shuffleArray(allPhotos);
        if (fresh.length > 1 && fresh[0].id === sim.lastShownPhotoId) {
          const swapIdx = fresh.length - 1;
          [fresh[0], fresh[swapIdx]] = [fresh[swapIdx], fresh[0]];
        }
        sim.photoDeck = fresh;
      }

      const next = sim.photoDeck.shift() || null;
      if (next) sim.lastShownPhotoId = next.id;
      return next;
    };

    const trySpawnWish = (nowElapsed: number) => {
      const sim = simRef.current;
      const w = sim.width;
      const h = sim.height;
      const { isMobile, wishH, wishYs } = getLaneLayout(
        w,
        h,
        stateRef.current.photos.length
      );

      const wish = CORE_WISHES[sim.wishCursor % CORE_WISHES.length];
      const fontSize = isMobile ? 15 : w < 1024 ? 18 : 20;
      const padX = isMobile ? 18 : 24;

      ctx.save();
      ctx.font =
        wish.style === 'script'
          ? `400 ${fontSize + 1}px 'Pacifico', cursive`
          : `600 ${fontSize}px 'Playfair Display', Georgia, serif`;
      const textWidth = ctx.measureText(wish.text).width;
      ctx.restore();

      const cardW = Math.ceil(textWidth + padX * 2 + 16);
      const minGap = isMobile ? 64 : 115;

      let chosenLane: number | null = null;
      for (let attempt = 0; attempt < wishYs.length; attempt++) {
        const candidate =
          (sim.wishLaneCursor + attempt) % wishYs.length;

        let maxRightEdge = -Infinity;
        for (const fw of sim.wishes) {
          if (fw.laneIndex === candidate) {
            maxRightEdge = Math.max(maxRightEdge, fw.x + fw.width);
          }
        }

        if (maxRightEdge < w - minGap) {
          chosenLane = candidate;
          break;
        }
      }

      if (chosenLane === null) return false;

      sim.wishCursor += 1;
      sim.wishLaneCursor = (chosenLane + 1) % wishYs.length;

      sim.wishes.push({
        id: sim.nextEntityId++,
        laneIndex: chosenLane,
        wish,
        x: w + 16,
        y: wishYs[chosenLane],
        width: cardW,
        height: wishH,
        speedX: getWishSpeed(chosenLane, isMobile),
        opacity: 0,
        fontSize,
      });
      sim.lastWishSpawnClock = nowElapsed;
      return true;
    };

    const trySpawnPhoto = (nowElapsed: number) => {
      const sim = simRef.current;
      const photoCount = stateRef.current.photos.length;
      if (photoCount === 0) return false;

      const w = sim.width;
      const h = sim.height;
      const { isMobile, photoYs, cardW, cardH } = getLaneLayout(
        w,
        h,
        photoCount
      );
      if (photoYs.length === 0) return false;

      const minGap =
        photoCount >= 30
          ? isMobile
            ? 34
            : 54
          : isMobile
          ? 52
          : 92;

      let chosenLane: number | null = null;
      for (let attempt = 0; attempt < photoYs.length; attempt++) {
        const candidate = (sim.photoLaneCursor + attempt) % photoYs.length;
        let maxRightEdge = -Infinity;
        for (const fp of sim.floatingPhotos) {
          if (fp.laneIndex === candidate) {
            maxRightEdge = Math.max(maxRightEdge, fp.x + fp.cardW);
          }
        }
        if (maxRightEdge < w - minGap) {
          chosenLane = candidate;
          break;
        }
      }

      if (chosenLane === null) return false;

      const photo = drawNextPhotoFromDeck();
      if (!photo) return false;

      sim.photoLaneCursor = (chosenLane + 1) % photoYs.length;

      const tiltSign = sim.nextEntityId % 2 === 0 ? 1 : -1;
      sim.floatingPhotos.push({
        id: sim.nextEntityId++,
        laneIndex: chosenLane,
        photo,
        x: w + 24,
        y: photoYs[chosenLane],
        cardW,
        cardH,
        speedX: getPhotoSpeed(
          chosenLane,
          isMobile,
          photoCount,
          photoYs.length
        ),
        rotation: tiltSign * 0.032,
        opacity: 0,
      });
      sim.lastPhotoSpawnClock = nowElapsed;
      return true;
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

    const initParticles = (w: number, h: number) => {
      const sim = simRef.current;
      const snowCount = w < 640 ? 68 : 115;
      sim.snow = Array.from({ length: snowCount }, (_, idx) => {
        const layer = (idx % 3) as 0 | 1 | 2;
        const radius =
          layer === 0
            ? 1.1 + Math.random() * 1.2
            : layer === 1
            ? 1.8 + Math.random() * 1.6
            : 2.8 + Math.random() * 2.2;
        const speedY =
          layer === 0
            ? 16 + Math.random() * 12
            : layer === 1
            ? 26 + Math.random() * 16
            : 36 + Math.random() * 20;
        return {
          x: Math.random() * w,
          y: Math.random() * h,
          radius,
          speedY,
          speedX: (Math.random() - 0.5) * 8,
          opacity:
            layer === 0
              ? 0.35 + Math.random() * 0.25
              : layer === 1
              ? 0.5 + Math.random() * 0.3
              : 0.25 + Math.random() * 0.35,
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
        for (const s of simRef.current.snow) {
          if (s.x > w) s.x = Math.random() * w;
          if (s.y > h) s.y = Math.random() * h;
        }
        for (const st of simRef.current.stars) {
          if (st.x > w) st.x = Math.random() * w;
          if (st.y > h * 0.72) st.y = 48 + Math.random() * (h * 0.65);
        }
        // Re-align active lane Y positions cleanly on resize
        const layout = getLaneLayout(
          w,
          h,
          stateRef.current.photos.length
        );
        for (const fw of simRef.current.wishes) {
          fw.y = layout.wishYs[fw.laneIndex % layout.wishYs.length];
        }
        if (layout.photoYs.length > 0) {
          for (const fp of simRef.current.floatingPhotos) {
            fp.y = layout.photoYs[fp.laneIndex % layout.photoYs.length];
            fp.cardW = layout.cardW;
            fp.cardH = layout.cardH;
          }
        }
      }
    };

    handleResize();
    window.addEventListener('resize', handleResize);

    const drawBackground = (w: number, h: number, clock: number) => {
      const bgGrad = ctx.createLinearGradient(0, 0, 0, h);
      bgGrad.addColorStop(0, '#071324');
      bgGrad.addColorStop(0.52, '#0d2542');
      bgGrad.addColorStop(1, '#163a5f');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, w, h);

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

      for (const st of simRef.current.stars) {
        const alpha =
          0.25 + 0.55 * (0.5 + 0.5 * Math.sin(clock * st.speed + st.phase));
        ctx.fillStyle = `rgba(255, 250, 230, ${alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(st.x, st.y, st.radius, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.save();
      ctx.fillStyle = 'rgba(6, 17, 33, 0.58)';
      ctx.beginPath();
      ctx.moveTo(0, h);
      ctx.lineTo(0, h - 38);
      ctx.quadraticCurveTo(w * 0.22, h - 70, w * 0.48, h - 42);
      ctx.quadraticCurveTo(w * 0.76, h - 16, w, h - 50);
      ctx.lineTo(w, h);
      ctx.closePath();
      ctx.fill();

      const treeSpacing = w < 640 ? 52 : 68;
      const treeCount = Math.ceil(w / treeSpacing) + 1;
      ctx.fillStyle = 'rgba(8, 25, 44, 0.72)';
      for (let i = 0; i < treeCount; i++) {
        const tx = i * treeSpacing + (i % 2 === 0 ? 12 : -8);
        const th = 22 + ((i * 19) % 24);
        const tw = th * 0.55;
        const baseY = h - 18;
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

          const halo = ctx.createRadialGradient(
            bx,
            by + 4,
            1,
            bx,
            by + 4,
            18 + twinkle * 8
          );
          halo.addColorStop(0, color);
          halo.addColorStop(0.28, `${color}66`);
          halo.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.globalAlpha = twinkle * 0.72;
          ctx.fillStyle = halo;
          ctx.beginPath();
          ctx.arc(bx, by + 4, 24, 0, Math.PI * 2);
          ctx.fill();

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

    const drawLanePhoto = (fp: LanePhoto) => {
      const cx = fp.x + fp.cardW / 2;
      const cy = fp.y;

      ctx.save();
      ctx.globalAlpha = fp.opacity;
      ctx.translate(cx, cy);
      ctx.rotate(fp.rotation);

      const hw = fp.cardW / 2;
      const hh = fp.cardH / 2;
      const pad = Math.round(fp.cardW * 0.055);
      const bottomCaptionH = Math.round(fp.cardW * 0.16);

      // Soft depth shadow
      ctx.shadowColor = 'rgba(2, 8, 20, 0.58)';
      ctx.shadowBlur = 22;
      ctx.shadowOffsetY = 9;

      // Crisp warm Polaroid card
      ctx.fillStyle = '#fcf9f2';
      roundRectPath(ctx, -hw, -hh, fp.cardW, fp.cardH, 10);
      ctx.fill();

      ctx.shadowBlur = 0;
      ctx.shadowOffsetY = 0;

      // Delicate gold accent border
      ctx.strokeStyle = 'rgba(229, 185, 86, 0.55)';
      ctx.lineWidth = 1.5;
      roundRectPath(ctx, -hw, -hh, fp.cardW, fp.cardH, 10);
      ctx.stroke();

      // Photo frame (object-fit: cover crop)
      const imgX = -hw + pad;
      const imgY = -hh + pad;
      const imgW = fp.cardW - pad * 2;
      const imgH = fp.cardH - pad - bottomCaptionH;

      ctx.save();
      roundRectPath(ctx, imgX, imgY, imgW, imgH, 5);
      ctx.clip();

      const src = fp.photo.renderSource;
      const srcW =
        src instanceof HTMLImageElement ? src.naturalWidth : src.width;
      const srcH =
        src instanceof HTMLImageElement ? src.naturalHeight : src.height;

      if (src && srcW > 0 && srcH > 0) {
        const imgAspect = srcW / srcH;
        const boxAspect = imgW / imgH;
        let sx = 0;
        let sy = 0;
        let sw = srcW;
        let sh = srcH;

        if (imgAspect > boxAspect) {
          sw = srcH * boxAspect;
          sx = (srcW - sw) / 2;
        } else {
          sh = srcW / boxAspect;
          sy = (srcH - sh) / 2;
        }
        ctx.drawImage(src, sx, sy, sw, sh, imgX, imgY, imgW, imgH);
      } else {
        ctx.fillStyle = '#1e3a5f';
        ctx.fillRect(imgX, imgY, imgW, imgH);
      }
      ctx.restore();

      // Subtle inner border around photo cutout
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.08)';
      ctx.lineWidth = 1;
      roundRectPath(ctx, imgX, imgY, imgW, imgH, 5);
      ctx.stroke();

      // Subtle red/gold festive pin at top
      ctx.fillStyle = '#d94848';
      ctx.beginPath();
      ctx.arc(0, -hh + 7, 3.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fde68a';
      ctx.beginPath();
      ctx.arc(-1, -hh + 6, 1.2, 0, Math.PI * 2);
      ctx.fill();

      // Clean Polaroid caption
      ctx.fillStyle = '#1e293b';
      ctx.font = `400 ${fp.cardW < 200 ? 13 : 16}px 'Pacifico', cursive`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(fp.photo.caption, 0, hh - bottomCaptionH / 2 + 1, imgW);

      ctx.restore();
    };

    const drawLaneWish = (fw: LaneWish) => {
      const style = ACCENT_STYLES[fw.wish.accent];
      const top = fw.y - fw.height / 2;
      const left = fw.x;

      ctx.save();
      ctx.globalAlpha = fw.opacity;

      const aura = ctx.createRadialGradient(
        left + fw.width / 2,
        fw.y,
        10,
        left + fw.width / 2,
        fw.y,
        Math.min(fw.width * 0.55, 260)
      );
      aura.addColorStop(0, style.glow);
      aura.addColorStop(1, 'rgba(7, 19, 36, 0)');
      ctx.fillStyle = aura;
      ctx.fillRect(left - 24, top - 16, fw.width + 48, fw.height + 32);

      ctx.shadowColor = 'rgba(3, 10, 22, 0.45)';
      ctx.shadowBlur = 14;
      ctx.shadowOffsetY = 4;
      ctx.fillStyle = 'rgba(9, 25, 48, 0.8)';
      roundRectPath(ctx, left, top, fw.width, fw.height, 999);
      ctx.fill();

      ctx.shadowBlur = 0;
      ctx.shadowOffsetY = 0;

      ctx.strokeStyle = style.border;
      ctx.lineWidth = 1.15;
      roundRectPath(ctx, left, top, fw.width, fw.height, 999);
      ctx.stroke();

      ctx.fillStyle = style.dot;
      ctx.beginPath();
      ctx.arc(left + 15, fw.y, 2.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#fffdf7';
      ctx.font =
        fw.wish.style === 'script'
          ? `400 ${fw.fontSize + 1}px 'Pacifico', cursive`
          : `600 ${fw.fontSize}px 'Playfair Display', Georgia, serif`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(fw.wish.text, left + 26, fw.y + 0.5);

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

    let lastTimestamp = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const rawDt = Math.min(0.05, Math.max(0, (now - lastTimestamp) / 1000));
      lastTimestamp = now;

      const {
        phase: curPhase,
        elapsed: curElapsed,
        isPaused: curPaused,
        photos: curPhotos,
      } = stateRef.current;
      const sim = simRef.current;

      const activeDt = curPhase === 'playing' && curPaused ? 0 : rawDt;
      sim.animClock += activeDt;

      let driftSpeedMultiplier = 1;
      let finaleFadeMultiplier = 1;
      if (curPhase === 'playing' && curElapsed >= 55) {
        const finaleProgress = Math.min(1, (curElapsed - 55) / 5);
        driftSpeedMultiplier = Math.max(0.14, 1 - finaleProgress * 0.86);
        finaleFadeMultiplier = Math.max(0, 1 - finaleProgress * 1.15);
      }

      // Snowfall
      for (const s of sim.snow) {
        s.y +=
          s.speedY *
          activeDt *
          (curPhase === 'playing' && curElapsed >= 55 ? 0.65 : 1);
        s.x +=
          (s.speedX +
            Math.sin(sim.animClock * s.swaySpeed + s.swayPhase) * 10) *
          activeDt;
        if (s.y > sim.height + 10) {
          s.y = -10;
          s.x = Math.random() * sim.width;
        }
        if (s.x > sim.width + 12) s.x = -12;
        if (s.x < -12) s.x = sim.width + 12;
      }

      // Spawning wishes & large Polaroid photos in non-overlapping lanes (0s - 55s)
      if (curPhase === 'playing' && !curPaused) {
        if (curElapsed < 54.0) {
          const isMobile = sim.width < 640;
          const wishInterval = isMobile ? 2.0 : 1.6;
          if (
            sim.wishes.length === 0 ||
            curElapsed - sim.lastWishSpawnClock >= wishInterval
          ) {
            trySpawnWish(curElapsed);
          }

          if (curPhotos.length > 0) {
            // Dynamic photo spawn cadence so 20-50+ photos all rotate onto screen smoothly
            const targetInterval =
              curPhotos.length > 20
                ? Math.max(0.75, Math.min(1.6, 46 / curPhotos.length))
                : isMobile
                ? 2.8
                : 2.2;

            if (
              curElapsed >= 0.35 &&
              (sim.floatingPhotos.length === 0 ||
                curElapsed - sim.lastPhotoSpawnClock >= targetInterval)
            ) {
              trySpawnPhoto(curElapsed);
            }
          }
        }

        if (curElapsed >= 55 && !sim.burstTriggered) {
          sim.burstTriggered = true;
          triggerFinaleBurst();
        }

        if (curElapsed >= 55 && Math.random() < 0.25) {
          sim.sparkles.push({
            x: sim.width * (0.2 + Math.random() * 0.6),
            y: sim.height * (0.25 + Math.random() * 0.5),
            vx: (Math.random() - 0.5) * 24,
            vy: -14 - Math.random() * 24,
            radius: 1.2 + Math.random() * 2.1,
            color:
              SPARKLE_COLORS[Math.floor(Math.random() * SPARKLE_COLORS.length)],
            life: 0,
            maxLife: 1.4 + Math.random() * 1.4,
          });
        }
      }

      // Move wishes horizontally
      for (let i = sim.wishes.length - 1; i >= 0; i--) {
        const fw = sim.wishes[i];
        fw.x -= fw.speedX * driftSpeedMultiplier * activeDt;

        const enterFade = Math.min(1, (sim.width - fw.x + 20) / 90);
        const exitFade = Math.min(1, (fw.x + fw.width) / 90);
        fw.opacity =
          Math.max(0, Math.min(1, enterFade, exitFade)) * finaleFadeMultiplier;

        if (
          fw.x + fw.width < -30 ||
          (finaleFadeMultiplier <= 0.01 && fw.opacity <= 0.01)
        ) {
          sim.wishes.splice(i, 1);
        }
      }

      // Move large Polaroids horizontally in dedicated lanes
      for (let i = sim.floatingPhotos.length - 1; i >= 0; i--) {
        const fp = sim.floatingPhotos[i];
        fp.x -= fp.speedX * driftSpeedMultiplier * activeDt;

        const enterFade = Math.min(1, (sim.width - fp.x + 24) / 90);
        const exitFade = Math.min(1, (fp.x + fp.cardW) / 90);
        fp.opacity =
          Math.max(0, Math.min(1, enterFade, exitFade)) * finaleFadeMultiplier;

        if (
          fp.x + fp.cardW < -30 ||
          (finaleFadeMultiplier <= 0.01 && fp.opacity <= 0.01)
        ) {
          sim.floatingPhotos.splice(i, 1);
        }
      }

      // Sparkles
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

      // Render layers
      drawBackground(sim.width, sim.height, sim.animClock);
      drawSnowLayer(0);
      drawSnowLayer(1);

      if (curPhase === 'playing') {
        for (const fp of sim.floatingPhotos) {
          drawLanePhoto(fp);
        }
        for (const fw of sim.wishes) {
          drawLaneWish(fw);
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
      className="fixed inset-0 h-full w-full pointer-events-none select-none"
      aria-hidden="true"
    />
  );
};
