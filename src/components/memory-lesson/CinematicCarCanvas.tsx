import React, { useEffect, useRef } from 'react';
import { MASTER_CUES } from './generatedTimeline';
import {
  BACKWARDS_ORDER,
  MEMORY_COMPARTMENTS,
  STAGE_H,
  STAGE_W,
  WIDE_CAMERA,
  getActiveStopIndexAtTime,
  type LessonPhase,
} from './lessonData';
import { cinemaSfx } from './soundEffects';

export interface CinematicCarCanvasProps {
  phase: LessonPhase;
  /** Mutable ref holding exact continuous video playback timestamp in seconds [0..80.287] */
  videoTimeRef: React.MutableRefObject<number>;
  isPlaying: boolean;
  soundEnabled: boolean;
  recallPos: number;
  recallAnswers: Record<number, boolean>;
  recallRevealed: boolean;
  onSelectCompartment?: (index: number) => void;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
  gravity: number;
  kind: 'water' | 'spark' | 'berry' | 'dust' | 'confetti' | 'lift' | 'shard';
}

interface Shockwave {
  x: number;
  y: number;
  r: number;
  maxR: number;
  alpha: number;
  color: string;
}

interface AmbientMote {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  alpha: number;
}

interface Drip {
  x: number;
  y: number;
  len: number;
  maxLen: number;
  speed: number;
  w: number;
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function easeOutCubic(t: number): number {
  const x = clamp(t, 0, 1);
  return 1 - Math.pow(1 - x, 3);
}

function easeOutBack(t: number): number {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  const x = clamp(t, 0, 1);
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

export const CinematicCarCanvas: React.FC<CinematicCarCanvasProps> = ({
  phase,
  videoTimeRef,
  isPlaying,
  soundEnabled,
  recallPos,
  recallAnswers,
  recallRevealed,
  onSelectCompartment,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const stateRef = useRef({
    phase,
    isPlaying,
    soundEnabled,
    recallPos,
    recallAnswers,
    recallRevealed,
  });

  useEffect(() => {
    stateRef.current = {
      phase,
      isPlaying,
      soundEnabled,
      recallPos,
      recallAnswers,
      recallRevealed,
    };
  }, [phase, isPlaying, soundEnabled, recallPos, recallAnswers, recallRevealed]);

  // Persistent zero-allocation mutable physics/camera engine state
  const engineRef = useRef({
    camX: WIDE_CAMERA.x,
    camY: WIDE_CAMERA.y,
    camZoom: WIDE_CAMERA.zoom,
    shake: 0,
    screenFlash: 0,
    hoodAngle: 0,
    frontLift: 0,
    trunkAngle: 0,
    xrayAlpha: 0,
    wheelAngle: 0,
    globalTime: 0,
    prevVideoTime: -1,
    lastRecallRevealKey: '',
    hoveredPin: -1,
    particles: [] as Particle[],
    shockwaves: [] as Shockwave[],
    motes: Array.from({ length: 34 }, () => ({
      x: Math.random() * STAGE_W,
      y: Math.random() * (STAGE_H - 120),
      vx: (Math.random() - 0.5) * 16,
      vy: -5 - Math.random() * 11,
      r: 0.9 + Math.random() * 1.9,
      alpha: 0.14 + Math.random() * 0.28,
    })) as AmbientMote[],
    drips: [
      { x: -18, y: -6, len: 0, maxLen: 38, speed: 14, w: 4.5 },
      { x: -4, y: -12, len: 0, maxLen: 48, speed: 18, w: 5.5 },
      { x: 11, y: -8, len: 0, maxLen: 34, speed: 12, w: 4 },
      { x: 23, y: -2, len: 0, maxLen: 26, speed: 11, w: 3.5 },
    ] as Drip[],
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container || process.env.NODE_ENV === 'test') return;

    let ctx: CanvasRenderingContext2D | null = null;
    try {
      ctx = canvas.getContext('2d');
    } catch {
      return;
    }
    if (!ctx) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let isVisible = true;
    let rafId = 0;
    let lastTs = 0;

    // Retina DPR sync capped at 2x for 60fps efficiency on mobile & 4K displays
    const resize = () => {
      const rect = container.getBoundingClientRect();
      const width = Math.max(300, Math.round(rect.width || STAGE_W));
      const height = Math.round(width * (STAGE_H / STAGE_W));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
    };

    resize();
    const resizeObserver =
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
    resizeObserver?.observe(container);

    const intersectionObserver =
      typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver(
            (entries) => {
              isVisible = entries[0]?.isIntersecting ?? true;
              if (isVisible) lastTs = 0;
            },
            { threshold: 0.05 },
          )
        : null;
    intersectionObserver?.observe(container);

    const onVisibilityChange = () => {
      if (document.hidden) {
        isVisible = false;
      } else {
        isVisible = true;
        lastTs = 0;
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    const spawnParticle = (p: Particle) => {
      const pool = engineRef.current.particles;
      if (pool.length >= 180) pool.shift();
      pool.push(p);
    };

    const spawnShockwave = (x: number, y: number, maxR: number, color: string) => {
      engineRef.current.shockwaves.push({ x, y, r: 8, maxR, alpha: 0.9, color });
    };

    const spawnBurst = (cx: number, cy: number, color: string, count = 24, kind: Particle['kind'] = 'spark') => {
      if (prefersReducedMotion) return;
      for (let i = 0; i < count; i += 1) {
        const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.35;
        const spd = 75 + Math.random() * 185;
        spawnParticle({
          x: cx,
          y: cy,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 45,
          life: 0,
          maxLife: 0.55 + Math.random() * 0.45,
          size: 2.2 + Math.random() * 3.4,
          color: i % 3 === 0 ? '#FFFFFF' : color,
          gravity: kind === 'confetti' ? 240 : 190,
          kind,
        });
      }
    };

    // Studio Backdrop + Perspective Highway + Speed Lines
    const drawStudioBackdrop = (
      c: CanvasRenderingContext2D,
      glowRgb: string,
      spotlightX: number,
      spotlightY: number,
      t: number,
      roadSpeed: number,
    ) => {
      const bgGrad = c.createRadialGradient(
        spotlightX,
        spotlightY - 24,
        24,
        STAGE_W * 0.5,
        STAGE_H * 0.45,
        STAGE_W * 0.72,
      );
      bgGrad.addColorStop(0, `rgba(${glowRgb}, 0.24)`);
      bgGrad.addColorStop(0.42, '#0F192E');
      bgGrad.addColorStop(1, '#070B15');
      c.fillStyle = bgGrad;
      c.fillRect(0, 0, STAGE_W, STAGE_H);

      const horizonY = 318;
      const horizGrad = c.createLinearGradient(0, horizonY - 34, 0, STAGE_H);
      horizGrad.addColorStop(0, 'rgba(45, 212, 191, 0)');
      horizGrad.addColorStop(0.2, `rgba(${glowRgb}, 0.13)`);
      horizGrad.addColorStop(0.24, 'rgba(10, 17, 32, 0.94)');
      horizGrad.addColorStop(1, '#050811');
      c.fillStyle = horizGrad;
      c.fillRect(0, horizonY - 34, STAGE_W, STAGE_H - horizonY + 34);

      // Perspective highway grid
      c.save();
      c.strokeStyle = 'rgba(148, 163, 184, 0.085)';
      c.lineWidth = 1;
      for (let i = 0; i <= 5; i += 1) {
        const y = horizonY + Math.pow(i / 5, 1.55) * (STAGE_H - horizonY);
        c.beginPath();
        c.moveTo(0, y);
        c.lineTo(STAGE_W, y);
        c.stroke();
      }
      const vanishX = STAGE_W * 0.5;
      const gridShift = roadSpeed > 0.01 ? ((t * 14 * roadSpeed) % 1) : 0;
      for (let i = -9; i <= 9; i += 1) {
        const offset = i + gridShift;
        c.beginPath();
        c.moveTo(vanishX + offset * 42, horizonY);
        c.lineTo(vanishX + offset * 165, STAGE_H + 10);
        c.stroke();
      }

      // Dynamic motion speed streaks during car arrival or whip camera pans
      if (roadSpeed > 0.05 && !prefersReducedMotion) {
        c.strokeStyle = `rgba(45, 212, 191, ${0.26 * roadSpeed})`;
        c.lineWidth = 1.6;
        for (let i = 0; i < 12; i += 1) {
          const sx = ((t * 920 * roadSpeed + i * 137) % (STAGE_W + 240)) - 120;
          const sy = 90 + (i * 23) % 210;
          c.beginPath();
          c.moveTo(sx, sy);
          c.lineTo(sx + 65 + (i % 3) * 35, sy);
          c.stroke();
        }
      }

      // Crisp studio floor line
      const lineGrad = c.createLinearGradient(60, horizonY, STAGE_W - 60, horizonY);
      lineGrad.addColorStop(0, 'rgba(45, 212, 191, 0)');
      lineGrad.addColorStop(0.5, `rgba(${glowRgb}, 0.52)`);
      lineGrad.addColorStop(1, 'rgba(45, 212, 191, 0)');
      c.strokeStyle = lineGrad;
      c.lineWidth = 1.6;
      c.beginPath();
      c.moveTo(50, horizonY);
      c.lineTo(STAGE_W - 50, horizonY);
      c.stroke();

      // Ambient drifting studio dust motes
      const motes = engineRef.current.motes;
      for (let i = 0; i < motes.length; i += 1) {
        const m = motes[i];
        const pulse = 0.65 + 0.35 * Math.sin(t * 2 + i);
        c.fillStyle = `rgba(226, 232, 240, ${m.alpha * pulse})`;
        c.beginPath();
        c.arc(m.x, m.y, m.r, 0, Math.PI * 2);
        c.fill();
      }
      c.restore();
    };

    // =========================================================================
    // ACT 1 — SCENE 0: THE BORING TEXTBOOK LIST SHATTERING INTO "START SEEING"
    // =========================================================================
    const drawAct1Opening = (c: CanvasRenderingContext2D, vt: number, t: number) => {
      const stopReadingT = MASTER_CUES.stopReading;
      const carRevealT = MASTER_CUES.carReveal;

      // Phase 0A: Boring study list -> blurring & blanking out (0s -> stopReadingT)
      if (vt < stopReadingT + 0.55) {
        const fadeOut = vt > stopReadingT ? 1 - clamp((vt - stopReadingT) / 0.42, 0, 1) : 1;
        const blankOut = clamp((vt - 2.2) / 1.7, 0, 1);
        const enter = easeOutCubic(clamp(vt / 0.55, 0, 1));

        c.save();
        c.globalAlpha = fadeOut * enter;
        const jitterX = blankOut > 0.1 && !prefersReducedMotion ? (Math.random() - 0.5) * 4 * blankOut : 0;
        const scale = lerp(0.94, 1.04, enter) + (1 - fadeOut) * 0.25;
        c.translate(STAGE_W * 0.5 + jitterX, 206);
        c.scale(scale, scale);

        // Dark textbook sheet card
        const pw = 450;
        const ph = 268;
        drawRoundedRect(c, -pw / 2, -ph / 2, pw, ph, 18);
        c.fillStyle = 'rgba(15, 23, 42, 0.94)';
        c.shadowColor = blankOut > 0.25 ? 'rgba(251, 113, 133, 0.35)' : 'rgba(0, 0, 0, 0.55)';
        c.shadowBlur = 32;
        c.fill();
        c.lineWidth = 1.6;
        c.strokeStyle = blankOut > 0.25 ? 'rgba(251, 113, 133, 0.65)' : 'rgba(148, 163, 184, 0.28)';
        c.stroke();
        c.shadowBlur = 0;

        // Top doc header
        c.fillStyle = blankOut > 0.3 ? '#FB7185' : '#94A3B8';
        c.font = '700 11.5px "JetBrains Mono", monospace';
        c.textAlign = 'left';
        c.fillText(
          blankOut > 0.35 ? 'EXAM DAY · MEMORY BLANKING OUT...' : 'CHEMISTRY_CH4_NOTES.PDF · PAGE 42',
          -pw / 2 + 24,
          -ph / 2 + 28,
        );

        // Animated nervous highlighter sweeping down the 5 dry rows
        const hlIdx = Math.floor((vt * 2.4) % 5);
        for (let i = 0; i < MEMORY_COMPARTMENTS.length; i += 1) {
          const rowY = -ph / 2 + 64 + i * 38;
          const comp = MEMORY_COMPARTMENTS[i];
          if (i === hlIdx && blankOut < 0.7) {
            drawRoundedRect(c, -pw / 2 + 20, rowY - 14, pw - 40, 28, 6);
            c.fillStyle = 'rgba(251, 113, 133, 0.14)';
            c.fill();
          }

          // Fading / scrambling text as student blanks out!
          const vanish = clamp(blankOut * 1.4 - i * 0.12, 0, 1);
          c.fillStyle = `rgba(226, 232, 240, ${lerp(0.88, 0.16, vanish)})`;
          c.font = '600 15px "Inter", sans-serif';
          const label =
            vanish > 0.65
              ? `${comp.id}.  ? ? ? ? ? ? ?`
              : `${comp.id}.  ${comp.element} (${comp.symbol}) — atomic mass & valence notes...`;
          c.fillText(label, -pw / 2 + 28, rowY + 4);
        }
        c.restore();
      }

      // Phase 0B: "STOP READING -> START SEEING" Kinetic Typography + 5 Orbiting Neon Orbs (stopReadingT -> carRevealT)
      if (vt >= stopReadingT && vt < carRevealT + 0.45) {
        const localT = vt - stopReadingT;
        const fadeIn = easeOutCubic(clamp(localT / 0.35, 0, 1));
        const fadeOut = vt > carRevealT - 0.35 ? 1 - clamp((vt - (carRevealT - 0.35)) / 0.55, 0, 1) : 1;
        const alpha = fadeIn * fadeOut;

        c.save();
        c.globalAlpha = alpha;

        // 5 luminous element orbs swirling dynamically in a vibrant orbital ribbon
        for (let i = 0; i < MEMORY_COMPARTMENTS.length; i += 1) {
          const comp = MEMORY_COMPARTMENTS[i];
          const ang = t * 2.4 + (i * Math.PI * 2) / 5;
          const ox = STAGE_W * 0.5 + Math.cos(ang) * (250 + Math.sin(t * 3 + i) * 18);
          const oy = 198 + Math.sin(ang) * 92;

          // Comet glow trail
          const orbGrad = c.createRadialGradient(ox, oy, 2, ox, oy, 28);
          orbGrad.addColorStop(0, '#FFFFFF');
          orbGrad.addColorStop(0.3, comp.accent);
          orbGrad.addColorStop(1, 'rgba(0,0,0,0)');
          c.fillStyle = orbGrad;
          c.beginPath();
          c.arc(ox, oy, 28, 0, Math.PI * 2);
          c.fill();

          c.fillStyle = '#06151A';
          c.font = '800 11px "Plus Jakarta Sans", sans-serif';
          c.textAlign = 'center';
          c.textBaseline = 'middle';
          c.fillText(comp.symbol, ox, oy + 0.5);
        }

        // Bold Apple-style kinetic typography centerpiece
        const line1Pop = easeOutBack(clamp(localT / 0.45, 0, 1));
        const line2Pop = easeOutBack(clamp((localT - 1.25) / 0.48, 0, 1));

        c.textAlign = 'center';
        c.textBaseline = 'middle';

        c.save();
        c.translate(STAGE_W * 0.5, 166);
        c.scale(line1Pop, line1Pop);
        c.fillStyle = '#94A3B8';
        c.font = '800 32px "Plus Jakarta Sans", sans-serif';
        c.fillText('STOP READING.', 0, 0);
        // Animated coral strike-through slashing across "STOP READING."
        const slash = easeOutCubic(clamp((localT - 0.8) / 0.35, 0, 1));
        if (slash > 0.01) {
          c.strokeStyle = '#FB7185';
          c.lineWidth = 4;
          c.lineCap = 'round';
          c.beginPath();
          c.moveTo(-132, 0);
          c.lineTo(-132 + 264 * slash, 0);
          c.stroke();
        }
        c.restore();

        if (line2Pop > 0.01) {
          c.save();
          c.translate(STAGE_W * 0.5, 226);
          c.scale(line2Pop, line2Pop);
          c.shadowColor = 'rgba(45, 212, 191, 0.55)';
          c.shadowBlur = 28;
          c.fillStyle = '#2DD4BF';
          c.font = '800 54px "Plus Jakarta Sans", sans-serif';
          c.fillText('START SEEING.', 0, 0);
          c.restore();
        }

        c.restore();
      }
    };

    // Draw flying neon orbs docking into the 5 car compartments during Car Reveal (10.8s -> 17.5s)
    const drawOrbDockingSequence = (c: CanvasRenderingContext2D, vt: number) => {
      const dockStart = MASTER_CUES.carReveal + 2.3; // right as car brakes to a stop
      if (vt < dockStart || vt > MASTER_CUES.stop1Start + 0.2) return;

      for (let i = 0; i < MEMORY_COMPARTMENTS.length; i += 1) {
        const comp = MEMORY_COMPARTMENTS[i];
        const orbT = clamp((vt - (dockStart + i * 0.72)) / 0.78, 0, 1);
        if (orbT <= 0 || orbT >= 1) continue;

        const eased = easeOutCubic(orbT);
        const startX = 160 + i * 160;
        const startY = 36;
        const ctrlX = (startX + comp.pinX) * 0.5 + (i % 2 === 0 ? -40 : 40);
        const ctrlY = 100;
        const x = (1 - eased) * (1 - eased) * startX + 2 * (1 - eased) * eased * ctrlX + eased * eased * comp.pinX;
        const y = (1 - eased) * (1 - eased) * startY + 2 * (1 - eased) * eased * ctrlY + eased * eased * comp.pinY;

        c.save();
        const grad = c.createRadialGradient(x, y, 2, x, y, 24);
        grad.addColorStop(0, '#FFFFFF');
        grad.addColorStop(0.35, comp.accent);
        grad.addColorStop(1, 'rgba(0,0,0,0)');
        c.fillStyle = grad;
        c.beginPath();
        c.arc(x, y, 24, 0, Math.PI * 2);
        c.fill();

        // Glowing arc trail behind orb
        c.strokeStyle = `rgba(${comp.glowRgb}, ${(1 - orbT) * 0.65})`;
        c.lineWidth = 2.4;
        c.beginPath();
        c.moveTo(startX, startY);
        c.quadraticCurveTo(ctrlX, ctrlY, x, y);
        c.stroke();
        c.restore();
      }
    };

    // Draw luxury alloy wheel
    const drawWheel = (c: CanvasRenderingContext2D, cx: number, cy: number, radius: number, rot: number) => {
      c.save();
      c.translate(cx, cy);

      c.beginPath();
      c.arc(0, 0, radius, 0, Math.PI * 2);
      const tireGrad = c.createRadialGradient(-6, -8, 6, 0, 0, radius);
      tireGrad.addColorStop(0, '#1E293B');
      tireGrad.addColorStop(0.75, '#0B101C');
      tireGrad.addColorStop(1, '#050810');
      c.fillStyle = tireGrad;
      c.fill();
      c.lineWidth = 2.5;
      c.strokeStyle = 'rgba(255,255,255,0.16)';
      c.stroke();

      const rimR = radius * 0.62;
      c.beginPath();
      c.arc(0, 0, rimR, 0, Math.PI * 2);
      c.fillStyle = '#0F172A';
      c.fill();
      c.lineWidth = 2;
      c.strokeStyle = 'rgba(148, 163, 184, 0.45)';
      c.stroke();

      c.rotate(rot);
      for (let i = 0; i < 5; i += 1) {
        c.save();
        c.rotate((i * Math.PI * 2) / 5);
        c.beginPath();
        c.moveTo(-3, 0);
        c.lineTo(-1.5, -rimR + 3);
        c.lineTo(1.5, -rimR + 3);
        c.lineTo(3, 0);
        c.closePath();
        c.fillStyle = '#CBD5E1';
        c.fill();
        c.restore();
      }

      c.beginPath();
      c.arc(0, 0, 7, 0, Math.PI * 2);
      c.fillStyle = '#2DD4BF';
      c.fill();
      c.beginPath();
      c.arc(0, 0, 3, 0, Math.PI * 2);
      c.fillStyle = '#06211F';
      c.fill();
      c.restore();
    };

    // Draw Mechanically Articulated Lucid Fastback Car (with dynamic driving entrance & brake-dip!)
    const drawCar = (
      c: CanvasRenderingContext2D,
      hoodAngle: number,
      frontLift: number,
      trunkAngle: number,
      wheelRot: number,
      brakeGlow: number,
      brakeDip: number,
      t: number,
      activeId: number,
    ) => {
      const groundY = 344;

      // Ground contact shadow
      c.save();
      const shadowGrad = c.createRadialGradient(480, groundY + 4, 40, 480, groundY + 4, 340);
      shadowGrad.addColorStop(0, 'rgba(0, 0, 0, 0.72)');
      shadowGrad.addColorStop(0.75, 'rgba(0, 0, 0, 0.34)');
      shadowGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      c.fillStyle = shadowGrad;
      c.beginPath();
      c.ellipse(480, groundY + 5, 336, 18, 0, 0, Math.PI * 2);
      c.fill();

      const glowGrad = c.createLinearGradient(200, groundY, 760, groundY);
      glowGrad.addColorStop(0, 'rgba(45, 212, 191, 0)');
      glowGrad.addColorStop(0.5, 'rgba(45, 212, 191, 0.24)');
      glowGrad.addColorStop(1, 'rgba(45, 212, 191, 0)');
      c.fillStyle = glowGrad;
      c.fillRect(210, groundY - 1, 540, 4);
      c.restore();

      c.save();
      const rearAxleX = 676;
      const rearAxleY = 316;
      const pitchRad = frontLift * 0.082 - brakeDip * 0.025;
      c.translate(rearAxleX, rearAxleY);
      c.rotate(pitchRad);
      c.translate(-rearAxleX, -rearAxleY);

      // Headlight volumetric beam
      c.save();
      const beamGrad = c.createLinearGradient(184, 274, 16, 290);
      beamGrad.addColorStop(0, 'rgba(253, 230, 138, 0.38)');
      beamGrad.addColorStop(0.55, 'rgba(253, 230, 138, 0.09)');
      beamGrad.addColorStop(1, 'rgba(253, 230, 138, 0)');
      c.fillStyle = beamGrad;
      c.beginPath();
      c.moveTo(186, 266);
      c.lineTo(18, 220);
      c.lineTo(18, 334);
      c.lineTo(186, 286);
      c.closePath();
      c.fill();
      c.restore();

      // Main sculpted chassis
      c.save();
      const bodyGrad = c.createLinearGradient(170, 165, 790, 330);
      bodyGrad.addColorStop(0, '#263856');
      bodyGrad.addColorStop(0.35, '#1B2A45');
      bodyGrad.addColorStop(0.7, '#132036');
      bodyGrad.addColorStop(1, '#0F1A2E');

      c.beginPath();
      c.moveTo(186, 314);
      c.quadraticCurveTo(166, 312, 168, 286);
      c.quadraticCurveTo(172, 256, 204, 246);
      c.lineTo(354, 224);
      c.quadraticCurveTo(418, 168, 476, 158);
      c.lineTo(598, 158);
      c.quadraticCurveTo(654, 162, 704, 212);
      c.lineTo(768, 226);
      c.quadraticCurveTo(790, 234, 792, 268);
      c.quadraticCurveTo(794, 306, 768, 314);
      c.lineTo(186, 314);
      c.closePath();

      c.fillStyle = bodyGrad;
      c.fill();
      c.lineWidth = 2.2;
      c.strokeStyle = 'rgba(226, 232, 240, 0.26)';
      c.stroke();

      c.clip();
      const sweepX = ((t * 125) % 1080) - 180;
      const sweepGrad = c.createLinearGradient(sweepX - 95, 140, sweepX + 95, 320);
      sweepGrad.addColorStop(0, 'rgba(255,255,255,0)');
      sweepGrad.addColorStop(0.5, 'rgba(45, 212, 191, 0.13)');
      sweepGrad.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = sweepGrad;
      c.fillRect(150, 145, 660, 180);

      c.beginPath();
      c.moveTo(214, 268);
      c.quadraticCurveTo(465, 248, 774, 256);
      c.strokeStyle = 'rgba(255,255,255,0.13)';
      c.lineWidth = 2;
      c.stroke();
      c.restore();

      // Front Grille (#1)
      c.save();
      drawRoundedRect(c, 168, 282, 34, 24, 6);
      c.fillStyle = '#090F1B';
      c.fill();
      c.strokeStyle = activeId === 1 ? 'rgba(251, 113, 133, 0.9)' : 'rgba(148, 163, 184, 0.3)';
      c.lineWidth = 1.6;
      c.stroke();
      c.strokeStyle = 'rgba(148, 163, 184, 0.26)';
      c.lineWidth = 1.2;
      for (let sy = 288; sy <= 300; sy += 6) {
        c.beginPath();
        c.moveTo(172, sy);
        c.lineTo(198, sy);
        c.stroke();
      }
      c.restore();

      // Articulated Hood (#2)
      c.save();
      if (hoodAngle > 0.02) {
        c.beginPath();
        c.moveTo(206, 246);
        c.lineTo(354, 224);
        c.lineTo(354, 248);
        c.lineTo(206, 256);
        c.closePath();
        c.fillStyle = 'rgba(56, 189, 248, 0.24)';
        c.fill();
      }
      c.translate(354, 224);
      c.rotate(hoodAngle);
      c.beginPath();
      c.moveTo(0, 0);
      c.lineTo(-152, 22);
      c.lineTo(-148, 30);
      c.lineTo(0, 9);
      c.closePath();
      const hoodGrad = c.createLinearGradient(-150, 0, 0, 12);
      hoodGrad.addColorStop(0, '#334B72');
      hoodGrad.addColorStop(1, '#1E314F');
      c.fillStyle = hoodGrad;
      c.fill();
      c.strokeStyle = activeId === 2 ? 'rgba(56, 189, 248, 0.95)' : 'rgba(226, 232, 240, 0.35)';
      c.lineWidth = 1.8;
      c.stroke();
      c.restore();

      // Articulated Rear Trunk (#5)
      c.save();
      if (trunkAngle > 0.02) {
        c.beginPath();
        c.moveTo(692, 212);
        c.lineTo(772, 228);
        c.lineTo(766, 258);
        c.lineTo(686, 248);
        c.closePath();
        c.fillStyle = '#070C16';
        c.fill();
      }
      c.translate(692, 212);
      c.rotate(-trunkAngle);
      c.beginPath();
      c.moveTo(0, 0);
      c.lineTo(80, 15);
      c.lineTo(76, 23);
      c.lineTo(0, 8);
      c.closePath();
      c.fillStyle = '#2B4063';
      c.fill();
      c.strokeStyle = activeId === 5 ? 'rgba(52, 211, 153, 0.95)' : 'rgba(226, 232, 240, 0.35)';
      c.lineWidth = 1.8;
      c.stroke();
      c.restore();

      // Windshield & Cabin Glass (#3 & #4)
      c.save();
      c.beginPath();
      c.moveTo(372, 222);
      c.quadraticCurveTo(426, 174, 478, 166);
      c.lineTo(524, 166);
      c.lineTo(516, 224);
      c.closePath();
      const glassGrad = c.createLinearGradient(372, 166, 524, 224);
      glassGrad.addColorStop(0, activeId === 3 ? 'rgba(245, 158, 11, 0.42)' : 'rgba(56, 189, 248, 0.25)');
      glassGrad.addColorStop(0.55, '#0C1628');
      glassGrad.addColorStop(1, '#09101E');
      c.fillStyle = glassGrad;
      c.fill();
      c.strokeStyle = activeId === 3 ? 'rgba(252, 211, 77, 0.9)' : 'rgba(125, 211, 252, 0.4)';
      c.lineWidth = 1.6;
      c.stroke();

      c.beginPath();
      c.moveTo(534, 166);
      c.lineTo(596, 166);
      c.quadraticCurveTo(644, 170, 682, 212);
      c.lineTo(530, 222);
      c.closePath();
      c.fillStyle = '#0A1221';
      c.fill();
      c.strokeStyle = 'rgba(148, 163, 184, 0.25)';
      c.lineWidth = 1.4;
      c.stroke();

      // Steering wheel silhouette
      c.strokeStyle = 'rgba(148, 163, 184, 0.34)';
      c.lineWidth = 2.4;
      c.beginPath();
      c.moveTo(468, 222);
      c.lineTo(486, 202);
      c.stroke();
      c.beginPath();
      c.ellipse(490, 200, 5, 11, -0.35, 0, Math.PI * 2);
      c.stroke();
      c.restore();

      // LED Headlight & Reactive Brake Taillight
      c.save();
      c.fillStyle = '#FEF08A';
      c.shadowColor = '#FDE047';
      c.shadowBlur = 16;
      drawRoundedRect(c, 182, 260, 32, 9, 4);
      c.fill();

      c.fillStyle = brakeGlow > 0.2 ? '#FF3B5C' : '#FB7185';
      c.shadowColor = '#F43F5E';
      c.shadowBlur = 12 + brakeGlow * 22;
      drawRoundedRect(c, 764, 246, 24, 10, 4);
      c.fill();
      c.restore();

      c.fillStyle = 'rgba(226, 232, 240, 0.36)';
      drawRoundedRect(c, 536, 244, 24, 4, 2);
      c.fill();

      // Wheel arches + Spinning Alloy Wheels
      c.fillStyle = '#060A13';
      c.beginPath();
      c.arc(286, 314, 48, Math.PI, 0);
      c.fill();
      c.beginPath();
      c.arc(676, 314, 48, Math.PI, 0);
      c.fill();

      drawWheel(c, 286, 314, 41, wheelRot);
      drawWheel(c, 676, 314, 41, wheelRot);
      c.restore();
    };

    // =========================================================================
    // 5 BESPOKE PHYSICS-DRIVEN VISUAL ANCHORS
    // =========================================================================

    // STOP 1: Fire Hydrant Slamming Down + High-Pressure Water Fountain
    const drawFireHydrantAnchor = (
      c: CanvasRenderingContext2D,
      impactElapsed: number,
      t: number,
      emitParticles: boolean,
      mini: boolean,
    ) => {
      if (!mini && impactElapsed < -0.15) return;
      const dropProgress = mini ? 1 : clamp((impactElapsed + 0.15) / 0.38, 0, 1);
      const pop = easeOutBack(dropProgress);
      const scale = (mini ? 0.62 : 1.0) * clamp(pop, 0.2, 1.15);
      const dropOffsetY = mini ? 0 : (1 - easeOutCubic(dropProgress)) * -120;
      const hx = 146;
      const hy = 292 + dropOffsetY;

      if (emitParticles && dropProgress > 0.85 && !prefersReducedMotion) {
        for (let i = 0; i < 3; i += 1) {
          spawnParticle({
            x: hx + 20 * scale,
            y: hy - 4 * scale + (Math.random() - 0.5) * 6,
            vx: 165 + Math.random() * 95,
            vy: -48 - Math.random() * 68,
            life: 0,
            maxLife: 0.45 + Math.random() * 0.35,
            size: 2.2 + Math.random() * 3.4,
            color: i === 0 ? '#E0F2FE' : '#38BDF8',
            gravity: 340,
            kind: 'water',
          });
        }
        spawnParticle({
          x: hx - 20 * scale,
          y: hy - 4 * scale,
          vx: -120 - Math.random() * 75,
          vy: -65 - Math.random() * 55,
          life: 0,
          maxLife: 0.5 + Math.random() * 0.35,
          size: 2 + Math.random() * 2.8,
          color: '#7DD3FC',
          gravity: 360,
          kind: 'water',
        });
      }

      c.save();
      c.translate(hx, hy);
      const wobble = Math.sin(t * 28) * (mini ? 0.015 : 0.036) * dropProgress;
      c.rotate(wobble);
      c.scale(scale, scale);

      c.shadowColor = 'rgba(251, 113, 133, 0.55)';
      c.shadowBlur = 18;

      drawRoundedRect(c, -22, 24, 44, 10, 4);
      c.fillStyle = '#9F1239';
      c.fill();

      const bodyGrad = c.createLinearGradient(-16, -24, 18, 24);
      bodyGrad.addColorStop(0, '#FB7185');
      bodyGrad.addColorStop(0.55, '#E11D48');
      bodyGrad.addColorStop(1, '#9F1239');
      drawRoundedRect(c, -16, -22, 32, 48, 6);
      c.fillStyle = bodyGrad;
      c.fill();

      c.beginPath();
      c.arc(0, -22, 17, Math.PI, 0);
      c.closePath();
      c.fillStyle = '#F43F5E';
      c.fill();

      drawRoundedRect(c, -5, -45, 10, 8, 3);
      c.fillStyle = '#FECDD3';
      c.fill();

      drawRoundedRect(c, -25, -11, 10, 12, 3);
      drawRoundedRect(c, 15, -11, 10, 12, 3);
      c.fillStyle = '#FDA4AF';
      c.fill();

      c.shadowBlur = 0;
      c.fillStyle = 'rgba(255,255,255,0.28)';
      drawRoundedRect(c, -9, -16, 5, 34, 2.5);
      c.fill();

      if (dropProgress > 0.8) {
        c.strokeStyle = 'rgba(125, 211, 252, 0.88)';
        c.lineWidth = 4;
        c.lineCap = 'round';
        const wave = Math.sin(t * 24) * 3.5;
        c.beginPath();
        c.moveTo(24, -5);
        c.quadraticCurveTo(42, -14 + wave, 58, -2 - wave);
        c.stroke();

        c.beginPath();
        c.moveTo(-24, -5);
        c.quadraticCurveTo(-40, -14 - wave, -54, 2 + wave);
        c.stroke();
      }
      c.restore();
    };

    // STOP 2: 5 Iridescent Balloons Inflating & Lifting the Hood Skyward
    const drawHeliumBalloonsAnchor = (
      c: CanvasRenderingContext2D,
      impactElapsed: number,
      t: number,
      hoodAngle: number,
      emitParticles: boolean,
      mini: boolean,
    ) => {
      if (!mini && impactElapsed < -0.2) return;
      const pop = mini ? 1 : easeOutBack(clamp((impactElapsed + 0.2) / 0.65, 0, 1));
      const scale = (mini ? 0.64 : 1.0) * pop;
      const hoodLen = 112;
      const anchorX = 354 - Math.cos(hoodAngle) * hoodLen;
      const anchorY = 224 - Math.sin(hoodAngle) * hoodLen + 14;

      if (emitParticles && pop > 0.7 && Math.random() < 0.42 && !prefersReducedMotion) {
        spawnParticle({
          x: anchorX + (Math.random() - 0.5) * 95,
          y: anchorY - 10 - Math.random() * 75,
          vx: (Math.random() - 0.5) * 14,
          vy: -46 - Math.random() * 52,
          life: 0,
          maxLife: 0.9 + Math.random() * 0.5,
          size: 2 + Math.random() * 2.5,
          color: '#7DD3FC',
          gravity: -18,
          kind: 'lift',
        });
      }

      const balloons = [
        { ox: -42, oy: -78, rx: 19, ry: 24, c1: '#7DD3FC', c2: '#0284C7', phase: 0 },
        { ox: 40, oy: -76, rx: 18, ry: 23, c1: '#5EEAD4', c2: '#0F766E', phase: 1.4 },
        { ox: -20, oy: -104, rx: 20, ry: 26, c1: '#BAE6FD', c2: '#0EA5E9', phase: 2.3 },
        { ox: 20, oy: -100, rx: 19, ry: 25, c1: '#99F6E4', c2: '#14B8A6', phase: 3.6 },
        { ox: 0, oy: -84, rx: 22, ry: 27, c1: '#E0F2FE', c2: '#38BDF8', phase: 0.8 },
      ];

      c.save();
      for (let i = 0; i < balloons.length; i += 1) {
        const b = balloons[i];
        const swayX = Math.sin(t * 2.6 + b.phase) * 7 * scale;
        const bobY = Math.cos(t * 3.3 + b.phase) * 6 * scale;
        const bx = anchorX + b.ox * scale + swayX;
        const by = anchorY + b.oy * scale + bobY;

        c.beginPath();
        c.moveTo(anchorX, anchorY);
        c.quadraticCurveTo(
          (anchorX + bx) * 0.5 + swayX * 0.4,
          (anchorY + by) * 0.5,
          bx,
          by + b.ry * scale,
        );
        c.strokeStyle = 'rgba(226, 232, 240, 0.58)';
        c.lineWidth = 1.4;
        c.stroke();

        c.save();
        c.translate(bx, by);
        c.rotate(swayX * 0.012);
        const grad = c.createRadialGradient(
          -b.rx * 0.35 * scale,
          -b.ry * 0.35 * scale,
          2,
          0,
          0,
          b.ry * scale,
        );
        grad.addColorStop(0, '#FFFFFF');
        grad.addColorStop(0.28, b.c1);
        grad.addColorStop(1, b.c2);

        c.beginPath();
        c.ellipse(0, 0, b.rx * scale, b.ry * scale, 0, 0, Math.PI * 2);
        c.fillStyle = grad;
        c.shadowColor = 'rgba(56, 189, 248, 0.38)';
        c.shadowBlur = 15;
        c.fill();

        c.shadowBlur = 0;
        c.beginPath();
        c.moveTo(-4 * scale, b.ry * scale - 1);
        c.lineTo(4 * scale, b.ry * scale - 1);
        c.lineTo(0, b.ry * scale + 5 * scale);
        c.closePath();
        c.fillStyle = b.c2;
        c.fill();

        c.beginPath();
        c.ellipse(
          -b.rx * 0.34 * scale,
          -b.ry * 0.32 * scale,
          b.rx * 0.16 * scale,
          b.ry * 0.28 * scale,
          -0.35,
          0,
          Math.PI * 2,
        );
        c.fillStyle = 'rgba(255,255,255,0.45)';
        c.fill();
        c.restore();
      }
      c.restore();
    };

    // STOP 3: Giant Light Bulb Snapping Onto Windshield + Blinding Electric Flash
    const drawLightBulbAnchor = (
      c: CanvasRenderingContext2D,
      impactElapsed: number,
      flashElapsed: number,
      t: number,
      emitParticles: boolean,
      mini: boolean,
    ) => {
      if (!mini && impactElapsed < -0.15) return;
      const pop = mini ? 1 : easeOutBack(clamp((impactElapsed + 0.15) / 0.45, 0, 1));
      const scale = (mini ? 0.62 : 1.0) * pop;
      const bx = 426;
      const by = 162;
      const ignited = mini || flashElapsed >= -0.1;
      const pulse = ignited ? 0.9 + 0.16 * Math.sin(t * 16) : 0.45;

      if (emitParticles && ignited && Math.random() < 0.5 && !prefersReducedMotion) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 80 + Math.random() * 140;
        spawnParticle({
          x: bx + Math.cos(ang) * 24 * scale,
          y: by - 10 * scale + Math.sin(ang) * 24 * scale,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          life: 0,
          maxLife: 0.35 + Math.random() * 0.3,
          size: 1.8 + Math.random() * 2.4,
          color: '#FEF08A',
          gravity: 90,
          kind: 'spark',
        });
      }

      c.save();
      c.translate(bx, by);
      c.scale(scale, scale);

      if (ignited) {
        const halo = c.createRadialGradient(0, -10, 6, 0, -10, 108 * pulse);
        halo.addColorStop(0, 'rgba(254, 240, 138, 0.85)');
        halo.addColorStop(0.45, 'rgba(245, 158, 11, 0.3)');
        halo.addColorStop(1, 'rgba(245, 158, 11, 0)');
        c.fillStyle = halo;
        c.beginPath();
        c.arc(0, -10, 108 * pulse, 0, Math.PI * 2);
        c.fill();

        // Rotating volumetric god-rays
        c.save();
        c.translate(0, -10);
        c.rotate(t * 0.65);
        for (let i = 0; i < 12; i += 1) {
          c.rotate((Math.PI * 2) / 12);
          c.beginPath();
          c.moveTo(0, -34);
          c.lineTo(-5.5, -66 * pulse);
          c.lineTo(5.5, -66 * pulse);
          c.closePath();
          c.fillStyle = 'rgba(254, 243, 199, 0.28)';
          c.fill();
        }
        c.restore();
      }

      c.beginPath();
      c.arc(0, -12, 26, Math.PI * 0.78, Math.PI * 2.22);
      c.quadraticCurveTo(16, 12, 13, 21);
      c.lineTo(-13, 21);
      c.quadraticCurveTo(-16, 12, -20, 4);
      c.closePath();

      const bulbGrad = c.createRadialGradient(-6, -18, 4, 0, -8, 30);
      bulbGrad.addColorStop(0, '#FFFFFF');
      bulbGrad.addColorStop(0.45, ignited ? '#FDE047' : '#CBD5E1');
      bulbGrad.addColorStop(1, ignited ? '#D97706' : '#64748B');
      c.fillStyle = bulbGrad;
      c.shadowColor = ignited ? '#F59E0B' : 'transparent';
      c.shadowBlur = ignited ? 28 : 0;
      c.fill();

      c.shadowBlur = 0;
      c.strokeStyle = '#FFFFFF';
      c.lineWidth = 2.4;
      c.beginPath();
      c.moveTo(-8, 18);
      c.lineTo(-8, -4);
      c.lineTo(-3, -12);
      c.lineTo(0, -5);
      c.lineTo(3, -12);
      c.lineTo(8, -4);
      c.lineTo(8, 18);
      c.stroke();

      drawRoundedRect(c, -12, 22, 24, 6, 2.5);
      c.fillStyle = '#94A3B8';
      c.fill();
      drawRoundedRect(c, -10, 30, 20, 5, 2.5);
      c.fillStyle = '#64748B';
      c.fill();

      if (!mini && ignited && Math.sin(t * 26) > -0.25) {
        c.strokeStyle = '#FEF9C3';
        c.lineWidth = 1.8;
        c.beginPath();
        const a0 = (t * 3.8) % (Math.PI * 2);
        for (let s = 0; s <= 5; s += 1) {
          const ang = a0 + s * 0.34;
          const rr = 34 + (s % 2 === 0 ? 6 : -3);
          const lx = Math.cos(ang) * rr;
          const ly = -10 + Math.sin(ang) * rr;
          if (s === 0) c.moveTo(lx, ly);
          else c.lineTo(lx, ly);
        }
        c.stroke();
      }
      c.restore();
    };

    // STOP 4: X-Ray Speedometer Dial + Smashed Purple Berries + Oozing Viscous Drips
    const drawBerriesDashboardAnchor = (
      c: CanvasRenderingContext2D,
      impactElapsed: number,
      t: number,
      xrayAlpha: number,
      mini: boolean,
    ) => {
      const cx = 508;
      const cy = 208;
      const r = mini ? 30 : 58;
      const splatPop = mini ? 1 : impactElapsed >= -0.1 ? easeOutBack(clamp((impactElapsed + 0.1) / 0.36, 0, 1)) : 0;

      // Deterministic drip length based on impactElapsed so scrubbing forward/backward works 100% accurately!
      const drips = engineRef.current.drips;
      const dripProgress = mini ? 1 : clamp(impactElapsed / 3.8, 0, 1);

      c.save();
      c.translate(cx, cy);
      c.globalAlpha = clamp(xrayAlpha, 0, 1);

      c.beginPath();
      c.arc(0, 0, r, 0, Math.PI * 2);
      c.fillStyle = '#091122';
      c.shadowColor = 'rgba(167, 139, 250, 0.55)';
      c.shadowBlur = 22;
      c.fill();
      c.lineWidth = 2.6;
      c.strokeStyle = '#A78BFA';
      c.stroke();
      c.shadowBlur = 0;

      // Speedometer dial ticks
      for (let i = 0; i <= 10; i += 1) {
        const ang = Math.PI * 0.78 + (i / 10) * Math.PI * 1.44;
        c.beginPath();
        c.moveTo(Math.cos(ang) * r * 0.72, Math.sin(ang) * r * 0.72);
        c.lineTo(Math.cos(ang) * r * 0.88, Math.sin(ang) * r * 0.88);
        c.strokeStyle = i >= 8 ? '#FB7185' : 'rgba(226, 232, 240, 0.58)';
        c.lineWidth = i % 2 === 0 ? 2 : 1.2;
        c.stroke();
      }

      // Revving speedometer needle
      const needleAng = Math.PI * 1.18 + Math.sin(t * 5.2) * 0.52;
      c.beginPath();
      c.moveTo(0, 0);
      c.lineTo(Math.cos(needleAng) * r * 0.68, Math.sin(needleAng) * r * 0.68);
      c.strokeStyle = '#2DD4BF';
      c.lineWidth = 2.8;
      c.lineCap = 'round';
      c.stroke();

      c.beginPath();
      c.arc(0, 0, 4.5, 0, Math.PI * 2);
      c.fillStyle = '#F8FAFC';
      c.fill();

      // Purple berries + viscous juice drips appear on impact!
      if (splatPop > 0.02) {
        c.save();
        c.scale(splatPop, splatPop);

        c.fillStyle = 'rgba(147, 51, 234, 0.82)';
        c.beginPath();
        c.ellipse(0, -2, r * 0.62, r * 0.44, -0.2, 0, Math.PI * 2);
        c.fill();

        if (!mini) {
          for (let i = 0; i < drips.length; i += 1) {
            const d = drips[i];
            const len = d.maxLen * easeOutCubic(clamp(dripProgress * (1.25 - i * 0.12), 0, 1));
            c.strokeStyle = '#A855F7';
            c.lineWidth = d.w;
            c.lineCap = 'round';
            c.beginPath();
            c.moveTo(d.x, d.y);
            c.lineTo(d.x, d.y + len);
            c.stroke();
            c.beginPath();
            c.arc(d.x, d.y + len, d.w * 0.72, 0, Math.PI * 2);
            c.fillStyle = '#C084FC';
            c.fill();
          }
        }

        const bScale = mini ? 0.52 : 1.05;
        const berryPts = [
          { x: -16 * bScale, y: -12 * bScale, rad: 15 * bScale, col: '#A855F7' },
          { x: 14 * bScale, y: -14 * bScale, rad: 14 * bScale, col: '#9333EA' },
          { x: 0, y: 2 * bScale, rad: 16 * bScale, col: '#C084FC' },
        ];
        c.fillStyle = '#34D399';
        c.beginPath();
        c.ellipse(6 * bScale, -28 * bScale, 12 * bScale, 5 * bScale, -0.45, 0, Math.PI * 2);
        c.fill();

        for (let i = 0; i < berryPts.length; i += 1) {
          const bp = berryPts[i];
          c.beginPath();
          c.arc(bp.x, bp.y, bp.rad, 0, Math.PI * 2);
          c.fillStyle = bp.col;
          c.fill();
          c.beginPath();
          c.arc(bp.x - bp.rad * 0.32, bp.y - bp.rad * 0.32, bp.rad * 0.28, 0, Math.PI * 2);
          c.fillStyle = 'rgba(255,255,255,0.48)';
          c.fill();
        }
        c.restore();
      }
      c.restore();
    };

    // STOP 5: Wild Boar Bursting Out of Open Trunk + Dust Clouds
    const drawWildBoarAnchor = (
      c: CanvasRenderingContext2D,
      impactElapsed: number,
      t: number,
      emitParticles: boolean,
      mini: boolean,
    ) => {
      if (!mini && impactElapsed < -0.25) return;
      const pop = mini ? 1 : easeOutBack(clamp((impactElapsed + 0.25) / 0.45, 0, 1));
      const scale = (mini ? 0.6 : 1.0) * pop;
      const bouncePhase = (t * 3.1) % (Math.PI * 2);
      const leapY = -Math.abs(Math.sin(bouncePhase)) * (mini ? 12 : 30);
      const leapX = Math.sin(bouncePhase) * (mini ? 4 : 12);
      const tilt = Math.cos(bouncePhase) * 0.15;

      const bx = 758 + leapX;
      const by = 186 + leapY;

      if (emitParticles && pop > 0.65 && Math.random() < 0.46 && !prefersReducedMotion) {
        spawnParticle({
          x: 734 + (Math.random() - 0.5) * 36,
          y: 224 + (Math.random() - 0.5) * 14,
          vx: -25 + Math.random() * 120,
          vy: -32 - Math.random() * 68,
          life: 0,
          maxLife: 0.7 + Math.random() * 0.5,
          size: 6 + Math.random() * 10,
          color: 'rgba(148, 163, 184, 0.38)',
          gravity: -18,
          kind: 'dust',
        });
      }

      c.save();
      c.translate(bx, by);
      c.rotate(tilt);
      c.scale(scale, scale);

      c.shadowColor = 'rgba(52, 211, 153, 0.48)';
      c.shadowBlur = 18;

      const legSwing = Math.sin(t * 16) * 0.6;
      c.strokeStyle = '#78350F';
      c.lineWidth = 7;
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(-18, 14);
      c.lineTo(-28 - legSwing * 14, 34);
      c.moveTo(16, 14);
      c.lineTo(26 + legSwing * 14, 34);
      c.stroke();

      const boarGrad = c.createRadialGradient(-6, -6, 6, 0, 2, 34);
      boarGrad.addColorStop(0, '#B45309');
      boarGrad.addColorStop(0.65, '#78350F');
      boarGrad.addColorStop(1, '#451A03');
      c.beginPath();
      c.ellipse(0, 2, 34, 24, 0, 0, Math.PI * 2);
      c.fillStyle = boarGrad;
      c.fill();

      c.shadowBlur = 0;
      c.fillStyle = '#451A03';
      c.beginPath();
      c.moveTo(-22, -16);
      c.lineTo(-14, -27);
      c.lineTo(-6, -19);
      c.lineTo(2, -29);
      c.lineTo(10, -18);
      c.lineTo(18, -24);
      c.lineTo(20, -12);
      c.closePath();
      c.fill();

      c.fillStyle = '#92400E';
      c.beginPath();
      c.moveTo(10, -14);
      c.lineTo(16, -28);
      c.lineTo(22, -12);
      c.closePath();
      c.fill();

      c.beginPath();
      c.ellipse(30, 5, 11, 9, 0.15, 0, Math.PI * 2);
      c.fillStyle = '#D97706';
      c.fill();
      c.fillStyle = '#451A03';
      c.beginPath();
      c.arc(28, 4, 2.2, 0, Math.PI * 2);
      c.arc(34, 5, 2.2, 0, Math.PI * 2);
      c.fill();

      c.strokeStyle = '#FEF3C7';
      c.lineWidth = 4.2;
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(24, 11);
      c.quadraticCurveTo(38, 12, 42, -3);
      c.stroke();

      c.fillStyle = '#F8FAFC';
      c.beginPath();
      c.arc(17, -4, 4.5, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = '#0F172A';
      c.beginPath();
      c.arc(18.5, -4, 2.2, 0, Math.PI * 2);
      c.fill();

      c.strokeStyle = '#92400E';
      c.lineWidth = 3;
      c.beginPath();
      c.moveTo(-32, -2);
      c.quadraticCurveTo(-44, -10 + legSwing * 6, -40, -16);
      c.stroke();
      c.restore();
    };

    // Draw Compartment Pins, Reverse Energy Wave, Periodic Table Stamps & Bottom Legend
    const drawOverlays = (
      c: CanvasRenderingContext2D,
      st: typeof stateRef.current,
      vt: number,
      activeStopIdx: number,
      t: number,
    ) => {
      const isRecap = st.phase === 'video' && vt >= MASTER_CUES.recapStart;
      const isCarIntro = st.phase === 'video' && vt >= MASTER_CUES.carReveal && vt < MASTER_CUES.stop1Start;
      const activeComp =
        st.phase === 'recall'
          ? MEMORY_COMPARTMENTS[BACKWARDS_ORDER[st.recallPos]]
          : st.phase === 'video' && activeStopIdx >= 0
          ? MEMORY_COMPARTMENTS[activeStopIdx]
          : null;

      // Neural path connecting the 5 compartments
      c.save();
      c.beginPath();
      MEMORY_COMPARTMENTS.forEach((comp, idx) => {
        if (idx === 0) c.moveTo(comp.pinX, comp.pinY);
        else c.lineTo(comp.pinX, comp.pinY);
      });
      const isReverseWave = st.phase === 'video' && vt >= MASTER_CUES.backwardsWave;
      c.strokeStyle = isReverseWave ? 'rgba(245, 158, 11, 0.55)' : 'rgba(45, 212, 191, 0.26)';
      c.lineWidth = isReverseWave ? 2.8 : 2;
      c.setLineDash([6, 6]);
      c.lineDashOffset = isReverseWave ? t * 44 : -t * 20;
      c.stroke();
      c.setLineDash([]);
      c.restore();

      // Blazing golden reverse-energy wave racing 5 -> 4 -> 3 -> 2 -> 1!
      let reverseHighlightedId = -1;
      if (isReverseWave) {
        const waveDur = Math.max(1.5, MASTER_CUES.totalDuration - MASTER_CUES.backwardsWave - 0.35);
        const waveNorm = clamp((vt - MASTER_CUES.backwardsWave) / waveDur, 0, 1);
        const segFloat = waveNorm * 4; // 0..4 spanning indices 4 -> 0
        const idxA = Math.max(0, 4 - Math.floor(segFloat));
        const idxB = Math.max(0, idxA - 1);
        const frac = segFloat - Math.floor(segFloat);
        const pA = MEMORY_COMPARTMENTS[idxA];
        const pB = MEMORY_COMPARTMENTS[idxB];
        const wx = lerp(pA.pinX, pB.pinX, frac);
        const wy = lerp(pA.pinY, pB.pinY, frac);
        reverseHighlightedId = MEMORY_COMPARTMENTS[Math.max(0, Math.round(4 - segFloat))].id;

        const cometGrad = c.createRadialGradient(wx, wy, 2, wx, wy, 30);
        cometGrad.addColorStop(0, '#FFFFFF');
        cometGrad.addColorStop(0.35, '#FCD34D');
        cometGrad.addColorStop(1, 'rgba(245, 158, 11, 0)');
        c.fillStyle = cometGrad;
        c.beginPath();
        c.arc(wx, wy, 30, 0, Math.PI * 2);
        c.fill();
      }

      // Draw all 5 numbered pins
      for (let i = 0; i < MEMORY_COMPARTMENTS.length; i += 1) {
        const comp = MEMORY_COMPARTMENTS[i];
        const isActive = activeComp?.id === comp.id;
        const isVisitedVideo = st.phase === 'video' && (vt >= comp.endTime || isRecap);
        const isDockedIntro = isCarIntro && vt >= MASTER_CUES.carReveal + 2.3 + i * 0.72 + 0.65;
        const isAnsweredRecall = st.phase === 'recall' && st.recallAnswers[comp.id] !== undefined;
        const isHovered = engineRef.current.hoveredPin === i;
        const showQuestionMark = st.phase === 'recall' && isActive && !st.recallRevealed;
        const isWaveLit = reverseHighlightedId === comp.id;

        if (isCarIntro && !isDockedIntro) continue;

        c.save();
        if (st.phase === 'video' && activeStopIdx >= 0 && !isActive) {
          c.globalAlpha = isHovered ? 0.85 : 0.25;
        }

        if (isActive || st.phase === 'poster' || st.phase === 'complete' || isRecap || isWaveLit) {
          const pulse = (t * 1.15 + i * 0.22) % 1;
          const ringRgb = showQuestionMark || isWaveLit ? '245, 158, 11' : comp.glowRgb;
          c.beginPath();
          c.arc(comp.pinX, comp.pinY, 15 + pulse * 19, 0, Math.PI * 2);
          c.strokeStyle = `rgba(${ringRgb}, ${(1 - pulse) * (isActive || isWaveLit ? 0.78 : 0.34)})`;
          c.lineWidth = isActive || isWaveLit ? 2.5 : 1.4;
          c.stroke();
        }

        const pinR = isActive || isWaveLit ? 16 : isHovered ? 15 : 13;
        c.beginPath();
        c.arc(comp.pinX, comp.pinY, pinR, 0, Math.PI * 2);
        c.fillStyle =
          showQuestionMark || isWaveLit
            ? '#F59E0B'
            : isActive
            ? comp.accent
            : isAnsweredRecall || st.phase === 'complete' || isRecap
            ? '#34D399'
            : isVisitedVideo || isDockedIntro
            ? '#2DD4BF'
            : '#162238';
        c.fill();
        c.lineWidth = 2.4;
        c.strokeStyle =
          showQuestionMark || isWaveLit
            ? '#FEF08A'
            : isActive
            ? '#FFFFFF'
            : 'rgba(255,255,255,0.34)';
        c.stroke();

        c.fillStyle =
          isActive || isWaveLit || isVisitedVideo || isDockedIntro || isAnsweredRecall || st.phase === 'complete'
            ? '#06151A'
            : '#E2E8F0';
        c.font = '800 13px "Plus Jakarta Sans", system-ui, sans-serif';
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.fillText(showQuestionMark ? '?' : String(comp.id), comp.pinX, comp.pinY + 0.5);

        // Clean bottom legend strip on Recap & Complete Wide Shots (zero overlap with props!)
        if (st.phase === 'complete' || isRecap) {
          const legendX = 148 + i * 166;
          const legendY = 360;
          c.beginPath();
          c.moveTo(comp.pinX, comp.pinY + 15);
          c.lineTo(legendX, legendY - 14);
          c.strokeStyle = `rgba(${comp.glowRgb}, 0.35)`;
          c.lineWidth = 1.2;
          c.stroke();

          drawRoundedRect(c, legendX - 68, legendY - 13, 136, 26, 13);
          c.fillStyle = 'rgba(9, 15, 28, 0.96)';
          c.fill();
          c.strokeStyle = isWaveLit ? '#FCD34D' : comp.accent;
          c.lineWidth = isWaveLit ? 2 : 1.3;
          c.stroke();
          c.fillStyle = '#F8FAFC';
          c.font = '700 11.5px "Plus Jakarta Sans", system-ui, sans-serif';
          c.fillText(`${comp.id}. ${comp.element} (${comp.symbol})`, legendX, legendY + 0.5);
        }
        c.restore();
      }

      // Frame-Accurate Periodic Table Callout Tile stamped on the exact millisecond Liam says the element name!
      if (st.phase === 'video' && activeComp) {
        const badgeElapsed = vt - (activeComp.badgeTime - 0.25);
        if (badgeElapsed > 0) {
          const revealRaw = clamp(badgeElapsed / 0.38, 0, 1);
          const reveal = easeOutBack(revealRaw);
          const cardX = activeComp.cardPos.x;
          const cardY = activeComp.cardPos.y;

          c.save();
          c.beginPath();
          c.moveTo(activeComp.pinX, activeComp.pinY);
          c.lineTo(cardX, cardY);
          c.strokeStyle = `rgba(${activeComp.glowRgb}, ${0.75 * revealRaw})`;
          c.lineWidth = 1.8;
          c.stroke();

          c.translate(cardX, cardY);
          c.scale(reveal, reveal);
          c.globalAlpha = clamp(revealRaw * 1.4, 0, 1);

          const cw = 192;
          const ch = 66;
          drawRoundedRect(c, -cw / 2, -ch / 2, cw, ch, 14);
          c.fillStyle = 'rgba(9, 15, 28, 0.97)';
          c.shadowColor = `rgba(${activeComp.glowRgb}, 0.48)`;
          c.shadowBlur = 24;
          c.fill();
          c.lineWidth = 1.8;
          c.strokeStyle = activeComp.accent;
          c.stroke();
          c.shadowBlur = 0;

          drawRoundedRect(c, -cw / 2 + 10, -ch / 2 + 11, 44, 44, 10);
          c.fillStyle = `rgba(${activeComp.glowRgb}, 0.22)`;
          c.fill();
          c.fillStyle = activeComp.accent;
          c.font = '800 10px "JetBrains Mono", monospace';
          c.textAlign = 'left';
          c.textBaseline = 'top';
          c.fillText(`#${activeComp.atomicNumber}`, -cw / 2 + 15, -ch / 2 + 15);
          c.font = '800 20px "Plus Jakarta Sans", sans-serif';
          c.textAlign = 'center';
          c.textBaseline = 'middle';
          c.fillText(activeComp.symbol, -cw / 2 + 32, -ch / 2 + 39);

          c.textAlign = 'left';
          c.fillStyle = '#FFFFFF';
          c.font = '800 15.5px "Plus Jakarta Sans", sans-serif';
          c.fillText(activeComp.element, -cw / 2 + 64, -ch / 2 + 23);
          c.fillStyle = '#CBD5E1';
          c.font = '600 11.5px "Inter", sans-serif';
          c.fillText(activeComp.cueTitle, -cw / 2 + 64, -ch / 2 + 44);
          c.restore();
        }
      }
    };

    const stepAndDrawParticles = (c: CanvasRenderingContext2D, dt: number) => {
      const pool = engineRef.current.particles;
      for (let i = pool.length - 1; i >= 0; i -= 1) {
        const p = pool[i];
        p.life += dt;
        if (p.life >= p.maxLife) {
          pool.splice(i, 1);
          continue;
        }
        p.vy += p.gravity * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;

        if ((p.kind === 'water' || p.kind === 'berry') && p.y > 343) {
          p.y = 343;
          p.vy *= -0.34;
          p.vx *= 0.72;
        }

        const alpha = 1 - p.life / p.maxLife;
        c.save();
        c.globalAlpha = clamp(alpha, 0, 1);
        c.fillStyle = p.color;
        c.beginPath();
        if (p.kind === 'water') {
          c.ellipse(p.x, p.y, p.size * 1.35, p.size * 0.75, Math.atan2(p.vy, p.vx), 0, Math.PI * 2);
        } else if (p.kind === 'confetti' || p.kind === 'shard') {
          c.translate(p.x, p.y);
          c.rotate(p.life * 8);
          c.fillRect(-p.size, -p.size * 0.5, p.size * 2, p.size);
        } else {
          c.arc(p.x, p.y, p.size * (p.kind === 'dust' ? 1 + p.life * 1.4 : 1), 0, Math.PI * 2);
        }
        c.fill();
        c.restore();
      }

      // Expanding impact shockwave rings
      const waves = engineRef.current.shockwaves;
      for (let i = waves.length - 1; i >= 0; i -= 1) {
        const w = waves[i];
        w.r += (w.maxR - w.r) * Math.min(1, dt * 8.5);
        w.alpha -= dt * 1.75;
        if (w.alpha <= 0.02) {
          waves.splice(i, 1);
          continue;
        }
        c.save();
        c.globalAlpha = clamp(w.alpha, 0, 1);
        c.strokeStyle = w.color;
        c.lineWidth = 2.6;
        c.beginPath();
        c.arc(w.x, w.y, w.r, 0, Math.PI * 2);
        c.stroke();
        c.restore();
      }
    };

    // Check cue crossings to trigger frame-perfect sound effects, shockwaves, camera shake & flashes!
    const handleCueCrossings = (prevT: number, currT: number, sfxOn: boolean) => {
      if (prevT < 0 || currT <= prevT || currT - prevT > 0.7) return;
      const crossed = (cue: number) => prevT < cue && currT >= cue;

      if (crossed(MASTER_CUES.stopReading)) {
        cinemaSfx.play('whoosh', sfxOn);
        spawnBurst(STAGE_W * 0.5, 220, '#2DD4BF', 28, 'shard');
      }
      if (crossed(MASTER_CUES.carReveal)) {
        cinemaSfx.play('carArrive', sfxOn);
      }
      if (crossed(MASTER_CUES.stop1Start)) cinemaSfx.play('whoosh', sfxOn);
      if (crossed(MASTER_CUES.stop1Impact)) {
        cinemaSfx.play('waterSlam', sfxOn);
        if (!prefersReducedMotion) engineRef.current.shake = 10;
        spawnShockwave(168, 292, 92, '#38BDF8');
      }
      if (crossed(MASTER_CUES.stop1Badge)) cinemaSfx.play('badgeStamp', sfxOn);

      if (crossed(MASTER_CUES.stop2Start)) cinemaSfx.play('whoosh', sfxOn);
      if (crossed(MASTER_CUES.stop2Impact)) {
        cinemaSfx.play('balloonLift', sfxOn);
        spawnShockwave(272, 224, 96, '#38BDF8');
      }
      if (crossed(MASTER_CUES.stop2Badge)) cinemaSfx.play('badgeStamp', sfxOn);

      if (crossed(MASTER_CUES.stop3Start)) cinemaSfx.play('whoosh', sfxOn);
      if (crossed(MASTER_CUES.stop3Flash)) {
        cinemaSfx.play('electricFlash', sfxOn);
        if (!prefersReducedMotion) {
          engineRef.current.screenFlash = 0.65;
          engineRef.current.shake = 6;
        }
        spawnShockwave(426, 162, 130, '#FEF08A');
      }
      if (crossed(MASTER_CUES.stop3Badge)) cinemaSfx.play('badgeStamp', sfxOn);

      if (crossed(MASTER_CUES.stop4Start)) cinemaSfx.play('whoosh', sfxOn);
      if (crossed(MASTER_CUES.stop4Impact)) {
        cinemaSfx.play('berrySplat', sfxOn);
        if (!prefersReducedMotion) engineRef.current.shake = 8;
        spawnBurst(508, 208, '#A855F7', 22, 'berry');
        spawnShockwave(508, 208, 86, '#C084FC');
      }
      if (crossed(MASTER_CUES.stop4Badge)) cinemaSfx.play('badgeStamp', sfxOn);

      if (crossed(MASTER_CUES.stop5Start)) {
        cinemaSfx.play('trunkPop', sfxOn);
        if (!prefersReducedMotion) engineRef.current.shake = 7;
      }
      if (crossed(MASTER_CUES.stop5Impact)) {
        spawnShockwave(748, 208, 100, '#34D399');
        spawnBurst(748, 214, '#CBD5E1', 16, 'dust');
      }
      if (crossed(MASTER_CUES.stop5Badge)) cinemaSfx.play('badgeStamp', sfxOn);

      if (crossed(MASTER_CUES.recapStart)) cinemaSfx.play('whoosh', sfxOn);
      if (crossed(MASTER_CUES.backwardsWave)) cinemaSfx.play('badgeStamp', sfxOn);
    };

    // Main 60fps master cinema loop
    const frame = (ts: number) => {
      rafId = requestAnimationFrame(frame);
      if (!isVisible || !ctx) return;

      const dt = lastTs ? Math.min(0.05, (ts - lastTs) / 1000) : 0.016;
      lastTs = ts;

      const eng = engineRef.current;
      const st = stateRef.current;
      const vt = videoTimeRef.current;
      eng.globalTime += dt;

      // Ambient floating dust motes
      for (let i = 0; i < eng.motes.length; i += 1) {
        const m = eng.motes[i];
        m.x += m.vx * dt;
        m.y += m.vy * dt;
        if (m.y < -10) {
          m.y = STAGE_H - 125;
          m.x = Math.random() * STAGE_W;
        }
        if (m.x < -10) m.x = STAGE_W + 10;
        if (m.x > STAGE_W + 10) m.x = -10;
      }

      // Cue-crossing SFX & impact triggers while video plays
      if (st.phase === 'video' && st.isPlaying) {
        handleCueCrossings(eng.prevVideoTime, vt, st.soundEnabled);
        eng.prevVideoTime = vt;
      } else if (st.phase !== 'video') {
        eng.prevVideoTime = -1;
      }

      // Celebration burst during Backwards Recall
      const revealKey = st.phase === 'recall' && st.recallRevealed ? `rev-${st.recallPos}` : '';
      if (revealKey && revealKey !== eng.lastRecallRevealKey) {
        eng.lastRecallRevealKey = revealKey;
        const target = MEMORY_COMPARTMENTS[BACKWARDS_ORDER[st.recallPos]];
        if (st.recallAnswers[target.id]) {
          cinemaSfx.play('recallCorrect', st.soundEnabled);
          spawnBurst(target.pinX, target.pinY + 26, target.accent, 28, 'confetti');
          spawnShockwave(target.pinX, target.pinY + 26, 84, '#34D399');
        } else {
          cinemaSfx.play('recallWrong', st.soundEnabled);
        }
      } else if (!revealKey) {
        eng.lastRecallRevealKey = '';
      }

      const activeStopIdx = st.phase === 'video' ? getActiveStopIndexAtTime(vt) : -1;
      const isRecap = st.phase === 'video' && vt >= MASTER_CUES.recapStart;
      const showCar = st.phase !== 'video' || vt >= MASTER_CUES.carReveal - 0.15;

      const activeComp =
        st.phase === 'recall'
          ? MEMORY_COMPARTMENTS[BACKWARDS_ORDER[st.recallPos]]
          : activeStopIdx >= 0
          ? MEMORY_COMPARTMENTS[activeStopIdx]
          : null;

      // Dynamic driving entrance physics (8.22s -> 10.65s)
      let carDriveX = 0;
      let roadSpeed = 0;
      let brakeGlow = 0;
      let brakeDip = 0;
      if (st.phase === 'video' && vt >= MASTER_CUES.carReveal - 0.15 && vt < MASTER_CUES.carReveal + 2.6) {
        const driveProg = clamp((vt - MASTER_CUES.carReveal) / 2.25, 0, 1);
        const eased = easeOutCubic(driveProg);
        carDriveX = (1 - eased) * 760;
        roadSpeed = Math.pow(1 - driveProg, 1.4);
        eng.wheelAngle -= dt * 15 * roadSpeed;
        if (driveProg > 0.68 && driveProg < 0.98) {
          brakeGlow = Math.sin(((driveProg - 0.68) / 0.3) * Math.PI);
          brakeDip = brakeGlow;
        }
      } else {
        eng.wheelAngle += dt * 0.2;
      }

      // Smooth cinematic dolly-zoom camera
      const targetCam = activeComp ? activeComp.camera : WIDE_CAMERA;
      const camSmooth = 1 - Math.exp(-5.8 * dt);
      eng.camX = lerp(eng.camX, targetCam.x, camSmooth);
      eng.camY = lerp(eng.camY, targetCam.y, camSmooth);
      eng.camZoom = lerp(eng.camZoom, targetCam.zoom, camSmooth);
      eng.shake = Math.max(0, eng.shake - dt * 24);
      eng.screenFlash = Math.max(0, eng.screenFlash - dt * 1.8);

      // Determine active animated anchors
      const showAllLive = st.phase === 'complete' || isRecap;
      const isStopActive = (id: number) =>
        (st.phase === 'video' && activeComp?.id === id) ||
        (st.phase === 'recall' && activeComp?.id === id && st.recallRevealed) ||
        showAllLive;

      const hoodTriggered =
        showAllLive ||
        (st.phase === 'recall' && activeComp?.id === 2 && st.recallRevealed) ||
        (st.phase === 'video' && activeComp?.id === 2 && vt >= MASTER_CUES.stop2Impact - 0.15);

      const trunkTriggered =
        showAllLive ||
        (st.phase === 'recall' && activeComp?.id === 5 && st.recallRevealed) ||
        (st.phase === 'video' && activeComp?.id === 5 && vt >= MASTER_CUES.stop5Start + 0.25);

      const wantHood = hoodTriggered ? (showAllLive ? 0.24 : 0.38) : 0;
      const wantLift = hoodTriggered ? (showAllLive ? 0.32 : 0.84) : 0;
      const wantTrunk = trunkTriggered ? (showAllLive ? 0.56 : 0.94) : 0;
      const wantXray = isStopActive(4) ? 1 : 0;

      const mechSmooth = 1 - Math.exp(-7.0 * dt);
      eng.hoodAngle = lerp(eng.hoodAngle, wantHood, mechSmooth);
      eng.frontLift = lerp(eng.frontLift, wantLift, mechSmooth);
      eng.trunkAngle = lerp(eng.trunkAngle, wantTrunk, mechSmooth);
      eng.xrayAlpha = lerp(eng.xrayAlpha, wantXray, mechSmooth);

      const scaleX = canvas.width / STAGE_W;
      const scaleY = canvas.height / STAGE_H;

      ctx.save();
      ctx.setTransform(scaleX, 0, 0, scaleY, 0, 0);

      const glowRgb = activeComp ? activeComp.glowRgb : '45, 212, 191';
      drawStudioBackdrop(
        ctx,
        glowRgb,
        activeComp ? activeComp.pinX : STAGE_W * 0.5,
        activeComp ? activeComp.pinY : STAGE_H * 0.44,
        eng.globalTime,
        roadSpeed,
      );

      // Act 1 Opening Scene (Textbook blank-out -> STOP READING / START SEEING)
      if (st.phase === 'video' && vt < MASTER_CUES.carReveal + 0.45) {
        drawAct1Opening(ctx, vt, eng.globalTime);
      }

      // Main Car & Interactive World
      if (showCar) {
        const shakeX = eng.shake > 0 ? (Math.random() - 0.5) * eng.shake : 0;
        const shakeY = eng.shake > 0 ? (Math.random() - 0.5) * eng.shake : 0;
        ctx.save();
        ctx.translate(STAGE_W * 0.5 + shakeX, STAGE_H * 0.5 + shakeY);
        ctx.scale(eng.camZoom, eng.camZoom);
        ctx.translate(-eng.camX, -eng.camY);

        // Car + Anchors shifted -26px vertically so bottom safe zone stays wide open for subtitles!
        ctx.save();
        ctx.translate(carDriveX, -26);

        drawCar(
          ctx,
          eng.hoodAngle,
          eng.frontLift,
          eng.trunkAngle,
          eng.wheelAngle,
          brakeGlow,
          brakeDip,
          eng.globalTime,
          activeComp ? activeComp.id : 0,
        );

        const isMini = showAllLive;
        if (isStopActive(1)) {
          const imp = st.phase === 'video' ? vt - MASTER_CUES.stop1Impact : 2;
          drawFireHydrantAnchor(ctx, imp, eng.globalTime, !isMini || Math.random() < 0.35, isMini);
        }
        if (isStopActive(2)) {
          const imp = st.phase === 'video' ? vt - MASTER_CUES.stop2Impact : 2;
          drawHeliumBalloonsAnchor(ctx, imp, eng.globalTime, eng.hoodAngle, !isMini, isMini);
        }
        if (isStopActive(3)) {
          const imp = st.phase === 'video' ? vt - MASTER_CUES.stop3Impact : 2;
          const fl = st.phase === 'video' ? vt - MASTER_CUES.stop3Flash : 2;
          drawLightBulbAnchor(ctx, imp, fl, eng.globalTime, !isMini, isMini);
        }
        if (isStopActive(4) || eng.xrayAlpha > 0.04) {
          const imp = st.phase === 'video' ? vt - MASTER_CUES.stop4Impact : 2;
          drawBerriesDashboardAnchor(ctx, imp, eng.globalTime, eng.xrayAlpha, isMini);
        }
        if (isStopActive(5)) {
          const imp = st.phase === 'video' ? vt - MASTER_CUES.stop5Impact : 2;
          drawWildBoarAnchor(ctx, imp, eng.globalTime, !isMini, isMini);
        }

        stepAndDrawParticles(ctx, dt);
        ctx.restore();

        // Neon orbs docking onto car compartments during Act 1 Car Reveal
        if (st.phase === 'video' && vt >= MASTER_CUES.carReveal && vt < MASTER_CUES.stop1Start + 0.2) {
          drawOrbDockingSequence(ctx, vt);
        }

        // Hotspot pins, reverse energy wave & Periodic Table stamps
        if (carDriveX < 8) {
          drawOverlays(ctx, st, vt, activeStopIdx, eng.globalTime);
        }

        ctx.restore();
      } else {
        // Draw shatter particles during Act 1 before car arrives
        stepAndDrawParticles(ctx, dt);
      }

      // Full-frame white-gold blinding electric flash bloom (Stop 3)
      if (eng.screenFlash > 0.01) {
        ctx.fillStyle = `rgba(254, 249, 195, ${eng.screenFlash * 0.52})`;
        ctx.fillRect(0, 0, STAGE_W, STAGE_H);
      }

      // Cinema vignette + subtle bottom subtitle readability gradient
      const bottomShade = ctx.createLinearGradient(0, STAGE_H - 115, 0, STAGE_H);
      bottomShade.addColorStop(0, 'rgba(6, 10, 19, 0)');
      bottomShade.addColorStop(1, 'rgba(6, 10, 19, 0.84)');
      ctx.fillStyle = bottomShade;
      ctx.fillRect(0, STAGE_H - 115, STAGE_W, 115);

      ctx.restore();
    };

    rafId = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(rafId);
      resizeObserver?.disconnect();
      intersectionObserver?.disconnect();
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [videoTimeRef]);

  // Interactive hit-testing for clicking car hotspot pins during video playback
  const getWorldCoords = (event: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const sx = ((event.clientX - rect.left) / rect.width) * STAGE_W;
    const sy = ((event.clientY - rect.top) / rect.height) * STAGE_H;
    const eng = engineRef.current;
    return {
      wx: (sx - STAGE_W * 0.5) / eng.camZoom + eng.camX,
      wy: (sy - STAGE_H * 0.5) / eng.camZoom + eng.camY,
    };
  };

  const handlePointerMove = (event: React.MouseEvent<HTMLCanvasElement>) => {
    if (stateRef.current.phase !== 'video' || videoTimeRef.current < MASTER_CUES.carReveal + 2.5) {
      engineRef.current.hoveredPin = -1;
      return;
    }
    const coords = getWorldCoords(event);
    if (!coords) return;
    let found = -1;
    for (let i = 0; i < MEMORY_COMPARTMENTS.length; i += 1) {
      const comp = MEMORY_COMPARTMENTS[i];
      if (Math.hypot(coords.wx - comp.pinX, coords.wy - comp.pinY) <= 28) {
        found = i;
        break;
      }
    }
    engineRef.current.hoveredPin = found;
    if (canvasRef.current) {
      canvasRef.current.style.cursor = found >= 0 ? 'pointer' : 'pointer';
    }
  };

  const handleCanvasClick = (event: React.MouseEvent<HTMLCanvasElement>) => {
    if (stateRef.current.phase !== 'video' || !onSelectCompartment) return;
    if (videoTimeRef.current < MASTER_CUES.carReveal + 2.5) return;
    const coords = getWorldCoords(event);
    if (!coords) return;
    for (let i = 0; i < MEMORY_COMPARTMENTS.length; i += 1) {
      const comp = MEMORY_COMPARTMENTS[i];
      if (Math.hypot(coords.wx - comp.pinX, coords.wy - comp.pinY) <= 28) {
        event.stopPropagation();
        onSelectCompartment(i);
        break;
      }
    }
  };

  return (
    <div ref={containerRef} className="ml-canvas-host">
      <canvas
        ref={canvasRef}
        className="ml-cinema-canvas"
        onMouseMove={handlePointerMove}
        onMouseLeave={() => {
          engineRef.current.hoveredPin = -1;
        }}
        onClick={handleCanvasClick}
        role="img"
        aria-label="Animated visual memory video teaching the first five chemistry elements on a car"
      />
    </div>
  );
};
