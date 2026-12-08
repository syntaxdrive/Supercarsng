const CREST_PATHS = {
  topCrown: 'M36.2 3.8L40 0.8L43.8 3.8L40 2.7L36.2 3.8Z',
  leftWingTop: 'M2 10.5H26.4L27.5 14.7H8.4L2 10.5Z',
  leftWingBottom: 'M10.4 17.4H27.6L28.5 21.2H15.8L10.4 17.4Z',
  rightWingTop: 'M78 10.5H53.6L52.5 14.7H71.6L78 10.5Z',
  rightWingBottom: 'M69.6 17.4H52.4L51.5 21.2H64.2L69.6 17.4Z',
  shield:
    'M30.4 6.5C36 4.6 44 4.6 49.6 6.5L52 12.2L49.6 25.8C48.4 31 44.2 35.2 40 38.6C35.8 35.2 31.6 31 30.4 25.8L28 12.2L30.4 6.5ZM32.4 8.7C36.8 7.2 43.2 7.2 47.6 8.7L49.4 13L47.3 25C46.3 29.2 43 32.5 40 35.2C37 32.5 33.7 29.2 32.7 25L30.6 13L32.4 8.7Z',
  sMonogram:
    'M46.4 11H37.8C34.8 11 33.4 12.4 33.4 14.5C33.4 16.5 34.8 17.6 37.8 18.2L41.6 18.9C43.1 19.2 43.6 19.7 43.6 20.6C43.6 21.5 42.7 22.1 41 22.1H35.4L34 24.8H41.6C44.8 24.8 46.6 23.2 46.6 20.8C46.6 18.5 45.1 17.2 42 16.6L38.3 15.9C36.9 15.6 36.4 15.1 36.4 14.4C36.4 13.7 37.1 13.3 38.4 13.3H44.9L46.4 11Z',
  keelChevron: 'M35.2 26.8L40 30.2L44.8 26.8L43.2 30.7L40 33.2L36.8 30.7L35.2 26.8Z',
};

function drawCrest(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  inkColor: string,
  emberColor: string
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  ctx.fillStyle = inkColor;
  ctx.fill(new Path2D(CREST_PATHS.leftWingTop));
  ctx.fill(new Path2D(CREST_PATHS.leftWingBottom));
  ctx.fill(new Path2D(CREST_PATHS.rightWingTop));
  ctx.fill(new Path2D(CREST_PATHS.rightWingBottom));
  ctx.fill(new Path2D(CREST_PATHS.shield), 'evenodd');
  ctx.fill(new Path2D(CREST_PATHS.sMonogram));

  ctx.fillStyle = emberColor;
  ctx.fill(new Path2D(CREST_PATHS.topCrown));
  ctx.fill(new Path2D(CREST_PATHS.keelChevron));

  ctx.restore();
}

function drawSpacedWordmark(
  ctx: CanvasRenderingContext2D,
  centerX: number,
  baselineY: number,
  fontSize: number,
  letterSpacing: number,
  inkColor: string,
  emberColor: string
) {
  ctx.save();
  ctx.font = `700 ${fontSize}px "Archivo", -apple-system, BlinkMacSystemFont, sans-serif`;
  ctx.textBaseline = 'alphabetic';

  const chars = [
    { ch: 'S', color: inkColor },
    { ch: 'U', color: inkColor },
    { ch: 'P', color: inkColor },
    { ch: 'E', color: inkColor },
    { ch: 'R', color: inkColor },
    { ch: 'C', color: inkColor },
    { ch: 'A', color: inkColor },
    { ch: 'R', color: inkColor },
    { ch: 'S', color: inkColor },
    { ch: '.', color: emberColor },
    { ch: 'N', color: inkColor },
    { ch: 'G', color: inkColor },
  ];

  const widths = chars.map((item) => ctx.measureText(item.ch).width);
  const totalWidth =
    widths.reduce((sum, w) => sum + w, 0) + letterSpacing * (chars.length - 1);

  let cursorX = centerX - totalWidth / 2;
  chars.forEach((item, idx) => {
    ctx.fillStyle = item.color;
    ctx.fillText(item.ch, cursorX, baselineY);
    cursorX += widths[idx] + letterSpacing;
  });

  ctx.restore();
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = src;
  });
}

