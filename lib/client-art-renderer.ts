export type ProceduralSceneId =
  | 'cyber-jiangnan'
  | 'orbital-observatory'
  | 'minimal-industrial'
  | 'ink-botanical'
  | 'data-sculpture';

export function parseProceduralScene(url: string): ProceduralSceneId | null {
  if (!url.startsWith('procedural:')) return null;
  const raw = url.slice('procedural:'.length);
  switch (raw) {
    case 'cyber-jiangnan':
    case 'orbital-observatory':
    case 'minimal-industrial':
    case 'ink-botanical':
    case 'data-sculpture':
      return raw;
    default:
      return 'data-sculpture';
  }
}

// Deterministic Mulberry32 PRNG so each seed renders identically on the client
function createRng(seed: number): () => number {
  let a = (seed >>> 0) || 1337;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function drawJiangnan(ctx: CanvasRenderingContext2D, w: number, h: number, seed: number) {
  const rng = createRng(seed);
  const horizon = h * 0.57;

  // Twilight rain sky
  const sky = ctx.createLinearGradient(0, 0, 0, horizon);
  sky.addColorStop(0, '#0B1626');
  sky.addColorStop(0.55, '#19304A');
  sky.addColorStop(1, '#2D4A64');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, horizon);

  // Atmospheric mist bloom behind bridge
  const mist = ctx.createRadialGradient(w * 0.5, horizon, 10, w * 0.5, horizon, w * 0.45);
  mist.addColorStop(0, 'rgba(130, 185, 215, 0.34)');
  mist.addColorStop(1, 'rgba(11, 22, 38, 0)');
  ctx.fillStyle = mist;
  ctx.fillRect(0, 0, w, horizon + h * 0.1);

  // Canal water base
  const water = ctx.createLinearGradient(0, horizon, 0, h);
  water.addColorStop(0, '#172B3F');
  water.addColorStop(0.5, '#0F1D2C');
  water.addColorStop(1, '#081018');
  ctx.fillStyle = water;
  ctx.fillRect(0, horizon, w, h - horizon);

  // Historic whitewashed walls + dark tiled roofs on left & right banks
  const drawBank = (side: 'left' | 'right') => {
    const dir = side === 'left' ? 1 : -1;
    const baseX = side === 'left' ? 0 : w;
    for (let i = 0; i < 4; i++) {
      const bw = w * (0.1 + i * 0.012);
      const bh = h * (0.28 - i * 0.035);
      const x = side === 'left' ? i * w * 0.085 : w - bw - i * w * 0.085;
      const y = horizon - bh + i * 6;

      // Whitewashed facade
      ctx.fillStyle = i % 2 === 0 ? '#C9D0D6' : '#AEB8C2';
      ctx.globalAlpha = 0.88 - i * 0.14;
      ctx.fillRect(x, y + bh * 0.25, bw, bh * 0.78);

      // Curved tiled roof silhouette
      ctx.fillStyle = '#0D131D';
      ctx.beginPath();
      ctx.moveTo(x - 6 * dir, y + bh * 0.28);
      ctx.quadraticCurveTo(x + bw * 0.5, y - bh * 0.05, x + bw + 6 * dir, y + bh * 0.28);
      ctx.closePath();
      ctx.fill();

      // Glowing amber lantern + water reflection
      const lx = x + bw * (side === 'left' ? 0.78 : 0.22);
      const ly = y + bh * 0.55;
      ctx.globalAlpha = 1;
      const glow = ctx.createRadialGradient(lx, ly, 1, lx, ly, w * 0.045);
      glow.addColorStop(0, 'rgba(255, 198, 92, 0.95)');
      glow.addColorStop(0.45, 'rgba(245, 130, 52, 0.35)');
      glow.addColorStop(1, 'rgba(245, 130, 52, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(lx, ly, w * 0.045, 0, Math.PI * 2);
      ctx.fill();

      // Shimmering water reflection streaks
      for (let r = 0; r < 14; r++) {
        const ry = horizon + 10 + r * ((h - horizon - 16) / 14);
        const rw = (w * 0.035) * (1 - r / 18) * (0.65 + rng() * 0.7);
        ctx.fillStyle = `rgba(251, 180, 82, ${0.38 - r * 0.022})`;
        ctx.fillRect(lx - rw / 2 + (rng() - 0.5) * 8, ry, rw, 2.2);
      }
    }
    ctx.globalAlpha = 1;
    // Stone embankment
    ctx.fillStyle = '#141D28';
    ctx.beginPath();
    ctx.moveTo(baseX, horizon + 4);
    ctx.lineTo(baseX + dir * w * 0.3, horizon + 4);
    ctx.lineTo(baseX + dir * w * 0.16, h);
    ctx.lineTo(baseX, h);
    ctx.closePath();
    ctx.fill();
  };

  drawBank('left');
  drawBank('right');

  // Minimalist luminous glass pedestrian bridge across the canal
  const bx1 = w * 0.24;
  const bx2 = w * 0.76;
  const by = horizon - h * 0.05;
  ctx.save();
  const glassGrad = ctx.createLinearGradient(bx1, by - 26, bx2, by + 6);
  glassGrad.addColorStop(0, 'rgba(186, 230, 253, 0.14)');
  glassGrad.addColorStop(0.5, 'rgba(224, 242, 254, 0.34)');
  glassGrad.addColorStop(1, 'rgba(186, 230, 253, 0.14)');
  ctx.fillStyle = glassGrad;
  ctx.beginPath();
  ctx.moveTo(bx1, by + 22);
  ctx.lineTo(w * 0.39, by - 18);
  ctx.lineTo(w * 0.61, by - 18);
  ctx.lineTo(bx2, by + 22);
  ctx.lineTo(bx2, by + 32);
  ctx.lineTo(w * 0.61, by - 4);
  ctx.lineTo(w * 0.39, by - 4);
  ctx.lineTo(bx1, by + 32);
  ctx.closePath();
  ctx.fill();

  // Warm linear handrail light
  ctx.strokeStyle = 'rgba(253, 214, 132, 0.88)';
  ctx.lineWidth = Math.max(1.5, h * 0.0045);
  ctx.beginPath();
  ctx.moveTo(bx1, by + 29);
  ctx.lineTo(w * 0.39, by - 5);
  ctx.lineTo(w * 0.61, by - 5);
  ctx.lineTo(bx2, by + 29);
  ctx.stroke();

  // Bridge piers
  ctx.fillStyle = '#1E293B';
  ctx.fillRect(w * 0.39 - 4, by - 4, 8, h * 0.16);
  ctx.fillRect(w * 0.61 - 4, by - 4, 8, h * 0.16);
  ctx.restore();

  // Subtle canal boat silhouette with warm lantern
  const boatX = w * 0.56;
  const boatY = horizon + (h - horizon) * 0.45;
  ctx.fillStyle = '#090F17';
  ctx.beginPath();
  ctx.ellipse(boatX, boatY, w * 0.055, h * 0.025, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 152, 72, 0.9)';
  ctx.beginPath();
  ctx.arc(boatX - w * 0.02, boatY - h * 0.02, 3.2, 0, Math.PI * 2);
  ctx.fill();

  // Fine rain streaks
  ctx.strokeStyle = 'rgba(186, 224, 255, 0.13)';
  ctx.lineWidth = 1;
  for (let i = 0; i < 64; i++) {
    const rx = rng() * w;
    const ry = rng() * h;
    const len = 10 + rng() * 16;
    ctx.beginPath();
    ctx.moveTo(rx, ry);
    ctx.lineTo(rx - 3, ry + len);
    ctx.stroke();
  }
}

function drawObservatory(ctx: CanvasRenderingContext2D, w: number, h: number, seed: number) {
  const rng = createRng(seed);

  // Deep cobalt alpine twilight sky
  const sky = ctx.createLinearGradient(0, 0, 0, h * 0.72);
  sky.addColorStop(0, '#071124');
  sky.addColorStop(0.55, '#0F274B');
  sky.addColorStop(1, '#2B517D');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  // Subtle milky way luminous band
  const nebula = ctx.createRadialGradient(w * 0.52, h * 0.22, 10, w * 0.52, h * 0.22, w * 0.42);
  nebula.addColorStop(0, 'rgba(147, 197, 253, 0.18)');
  nebula.addColorStop(1, 'rgba(15, 39, 75, 0)');
  ctx.fillStyle = nebula;
  ctx.fillRect(0, 0, w, h * 0.65);

  // Crisp starfield
  for (let i = 0; i < 110; i++) {
    const sx = rng() * w;
    const sy = rng() * h * 0.58;
    const sr = 0.5 + rng() * 1.3;
    ctx.fillStyle = `rgba(226, 240, 255, ${0.25 + rng() * 0.7})`;
    ctx.beginPath();
    ctx.arc(sx, sy, sr, 0, Math.PI * 2);
    ctx.fill();
  }

  // Distant jagged snow-dusted peaks
  ctx.fillStyle = '#172A44';
  ctx.beginPath();
  ctx.moveTo(0, h * 0.64);
  for (let i = 0; i <= 12; i++) {
    const px = (i / 12) * w;
    const py = h * (0.48 + Math.sin(i * 1.4 + seed) * 0.08 + (i % 2) * 0.05);
    ctx.lineTo(px, py);
  }
  ctx.lineTo(w, h);
  ctx.lineTo(0, h);
  ctx.closePath();
  ctx.fill();

  // Foreground snow ridge
  const snowGrad = ctx.createLinearGradient(0, h * 0.58, 0, h);
  snowGrad.addColorStop(0, '#9FB7D0');
  snowGrad.addColorStop(0.35, '#435C7A');
  snowGrad.addColorStop(1, '#121E2E');
  ctx.fillStyle = snowGrad;
  ctx.beginPath();
  ctx.moveTo(0, h * 0.82);
  ctx.quadraticCurveTo(w * 0.35, h * 0.63, w * 0.68, h * 0.65);
  ctx.quadraticCurveTo(w * 0.86, h * 0.66, w, h * 0.78);
  ctx.lineTo(w, h);
  ctx.lineTo(0, h);
  ctx.closePath();
  ctx.fill();

  // Observatory dome (right)
  const domeX = w * 0.66;
  const domeY = h * 0.47;
  const domeR = Math.min(w, h) * 0.145;
  const domeGrad = ctx.createLinearGradient(domeX - domeR, domeY - domeR, domeX + domeR, domeY + domeR);
  domeGrad.addColorStop(0, '#64748B');
  domeGrad.addColorStop(0.5, '#334155');
  domeGrad.addColorStop(1, '#111827');
  ctx.fillStyle = domeGrad;
  ctx.beginPath();
  ctx.arc(domeX, domeY, domeR, Math.PI, 0);
  ctx.lineTo(domeX + domeR, h * 0.66);
  ctx.lineTo(domeX - domeR, h * 0.66);
  ctx.closePath();
  ctx.fill();

  // Dome slit
  ctx.fillStyle = '#070B12';
  ctx.beginPath();
  ctx.ellipse(domeX + domeR * 0.22, domeY - domeR * 0.42, domeR * 0.16, domeR * 0.52, -0.18, 0, Math.PI * 2);
  ctx.fill();

  // Cantilevered concrete & glowing warm cedar glass gallery (left)
  const gx = w * 0.23;
  const gy = h * 0.51;
  const gw = w * 0.32;
  const gh = h * 0.15;

  // Warm interior glow spilling onto snow
  const spill = ctx.createRadialGradient(gx + gw * 0.45, gy + gh * 0.6, 8, gx + gw * 0.45, gy + gh * 0.85, gw * 0.75);
  spill.addColorStop(0, 'rgba(251, 182, 86, 0.52)');
  spill.addColorStop(1, 'rgba(251, 182, 86, 0)');
  ctx.fillStyle = spill;
  ctx.fillRect(gx - gw * 0.25, gy, gw * 1.5, gh * 2.2);

  // Illuminated cedar gallery interior
  const warmGlass = ctx.createLinearGradient(gx, gy, gx + gw, gy + gh);
  warmGlass.addColorStop(0, '#F5B864');
  warmGlass.addColorStop(0.55, '#E28C3C');
  warmGlass.addColorStop(1, '#A45324');
  ctx.fillStyle = warmGlass;
  ctx.fillRect(gx, gy, gw, gh);

  // Architectural concrete roof & mullions
  ctx.fillStyle = '#475569';
  ctx.fillRect(gx - 6, gy - 8, gw + 18, 9);
  ctx.fillRect(gx + gw * 0.72, gy - h * 0.12, w * 0.04, gh + h * 0.14);
  ctx.strokeStyle = '#1E293B';
  ctx.lineWidth = 2;
  for (let m = 1; m <= 4; m++) {
    const mx = gx + (gw * 0.72 * m) / 5;
    ctx.beginPath();
    ctx.moveTo(mx, gy);
    ctx.lineTo(mx, gy + gh);
    ctx.stroke();
  }
}

function drawIndustrial(ctx: CanvasRenderingContext2D, w: number, h: number, seed: number) {
  const rng = createRng(seed);

  // Soft daylight architectural studio backdrop
  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, '#E8E6E1');
  bg.addColorStop(0.55, '#D2CFC8');
  bg.addColorStop(1, '#ADA9A0');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Diagonal architectural window shadow
  ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(w * 0.42, 0);
  ctx.lineTo(w * 0.76, h);
  ctx.lineTo(w * 0.12, h);
  ctx.closePath();
  ctx.fill();

  // Travertine stone plinth
  const px = w * 0.2;
  const py = h * 0.64;
  const pw = w * 0.6;
  const ph = h * 0.36;
  const plinthGrad = ctx.createLinearGradient(px, py, px + pw, py + ph);
  plinthGrad.addColorStop(0, '#CBC6BC');
  plinthGrad.addColorStop(1, '#9E998E');
  ctx.fillStyle = plinthGrad;
  ctx.fillRect(px, py, pw, ph);

  // Subtle stone pores
  ctx.fillStyle = 'rgba(70, 66, 58, 0.12)';
  for (let i = 0; i < 90; i++) {
    ctx.fillRect(px + rng() * pw, py + rng() * ph, 2 + rng() * 6, 1.2);
  }

  // Soft cast shadow under speaker
  ctx.fillStyle = 'rgba(25, 24, 22, 0.22)';
  ctx.beginPath();
  ctx.ellipse(w * 0.51, py + 6, w * 0.19, h * 0.032, 0, 0, Math.PI * 2);
  ctx.fill();

  // Sculptural porcelain-white speaker body
  const sx = w * 0.33;
  const sy = h * 0.31;
  const sw = w * 0.34;
  const sh = h * 0.33;
  const bodyGrad = ctx.createLinearGradient(sx, sy, sx + sw, sy + sh);
  bodyGrad.addColorStop(0, '#FAFAFA');
  bodyGrad.addColorStop(0.6, '#E4E4E7');
  bodyGrad.addColorStop(1, '#C5C7CC');
  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.roundRect(sx, sy, sw, sh, 16);
  ctx.fill();

  // Precision acoustic mesh grille
  const gx = sx + sw * 0.06;
  const gy = sy + sh * 0.12;
  const gw = sw * 0.56;
  const gh = sh * 0.76;
  const meshGrad = ctx.createLinearGradient(gx, gy, gx + gw, gy + gh);
  meshGrad.addColorStop(0, '#71717A');
  meshGrad.addColorStop(1, '#3F3F46');
  ctx.fillStyle = meshGrad;
  ctx.beginPath();
  ctx.roundRect(gx, gy, gw, gh, 10);
  ctx.fill();

  // Subtle speaker cone circle behind mesh
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(gx + gw * 0.5, gy + gh * 0.5, Math.min(gw, gh) * 0.34, 0, Math.PI * 2);
  ctx.stroke();

  // Brushed titanium strap + rotary dial
  const strapY = sy + sh * 0.34;
  const strapH = sh * 0.32;
  const metalGrad = ctx.createLinearGradient(sx + sw * 0.62, strapY, sx + sw, strapY + strapH);
  metalGrad.addColorStop(0, '#94A3B8');
  metalGrad.addColorStop(0.5, '#64748B');
  metalGrad.addColorStop(1, '#334155');
  ctx.fillStyle = metalGrad;
  ctx.fillRect(sx + sw * 0.62, strapY, sw * 0.38, strapH);

  // Precision rotary knob
  const kx = sx + sw * 0.87;
  const ky = sy + sh * 0.5;
  const kr = Math.min(sw, sh) * 0.13;
  const knobGrad = ctx.createRadialGradient(kx - kr * 0.3, ky - kr * 0.3, 1, kx, ky, kr);
  knobGrad.addColorStop(0, '#CBD5E1');
  knobGrad.addColorStop(0.65, '#475569');
  knobGrad.addColorStop(1, '#1E293B');
  ctx.fillStyle = knobGrad;
  ctx.beginPath();
  ctx.arc(kx, ky, kr, 0, Math.PI * 2);
  ctx.fill();
}

