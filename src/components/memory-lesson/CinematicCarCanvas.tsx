import React, { useEffect, useRef } from 'react';
import {
  BACKWARDS_ORDER,
  MEMORY_COMPARTMENTS,
  STAGE_H,
  STAGE_W,
  WIDE_CAMERA,
  type LessonPhase,
} from './lessonData';

export interface CinematicCarCanvasProps {
  phase: LessonPhase;
  stepIdx: number;
  recallPos: number;
  isPlaying: boolean;
  /** Mutable ref holding normalized progress [0..1] of the current clip (updated at 60fps without React re-renders) */
  clipProgressRef: React.MutableRefObject<number>;
  /** Map of compartment id (1..5) -> whether answered during backwards recall */
  recallAnswers: Record<number, boolean>;
  /** Whether the currently tested recall compartment has just been answered */
  recallRevealed: boolean;
  /** Optional click handler to jump to a compartment pin (0..4) */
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
  kind: 'water' | 'spark' | 'berry' | 'dust' | 'confetti' | 'lift';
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
  stepIdx,
  recallPos,
  isPlaying,
  clipProgressRef,
  recallAnswers,
  recallRevealed,
  onSelectCompartment,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  // Mirror latest React props into a single ref so the 60fps loop never restarts or causes re-renders
  const stateRef = useRef({
    phase,
    stepIdx,
    recallPos,
    isPlaying,
    recallAnswers,
    recallRevealed,
  });

  useEffect(() => {
    stateRef.current = {
      phase,
      stepIdx,
      recallPos,
      isPlaying,
      recallAnswers,
      recallRevealed,
    };
  }, [phase, stepIdx, recallPos, isPlaying, recallAnswers, recallRevealed]);