export async function renderBrandAssetPng(options: {
  kind: 'app-icon' | 'lockup' | 'facebook-cover';
  theme: 'dark' | 'light' | 'transparent';
  coverBackdrop?: 'obsidian' | 'showroom';
}): Promise<string> {
  if (typeof document !== 'undefined' && document.fonts) {
    await document.fonts.ready;
  }

  const isLight = options.theme === 'light';
  const ink = isLight ? '#0D0E10' : '#FFFFFF';
  const bg = isLight ? '#FFFFFF' : '#0A0A0B';
  const ember = isLight ? '#F4511E' : '#FF5722';

  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable');

  if (options.kind === 'app-icon') {
    const size = 1024;
    canvas.width = size;
    canvas.height = size;

    if (options.theme !== 'transparent') {
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, size, size);

      // Subtle luxury radial glow behind crest
      const radial = ctx.createRadialGradient(512, 460, 40, 512, 460, 520);
      radial.addColorStop(0, isLight ? 'rgba(244,81,30,0.06)' : 'rgba(255,87,34,0.12)');
      radial.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = radial;
      ctx.fillRect(0, 0, size, size);
    }

    // Center Winged GT Crest (80x42 scaled 8.8x => 704x370)
    const crestScale = 8.8;
    const crestW = 80 * crestScale;
    const crestX = (size - crestW) / 2;
    const crestY = 230;
    drawCrest(ctx, crestX, crestY, crestScale, ink, ember);

    // Crisp wordmark underneath inside safe circle crop
    drawSpacedWordmark(ctx, size / 2, 745, 72, 10, ink, ember);

    return canvas.toDataURL('image/png');
  }

  if (options.kind === 'lockup') {
    const width = 2000;
    const height = 520;
    canvas.width = width;
    canvas.height = height;

    if (options.theme !== 'transparent') {
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, width, height);
    }

    const crestScale = 5.4;
    const crestW = 80 * crestScale;
    const crestH = 42 * crestScale;
    const crestX = 140;
    const crestY = (height - crestH) / 2;

    drawCrest(ctx, crestX, crestY, crestScale, ink, ember);

    // Left-aligned wordmark next to crest
    ctx.save();
    ctx.font = '700 112px "Archivo", -apple-system, BlinkMacSystemFont, sans-serif';
    ctx.textBaseline = 'middle';
    const textStartX = crestX + crestW + 84;
    const spacing = 14;
    const chars = [
      { ch: 'S', color: ink },
      { ch: 'U', color: ink },
      { ch: 'P', color: ink },
      { ch: 'E', color: ink },
      { ch: 'R', color: ink },
      { ch: 'C', color: ink },
      { ch: 'A', color: ink },
      { ch: 'R', color: ink },
      { ch: 'S', color: ink },
      { ch: '.', color: ember },
      { ch: 'N', color: ink },
      { ch: 'G', color: ink },
    ];
    let x = textStartX;
    for (const item of chars) {
      ctx.fillStyle = item.color;
      ctx.fillText(item.ch, x, height / 2 + 6);
      x += ctx.measureText(item.ch).width + spacing;
    }
    ctx.restore();

    return canvas.toDataURL('image/png');
  }

  // Facebook Cover Banner: 1640 x 624 (recommended 2x retina Facebook cover)
  const width = 1640;
  const height = 624;
  canvas.width = width;
  canvas.height = height;

  ctx.fillStyle = '#0A0A0B';
  ctx.fillRect(0, 0, width, height);

  if (options.coverBackdrop === 'showroom') {
    try {
      const bgImg = await loadImage('/og-cover.jpg');
      const imgAspect = bgImg.width / bgImg.height;
      const canvasAspect = width / height;
      let drawW = width;
      let drawH = height;
      let offsetX = 0;
      let offsetY = 0;
      if (imgAspect > canvasAspect) {
        drawH = height;
        drawW = height * imgAspect;
        offsetX = (width - drawW) / 2;
      } else {
        drawW = width;
        drawH = width / imgAspect;
        offsetY = (height - drawH) / 2;
      }
      ctx.save();
      ctx.globalAlpha = 0.34;
      ctx.drawImage(bgImg, offsetX, offsetY, drawW, drawH);
      ctx.restore();

      // Deep radial + vertical luxury scrim so center logo reads at >12:1 contrast
      const scrim = ctx.createRadialGradient(width / 2, height / 2, 120, width / 2, height / 2, 860);
      scrim.addColorStop(0, 'rgba(10, 10, 11, 0.88)');
      scrim.addColorStop(0.55, 'rgba(10, 10, 11, 0.72)');
      scrim.addColorStop(1, 'rgba(10, 10, 11, 0.94)');
      ctx.fillStyle = scrim;
      ctx.fillRect(0, 0, width, height);
    } catch {
      // Fallback cleanly to architectural obsidian backdrop
    }
  } else {
    // Subtle obsidian studio ambient glow
    const glow = ctx.createRadialGradient(width / 2, height * 0.44, 40, width / 2, height * 0.44, 720);
    glow.addColorStop(0, 'rgba(255, 87, 34, 0.14)');
    glow.addColorStop(0.45, 'rgba(255, 255, 255, 0.03)');
    glow.addColorStop(1, 'rgba(10, 10, 11, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, width, height);
  }

  // Subtle precision architectural border inset inside Facebook safe zone
  ctx.save();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.11)';
  ctx.lineWidth = 2;
  ctx.strokeRect(48, 40, width - 96, height - 80);

  // Subtle ember horizon accent ticks left & right
  ctx.fillStyle = '#FF5722';
  ctx.fillRect(48, height / 2 - 28, 4, 56);
  ctx.fillRect(width - 52, height / 2 - 28, 4, 56);
  ctx.restore();

  // Centered Winged GT Crest
  const crestScale = 4.6;
  const crestW = 80 * crestScale;
  const crestX = (width - crestW) / 2;
  const crestY = 128;
  drawCrest(ctx, crestX, crestY, crestScale, '#FFFFFF', '#FF5722');

  // Centered Wordmark
  drawSpacedWordmark(ctx, width / 2, 412, 68, 12, '#FFFFFF', '#FF5722');

  // Subtle hairline divider
  ctx.fillStyle = 'rgba(255, 87, 34, 0.75)';
  ctx.fillRect(width / 2 - 44, 444, 88, 3);

  // Tagline & Location
  ctx.save();
  ctx.fillStyle = '#A8ADB5';
  ctx.font = '500 20px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('THE ART OF EXCEPTIONAL AUTOMOBILES  ·  NATIONWIDE NIGERIA', width / 2, 486);
  ctx.restore();

  return canvas.toDataURL('image/png');
}

