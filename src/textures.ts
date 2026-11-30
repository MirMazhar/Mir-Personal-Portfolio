import * as THREE from 'three';

export interface MaterialTexturePair {
  map: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  dispose: () => void;
}

/**
 * 1. Procedural Matte Walnut Wood Grain (Albedo + Roughness) for motorized desk & coffee table.
 */
export function createWalnutWoodTextures(): MaterialTexturePair {
  const w = 512;
  const h = 512;

  const aCanvas = document.createElement('canvas');
  aCanvas.width = w;
  aCanvas.height = h;
  const aCtx = aCanvas.getContext('2d')!;

  const rCanvas = document.createElement('canvas');
  rCanvas.width = w;
  rCanvas.height = h;
  const rCtx = rCanvas.getContext('2d')!;

  // Rich matte American walnut base
  aCtx.fillStyle = '#4a3222';
  aCtx.fillRect(0, 0, w, h);

  rCtx.fillStyle = '#9a9a9a'; // matte satin ~0.6 roughness
  rCtx.fillRect(0, 0, w, h);

  // Organic multi-band walnut wood grain fibers
  for (let y = 0; y < h; y++) {
    const wave =
      Math.sin(y * 0.045) * 0.5 +
      Math.sin(y * 0.14 + 1.4) * 0.3 +
      Math.sin(y * 0.37) * 0.2;
    const tone = Math.round(wave * 18);
    const r = Math.max(38, Math.min(110, 74 + tone));
    const g = Math.max(24, Math.min(78, 50 + Math.round(tone * 0.72)));
    const b = Math.max(16, Math.min(54, 34 + Math.round(tone * 0.5)));

    aCtx.fillStyle = `rgb(${r},${g},${b})`;
    aCtx.fillRect(0, y, w, 1);

    const rv = Math.max(118, Math.min(195, 152 - tone));
    rCtx.fillStyle = `rgb(${rv},${rv},${rv})`;
    rCtx.fillRect(0, y, w, 1);
  }

  // Subtle darker walnut grain streaks & plank seam
  aCtx.strokeStyle = 'rgba(26, 15, 8, 0.28)';
  aCtx.lineWidth = 1.5;
  for (let i = 0; i < 42; i++) {
    const y0 = (i * 13.7) % h;
    aCtx.beginPath();
    aCtx.moveTo(0, y0);
    aCtx.bezierCurveTo(w * 0.33, y0 + Math.sin(i) * 14, w * 0.66, y0 - Math.cos(i) * 12, w, y0);
    aCtx.stroke();
  }

  const map = new THREE.CanvasTexture(aCanvas);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(2, 1);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;

  const roughnessMap = new THREE.CanvasTexture(rCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(2, 1);

  return {
    map,
    roughnessMap,
    dispose: () => {
      map.dispose();
      roughnessMap.dispose();
    },
  };
}

/**
 * 2. Procedural Woven Bouclé Fabric (Albedo + Roughness) for couch, pillows & bean bag.
 */
export function createWovenFabricTextures(baseHex = '#2c3547'): MaterialTexturePair {
  const size = 256;

  const aCanvas = document.createElement('canvas');
  aCanvas.width = size;
  aCanvas.height = size;
  const aCtx = aCanvas.getContext('2d')!;

  const rCanvas = document.createElement('canvas');
  rCanvas.width = size;
  rCanvas.height = size;
  const rCtx = rCanvas.getContext('2d')!;

  aCtx.fillStyle = baseHex;
  aCtx.fillRect(0, 0, size, size);

  rCtx.fillStyle = '#dcdcdc'; // soft matte fabric ~0.86 roughness
  rCtx.fillRect(0, 0, size, size);

  // Fine cross-hatch woven threads
  for (let y = 0; y < size; y += 4) {
    for (let x = 0; x < size; x += 4) {
      const checker = ((x + y) / 4) % 2 === 0;
      aCtx.fillStyle = checker ? 'rgba(255,255,255,0.065)' : 'rgba(0,0,0,0.09)';
      aCtx.fillRect(x, y, 3, 2);
      aCtx.fillStyle = checker ? 'rgba(0,0,0,0.07)' : 'rgba(255,255,255,0.045)';
      aCtx.fillRect(x + 1, y + 2, 2, 2);

      rCtx.fillStyle = checker ? '#e6e6e6' : '#c6c6c6';
      rCtx.fillRect(x, y, 2, 2);
    }
  }

  const map = new THREE.CanvasTexture(aCanvas);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(5, 4);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;

  const roughnessMap = new THREE.CanvasTexture(rCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(5, 4);

  return {
    map,
    roughnessMap,
    dispose: () => {
      map.dispose();
      roughnessMap.dispose();
    },
  };
}

/**
 * 3. Brushed Space-Gray Aluminum Roughness Texture.
 */
export function createBrushedAluminumRoughness(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#484848';
  ctx.fillRect(0, 0, size, size);

  for (let y = 0; y < size; y += 2) {
    const shade = 60 + ((y * 17) % 18);
    ctx.fillStyle = `rgb(${shade},${shade},${shade})`;
    ctx.fillRect(0, y, size, 1);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 2);
  return tex;
}

/**
 * 4. Stage 1 MacBook Pro Screen: Code Editor + Live Mobile App Simulator.
 */
export function createMacBookMobileTexture(): THREE.CanvasTexture {
  const w = 1024;
  const h = 640;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#0e1424';
  ctx.fillRect(0, 0, w, h);

  // Top bar
  ctx.fillStyle = '#182238';
  ctx.fillRect(0, 0, w, 38);
  const dots = ['#ff5f56', '#ffbd2e', '#27c93f'];
  dots.forEach((c, i) => {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.arc(24 + i * 20, 19, 5.5, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.font = '600 13px "JetBrains Mono", monospace';
  ctx.fillStyle = '#e5e5e5';
  ctx.fillText('AppScreen.tsx — Mobile Studio', 100, 24);

  // Left: Mobile App React Native / Flutter Code
  const lines: Array<[string, string]> = [
    ['import { Screen, Card, Pulse } from "@mobile/ui";', '#60a5fa'],
    ['', '#fff'],
    ['export function MobileCheckout() {', '#fca311'],
    ['  const { metrics, sync } = useRealtime();', '#e5e5e5'],
    ['  return (', '#94a3b8'],
    ['    <Screen theme="light" statusBar="auto">', '#38bdf8'],
    ['      <HeroBanner title="Launch MVP" />', '#ffffff'],
    ['      <MetricGrid items={metrics} />', '#34d399'],
    ['      <ActionButton onPress={sync} />', '#fca311'],
    ['    </Screen>', '#38bdf8'],
    ['  );', '#94a3b8'],
    ['}', '#fca311'],
    ['', '#fff'],
    ['// iOS Simulator · 60fps · Hot Reload ON', '#64748b'],
  ];

  ctx.font = '500 15px "JetBrains Mono", monospace';
  lines.forEach(([text, color], idx) => {
    const y = 84 + idx * 34;
    if (idx === 7) {
      ctx.fillStyle = 'rgba(56, 189, 248, 0.14)';
      ctx.fillRect(22, y - 22, 600, 32);
    }
    ctx.fillStyle = '#475569';
    ctx.fillText(String(idx + 1).padStart(2, ' '), 28, y);
    ctx.fillStyle = color;
    ctx.fillText(text, 64, y);
  });

  // Right: Live Mobile Phone Simulator Frame
  const sx = 670;
  const sy = 70;
  const sw = 280;
  const sh = 524;
  ctx.fillStyle = '#090d16';
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(sx, sy, sw, sh, 34);
  ctx.fill();
  ctx.stroke();

  // Dynamic Island notch
  ctx.fillStyle = '#000000';
  ctx.beginPath();
  ctx.roundRect(sx + 98, sy + 16, 84, 20, 10);
  ctx.fill();

  // App UI inside simulator
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.roundRect(sx + 14, sy + 46, sw - 28, sh - 62, 22);
  ctx.fill();

  ctx.fillStyle = '#14213d';
  ctx.beginPath();
  ctx.roundRect(sx + 28, sy + 64, sw - 56, 132, 16);
  ctx.fill();
  ctx.fillStyle = '#fca311';
  ctx.font = '700 16px "Space Grotesk", sans-serif';
  ctx.fillText('Mobile App Live', sx + 46, sy + 106);
  ctx.fillStyle = '#e5e5e5';
  ctx.font = '500 12px "Inter", sans-serif';
  ctx.fillText('100+ Shipped Builds', sx + 46, sy + 132);

  // Simulator KPI pills
  ctx.fillStyle = '#f1f5f9';
  ctx.beginPath();
  ctx.roundRect(sx + 28, sy + 212, 108, 86, 12);
  ctx.roundRect(sx + 146, sy + 212, 106, 86, 12);
  ctx.fill();

  ctx.fillStyle = '#14213d';
  ctx.font = '700 20px "JetBrains Mono", monospace';
  ctx.fillText('99.9%', sx + 44, sy + 256);
  ctx.fillText('60fps', sx + 164, sy + 256);

  // Chart bar preview
  for (let b = 0; b < 6; b++) {
    const bh = 36 + b * 14;
    ctx.fillStyle = b >= 4 ? '#fca311' : '#14213d';
    ctx.fillRect(sx + 36 + b * 36, sy + 442 - bh, 22, bh);
  }

  // CTA pill
  ctx.fillStyle = '#fca311';
  ctx.beginPath();
  ctx.roundRect(sx + 28, sy + 462, sw - 56, 46, 12);
  ctx.fill();
  ctx.fillStyle = '#000000';
  ctx.font = '700 14px "Inter", sans-serif';
  ctx.fillText('Deploy Build →', sx + 88, sy + 490);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/**
 * 5. Stage 1 Smartphone & Floating Mobile UI Wireframe Card Texture.
 */
export function createMobileUiCardTexture(): THREE.CanvasTexture {
  const w = 320;
  const h = 480;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#0f1a33';
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = 'rgba(252, 163, 17, 0.55)';
  ctx.lineWidth = 4;
  ctx.strokeRect(8, 8, w - 16, h - 16);

  // Top header card
  ctx.fillStyle = '#1b2d54';
  ctx.beginPath();
  ctx.roundRect(24, 30, w - 48, 108, 16);
  ctx.fill();

  ctx.fillStyle = '#fca311';
  ctx.fillRect(42, 54, 110, 12);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(42, 80, 196, 10);
  ctx.fillStyle = 'rgba(229,229,229,0.5)';
  ctx.fillRect(42, 102, 148, 8);

  // Grid widgets
  ctx.fillStyle = 'rgba(56, 189, 248, 0.22)';
  ctx.beginPath();
  ctx.roundRect(24, 158, 128, 110, 14);
  ctx.fill();
  ctx.fillStyle = 'rgba(252, 163, 17, 0.24)';
  ctx.beginPath();
  ctx.roundRect(168, 158, 128, 110, 14);
  ctx.fill();

  // List rows
  for (let r = 0; r < 3; r++) {
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    ctx.beginPath();
    ctx.roundRect(24, 290 + r * 54, w - 48, 42, 10);
    ctx.fill();
    ctx.fillStyle = r === 0 ? '#fca311' : '#38bdf8';
    ctx.beginPath();
    ctx.arc(48, 311 + r * 54, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e5e5e5';
    ctx.fillRect(72, 306 + r * 54, 150, 8);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/**
 * 6. Stage 2 Ultrawide Monitor: Modern Web App Dashboard + AI Prompt Interface.
 */
export function createUltrawideAiTexture(): THREE.CanvasTexture {
  const w = 1024;
  const h = 448;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  // Sleek late-night indigo/obsidian UI
  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, '#070c1b');
  bg.addColorStop(1, '#111a36');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Top app bar
  ctx.fillStyle = '#0c1429';
  ctx.fillRect(0, 0, w, 36);
  ctx.fillStyle = '#38bdf8';
  ctx.font = '700 13px "JetBrains Mono", monospace';
  ctx.fillText('● AI WORKSPACE  ·  WEB ENGINE v4.2', 22, 23);
  ctx.fillStyle = '#a5b4fc';
  ctx.fillText('MODEL: NEURAL-CORE  ·  LATENCY 11ms', 704, 23);

  // Left Half: Modern Web Analytics Dashboard
  ctx.fillStyle = 'rgba(20, 33, 61, 0.72)';
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.25)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(22, 54, 520, 372, 14);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#ffffff';
  ctx.font = '700 18px "Space Grotesk", sans-serif';
  ctx.fillText('Production Telemetry & Web Pipeline', 44, 90);

  // 3 live metric boxes
  const stats = [
    ['99.98%', 'UPTIME', '#38bdf8'],
    ['100+', 'DEPLOYED', '#fca311'],
    ['12ms', 'EDGE P99', '#818cf8'],
  ];
  stats.forEach(([val, lbl, col], i) => {
    const bx = 44 + i * 162;
    ctx.fillStyle = '#091022';
    ctx.beginPath();
    ctx.roundRect(bx, 110, 148, 72, 10);
    ctx.fill();
    ctx.fillStyle = col;
    ctx.font = '700 22px "JetBrains Mono", monospace';
    ctx.fillText(val, bx + 14, 146);
    ctx.fillStyle = '#94a3b8';
    ctx.font = '600 10px "JetBrains Mono", monospace';
    ctx.fillText(lbl, bx + 14, 168);
  });

  // Glowing cyan/indigo waveform chart
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let i = 0; i <= 24; i++) {
    const px = 48 + i * 19.5;
    const py = 330 - Math.sin(i * 0.42) * 34 - i * 3.8;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.stroke();

  ctx.strokeStyle = '#818cf8';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  for (let i = 0; i <= 24; i++) {
    const px = 48 + i * 19.5;
    const py = 356 - Math.cos(i * 0.35) * 26 - i * 2.4;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.stroke();

  // Right Half: AI Prompt & Agent Synthesis Interface
  ctx.fillStyle = 'rgba(13, 21, 42, 0.88)';
  ctx.strokeStyle = 'rgba(129, 140, 248, 0.35)';
  ctx.beginPath();
  ctx.roundRect(564, 54, 438, 372, 14);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#818cf8';
  ctx.font = '700 13px "JetBrains Mono", monospace';
  ctx.fillText('✦ AI AGENT PROMPT INTERFACE', 588, 88);

  // User prompt bubble
  ctx.fillStyle = '#1c2b4f';
  ctx.beginPath();
  ctx.roundRect(588, 108, 390, 58, 10);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = '500 13px "Inter", sans-serif';
  ctx.fillText('Architect scalable multi-tenant API with', 604, 132);
  ctx.fillText('streaming AI inference & edge caching.', 604, 152);

  // AI response card
  ctx.fillStyle = '#091022';
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
  ctx.beginPath();
  ctx.roundRect(588, 182, 390, 152, 10);
  ctx.fill();
  ctx.stroke();

  ctx.font = '500 12.5px "JetBrains Mono", monospace';
  const aiLines: Array<[string, string]> = [
    ['✓ Schema & edge routes generated', '#38bdf8'],
    ['✓ Vector index synced (1.4ms)', '#a5b4fc'],
    ['✓ Streaming SSE pipeline ready', '#34d399'],
    ['→ Deploying to global edge nodes...', '#fca311'],
  ];
  aiLines.forEach(([t, c], i) => {
    ctx.fillStyle = c;
    ctx.fillText(t, 606, 216 + i * 28);
  });

  // Prompt input bar at bottom
  ctx.fillStyle = '#14213d';
  ctx.beginPath();
  ctx.roundRect(588, 354, 390, 48, 10);
  ctx.fill();
  ctx.fillStyle = '#94a3b8';
  ctx.font = '500 13px "JetBrains Mono", monospace';
  ctx.fillText('> Run neural evaluation suite...', 606, 383);
  ctx.fillStyle = '#38bdf8';
  ctx.beginPath();
  ctx.roundRect(928, 364, 38, 28, 7);
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/**
 * 7. Stage 2 Vertical Secondary Monitor: Seamless Scrolling Code & Terminal Logs.
 */
export function createVerticalCodeTexture(): THREE.CanvasTexture {
  const w = 384;
  const h = 768;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#060b18';
  ctx.fillRect(0, 0, w, h);

  const logs: Array<[string, string]> = [
    ['$ pnpm dev --turbo', '#38bdf8'],
    ['[ai] loading weights 100%', '#a5b4fc'],
    ['export async function infer() {', '#fca311'],
    ['  const emb = await embed(q);', '#e2e8f0'],
    ['  return streamTokens(emb);', '#38bdf8'],
    ['}', '#fca311'],
    ['✓ edge-worker ready (9ms)', '#34d399'],
    ['POST /api/v2/agent  200 OK', '#818cf8'],
    ['POST /api/v2/graph  200 OK', '#818cf8'],
    ['const nodes = buildMesh(64);', '#e2e8f0'],
    ['shader.uniforms.uTime = t;', '#38bdf8'],
    ['✓ zero type errors found', '#34d399'],
    ['$ deploy --prod --region=all', '#fca311'],
    ['[cdn] cache hit ratio 99.4%', '#a5b4fc'],
    ['[ws]  1,420 active streams', '#38bdf8'],
    ['export const status = "LIVE";', '#ffffff'],
  ];

  ctx.font = '500 14px "JetBrains Mono", monospace';
  // Repeat cleanly across 768px height for seamless GLSL scrolling!
  for (let i = 0; i < 32; i++) {
    const [line, color] = logs[i % logs.length];
    const y = 20 + i * 24;
    ctx.fillStyle = '#334155';
    ctx.fillText(String((i % 99) + 1).padStart(2, '0'), 10, y);
    ctx.fillStyle = color;
    ctx.fillText(line, 40, y);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/**
 * 8. Stage 3 4K OLED Cinema TV Frame: Rich Warm Cinematic Movie Scene
 *    (Animated with subtle color shifting & filmic flicker in GLSL!).
 */
export function createCinemaMovieTexture(): THREE.CanvasTexture {
  const w = 1024;
  const h = 576;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  // Warm sunset-amber-to-twilight-indigo cinematic horizon sky
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, '#141e38');
  sky.addColorStop(0.42, '#4a2638');
  sky.addColorStop(0.7, '#d96b27');
  sky.addColorStop(0.86, '#fca311');
  sky.addColorStop(1, '#1a1218');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  // Glowing cinematic sun/moon horizon bloom
  const sunGrad = ctx.createRadialGradient(w * 0.62, h * 0.62, 14, w * 0.62, h * 0.62, 240);
  sunGrad.addColorStop(0, 'rgba(255, 245, 210, 0.96)');
  sunGrad.addColorStop(0.28, 'rgba(252, 163, 17, 0.72)');
  sunGrad.addColorStop(1, 'rgba(252, 163, 17, 0.0)');
  ctx.fillStyle = sunGrad;
  ctx.fillRect(0, 0, w, h);

  // Layered distant cinematic mountain silhouettes
  ctx.fillStyle = '#241828';
  ctx.beginPath();
  ctx.moveTo(0, h * 0.76);
  ctx.lineTo(180, h * 0.56);
  ctx.lineTo(360, h * 0.68);
  ctx.lineTo(540, h * 0.52);
  ctx.lineTo(740, h * 0.69);
  ctx.lineTo(910, h * 0.54);
  ctx.lineTo(w, h * 0.66);
  ctx.lineTo(w, h);
  ctx.lineTo(0, h);
  ctx.closePath();
  ctx.fill();

  // Foreground reflection lake & warm golden shimmer path
  ctx.fillStyle = '#120d16';
  ctx.fillRect(0, h * 0.76, w, h * 0.24);
  for (let i = 0; i < 16; i++) {
    const rw = 160 - i * 7;
    ctx.fillStyle = `rgba(252, 163, 17, ${0.42 - i * 0.02})`;
    ctx.fillRect(w * 0.62 - rw * 0.5 + Math.sin(i) * 14, h * 0.78 + i * 7, rw, 3);
  }

  // Subtle anamorphic lens flare streak
  const flare = ctx.createLinearGradient(w * 0.2, h * 0.62, w * 0.95, h * 0.62);
  flare.addColorStop(0, 'rgba(255, 215, 140, 0)');
  flare.addColorStop(0.55, 'rgba(255, 224, 160, 0.45)');
  flare.addColorStop(1, 'rgba(255, 215, 140, 0)');
  ctx.fillStyle = flare;
  ctx.fillRect(0, h * 0.615, w, 6);

  // Authentic cinema 2.39:1 letterbox bars
  ctx.fillStyle = '#040406';
  ctx.fillRect(0, 0, w, 58);
  ctx.fillRect(0, h - 58, w, 58);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}
