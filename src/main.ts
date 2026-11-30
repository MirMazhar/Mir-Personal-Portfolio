import './style.css';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { ScrollMorphDioramaScene } from './scene';
import { UiSoundEngine } from './audio';

gsap.registerPlugin(ScrollTrigger);

function getChapterIndexForScroll(progress: number): number {
  if (progress < 0.14) return 0;
  if (progress < 0.38) return 1;
  if (progress < 0.63) return 2;
  if (progress < 0.85) return 3;
  return 4;
}

function initApp(): void {
  const canvas = document.getElementById('webgl-canvas') as HTMLCanvasElement | null;
  if (!canvas) return;

  // 1. Core Engines (Click-only audio starts OFF by default; zero background sound)
  const scene3D = new ScrollMorphDioramaScene(canvas);
  const sound = new UiSoundEngine();

  // 2. Lenis configured for crisp, responsive feel
  const lenis = new Lenis({
    lerp: 0.14,
    wheelMultiplier: 1.05,
    smoothWheel: true,
  });

  let scrollProgress = 0;

  lenis.on('scroll', (e: { progress: number }) => {
    scrollProgress = Number.isFinite(e.progress) ? e.progress : 0;
    scene3D.setScrollProgress(scrollProgress);
  });

  // Fallback native scroll listener for programmatic jumps / headless scrolling
  window.addEventListener(
    'scroll',
    () => {
      const maxScroll = Math.max(
        document.documentElement.scrollHeight - window.innerHeight,
        1
      );
      const nativeProg = window.scrollY / maxScroll;
      scrollProgress = Math.min(1, Math.max(0, nativeProg));
      scene3D.setScrollProgress(scrollProgress);
    },
    { passive: true }
  );

  // 3. Cached HUD & Vertical Rail References + Dirty-Check State (Zero DOM thrashing)
  const progressBar = document.getElementById('scroll-progress');
  const railIndicator = document.getElementById('rail-indicator');
  const railLinks = Array.from(
    document.querySelectorAll<HTMLAnchorElement>('[data-chapter-link]')
  );
  const hudFps = document.getElementById('hud-fps');
  const audioToggleBtn = document.getElementById('audio-toggle');

  // Architectural 3D Callout Overlay Elements (Zero-Thrash Dirty-Checked!)
  const cpLineGroup = document.getElementById('callout-primary-line');
  const cpRing = document.getElementById('cp-ring');
  const cpDot = document.getElementById('cp-dot');
  const cpPoly = document.getElementById('cp-poly');
  const cpCard = document.getElementById('callout-primary-card');
  const cpKicker = document.getElementById('callout-kicker');
  const cpTitle = document.getElementById('callout-title');
  const cpSub = document.getElementById('callout-sub');

  const STAGE_CALLOUTS = [
    {
      kicker: '01 · MOBILE DEV',
      title: 'Mobile Application Development',
      sub: 'iOS · Android · Launch-Ready MVPs',
    },
    {
      kicker: '02 · WEB & AI',
      title: 'AI Automations & Web Solutions',
      sub: 'Full-Stack Apps · Workflows · Agents',
    },
    {
      kicker: '03 · OFF-CLOCK',
      title: 'Netflix',
      sub: 'Movies · Popcorn · Recharge',
    },
  ] as const;

  let lastProgressScale = -1;
  let lastRailTranslate = -1;
  let lastChapterIdx = -1;
  let lastCalloutStage = -1;
  let lastCalloutOpacity = -1;
  let lastCpKey = '';
  let fpsAccumTime = 0;
  let fpsFrames = 0;
  let lastFpsText = '';

  // 4. Icon-Only Audio Toggle Control (OFF by default)
  if (audioToggleBtn) {
    audioToggleBtn.addEventListener('click', () => {
      const isOn = sound.toggle();
      audioToggleBtn.classList.toggle('is-on', isOn);
      audioToggleBtn.setAttribute('aria-pressed', String(isOn));
      audioToggleBtn.title = isOn ? 'UI click sounds: On' : 'UI click sounds: Off';
    });
  }

  // 5. Smooth Anchor Navigation via Lenis
  const scrollLinks = document.querySelectorAll<HTMLElement>('[data-scroll-to]');
  scrollLinks.forEach((link) => {
    link.addEventListener('click', (ev) => {
      const targetSelector = link.dataset.scrollTo;
      if (!targetSelector) return;
      const targetEl = document.querySelector<HTMLElement>(targetSelector);
      if (!targetEl) return;
      ev.preventDefault();
      sound.playClick(false);
      lenis.scrollTo(targetEl, { offset: 0, duration: 1.05 });
    });
  });

  // 6. Interactive Project Cards
  const projectItems = Array.from(
    document.querySelectorAll<HTMLElement>('#project-list .project-item')
  );
  for (const item of projectItems) {
    item.addEventListener('click', () => {
      for (const other of projectItems) {
        other.classList.toggle('is-active', other === item);
      }
      scene3D.triggerPulse(0.8);
      sound.playClick(true);
    });
  }

  // 7. Copy Email Action
  const copyBtn = document.getElementById('copy-email-btn');
  const copyLabel = document.getElementById('copy-email-label');
  if (copyBtn && copyLabel) {
    copyBtn.addEventListener('click', () => {
      const email = 'hello@mirmazhar.dev';
      navigator.clipboard?.writeText(email).catch(() => {});
      sound.playSoftConfirm();
      scene3D.triggerPulse(0.85);
      copyLabel.textContent = 'Copied to clipboard ✓';
      window.setTimeout(() => {
        copyLabel.textContent = 'Copy hello@mirmazhar.dev';
      }, 2200);
    });
  }

  // 8. Pointer Parallax & Drag-to-Orbit Inspection
  let cachedW = window.innerWidth;
  let cachedH = window.innerHeight;
  let draggingCanvas = false;
  let prevDragX = 0;
  let prevDragY = 0;

  canvas.addEventListener('pointerdown', (e: PointerEvent) => {
    if (e.button !== 0) return;
    draggingCanvas = true;
    prevDragX = e.clientX;
    prevDragY = e.clientY;
    canvas.classList.add('is-dragging');
    scene3D.beginDrag();
  });

  window.addEventListener(
    'pointermove',
    (e: PointerEvent) => {
      const nx = (e.clientX / Math.max(cachedW, 1)) * 2 - 1;
      const ny = -((e.clientY / Math.max(cachedH, 1)) * 2 - 1);
      scene3D.setPointer(nx, ny);

      if (draggingCanvas) {
        const dx = e.clientX - prevDragX;
        const dy = e.clientY - prevDragY;
        prevDragX = e.clientX;
        prevDragY = e.clientY;
        scene3D.dragDelta(dx, dy);
      }
    },
    { passive: true }
  );

  const finishDrag = (): void => {
    if (!draggingCanvas) return;
    draggingCanvas = false;
    canvas.classList.remove('is-dragging');
    scene3D.endDrag();
  };

  window.addEventListener('pointerup', finishDrag);
  window.addEventListener('pointercancel', finishDrag);
  document.addEventListener('pointerleave', finishDrag);

  window.addEventListener('resize', () => {
    cachedW = window.innerWidth;
    cachedH = window.innerHeight;
    scene3D.handleResize();
    ScrollTrigger.refresh();
  });

  // 9. Subtle GSAP ScrollTrigger Card Entrance Polish
  const cards = document.querySelectorAll<HTMLElement>('.dev-card');
  cards.forEach((card) => {
    gsap.fromTo(
      card,
      { y: 20, opacity: 0.9 },
      {
        y: 0,
        opacity: 1,
        duration: 0.55,
        ease: 'power2.out',
        scrollTrigger: {
          trigger: card,
          start: 'top 86%',
          once: true,
        },
      }
    );
  });

  // 10. SINGLE UNIFIED MASTER LOOP via gsap.ticker (ZERO duplicate rAF loops!)
  gsap.ticker.lagSmoothing(0);
  let lastTimeSec = performance.now() * 0.001;

  gsap.ticker.add((time: number) => {
    const nowSec = performance.now() * 0.001;
    const dt = Math.max(0.0001, Math.min(nowSec - lastTimeSec, 0.1));
    lastTimeSec = nowSec;

    // 1. Smooth scroll & ScrollTrigger sync
    lenis.raf(time * 1000);
    ScrollTrigger.update();

    // 2. 3-Stage Scroll-Morphing 3D Scene update (pauses automatically if document.hidden)
    scene3D.update(dt, time);

    // 2B. Live 3D-Tracked Architectural Callout Leader Lines (Dirty-Checked!)
    const anchors = scene3D.getCalloutAnchors();
    const dominantStage =
      anchors.w1 >= anchors.w2 && anchors.w1 >= anchors.w3
        ? 0
        : anchors.w2 >= anchors.w3
          ? 1
          : 2;
    const dominantWeight =
      dominantStage === 0 ? anchors.w1 : dominantStage === 1 ? anchors.w2 : anchors.w3;
    // Crisp crossfade opacity dips cleanly only during peak mid-morph so label swaps seamlessly!
    const calloutAlpha = Math.max(0, Math.min(1, (dominantWeight - 0.52) / 0.36));

    if (dominantStage !== lastCalloutStage) {
      lastCalloutStage = dominantStage;
      const meta = STAGE_CALLOUTS[dominantStage];
      if (cpKicker) cpKicker.textContent = meta.kicker;
      if (cpTitle) cpTitle.textContent = meta.title;
      if (cpSub) cpSub.textContent = meta.sub;
    }

    const qAlpha = Math.round(calloutAlpha * 100) / 100;
    if (qAlpha !== lastCalloutOpacity) {
      lastCalloutOpacity = qAlpha;
      const aStr = String(qAlpha);
      if (cpCard) cpCard.style.opacity = aStr;
      if (cpLineGroup) cpLineGroup.style.opacity = aStr;
    }

    if (qAlpha > 0.01) {
      const cardW = cachedW < 900 ? 218 : 264;
      const cardH = 74;

      // Primary Avatar Callout -> Diagonal leader line upward into clean studio air!
      const ax = Math.round(anchors.avatar.x);
      const ay = Math.round(anchors.avatar.y);
      const isRight = anchors.rigSide >= 0;

      // Keep callout cleanly inside the open studio half (never overlapping cards or right rail!)
      const minX = cachedW >= 900 ? (isRight ? Math.max(600, cachedW * 0.46) : 36) : 16;
      const maxX = cachedW >= 900 ? (isRight ? cachedW - cardW - 96 : Math.min(cachedW * 0.54 - cardW, 560)) : cachedW - cardW - 16;

      const elbowX = Math.round(Math.max(minX, Math.min(maxX, ax - (isRight ? 46 : 95))));
      // Float primary callout cleanly in the bright open sky ABOVE the neural graph & OLED TV wall!
      const skyCeilingY = dominantStage === 0 ? 196 : 124;
      const elbowY = Math.round(Math.max(32 + cardH, Math.min(skyCeilingY, ay - 130)));
      const shelfEndX = elbowX + cardW;

      const cpKey = `${ax},${ay},${elbowX},${elbowY}`;
      if (cpKey !== lastCpKey) {
        lastCpKey = cpKey;
        if (cpRing) {
          cpRing.setAttribute('cx', String(ax));
          cpRing.setAttribute('cy', String(ay));
        }
        if (cpDot) {
          cpDot.setAttribute('cx', String(ax));
          cpDot.setAttribute('cy', String(ay));
        }
        if (cpPoly) {
          cpPoly.setAttribute('points', `${ax},${ay} ${elbowX},${elbowY} ${shelfEndX},${elbowY}`);
        }
        if (cpCard) {
          cpCard.style.transform = `translate3d(${elbowX}px, ${elbowY - cardH - 6}px, 0)`;
        }
      }
    }

    // 3. Zero-Thrash Dirty-Checked HUD & Vertical Rail Updates
    const quantizedScale = Math.round(scrollProgress * 1000) / 1000;
    if (progressBar && quantizedScale !== lastProgressScale) {
      lastProgressScale = quantizedScale;
      progressBar.style.transform = `scaleX(${quantizedScale})`;
    }

    const railPct = Math.round(scrollProgress * 355);
    if (railIndicator && railPct !== lastRailTranslate) {
      lastRailTranslate = railPct;
      railIndicator.style.transform = `translateY(${railPct}%)`;
    }

    const chapterIdx = getChapterIndexForScroll(scrollProgress);
    if (chapterIdx !== lastChapterIdx) {
      lastChapterIdx = chapterIdx;
      for (const link of railLinks) {
        link.classList.toggle('is-active', Number(link.dataset.chapterLink) === chapterIdx);
      }
    }

    // Update FPS + Draw Call readout once per second
    fpsFrames++;
    fpsAccumTime += dt;
    if (fpsAccumTime >= 1.0) {
      const fps = Math.round(fpsFrames / fpsAccumTime);
      const calls = scene3D.getDrawCalls();
      const fpsText = `${fps} FPS · ${calls} draw calls`;
      if (hudFps && fpsText !== lastFpsText) {
        lastFpsText = fpsText;
        hudFps.textContent = fpsText;
      }
      fpsFrames = 0;
      fpsAccumTime = 0;
    }
  });
}

initApp();