export type CarouselLayoutStyle = 'full-bleed' | 'hero-inset' | 'split-duo';

export interface CarouselSlideRenderInput {
  slideNumber: number;
  totalSlides: number;
  layoutStyle?: CarouselLayoutStyle;
  badge: string;
  headline: string;
  subline: string;
  statLabel: string;
  statValue: string;
  bodyBullet: string;
  backgroundImageUrl?: string;
  detailImageUrl?: string;
  detailCaption?: string;
  theme?: 'dark' | 'light';
}

function drawCoverImageInRect(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number
) {
  const imgAspect = img.width / img.height;
  const rectAspect = w / h;
  let drawW = w;
  let drawH = h;
  let offsetX = x;
  let offsetY = y;
  if (imgAspect > rectAspect) {
    drawH = h;
    drawW = h * imgAspect;
    offsetX = x + (w - drawW) / 2;
  } else {
    drawW = w;
    drawH = w / imgAspect;
    offsetY = y + (h - drawH) / 2;
  }
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  ctx.drawImage(img, offsetX, offsetY, drawW, drawH);
  ctx.restore();
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const lines: string[] = [];
  let current = words[0];

  for (let i = 1; i < words.length; i += 1) {
    const candidate = `${current} ${words[i]}`;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      lines.push(current);
      current = words[i];
      if (lines.length === maxLines - 1) {
        const rest = words.slice(i).join(' ');
        let clipped = rest;
        while (clipped.length > 3 && ctx.measureText(`${clipped}…`).width > maxWidth) {
          clipped = clipped.slice(0, -1).trimEnd();
        }
        lines.push(rest === clipped ? clipped : `${clipped}…`);
        return lines;
      }
    }
  }
  lines.push(current);
  return lines.slice(0, maxLines);
}