  // Persistent mutable physics/camera engine state
  const engineRef = useRef({
    camX: WIDE_CAMERA.x,
    camY: WIDE_CAMERA.y,
    camZoom: WIDE_CAMERA.zoom,
    shake: 0,
    hoodAngle: 0,
    frontLift: 0,
    trunkAngle: 0,
    xrayAlpha: 0,
    sceneTime: 0,
    globalTime: 0,
    lastSceneKey: '',
    lastRecallRevealKey: '',
    hoveredPin: -1,
    particles: [] as Particle[],
    motes: Array.from({ length: 28 }, () => ({
      x: Math.random() * STAGE_W,
      y: Math.random() * (STAGE_H - 90),
      vx: (Math.random() - 0.5) * 14,
      vy: -4 - Math.random() * 10,
      r: 0.9 + Math.random() * 1.8,
      alpha: 0.12 + Math.random() * 0.25,
    })) as AmbientMote[],
    drips: [
      { x: -18, y: -6, len: 0, maxLen: 36, speed: 14, w: 4.5 },
      { x: -4, y: -12, len: 0, maxLen: 46, speed: 18, w: 5.5 },
      { x: 11, y: -8, len: 0, maxLen: 32, speed: 12, w: 4 },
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

    // Retina DPR sync (capped at 2x for 60fps efficiency on mobile & 4K screens)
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

    // Helper: spawn particles capped at 150 for guaranteed smooth 60fps everywhere
    const spawnParticle = (p: Particle) => {
      const pool = engineRef.current.particles;
      if (pool.length >= 150) {
        pool.shift();
      }
      pool.push(p);
    };

    const spawnCelebrationBurst = (cx: number, cy: number, accent: string) => {
      const colors = [accent, '#2DD4BF', '#F8FAFC', '#FCD34D', '#34D399'];
      for (let i = 0; i < 28; i += 1) {
        const angle = (Math.PI * 2 * i) / 28 + (Math.random() - 0.5) * 0.25;
        const speed = 90 + Math.random() * 190;
        spawnParticle({
          x: cx,
          y: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 60,
          life: 0,
          maxLife: 0.75 + Math.random() * 0.5,
          size: 2.5 + Math.random() * 3.5,
          color: colors[i % colors.length],
          gravity: 260,
          kind: 'confetti',
        });
      }
    };

    // Draw the Studio Lighting, Perspective Floor Grid & Ambient Particles
    const drawStudioBackdrop = (
      c: CanvasRenderingContext2D,
      glowRgb: string,
      spotlightX: number,
      spotlightY: number,
      t: number,
    ) => {
      // Base deep midnight gradient
      const bgGrad = c.createRadialGradient(
        spotlightX,
        spotlightY - 20,
        24,
        STAGE_W * 0.5,
        STAGE_H * 0.5,
        STAGE_W * 0.72,
      );
      bgGrad.addColorStop(0, `rgba(${glowRgb}, 0.22)`);
      bgGrad.addColorStop(0.42, '#101A2F');
      bgGrad.addColorStop(1, '#080D18');
      c.fillStyle = bgGrad;
      c.fillRect(0, 0, STAGE_W, STAGE_H);

      // Subtle horizon glow band
      const horizonY = 326;
      const horizGrad = c.createLinearGradient(0, horizonY - 30, 0, STAGE_H);
      horizGrad.addColorStop(0, 'rgba(45, 212, 191, 0)');
      horizGrad.addColorStop(0.22, `rgba(${glowRgb}, 0.11)`);
      horizGrad.addColorStop(0.26, 'rgba(12, 20, 36, 0.92)');
      horizGrad.addColorStop(1, '#060A13');
      c.fillStyle = horizGrad;
      c.fillRect(0, horizonY - 30, STAGE_W, STAGE_H - horizonY + 30);

      // Perspective studio grid on the floor
      c.save();
      c.strokeStyle = 'rgba(148, 163, 184, 0.08)';
      c.lineWidth = 1;
      for (let i = 0; i <= 5; i += 1) {
        const y = horizonY + Math.pow(i / 5, 1.6) * (STAGE_H - horizonY);
        c.beginPath();
        c.moveTo(0, y);
        c.lineTo(STAGE_W, y);
        c.stroke();
      }
      const vanishX = STAGE_W * 0.5;
      for (let i = -8; i <= 8; i += 1) {
        c.beginPath();
        c.moveTo(vanishX + i * 44, horizonY);
        c.lineTo(vanishX + i * 155, STAGE_H + 10);
        c.stroke();
      }

      // Crisp studio floor line
      const lineGrad = c.createLinearGradient(80, horizonY, STAGE_W - 80, horizonY);
      lineGrad.addColorStop(0, 'rgba(45, 212, 191, 0)');
      lineGrad.addColorStop(0.5, `rgba(${glowRgb}, 0.45)`);
      lineGrad.addColorStop(1, 'rgba(45, 212, 191, 0)');
      c.strokeStyle = lineGrad;
      c.lineWidth = 1.5;
      c.beginPath();
      c.moveTo(60, horizonY);
      c.lineTo(STAGE_W - 60, horizonY);
      c.stroke();

      // Ambient drifting studio dust motes
      const motes = engineRef.current.motes;
      for (let i = 0; i < motes.length; i += 1) {
        const m = motes[i];
        const pulse = 0.65 + 0.35 * Math.sin(t * 1.8 + i);
        c.fillStyle = `rgba(226, 232, 240, ${m.alpha * pulse})`;
        c.beginPath();
        c.arc(m.x, m.y, m.r, 0, Math.PI * 2);
        c.fill();
      }
      c.restore();
    };

    // Draw a stylized luxury wheel with spinning/metallic spokes
    const drawWheel = (c: CanvasRenderingContext2D, cx: number, cy: number, radius: number, rot: number) => {
      c.save();
      c.translate(cx, cy);

      // Tire outer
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

      // Alloy rim
      const rimR = radius * 0.62;
      c.beginPath();
      c.arc(0, 0, rimR, 0, Math.PI * 2);
      c.fillStyle = '#0F172A';
      c.fill();
      c.lineWidth = 2;
      c.strokeStyle = 'rgba(148, 163, 184, 0.45)';
      c.stroke();

      // 5 twin-spokes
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

      // Teal caliper & center hub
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

    // Draw the Mechanically Articulated Lucid Fastback Car
    const drawCar = (
      c: CanvasRenderingContext2D,
      hoodAngle: number,
      frontLift: number,
      trunkAngle: number,
      t: number,
      activeId: number,
    ) => {
      const groundY = 344;

      // Ground contact shadow (shrinks subtly under front wheel when helium balloons lift the car!)
      c.save();
      const shadowGrad = c.createRadialGradient(480, groundY + 4, 40, 480, groundY + 4, 340);
      shadowGrad.addColorStop(0, 'rgba(0, 0, 0, 0.72)');
      shadowGrad.addColorStop(0.75, 'rgba(0, 0, 0, 0.34)');
      shadowGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      c.fillStyle = shadowGrad;
      c.beginPath();
      c.ellipse(480, groundY + 5, 336, 18, 0, 0, Math.PI * 2);
      c.fill();

      // Subtle teal underglow strip
      const glowGrad = c.createLinearGradient(200, groundY, 760, groundY);
      glowGrad.addColorStop(0, 'rgba(45, 212, 191, 0)');
      glowGrad.addColorStop(0.5, 'rgba(45, 212, 191, 0.2)');
      glowGrad.addColorStop(1, 'rgba(45, 212, 191, 0)');
      c.fillStyle = glowGrad;
      c.fillRect(210, groundY - 1, 540, 4);
      c.restore();

      // Pivot the car body around the rear axle (676, 316) so helium balloons smoothly lift the front!
      c.save();
      const rearAxleX = 676;
      const rearAxleY = 316;
      const liftRad = frontLift * 0.082; // counter-clockwise tilt lifting the nose
      c.translate(rearAxleX, rearAxleY);
      c.rotate(liftRad);
      c.translate(-rearAxleX, -rearAxleY);

      // Headlight volumetric cone projecting left
      c.save();
      const beamGrad = c.createLinearGradient(184, 274, 24, 290);
      beamGrad.addColorStop(0, 'rgba(253, 230, 138, 0.32)');
      beamGrad.addColorStop(0.6, 'rgba(253, 230, 138, 0.07)');
      beamGrad.addColorStop(1, 'rgba(253, 230, 138, 0)');
      c.fillStyle = beamGrad;
      c.beginPath();
      c.moveTo(186, 266);
      c.lineTo(28, 226);
      c.lineTo(28, 332);
      c.lineTo(186, 286);
      c.closePath();
      c.fill();
      c.restore();

      // Main sculpted fastback chassis
      c.save();
      const bodyGrad = c.createLinearGradient(170, 165, 790, 330);
      bodyGrad.addColorStop(0, '#243552');
      bodyGrad.addColorStop(0.35, '#192740');
      bodyGrad.addColorStop(0.7, '#132036');
      bodyGrad.addColorStop(1, '#0F1A2E');

      c.beginPath();
      // Start front bumper bottom
      c.moveTo(186, 314);
      // Front chin + grille curve
      c.quadraticCurveTo(166, 312, 168, 286);
      c.quadraticCurveTo(172, 256, 204, 246);
      // Hood deck line (under hinged hood)
      c.lineTo(354, 224);
      // Sweeping windshield A-pillar
      c.quadraticCurveTo(418, 168, 476, 158);
      // Sleek coupe roofline
      c.lineTo(598, 158);
      // Fastback rear glass slope
      c.quadraticCurveTo(654, 162, 704, 212);
      // Rear trunk deck (under hinged trunk lid)
      c.lineTo(768, 226);
      c.quadraticCurveTo(790, 234, 792, 268);
      c.quadraticCurveTo(794, 306, 768, 314);
      // Bottom sill line
      c.lineTo(186, 314);
      c.closePath();

      c.fillStyle = bodyGrad;
      c.fill();
      c.lineWidth = 2.2;
      c.strokeStyle = 'rgba(226, 232, 240, 0.24)';
      c.stroke();

      // Animated studio rim-light reflection sweeping gently across chassis
      c.clip();
      const sweepX = ((t * 110) % 1080) - 180;
      const sweepGrad = c.createLinearGradient(sweepX - 90, 140, sweepX + 90, 320);
      sweepGrad.addColorStop(0, 'rgba(255,255,255,0)');
      sweepGrad.addColorStop(0.5, 'rgba(45, 212, 191, 0.11)');
      sweepGrad.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = sweepGrad;
      c.fillRect(150, 145, 660, 180);

      // Character shoulder crease line
      c.beginPath();
      c.moveTo(214, 268);
      c.quadraticCurveTo(465, 248, 774, 256);
      c.strokeStyle = 'rgba(255,255,255,0.12)';
      c.lineWidth = 2;
      c.stroke();
      c.restore();

      // Front Grille Recess (#1)
      c.save();
      drawRoundedRect(c, 168, 282, 34, 24, 6);
      c.fillStyle = '#090F1B';
      c.fill();
      c.strokeStyle = activeId === 1 ? 'rgba(251, 113, 133, 0.85)' : 'rgba(148, 163, 184, 0.28)';
      c.lineWidth = 1.6;
      c.stroke();
      // Horizontal grille slats
      c.strokeStyle = 'rgba(148, 163, 184, 0.25)';
      c.lineWidth = 1.2;
      for (let sy = 288; sy <= 300; sy += 6) {
        c.beginPath();
        c.moveTo(172, sy);
        c.lineTo(198, sy);
        c.stroke();
      }
      c.restore();

      // Articulated Front Hood Panel (#2) — hinges upward around (354, 224)
      c.save();
      if (hoodAngle > 0.02) {
        // Reveal warm teal engine bay glow underneath
        c.beginPath();
        c.moveTo(206, 246);
        c.lineTo(354, 224);
        c.lineTo(354, 248);
        c.lineTo(206, 256);
        c.closePath();
        c.fillStyle = 'rgba(56, 189, 248, 0.22)';
        c.fill();
      }
      c.translate(354, 224);
      c.rotate(hoodAngle); // positive rotates front-left end UP!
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
      c.strokeStyle = activeId === 2 ? 'rgba(56, 189, 248, 0.9)' : 'rgba(226, 232, 240, 0.35)';
      c.lineWidth = 1.8;
      c.stroke();
      c.restore();

      // Articulated Rear Trunk Lid (#5) — hinges upward around (692, 212)
      c.save();
      if (trunkAngle > 0.02) {
        // Reveal dark trunk interior cavity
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
      c.rotate(-trunkAngle); // negative rotates rear-right lid UP!
      c.beginPath();
      c.moveTo(0, 0);
      c.lineTo(80, 15);
      c.lineTo(76, 23);
      c.lineTo(0, 8);
      c.closePath();
      c.fillStyle = '#2B4063';
      c.fill();
      c.strokeStyle = activeId === 5 ? 'rgba(52, 211, 153, 0.9)' : 'rgba(226, 232, 240, 0.35)';
      c.lineWidth = 1.8;
      c.stroke();
      c.restore();

      // Windshield & Cabin Glass (#3 & #4)
      c.save();
      // Front Windshield glass
      c.beginPath();
      c.moveTo(372, 222);
      c.quadraticCurveTo(426, 174, 478, 166);
      c.lineTo(524, 166);
      c.lineTo(516, 224);
      c.closePath();
      const glassGrad = c.createLinearGradient(372, 166, 524, 224);
      glassGrad.addColorStop(0, activeId === 3 ? 'rgba(245, 158, 11, 0.36)' : 'rgba(56, 189, 248, 0.24)');
      glassGrad.addColorStop(0.55, '#0C1628');
      glassGrad.addColorStop(1, '#09101E');
      c.fillStyle = glassGrad;
      c.fill();
      c.strokeStyle = activeId === 3 ? 'rgba(252, 211, 77, 0.85)' : 'rgba(125, 211, 252, 0.38)';
      c.lineWidth = 1.6;
      c.stroke();

      // Rear passenger window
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

      // Subtle steering wheel & dash silhouette inside front cabin
      c.strokeStyle = 'rgba(148, 163, 184, 0.32)';
      c.lineWidth = 2.4;
      c.beginPath();
      c.moveTo(468, 222);
      c.lineTo(486, 202);
      c.stroke();
      c.beginPath();
      c.ellipse(490, 200, 5, 11, -0.35, 0, Math.PI * 2);
      c.stroke();
      c.restore();

      // Crisp LED Headlight & Red Taillight
      c.save();
      c.fillStyle = '#FEF08A';
      c.shadowColor = '#FDE047';
      c.shadowBlur = 14;
      drawRoundedRect(c, 182, 260, 32, 9, 4);
      c.fill();

      c.fillStyle = '#FB7185';
      c.shadowColor = '#F43F5E';
      c.shadowBlur = 12;
      drawRoundedRect(c, 764, 246, 24, 10, 4);
      c.fill();
      c.restore();

      // Door handle accent
      c.fillStyle = 'rgba(226, 232, 240, 0.36)';
      drawRoundedRect(c, 536, 244, 24, 4, 2);
      c.fill();

      // Wheel arches cutout + Wheels
      const wheelRot = t * 0.25;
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
    // 5 BESPOKE MOTION GRAPHICS ANCHOR ANIMATIONS
    // =========================================================================

    // STOP 1: Red Fire Hydrant + Real Ballistic Water Spray Physics
    const drawFireHydrantAnchor = (
      c: CanvasRenderingContext2D,
      enterProgress: number,
      t: number,
      emitParticles: boolean,
      mini: boolean,
    ) => {
      const pop = easeOutBack(clamp(enterProgress * 2.4, 0, 1));
      const scale = (mini ? 0.62 : 1.0) * pop;
      const hx = 146;
      const hy = 292;

      if (emitParticles && pop > 0.7 && !prefersReducedMotion) {
        // High-pressure water jet shooting straight into the car grille + left fountain!
        for (let i = 0; i < 3; i += 1) {
          spawnParticle({
            x: hx + 20 * scale,
            y: hy - 4 * scale + (Math.random() - 0.5) * 6,
            vx: 155 + Math.random() * 90,
            vy: -45 - Math.random() * 65,
            life: 0,
            maxLife: 0.45 + Math.random() * 0.35,
            size: 2.2 + Math.random() * 3.2,
            color: i === 0 ? '#E0F2FE' : '#38BDF8',
            gravity: 340,
            kind: 'water',
          });
        }
        // Left nozzle spray
        spawnParticle({
          x: hx - 20 * scale,
          y: hy - 4 * scale,
          vx: -115 - Math.random() * 70,
          vy: -60 - Math.random() * 55,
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
      // Pressurized vibrating wobble
      const wobble = Math.sin(t * 28) * (mini ? 0.015 : 0.032) * pop;
      c.rotate(wobble);
      c.scale(scale, scale);

      // Hydrant soft glow
      c.shadowColor = 'rgba(251, 113, 133, 0.5)';
      c.shadowBlur = 18;

      // Base flange
      drawRoundedRect(c, -22, 24, 44, 10, 4);
      c.fillStyle = '#9F1239';
      c.fill();

      // Main cylinder body
      const bodyGrad = c.createLinearGradient(-16, -24, 18, 24);
      bodyGrad.addColorStop(0, '#FB7185');
      bodyGrad.addColorStop(0.55, '#E11D48');
      bodyGrad.addColorStop(1, '#9F1239');
      drawRoundedRect(c, -16, -22, 32, 48, 6);
      c.fillStyle = bodyGrad;
      c.fill();

      // Dome cap
      c.beginPath();
      c.arc(0, -22, 17, Math.PI, 0);
      c.closePath();
      c.fillStyle = '#F43F5E';
      c.fill();

      // Top nut
      drawRoundedRect(c, -5, -45, 10, 8, 3);
      c.fillStyle = '#FECDD3';
      c.fill();

      // Side nozzles
      drawRoundedRect(c, -25, -11, 10, 12, 3);
      drawRoundedRect(c, 15, -11, 10, 12, 3);
      c.fillStyle = '#FDA4AF';
      c.fill();

      // Center specular highlight stripe
      c.shadowBlur = 0;
      c.fillStyle = 'rgba(255,255,255,0.28)';
      drawRoundedRect(c, -9, -16, 5, 34, 2.5);
      c.fill();

      // Pressurized water jet core ribbons
      c.strokeStyle = 'rgba(125, 211, 252, 0.85)';
      c.lineWidth = 4;
      c.lineCap = 'round';
      const wave = Math.sin(t * 22) * 3;
      c.beginPath();
      c.moveTo(24, -5);
      c.quadraticCurveTo(42, -14 + wave, 56, -2 - wave);
      c.stroke();

      c.beginPath();
      c.moveTo(-24, -5);
      c.quadraticCurveTo(-40, -14 - wave, -52, 2 + wave);
      c.stroke();

      c.restore();
    };

    // STOP 2: 5 Iridescent Floating Helium Balloons Yanking the Car Hood Skyward
    const drawHeliumBalloonsAnchor = (
      c: CanvasRenderingContext2D,
      enterProgress: number,
      t: number,
      hoodAngle: number,
      emitParticles: boolean,
      mini: boolean,
    ) => {
      const pop = easeOutBack(clamp(enterProgress * 2.2, 0, 1));
      const scale = (mini ? 0.64 : 1.0) * pop;
      // Compute actual hood latch anchor point as hood lifts open
      const hoodLen = 112;
      const anchorX = 354 - Math.cos(hoodAngle) * hoodLen;
      const anchorY = 224 - Math.sin(hoodAngle) * hoodLen + 14;

      if (emitParticles && pop > 0.7 && Math.random() < 0.35 && !prefersReducedMotion) {
        spawnParticle({
          x: anchorX + (Math.random() - 0.5) * 90,
          y: anchorY - 20 - Math.random() * 80,
          vx: (Math.random() - 0.5) * 16,
          vy: -38 - Math.random() * 44,
          life: 0,
          maxLife: 0.9 + Math.random() * 0.5,
          size: 2 + Math.random() * 2.4,
          color: '#7DD3FC',
          gravity: -15,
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
        const swayX = Math.sin(t * 2.4 + b.phase) * 7 * scale;
        const bobY = Math.cos(t * 3.1 + b.phase) * 6 * scale;
        const bx = anchorX + b.ox * scale + swayX;
        const by = anchorY + b.oy * scale + bobY;

        // Taut curved balloon string pulling from the hood latch
        c.beginPath();
        c.moveTo(anchorX, anchorY);
        c.quadraticCurveTo(
          (anchorX + bx) * 0.5 + swayX * 0.4,
          (anchorY + by) * 0.5,
          bx,
          by + b.ry * scale,
        );
        c.strokeStyle = 'rgba(226, 232, 240, 0.55)';
        c.lineWidth = 1.4;
        c.stroke();

        // Balloon body with glossy 3D radial highlight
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
        c.shadowColor = 'rgba(56, 189, 248, 0.35)';
        c.shadowBlur = 14;
        c.fill();

        // Knot triangle at base
        c.shadowBlur = 0;
        c.beginPath();
        c.moveTo(-4 * scale, b.ry * scale - 1);
        c.lineTo(4 * scale, b.ry * scale - 1);
        c.lineTo(0, b.ry * scale + 5 * scale);
        c.closePath();
        c.fillStyle = b.c2;
        c.fill();

        // Specular reflection arc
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
        c.fillStyle = 'rgba(255,255,255,0.42)';
        c.fill();
        c.restore();
      }
      c.restore();
    };

    // STOP 3: Blinding Electric Light Bulb + Rotating God-Rays + Crackling Arcs
    const drawLightBulbAnchor = (
      c: CanvasRenderingContext2D,
      enterProgress: number,
      t: number,
      emitParticles: boolean,
      mini: boolean,
    ) => {
      const pop = easeOutBack(clamp(enterProgress * 2.4, 0, 1));
      const scale = (mini ? 0.62 : 1.0) * pop;
      const bx = 426;
      const by = 162;
      const pulse = 0.85 + 0.15 * Math.sin(t * 14);

      if (emitParticles && pop > 0.7 && Math.random() < 0.45 && !prefersReducedMotion) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 70 + Math.random() * 120;
        spawnParticle({
          x: bx + Math.cos(ang) * 24 * scale,
          y: by - 10 * scale + Math.sin(ang) * 24 * scale,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          life: 0,
          maxLife: 0.35 + Math.random() * 0.3,
          size: 1.8 + Math.random() * 2.2,
          color: '#FEF08A',
          gravity: 90,
          kind: 'spark',
        });
      }

      c.save();
      c.translate(bx, by);
      c.scale(scale, scale);

      // Volumetric golden bloom halo
      const halo = c.createRadialGradient(0, -10, 6, 0, -10, 96 * pulse);
      halo.addColorStop(0, 'rgba(254, 240, 138, 0.75)');
      halo.addColorStop(0.45, 'rgba(245, 158, 11, 0.25)');
      halo.addColorStop(1, 'rgba(245, 158, 11, 0)');
      c.fillStyle = halo;
      c.beginPath();
      c.arc(0, -10, 96 * pulse, 0, Math.PI * 2);
      c.fill();

      // Rotating volumetric god-rays
      c.save();
      c.translate(0, -10);
      c.rotate(t * 0.55);
      for (let i = 0; i < 10; i += 1) {
        c.rotate((Math.PI * 2) / 10);
        c.beginPath();
        c.moveTo(0, -34);
        c.lineTo(-5, -62 * pulse);
        c.lineTo(5, -62 * pulse);
        c.closePath();
        c.fillStyle = 'rgba(254, 243, 199, 0.26)';
        c.fill();
      }
      c.restore();

      // Bulb glass silhouette
      c.beginPath();
      c.arc(0, -12, 26, Math.PI * 0.78, Math.PI * 2.22);
      c.quadraticCurveTo(16, 12, 13, 21);
      c.lineTo(-13, 21);
      c.quadraticCurveTo(-16, 12, -20, 4);
      c.closePath();

      const bulbGrad = c.createRadialGradient(-6, -18, 4, 0, -8, 30);
      bulbGrad.addColorStop(0, '#FFFFFF');
      bulbGrad.addColorStop(0.45, '#FDE047');
      bulbGrad.addColorStop(1, '#D97706');
      c.fillStyle = bulbGrad;
      c.shadowColor = '#F59E0B';
      c.shadowBlur = 24;
      c.fill();

      // Glowing zigzag filament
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

      // Threaded metallic screw base
      drawRoundedRect(c, -12, 22, 24, 6, 2.5);
      c.fillStyle = '#94A3B8';
      c.fill();
      drawRoundedRect(c, -10, 30, 20, 5, 2.5);
      c.fillStyle = '#64748B';
      c.fill();

      // Procedural crackling lightning arc around glass
      if (!mini && Math.sin(t * 24) > -0.2) {
        c.strokeStyle = '#FEF9C3';
        c.lineWidth = 1.6;
        c.beginPath();
        const a0 = (t * 3.2) % (Math.PI * 2);
        for (let s = 0; s <= 4; s += 1) {
          const ang = a0 + s * 0.35;
          const rr = 33 + (s % 2 === 0 ? 5 : -3);
          const lx = Math.cos(ang) * rr;
          const ly = -10 + Math.sin(ang) * rr;
          if (s === 0) c.moveTo(lx, ly);
          else c.lineTo(lx, ly);
        }
        c.stroke();
      }

      c.restore();
    };

    // STOP 4: X-Ray Speedometer Portal + Squished Purple Berries & Viscous Drips
    const drawBerriesDashboardAnchor = (
      c: CanvasRenderingContext2D,
      enterProgress: number,
      t: number,
      xrayAlpha: number,
      emitParticles: boolean,
      mini: boolean,
    ) => {
      const pop = easeOutBack(clamp(enterProgress * 2.2, 0, 1));
      const cx = 508;
      const cy = 208;
      const r = mini ? 30 : 54;

      // Update oozing drips
      const drips = engineRef.current.drips;
      if (pop > 0.6) {
        for (let i = 0; i < drips.length; i += 1) {
          if (drips[i].len < drips[i].maxLen) {
            drips[i].len = Math.min(drips[i].maxLen, drips[i].len + 0.38 * (drips[i].speed / 14));
          }
        }
      }

      if (emitParticles && enterProgress > 0.14 && enterProgress < 0.24 && !prefersReducedMotion) {
        for (let i = 0; i < 2; i += 1) {
          const ang = Math.random() * Math.PI * 2;
          spawnParticle({
            x: cx,
            y: cy,
            vx: Math.cos(ang) * (70 + Math.random() * 90),
            vy: Math.sin(ang) * (70 + Math.random() * 90) - 35,
            life: 0,
            maxLife: 0.55 + Math.random() * 0.3,
            size: 3 + Math.random() * 3.5,
            color: i === 0 ? '#C084FC' : '#9333EA',
            gravity: 240,
            kind: 'berry',
          });
        }
      }

      c.save();
      c.translate(cx, cy);
      c.globalAlpha = clamp(xrayAlpha, 0, 1);

      // X-Ray Speedometer Circular Glass Dial
      c.beginPath();
      c.arc(0, 0, r, 0, Math.PI * 2);
      c.fillStyle = '#091122';
      c.shadowColor = 'rgba(167, 139, 250, 0.55)';
      c.shadowBlur = 20;
      c.fill();
      c.lineWidth = 2.5;
      c.strokeStyle = '#A78BFA';
      c.stroke();
      c.shadowBlur = 0;

      // Speedometer dial tick marks
      c.save();
      for (let i = 0; i <= 10; i += 1) {
        const ang = Math.PI * 0.78 + (i / 10) * Math.PI * 1.44;
        const inner = r * 0.72;
        const outer = r * 0.88;
        c.beginPath();
        c.moveTo(Math.cos(ang) * inner, Math.sin(ang) * inner);
        c.lineTo(Math.cos(ang) * outer, Math.sin(ang) * outer);
        c.strokeStyle = i >= 8 ? '#FB7185' : 'rgba(226, 232, 240, 0.55)';
        c.lineWidth = i % 2 === 0 ? 2 : 1.2;
        c.stroke();
      }

      // Animated fluttering speedometer needle
      const needleAng = Math.PI * 1.15 + Math.sin(t * 4.5) * 0.45;
      c.beginPath();
      c.moveTo(0, 0);
      c.lineTo(Math.cos(needleAng) * r * 0.66, Math.sin(needleAng) * r * 0.66);
      c.strokeStyle = '#2DD4BF';
      c.lineWidth = 2.6;
      c.lineCap = 'round';
      c.stroke();

      c.beginPath();
      c.arc(0, 0, 4.5, 0, Math.PI * 2);
      c.fillStyle = '#F8FAFC';
      c.fill();
      c.restore();

      // Purple juice splat & oozing drips over the dial glass
      c.save();
      c.scale(pop, pop);

      // Splat base
      c.fillStyle = 'rgba(147, 51, 234, 0.78)';
      c.beginPath();
      c.ellipse(0, -2, r * 0.62, r * 0.44, -0.2, 0, Math.PI * 2);
      c.fill();

      // Viscous drips sliding down the glass
      if (!mini) {
        for (let i = 0; i < drips.length; i += 1) {
          const d = drips[i];
          c.strokeStyle = '#A855F7';
          c.lineWidth = d.w;
          c.lineCap = 'round';
          c.beginPath();
          c.moveTo(d.x, d.y);
          c.lineTo(d.x, d.y + d.len);
          c.stroke();
          // Bulbous drop tip
          c.beginPath();
          c.arc(d.x, d.y + d.len, d.w * 0.72, 0, Math.PI * 2);
          c.fillStyle = '#C084FC';
          c.fill();
        }
      }

      // 3 Glossy Squished Purple Berries + Green Leaf
      const bScale = mini ? 0.55 : 1.0;
      const berryPts = [
        { x: -16 * bScale, y: -12 * bScale, rad: 15 * bScale, col: '#A855F7' },
        { x: 14 * bScale, y: -14 * bScale, rad: 14 * bScale, col: '#9333EA' },
        { x: 0, y: 2 * bScale, rad: 16 * bScale, col: '#C084FC' },
      ];
      // Green leaf on top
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
        c.fillStyle = 'rgba(255,255,255,0.45)';
        c.fill();
      }

      c.restore();
      c.restore();
    };

    // STOP 5: Expressive Wild Boar Leaping Out of the Popped Trunk + Dust Clouds
    const drawWildBoarAnchor = (
      c: CanvasRenderingContext2D,
      enterProgress: number,
      t: number,
      emitParticles: boolean,
      mini: boolean,
    ) => {
      const pop = easeOutBack(clamp(enterProgress * 2.1, 0, 1));
      const scale = (mini ? 0.6 : 1.0) * pop;
      // Energetic bounding leap arc out of the trunk
      const bouncePhase = (t * 2.8) % (Math.PI * 2);
      const leapY = -Math.abs(Math.sin(bouncePhase)) * (mini ? 12 : 28);
      const leapX = Math.sin(bouncePhase) * (mini ? 4 : 10);
      const tilt = Math.cos(bouncePhase) * 0.14;

      const bx = 758 + leapX;
      const by = 186 + leapY;

      if (emitParticles && pop > 0.65 && Math.random() < 0.4 && !prefersReducedMotion) {
        spawnParticle({
          x: 734 + (Math.random() - 0.5) * 34,
          y: 224 + (Math.random() - 0.5) * 14,
          vx: -30 + Math.random() * 110,
          vy: -30 - Math.random() * 60,
          life: 0,
          maxLife: 0.7 + Math.random() * 0.5,
          size: 6 + Math.random() * 9,
          color: 'rgba(148, 163, 184, 0.35)',
          gravity: -18,
          kind: 'dust',
        });
      }

      c.save();
      c.translate(bx, by);
      c.rotate(tilt);
      c.scale(scale, scale);

      // Emerald spotlight rim glow behind boar
      c.shadowColor = 'rgba(52, 211, 153, 0.45)';
      c.shadowBlur = 18;

      // Back kicking legs
      const legSwing = Math.sin(t * 14) * 0.55;
      c.strokeStyle = '#78350F';
      c.lineWidth = 7;
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(-18, 14);
      c.lineTo(-28 - legSwing * 14, 34);
      c.moveTo(16, 14);
      c.lineTo(26 + legSwing * 14, 34);
      c.stroke();

      // Muscular wild boar body
      const boarGrad = c.createRadialGradient(-6, -6, 6, 0, 2, 34);
      boarGrad.addColorStop(0, '#B45309');
      boarGrad.addColorStop(0.65, '#78350F');
      boarGrad.addColorStop(1, '#451A03');
      c.beginPath();
      c.ellipse(0, 2, 34, 24, 0, 0, Math.PI * 2);
      c.fillStyle = boarGrad;
      c.fill();

      // Bristly mane mohawk on back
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

      // Pointy ears
      c.fillStyle = '#92400E';
      c.beginPath();
      c.moveTo(10, -14);
      c.lineTo(16, -28);
      c.lineTo(22, -12);
      c.closePath();
      c.fill();

      // Expressive snout facing right
      c.beginPath();
      c.ellipse(30, 5, 11, 9, 0.15, 0, Math.PI * 2);
      c.fillStyle = '#D97706';
      c.fill();
      c.fillStyle = '#451A03';
      c.beginPath();
      c.arc(28, 4, 2.2, 0, Math.PI * 2);
      c.arc(34, 5, 2.2, 0, Math.PI * 2);
      c.fill();

      // Iconic curved white ivory tusks!
      c.strokeStyle = '#FEF3C7';
      c.lineWidth = 4.2;
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(24, 11);
      c.quadraticCurveTo(38, 12, 42, -3);
      c.stroke();

      // Bright expressive eye
      c.fillStyle = '#F8FAFC';
      c.beginPath();
      c.arc(17, -4, 4.5, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = '#0F172A';
      c.beginPath();
      c.arc(18.5, -4, 2.2, 0, Math.PI * 2);
      c.fill();

      // Curly tail flicking at back
      c.strokeStyle = '#92400E';
      c.lineWidth = 3;
      c.beginPath();
      c.moveTo(-32, -2);
      c.quadraticCurveTo(-44, -10 + legSwing * 6, -40, -16);
      c.stroke();

      c.restore();
    };

    // Draw Numbered Compartment Pins + Recall Question Spotlight + Periodic Table Stamp
    const drawOverlays = (
      c: CanvasRenderingContext2D,
      st: typeof stateRef.current,
      progress: number,
      t: number,
    ) => {
      const activeComp =
        st.phase === 'recall'
          ? MEMORY_COMPARTMENTS[BACKWARDS_ORDER[st.recallPos]]
          : st.phase === 'learn'
          ? MEMORY_COMPARTMENTS[st.stepIdx]
          : null;

      // Subtle dashed neural route connecting the 5 car compartments
      c.save();
      c.beginPath();
      MEMORY_COMPARTMENTS.forEach((comp, idx) => {
        if (idx === 0) c.moveTo(comp.pinX, comp.pinY);
        else c.lineTo(comp.pinX, comp.pinY);
      });
      c.strokeStyle = 'rgba(45, 212, 191, 0.24)';
      c.lineWidth = 2;
      c.setLineDash([6, 6]);
      c.lineDashOffset = -t * 18;
      c.stroke();
      c.setLineDash([]);
      c.restore();

      // Draw each compartment hotspot pin
      for (let i = 0; i < MEMORY_COMPARTMENTS.length; i += 1) {
        const comp = MEMORY_COMPARTMENTS[i];
        const isActive = activeComp?.id === comp.id;
        const isVisitedLearn = st.phase === 'learn' && i < st.stepIdx;
        const isAnsweredRecall = st.phase === 'recall' && st.recallAnswers[comp.id] !== undefined;
        const isHovered = engineRef.current.hoveredPin === i;
        const showQuestionMark = st.phase === 'recall' && isActive && !st.recallRevealed;

        c.save();
        // While zoomed into a single stop during Watch mode, gently dim inactive pins so the active stop commands full attention
        if (st.phase === 'learn' && !isActive) {
          c.globalAlpha = isHovered ? 0.85 : 0.28;
        }

        // Expanding radar pulse ring on active pin or intro/complete hotspots
        if (isActive || st.phase === 'intro' || st.phase === 'complete') {
          const pulse = (t * 1.1 + i * 0.22) % 1;
          const ringRgb = showQuestionMark ? '245, 158, 11' : comp.glowRgb;
          c.beginPath();
          c.arc(comp.pinX, comp.pinY, 15 + pulse * 18, 0, Math.PI * 2);
          c.strokeStyle = `rgba(${ringRgb}, ${(1 - pulse) * (isActive ? 0.72 : 0.3)})`;
          c.lineWidth = isActive ? 2.4 : 1.3;
          c.stroke();
        }

        // Core pin badge (golden mystery "?" during Backwards Recall until answered!)
        const pinR = isActive ? 16 : isHovered ? 15 : 13;
        c.beginPath();
        c.arc(comp.pinX, comp.pinY, pinR, 0, Math.PI * 2);
        c.fillStyle = showQuestionMark
          ? '#F59E0B'
          : isActive
          ? comp.accent
          : isAnsweredRecall || st.phase === 'complete'
          ? '#34D399'
          : isVisitedLearn
          ? '#2DD4BF'
          : '#162238';
        c.fill();
        c.lineWidth = 2.4;
        c.strokeStyle = showQuestionMark
          ? '#FEF08A'
          : isActive
          ? '#FFFFFF'
          : 'rgba(255,255,255,0.32)';
        c.stroke();

        // Pin number or "?" during active recall before answer
        c.fillStyle =
          isActive || isVisitedLearn || isAnsweredRecall || st.phase === 'complete'
            ? '#06151A'
            : '#E2E8F0';
        c.font = '800 13px "Plus Jakarta Sans", system-ui, sans-serif';
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.fillText(showQuestionMark ? '?' : String(comp.id), comp.pinX, comp.pinY + 0.5);

        // Clean bottom legend strip on Complete Hero Shot (zero overlap over animated props!)
        if (st.phase === 'complete') {
          const legendX = 148 + i * 166;
          const legendY = 374;
          c.beginPath();
          c.moveTo(comp.pinX, comp.pinY + 15);
          c.lineTo(legendX, legendY - 14);
          c.strokeStyle = `rgba(${comp.glowRgb}, 0.32)`;
          c.lineWidth = 1.2;
          c.stroke();

          drawRoundedRect(c, legendX - 66, legendY - 13, 132, 26, 13);
          c.fillStyle = 'rgba(9, 15, 28, 0.96)';
          c.fill();
          c.strokeStyle = comp.accent;
          c.lineWidth = 1.3;
          c.stroke();
          c.fillStyle = '#F8FAFC';
          c.font = '700 11.5px "Plus Jakarta Sans", system-ui, sans-serif';
          c.fillText(`${comp.id}. ${comp.element} (${comp.symbol})`, legendX, legendY + 0.5);
        }
        c.restore();
      }

      // Cinematic Periodic Table Callout Card during Watch Mode (placed in unobstructed open space!)
      if (st.phase === 'learn' && activeComp) {
        const revealRaw = clamp((progress - 0.16) / 0.2, 0, 1);
        const reveal = easeOutBack(revealRaw);
        if (revealRaw > 0.02) {
          // Hand-tuned open-sky coordinates for each stop so tile never overlaps pins or props
          const cardPositions: Record<number, { x: number; y: number }> = {
            1: { x: 248, y: 158 },
            2: { x: 478, y: 108 },
            3: { x: 598, y: 120 },
            4: { x: 678, y: 190 },
            5: { x: 562, y: 118 },
          };
          const pos = cardPositions[activeComp.id] || { x: activeComp.pinX + 120, y: activeComp.pinY - 60 };
          const cardX = pos.x;
          const cardY = pos.y;

          c.save();
          // Glowing connector line from pin to element tile
          c.beginPath();
          c.moveTo(activeComp.pinX, activeComp.pinY);
          c.lineTo(cardX, cardY);
          c.strokeStyle = `rgba(${activeComp.glowRgb}, ${0.72 * revealRaw})`;
          c.lineWidth = 1.8;
          c.stroke();

          c.translate(cardX, cardY);
          c.scale(reveal, reveal);
          c.globalAlpha = clamp(revealRaw * 1.4, 0, 1);

          // Wide, solid-frosted Glassmorphic Periodic Tile with generous text breathing room
          const cw = 188;
          const ch = 66;
          drawRoundedRect(c, -cw / 2, -ch / 2, cw, ch, 14);
          c.fillStyle = 'rgba(9, 15, 28, 0.97)';
          c.shadowColor = `rgba(${activeComp.glowRgb}, 0.45)`;
          c.shadowBlur = 22;
          c.fill();
          c.lineWidth = 1.7;
          c.strokeStyle = activeComp.accent;
          c.stroke();
          c.shadowBlur = 0;

          // Atomic badge square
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

          // Element Name & Cue subtitle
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

    // Render and step particles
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

        // Bounce water & berry droplets off the studio floor!
        if ((p.kind === 'water' || p.kind === 'berry') && p.y > 343) {
          p.y = 343;
          p.vy *= -0.32;
          p.vx *= 0.72;
        }

        const alpha = 1 - p.life / p.maxLife;
        c.save();
        c.globalAlpha = clamp(alpha, 0, 1);
        c.fillStyle = p.color;
        c.beginPath();
        if (p.kind === 'water') {
          c.ellipse(p.x, p.y, p.size * 1.35, p.size * 0.75, Math.atan2(p.vy, p.vx), 0, Math.PI * 2);
        } else if (p.kind === 'confetti') {
          c.translate(p.x, p.y);
          c.rotate(p.life * 8);
          c.fillRect(-p.size, -p.size * 0.5, p.size * 2, p.size);
        } else {
          c.arc(p.x, p.y, p.size * (p.kind === 'dust' ? 1 + p.life * 1.4 : 1), 0, Math.PI * 2);
        }
        c.fill();
        c.restore();
      }
    };

    // Main 60fps render loop
    const frame = (ts: number) => {
      rafId = requestAnimationFrame(frame);
      if (!isVisible || !ctx) return;

      const dt = lastTs ? Math.min(0.05, (ts - lastTs) / 1000) : 0.016;
      lastTs = ts;

      const eng = engineRef.current;
      const st = stateRef.current;
      eng.globalTime += dt;

      // Drift ambient motes slowly
      for (let i = 0; i < eng.motes.length; i += 1) {
        const m = eng.motes[i];
        m.x += m.vx * dt;
        m.y += m.vy * dt;
        if (m.y < -10) {
          m.y = STAGE_H - 95;
          m.x = Math.random() * STAGE_W;
        }
        if (m.x < -10) m.x = STAGE_W + 10;
        if (m.x > STAGE_W + 10) m.x = -10;
      }

      // Detect scene changes to trigger juicy impact effects & reset local scene timer
      const sceneKey =
        st.phase === 'learn'
          ? `learn-${st.stepIdx}`
          : st.phase === 'recall'
          ? `recall-${st.recallPos}`
          : st.phase;

      if (sceneKey !== eng.lastSceneKey) {
        eng.lastSceneKey = sceneKey;
        eng.sceneTime = 0;
        // Reset berry drips on Stop 4 entry
        for (let i = 0; i < eng.drips.length; i += 1) eng.drips[i].len = 0;
        if (st.phase === 'learn' && !prefersReducedMotion) {
          eng.shake = st.stepIdx === 0 || st.stepIdx === 4 ? 7 : 3.5;
        }
      }

      // Trigger celebratory particle burst the moment a backwards recall answer is revealed
      const revealKey = st.phase === 'recall' && st.recallRevealed ? `rev-${st.recallPos}` : '';
      if (revealKey && revealKey !== eng.lastRecallRevealKey) {
        eng.lastRecallRevealKey = revealKey;
        const target = MEMORY_COMPARTMENTS[BACKWARDS_ORDER[st.recallPos]];
        if (st.recallAnswers[target.id]) {
          spawnCelebrationBurst(target.pinX, target.pinY + 16, target.accent);
        }
      } else if (!revealKey) {
        eng.lastRecallRevealKey = '';
      }

      if (st.phase !== 'learn' || st.isPlaying) {
        eng.sceneTime += dt;
      }

      // Resolve active camera framing & lighting target
      const activeComp =
        st.phase === 'learn'
          ? MEMORY_COMPARTMENTS[st.stepIdx]
          : st.phase === 'recall'
          ? MEMORY_COMPARTMENTS[BACKWARDS_ORDER[st.recallPos]]
          : null;

      const targetCam = activeComp ? activeComp.camera : WIDE_CAMERA;
      const camSmooth = 1 - Math.exp(-5.4 * dt);
      eng.camX = lerp(eng.camX, targetCam.x, camSmooth);
      eng.camY = lerp(eng.camY, targetCam.y, camSmooth);
      eng.camZoom = lerp(eng.camZoom, targetCam.zoom, camSmooth);
      eng.shake = Math.max(0, eng.shake - dt * 22);

      // Compute mechanical car panel targets (articulated hood, suspension lift, trunk, x-ray dash)
      const isActiveAnchor = (id: number) =>
        (st.phase === 'learn' && activeComp?.id === id) ||
        (st.phase === 'recall' && activeComp?.id === id && st.recallRevealed) ||
        st.phase === 'complete';

      const wantHood = isActiveAnchor(2) ? (st.phase === 'complete' ? 0.24 : 0.36) : 0;
      const wantLift = isActiveAnchor(2) ? (st.phase === 'complete' ? 0.3 : 0.78) : 0;
      const wantTrunk = isActiveAnchor(5) ? (st.phase === 'complete' ? 0.55 : 0.92) : 0;
      const wantXray = isActiveAnchor(4) ? 1 : 0;

      const mechSmooth = 1 - Math.exp(-6.5 * dt);
      eng.hoodAngle = lerp(eng.hoodAngle, wantHood, mechSmooth);
      eng.frontLift = lerp(eng.frontLift, wantLift, mechSmooth);
      eng.trunkAngle = lerp(eng.trunkAngle, wantTrunk, mechSmooth);
      eng.xrayAlpha = lerp(eng.xrayAlpha, wantXray, mechSmooth);

      // Transform context cleanly for current Retina scale
      const scaleX = canvas.width / STAGE_W;
      const scaleY = canvas.height / STAGE_H;

      ctx.save();
      ctx.setTransform(scaleX, 0, 0, scaleY, 0, 0);

      // Background with reactive spotlight
      const glowRgb = activeComp ? activeComp.glowRgb : '45, 212, 191';
      drawStudioBackdrop(
        ctx,
        glowRgb,
        activeComp ? activeComp.pinX : STAGE_W * 0.5,
        activeComp ? activeComp.pinY : STAGE_H * 0.45,
        eng.globalTime,
      );

      // Apply Cinematic Virtual Camera (Dolly + Zoom + Micro-Shake)
      const shakeX = eng.shake > 0 ? (Math.random() - 0.5) * eng.shake : 0;
      const shakeY = eng.shake > 0 ? (Math.random() - 0.5) * eng.shake : 0;
      ctx.save();
      ctx.translate(STAGE_W * 0.5 + shakeX, STAGE_H * 0.5 + shakeY);
      ctx.scale(eng.camZoom, eng.camZoom);
      ctx.translate(-eng.camX, -eng.camY);

      // Draw car, anchors, and world-space particles shifted -16px vertically to align with horizonY=326
      ctx.save();
      ctx.translate(0, -16);
      drawCar(
        ctx,
        eng.hoodAngle,
        eng.frontLift,
        eng.trunkAngle,
        eng.globalTime,
        activeComp ? activeComp.id : 0,
      );

      const clipProg =
        st.phase === 'learn'
          ? Math.max(clipProgressRef.current, clamp(eng.sceneTime / 3.5, 0, 1))
          : 1;
      const isMini = st.phase === 'complete';

      if (isActiveAnchor(1)) {
        drawFireHydrantAnchor(ctx, isMini ? 1 : clipProg, eng.globalTime, !isMini || Math.random() < 0.35, isMini);
      }
      if (isActiveAnchor(2)) {
        drawHeliumBalloonsAnchor(
          ctx,
          isMini ? 1 : clipProg,
          eng.globalTime,
          eng.hoodAngle,
          !isMini,
          isMini,
        );
      }
      if (isActiveAnchor(3)) {
        drawLightBulbAnchor(ctx, isMini ? 1 : clipProg, eng.globalTime, !isMini, isMini);
      }
      if (isActiveAnchor(4) || eng.xrayAlpha > 0.04) {
        drawBerriesDashboardAnchor(
          ctx,
          isMini ? 1 : clipProg,
          eng.globalTime,
          eng.xrayAlpha,
          !isMini,
          isMini,
        );
      }
      if (isActiveAnchor(5)) {
        drawWildBoarAnchor(ctx, isMini ? 1 : clipProg, eng.globalTime, !isMini, isMini);
      }

      stepAndDrawParticles(ctx, dt);
      ctx.restore();

      // Compartment hotspot pins + Periodic Element callout stamp (already in shifted coordinates)
      drawOverlays(ctx, st, Math.max(clipProgressRef.current, clamp(eng.sceneTime / 4.2, 0, 1)), eng.globalTime);

      ctx.restore(); // end camera transform

      // Subtle cinema vignette framing
      const vig = ctx.createRadialGradient(
        STAGE_W * 0.5,
        STAGE_H * 0.5,
        STAGE_W * 0.32,
        STAGE_W * 0.5,
        STAGE_H * 0.5,
        STAGE_W * 0.65,
      );
      vig.addColorStop(0, 'rgba(0,0,0,0)');
      vig.addColorStop(1, 'rgba(4, 8, 16, 0.42)');
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, STAGE_W, STAGE_H);

      ctx.restore();
    };

    rafId = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(rafId);
      resizeObserver?.disconnect();
      intersectionObserver?.disconnect();
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [clipProgressRef]);

  // Convert pointer screen coords back into world-space coordinates to support clicking car pins
  const getWorldCoords = (event: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const sx = ((event.clientX - rect.left) / rect.width) * STAGE_W;
    const sy = ((event.clientY - rect.top) / rect.height) * STAGE_H;
    const eng = engineRef.current;
    const wx = (sx - STAGE_W * 0.5) / eng.camZoom + eng.camX;
    const wy = (sy - STAGE_H * 0.5) / eng.camZoom + eng.camY;
    return { wx, wy };
  };

  const handlePointerMove = (event: React.MouseEvent<HTMLCanvasElement>) => {
    if (stateRef.current.phase !== 'learn') {
      engineRef.current.hoveredPin = -1;
      return;
    }
    const coords = getWorldCoords(event);
    if (!coords) return;
    let found = -1;
    for (let i = 0; i < MEMORY_COMPARTMENTS.length; i += 1) {
      const comp = MEMORY_COMPARTMENTS[i];
      const dist = Math.hypot(coords.wx - comp.pinX, coords.wy - comp.pinY);
      if (dist <= 28) {
        found = i;
        break;
      }
    }
    engineRef.current.hoveredPin = found;
    if (canvasRef.current) {
      canvasRef.current.style.cursor = found >= 0 ? 'pointer' : 'default';
    }
  };

  const handleCanvasClick = (event: React.MouseEvent<HTMLCanvasElement>) => {
    if (stateRef.current.phase !== 'learn' || !onSelectCompartment) return;
    const coords = getWorldCoords(event);
    if (!coords) return;
    for (let i = 0; i < MEMORY_COMPARTMENTS.length; i += 1) {
      const comp = MEMORY_COMPARTMENTS[i];
      const dist = Math.hypot(coords.wx - comp.pinX, coords.wy - comp.pinY);
      if (dist <= 28) {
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
        aria-label="Animated 60-second visual memory car showing five chemistry elements parked in compartments"
      />
    </div>
  );
};