function drawInkBotanical(ctx: CanvasRenderingContext2D, w: number, h: number, seed: number) {
  const rng = createRng(seed);

  // Warm ivory Xuan rice paper
  const paper = ctx.createLinearGradient(0, 0, w, h);
  paper.addColorStop(0, '#F5F0E6');
  paper.addColorStop(0.5, '#EDE6D6');
  paper.addColorStop(1, '#E2D9C5');
  ctx.fillStyle = paper;
  ctx.fillRect(0, 0, w, h);

  // Delicate rice paper fiber texture
  ctx.fillStyle = 'rgba(120, 108, 88, 0.06)';
  for (let i = 0; i < 160; i++) {
    ctx.fillRect(rng() * w, rng() * h, 4 + rng() * 18, 0.9);
  }

  // Sweeping sumi ink winter plum branch
  ctx.strokeStyle = '#1C1E21';
  ctx.lineCap = 'round';
  ctx.lineWidth = Math.max(4, w * 0.014);
  ctx.beginPath();
  ctx.moveTo(w * 0.08, h * 0.86);
  ctx.bezierCurveTo(w * 0.28, h * 0.72, w * 0.45, h * 0.64, w * 0.82, h * 0.45);
  ctx.stroke();

  // Secondary slender twigs
  ctx.lineWidth = Math.max(2, w * 0.006);
  ctx.beginPath();
  ctx.moveTo(w * 0.24, h * 0.74);
  ctx.quadraticCurveTo(w * 0.32, h * 0.48, w * 0.43, h * 0.25);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(w * 0.62, h * 0.56);
  ctx.quadraticCurveTo(w * 0.74, h * 0.62, w * 0.86, h * 0.66);
  ctx.stroke();

  // Minimalist plum blossoms
  const blossoms = [
    [0.32, 0.48], [0.38, 0.36], [0.42, 0.28], [0.22, 0.63],
    [0.72, 0.58], [0.8, 0.52], [0.66, 0.61],
  ];
  for (const [bx, by] of blossoms) {
    const cx = w * bx;
    const cy = h * by;
    const r = Math.min(w, h) * 0.016;
    for (let p = 0; p < 5; p++) {
      const ang = (p * Math.PI * 2) / 5 + rng() * 0.3;
      ctx.fillStyle = 'rgba(250, 246, 240, 0.92)';
      ctx.strokeStyle = 'rgba(40, 40, 44, 0.35)';
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.arc(cx + Math.cos(ang) * r * 0.85, cy + Math.sin(ang) * r * 0.85, r * 0.72, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.fillStyle = '#B91C1C';
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.28, 0, Math.PI * 2);
    ctx.fill();
  }

  // Stylized sumi-e Magpie with iridescent cobalt wing perched on the branch
  const mx = w * 0.56;
  const my = h * 0.44;
  const s = Math.min(w, h) * 0.24;

  // Tail feather (cobalt-ink)
  const tailGrad = ctx.createLinearGradient(mx - s * 0.95, my + s * 0.72, mx, my);
  tailGrad.addColorStop(0, '#1E3A8A');
  tailGrad.addColorStop(0.55, '#111827');
  tailGrad.addColorStop(1, '#0F172A');
  ctx.fillStyle = tailGrad;
  ctx.beginPath();
  ctx.moveTo(mx - s * 0.1, my + s * 0.14);
  ctx.lineTo(mx - s * 0.98, my + s * 0.76);
  ctx.lineTo(mx - s * 0.86, my + s * 0.82);
  ctx.lineTo(mx + s * 0.06, my + s * 0.26);
  ctx.closePath();
  ctx.fill();

  // Body & white belly
  ctx.fillStyle = '#0F1115';
  ctx.beginPath();
  ctx.ellipse(mx + s * 0.12, my + s * 0.08, s * 0.38, s * 0.22, -0.42, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#F7F4EC';
  ctx.beginPath();
  ctx.ellipse(mx + s * 0.2, my + s * 0.18, s * 0.23, s * 0.13, -0.35, 0, Math.PI * 2);
  ctx.fill();

  // Iridescent cobalt wing highlight
  const wingGrad = ctx.createLinearGradient(mx - s * 0.2, my, mx + s * 0.3, my + s * 0.15);
  wingGrad.addColorStop(0, '#2563EB');
  wingGrad.addColorStop(0.5, '#1D4ED8');
  wingGrad.addColorStop(1, '#0F172A');
  ctx.fillStyle = wingGrad;
  ctx.beginPath();
  ctx.ellipse(mx + s * 0.04, my + s * 0.06, s * 0.3, s * 0.12, -0.48, 0, Math.PI * 2);
  ctx.fill();

  // Head & beak
  ctx.fillStyle = '#0B0D11';
  ctx.beginPath();
  ctx.arc(mx + s * 0.42, my - s * 0.18, s * 0.15, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(mx + s * 0.54, my - s * 0.22);
  ctx.lineTo(mx + s * 0.72, my - s * 0.17);
  ctx.lineTo(mx + s * 0.54, my - s * 0.12);
  ctx.closePath();
  ctx.fill();

  // Delicate eye glint
  ctx.fillStyle = '#E2E8F0';
  ctx.beginPath();
  ctx.arc(mx + s * 0.46, my - s * 0.2, 2, 0, Math.PI * 2);
  ctx.fill();
}

function drawDataSculpture(ctx: CanvasRenderingContext2D, w: number, h: number, seed: number) {
  const rng = createRng(seed);
  const tableY = h * 0.62;

  // Minimal museum gallery backdrop
  const wall = ctx.createLinearGradient(0, 0, w, tableY);
  wall.addColorStop(0, '#1A1F2B');
  wall.addColorStop(0.6, '#11151E');
  wall.addColorStop(1, '#090C12');
  ctx.fillStyle = wall;
  ctx.fillRect(0, 0, w, tableY);

  // Matte limestone gallery plinth
  const stone = ctx.createLinearGradient(0, tableY, 0, h);
  stone.addColorStop(0, '#2A303D');
  stone.addColorStop(1, '#121620');
  ctx.fillStyle = stone;
  ctx.fillRect(0, tableY, w, h - tableY);

  // Crisp dispersed cobalt & cyan refracted light caustics across table
  ctx.save();
  const caustic = ctx.createLinearGradient(w * 0.32, tableY + 20, w * 0.78, h * 0.92);
  caustic.addColorStop(0, 'rgba(56, 189, 248, 0.52)');
  caustic.addColorStop(0.45, 'rgba(99, 102, 241, 0.34)');
  caustic.addColorStop(1, 'rgba(56, 189, 248, 0)');
  ctx.fillStyle = caustic;
  ctx.beginPath();
  ctx.moveTo(w * 0.38, tableY + h * 0.06);
  ctx.lineTo(w * 0.78, h * 0.85);
  ctx.lineTo(w * 0.55, h * 0.94);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Optical crystal glass prism (left)
  const px = w * 0.33;
  const py = tableY + h * 0.05;
  const ps = Math.min(w, h) * 0.28;

  const prismGrad = ctx.createLinearGradient(px - ps * 0.5, py - ps, px + ps * 0.5, py);
  prismGrad.addColorStop(0, 'rgba(224, 242, 254, 0.45)');
  prismGrad.addColorStop(0.5, 'rgba(96, 165, 250, 0.22)');
  prismGrad.addColorStop(1, 'rgba(129, 140, 248, 0.42)');
  ctx.fillStyle = prismGrad;
  ctx.strokeStyle = 'rgba(224, 242, 254, 0.65)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(px - ps * 0.42, py - ps * 0.92);
  ctx.lineTo(px + ps * 0.25, py - ps * 1.05);
  ctx.lineTo(px + ps * 0.48, py - ps * 0.02);
  ctx.lineTo(px - ps * 0.48, py + ps * 0.08);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Internal refraction facet
  ctx.fillStyle = 'rgba(56, 189, 248, 0.25)';
  ctx.beginPath();
  ctx.moveTo(px - ps * 0.42, py - ps * 0.92);
  ctx.lineTo(px + ps * 0.08, py - ps * 0.38);
  ctx.lineTo(px - ps * 0.48, py + ps * 0.08);
  ctx.closePath();
  ctx.fill();

  // Precision milled anodized dark slate geometric sculpture (right)
  const mx = w * 0.67;
  const my = tableY + h * 0.06;
  const ms = Math.min(w, h) * 0.34;
  const facets: Array<[string, Array<[number, number]>]> = [
    ['#475569', [[mx - ms * 0.36, my - ms * 1.15], [mx + ms * 0.28, my - ms * 1.05], [mx + ms * 0.05, my - ms * 0.45], [mx - ms * 0.42, my - ms * 0.55]]],
    ['#1E293B', [[mx + ms * 0.28, my - ms * 1.05], [mx + ms * 0.42, my - ms * 0.1], [mx + ms * 0.05, my + ms * 0.04], [mx + ms * 0.05, my - ms * 0.45]]],
    ['#64748B', [[mx - ms * 0.42, my - ms * 0.55], [mx + ms * 0.05, my - ms * 0.45], [mx - ms * 0.12, my + ms * 0.06], [mx - ms * 0.45, my - ms * 0.06]]],
    ['#0F172A', [[mx - ms * 0.12, my + ms * 0.06], [mx + ms * 0.05, my - ms * 0.45], [mx + ms * 0.05, my + ms * 0.04]]],
  ];
  for (const [color, pts] of facets) {
    ctx.fillStyle = color;
    ctx.beginPath();
    pts.forEach(([x, y], idx) => (idx === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
    ctx.closePath();
    ctx.fill();
  }

  // Subtle rim highlights
  ctx.strokeStyle = 'rgba(186, 230, 253, 0.32)';
  ctx.lineWidth = 1;
  for (let i = 0; i < 18; i++) {
    ctx.fillStyle = `rgba(255, 255, 255, ${0.03 + rng() * 0.04})`;
    ctx.fillRect(rng() * w, tableY + rng() * (h - tableY), 2, 2);
  }
}

export function renderProceduralScene(
  ctx: CanvasRenderingContext2D,
  sceneId: ProceduralSceneId,
  width: number,
  height: number,
  seed: number
): void {
  ctx.save();
  ctx.clearRect(0, 0, width, height);

  switch (sceneId) {
    case 'cyber-jiangnan':
      drawJiangnan(ctx, width, height, seed);
      break;
    case 'orbital-observatory':
      drawObservatory(ctx, width, height, seed);
      break;
    case 'minimal-industrial':
      drawIndustrial(ctx, width, height, seed);
      break;
    case 'ink-botanical':
      drawInkBotanical(ctx, width, height, seed);
      break;
    case 'data-sculpture':
      drawDataSculpture(ctx, width, height, seed);
      break;
  }

  ctx.restore();
}

export function exportProceduralPngDataUrl(
  sceneUrl: string,
  seed: number,
  aspectRatio: string
): string | null {
  const sceneId = parseProceduralScene(sceneUrl);
  if (!sceneId || typeof document === 'undefined') return null;

  const [rw, rh] = aspectRatio.split(':').map(Number);
  const ratio = rw && rh ? rw / rh : 16 / 9;
  const width = 1280;
  const height = Math.round(width / ratio);

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  renderProceduralScene(ctx, sceneId, width, height, seed);
  return canvas.toDataURL('image/png');
}