export async function renderCarouselSlidePng(input: CarouselSlideRenderInput): Promise<string> {
  if (typeof document !== 'undefined' && document.fonts) {
    await document.fonts.ready;
  }

  const width = 1080;
  const height = 1350;
  const isLight = input.theme === 'light';
  const ink = isLight ? '#0D0E10' : '#FFFFFF';
  const muted = isLight ? '#4B5563' : '#B4BAC4';
  const bg = isLight ? '#F8F7F4' : '#0A0A0B';
  const ember = '#FF5722';

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable');

  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  let primaryImg: HTMLImageElement | null = null;
  let detailImg: HTMLImageElement | null = null;

  if (input.backgroundImageUrl) {
    try {
      primaryImg = await loadImage(input.backgroundImageUrl);
    } catch {
      primaryImg = null;
    }
  }
  if (input.detailImageUrl) {
    try {
      detailImg = await loadImage(input.detailImageUrl);
    } catch {
      detailImg = null;
    }
  }

  const layout: CarouselLayoutStyle =
    input.layoutStyle || (detailImg && primaryImg ? 'hero-inset' : 'full-bleed');

  if (layout === 'split-duo' && (primaryImg || detailImg)) {
    // Rich studio radial atmosphere underneath split panels
    const glow = ctx.createRadialGradient(width * 0.5, 420, 40, width * 0.5, 420, 720);
    glow.addColorStop(0, 'rgba(255, 87, 34, 0.14)');
    glow.addColorStop(1, 'rgba(10, 10, 11, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, width, height);

    const panelTop = 242;
    const panelH = 440;
    const gap = 24;
    const leftX = 84;
    const colW = (width - 168 - gap) / 2; // 444px each
    const rightX = leftX + colW + gap;

    if (primaryImg) {
      drawCoverImageInRect(ctx, primaryImg, leftX, panelTop, colW, panelH);
    } else {
      ctx.fillStyle = isLight ? '#E8E5DF' : '#16181D';
      ctx.fillRect(leftX, panelTop, colW, panelH);
    }
    ctx.strokeStyle = isLight ? 'rgba(13,14,16,0.16)' : 'rgba(255,255,255,0.18)';
    ctx.lineWidth = 2;
    ctx.strokeRect(leftX, panelTop, colW, panelH);

    const rightImg = detailImg || primaryImg;
    if (rightImg) {
      drawCoverImageInRect(ctx, rightImg, rightX, panelTop, colW, panelH);
    } else {
      ctx.fillStyle = isLight ? '#E8E5DF' : '#16181D';
      ctx.fillRect(rightX, panelTop, colW, panelH);
    }
    ctx.strokeStyle = ember;
    ctx.lineWidth = 2;
    ctx.strokeRect(rightX, panelTop, colW, panelH);

    // Detail label strip at bottom of right panel
    if (input.detailCaption) {
      ctx.fillStyle = 'rgba(10, 10, 11, 0.84)';
      ctx.fillRect(rightX, panelTop + panelH - 44, colW, 44);
      ctx.fillStyle = ember;
      ctx.fillRect(rightX, panelTop + panelH - 44, 5, 44);
      ctx.font = '600 18px "JetBrains Mono", monospace';
      ctx.fillStyle = '#FFFFFF';
      ctx.textBaseline = 'middle';
      ctx.fillText(input.detailCaption.toUpperCase(), rightX + 18, panelTop + panelH - 22);
    }
  } else if (primaryImg) {
    drawCoverImageInRect(ctx, primaryImg, 0, 0, width, height);

    const topScrim = ctx.createLinearGradient(0, 0, 0, 420);
    topScrim.addColorStop(0, isLight ? 'rgba(248,247,244,0.90)' : 'rgba(10,10,11,0.90)');
    topScrim.addColorStop(1, 'rgba(10,10,11,0)');
    ctx.fillStyle = topScrim;
    ctx.fillRect(0, 0, width, 420);

    const bottomScrim = ctx.createLinearGradient(0, 420, 0, height);
    bottomScrim.addColorStop(0, 'rgba(10,10,11,0)');
    bottomScrim.addColorStop(0.38, isLight ? 'rgba(248,247,244,0.92)' : 'rgba(10,10,11,0.90)');
    bottomScrim.addColorStop(1, isLight ? 'rgba(248,247,244,0.99)' : 'rgba(10,10,11,0.99)');
    ctx.fillStyle = bottomScrim;
    ctx.fillRect(0, 420, width, height - 420);

    // Framed Detail Inset Card in upper-right when hero-inset or detailImg is provided
    if (detailImg && layout === 'hero-inset') {
      const boxW = 360;
      const boxH = 380;
      const boxX = width - 84 - boxW;
      const boxY = 176;

      ctx.save();
      ctx.shadowColor = 'rgba(0,0,0,0.55)';
      ctx.shadowBlur = 28;
      ctx.shadowOffsetY = 12;
      ctx.fillStyle = '#0A0A0B';
      ctx.fillRect(boxX, boxY, boxW, boxH);
      ctx.restore();

      drawCoverImageInRect(ctx, detailImg, boxX, boxY, boxW, boxH);
      ctx.strokeStyle = 'rgba(255,255,255,0.28)';
      ctx.lineWidth = 2;
      ctx.strokeRect(boxX, boxY, boxW, boxH);

      // Ember accent corner bar
      ctx.fillStyle = ember;
      ctx.fillRect(boxX, boxY, 44, 4);

      if (input.detailCaption) {
        ctx.fillStyle = 'rgba(10, 10, 11, 0.86)';
        ctx.fillRect(boxX, boxY + boxH - 42, boxW, 42);
        ctx.fillStyle = ember;
        ctx.fillRect(boxX, boxY + boxH - 42, 4, 42);
        ctx.font = '600 17px "JetBrains Mono", monospace';
        ctx.fillStyle = '#FFFFFF';
        ctx.textBaseline = 'middle';
        ctx.fillText(input.detailCaption.toUpperCase(), boxX + 16, boxY + boxH - 21);
      }
    }
  } else {
    const glow = ctx.createRadialGradient(width * 0.5, height * 0.34, 40, width * 0.5, height * 0.34, 620);
    glow.addColorStop(0, 'rgba(255, 87, 34, 0.16)');
    glow.addColorStop(0.5, 'rgba(255, 255, 255, 0.03)');
    glow.addColorStop(1, 'rgba(10, 10, 11, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, width, height);
  }

  // Precision inset architectural hairline
  ctx.save();
  ctx.strokeStyle = isLight ? 'rgba(13,14,16,0.12)' : 'rgba(255,255,255,0.12)';
  ctx.lineWidth = 2;
  ctx.strokeRect(44, 44, width - 88, height - 88);
  ctx.restore();

  // Top Header Row: Winged GT Crest + Wordmark + Slide Index
  drawCrest(ctx, 84, 84, 1.35, ink, ember);

  ctx.save();
  ctx.font = '700 26px "Archivo", -apple-system, BlinkMacSystemFont, sans-serif';
  ctx.textBaseline = 'middle';
  let wordX = 214;
  const miniLetters = [
    { ch: 'S', color: ink },
    { ch: 'U', color: ink },
    { ch: 'P', color: ink },
    { ch: 'E', color: ink },
    { ch: 'R', color: ink },
    { ch: 'C', color: ink },
    { ch: 'A', color: ink },
    { ch: 'R', color: ink },
    { ch: 'S', color: ink },
    { ch: '.', color: ember },
    { ch: 'N', color: ink },
    { ch: 'G', color: ink },
  ];
  for (const item of miniLetters) {
    ctx.fillStyle = item.color;
    ctx.fillText(item.ch, wordX, 112);
    wordX += ctx.measureText(item.ch).width + 3;
  }

  ctx.font = '500 22px "JetBrains Mono", monospace';
  ctx.fillStyle = muted;
  ctx.textAlign = 'right';
  const counterText = `${String(input.slideNumber).padStart(2, '0')} / ${String(input.totalSlides).padStart(2, '0')}`;
  ctx.fillText(counterText, width - 84, 112);
  ctx.restore();

  // Top-left Badge Label
  ctx.save();
  const badgeText = (input.badge || 'SUPERCARS.NG').toUpperCase();
  ctx.font = '600 21px "JetBrains Mono", monospace';
  const maxBadgeW = layout === 'hero-inset' && detailImg ? 480 : width - 168;
  const badgeWidth = Math.min(ctx.measureText(badgeText).width + 36, maxBadgeW);
  ctx.fillStyle = 'rgba(255, 87, 34, 0.14)';
  ctx.fillRect(84, 174, badgeWidth, 44);
  ctx.strokeStyle = 'rgba(255, 87, 34, 0.65)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(84, 174, badgeWidth, 44);
  ctx.fillStyle = ember;
  ctx.textBaseline = 'middle';
  ctx.fillText(badgeText, 102, 196);
  ctx.restore();

  // Lower Third Editorial Stack (Punchy, high-contrast, instant 2-second scan)
  ctx.save();
  const cleanSubline = (input.subline || '').trim();
  const cleanStatValue = (input.statValue || '').trim();
  const cleanBullet = (input.bodyBullet || '').trim();
  const sublineInk = isLight ? '#2D3138' : '#E5E7EB';

  ctx.font = '700 66px "Archivo", -apple-system, BlinkMacSystemFont, sans-serif';
  const headlineLines = wrapTextLines(ctx, input.headline, width - 168, 3);
  const headlineLineHeight = 74;

  ctx.font = '500 30px "Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, sans-serif';
  const sublineLines = cleanSubline ? wrapTextLines(ctx, cleanSubline, width - 168, 2) : [];
  const sublineLineHeight = 40;

  ctx.font = '500 24px "Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, sans-serif';
  const bulletLines = cleanBullet ? wrapTextLines(ctx, cleanBullet, width - 208, 2) : [];

  const footerY = 1236;
  const bulletHeight = bulletLines.length > 0 ? bulletLines.length * 32 + 20 : 0;
  const statBoxHeight = cleanStatValue ? 88 : 0;
  const sublineHeight = sublineLines.length > 0 ? sublineLines.length * sublineLineHeight + 16 : 0;
  const headlineHeight = headlineLines.length * headlineLineHeight + 14;

  const blockTop =
    footerY - 36 - bulletHeight - (statBoxHeight ? statBoxHeight + 20 : 0) - sublineHeight - headlineHeight;

  const minTop = layout === 'split-duo' ? 706 : 560;
  let cursorY = Math.max(blockTop, minTop);

  // Headline
  ctx.fillStyle = ink;
  ctx.font = '700 66px "Archivo", -apple-system, BlinkMacSystemFont, sans-serif';
  ctx.textBaseline = 'top';
  for (const line of headlineLines) {
    ctx.fillText(line, 84, cursorY);
    cursorY += headlineLineHeight;
  }

  // Subline (clear, high-contrast plain English)
  if (sublineLines.length > 0) {
    cursorY += 10;
    ctx.fillStyle = sublineInk;
    ctx.font = '500 30px "Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, sans-serif';
    for (const line of sublineLines) {
      ctx.fillText(line, 84, cursorY);
      cursorY += sublineLineHeight;
    }
  }

  // Optional Quick Fact Bar (skipped when empty, e.g. clean cover Slide 1)
  if (cleanStatValue) {
    cursorY += 18;
    ctx.fillStyle = isLight ? 'rgba(13,14,16,0.06)' : 'rgba(255,255,255,0.07)';
    ctx.fillRect(84, cursorY, width - 168, 84);
    ctx.fillStyle = ember;
    ctx.fillRect(84, cursorY, 5, 84);

    ctx.font = '600 18px "JetBrains Mono", monospace';
    ctx.fillStyle = muted;
    ctx.fillText((input.statLabel || 'QUICK FACT').toUpperCase(), 112, cursorY + 14);

    ctx.font = '700 30px "JetBrains Mono", monospace';
    ctx.fillStyle = ink;
    const [fittedStat] = wrapTextLines(ctx, cleanStatValue, width - 224, 1);
    if (fittedStat) {
      ctx.fillText(fittedStat, 112, cursorY + 42);
    }
    cursorY += 102;
  }

  // Optional Short Takeaway
  if (bulletLines.length > 0) {
    cursorY += 8;
    ctx.fillStyle = ember;
    ctx.fillRect(84, cursorY + 11, 16, 4);
    ctx.fillStyle = sublineInk;
    ctx.font = '500 24px "Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, sans-serif';
    bulletLines.forEach((line, idx) => {
      ctx.fillText(line, 114, cursorY + idx * 32);
    });
  }

  // Bottom Footer Hairline + Handle + Swipe Cue
  ctx.strokeStyle = isLight ? 'rgba(13,14,16,0.16)' : 'rgba(255,255,255,0.16)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(84, footerY - 18);
  ctx.lineTo(width - 84, footerY - 18);
  ctx.stroke();

  ctx.font = '500 20px "JetBrains Mono", monospace';
  ctx.fillStyle = muted;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillText('@SUPERCARSNG  ·  IG @SUPERCARZNG', 84, footerY + 14);

  ctx.fillStyle = ember;
  ctx.textAlign = 'right';
  const ctaCue = input.slideNumber < input.totalSlides ? 'SWIPE NEXT →' : 'SUPERCARS.NG ↗';
  ctx.fillText(ctaCue, width - 84, footerY + 14);
  ctx.restore();

  return canvas.toDataURL('image/png');
}

export function triggerFileDownload(filename: string, contentOrDataUrl: string, mimeType?: string) {
  let href = contentOrDataUrl;
  let shouldRevoke = false;

  if (!contentOrDataUrl.startsWith('data:') && !contentOrDataUrl.startsWith('blob:')) {
    const blob = new Blob([contentOrDataUrl], { type: mimeType || 'text/plain;charset=utf-8' });
    href = URL.createObjectURL(blob);
    shouldRevoke = true;
  }

  const link = document.createElement('a');
  link.href = href;
  link.download = filename;
  link.rel = 'noopener';
  document.body.appendChild(link);
  link.click();
  link.remove();

  if (shouldRevoke) {
    setTimeout(() => URL.revokeObjectURL(href), 15000);
  }
}
