import { MASTER_CUES } from './generatedTimeline';

export interface CameraTarget {
  /** Normalized focal point in car canvas logical coordinates (960 x 470) */
  x: number;
  y: number;
  /** Camera zoom multiplier (1.0 = full wide shot, 1.55 = close-up) */
  zoom: number;
}

export interface LessonCompartment {
  id: number;
  spot: string;
  element: string;
  symbol: string;
  atomicNumber: number;
  cueTitle: string;
  seeTip: string;
  /** Exact millisecond timestamps from Liam's ElevenLabs narration */
  startTime: number;
  impactTime: number;
  badgeTime: number;
  endTime: number;
  /** Anchor coordinate on the 960x470 logical canvas */
  pinX: number;
  pinY: number;
  /** Cinematic dolly-zoom framing when this compartment is active */
  camera: CameraTarget;
  /** Open-sky coordinates for the floating Periodic Element card */
  cardPos: { x: number; y: number };
  accent: string;
  glowRgb: string;
  recallChoices: [string, string, string];
}

export interface VideoChapter {
  id: string;
  label: string;
  startTime: number;
  endTime: number;
  accent: string;
}

/**
 * Logical coordinate space of the 60fps Canvas cinema viewport.
 * Generous bottom safe zone houses the kinetic Reels/YouTube subtitle overlay without covering the car!
 */
export const STAGE_W = 960;
export const STAGE_H = 470;

export const WIDE_CAMERA: CameraTarget = {
  x: STAGE_W * 0.5,
  y: STAGE_H * 0.49,
  zoom: 0.98,
};

/**
 * 5 Visual Memory Compartments grounded in Kevin Horsley's "Unlimited Memory":
 * - Chapter 5: The SEE Principle (Senses, Exaggeration, Energize)
 * - Chapter 6: The Car Compartments Method (LTM + STM = MTM)
 * - Chapter 13: Periodic Table vivid visual anchors
 * - Chapter 16: Backwards Review ("The first review should always be done backwards")
 */
export const MEMORY_COMPARTMENTS: LessonCompartment[] = [
  {
    id: 1,
    spot: 'Front Grille',
    element: 'Hydrogen',
    symbol: 'H',
    atomicNumber: 1,
    cueTitle: 'Fire Hydrant',
    seeTip: 'Ice-cold water blasting straight into the front grille',
    startTime: MASTER_CUES.stop1Start,
    impactTime: MASTER_CUES.stop1Impact,
    badgeTime: MASTER_CUES.stop1Badge,
    endTime: MASTER_CUES.stop2Start,
    pinX: 194,
    pinY: 274,
    camera: { x: 242, y: 238, zoom: 1.54 },
    cardPos: { x: 248, y: 150 },
    accent: '#FB7185',
    glowRgb: '251, 113, 133',
    recallChoices: ['Hydrogen', 'Helium', 'Boron'],
  },
  {
    id: 2,
    spot: 'Car Hood',
    element: 'Helium',
    symbol: 'He',
    atomicNumber: 2,
    cueTitle: 'Floating Balloons',
    seeTip: 'Five glowing balloons yanking the front of the car skyward',
    startTime: MASTER_CUES.stop2Start,
    impactTime: MASTER_CUES.stop2Impact,
    badgeTime: MASTER_CUES.stop2Badge,
    endTime: MASTER_CUES.stop3Start,
    pinX: 306,
    pinY: 206,
    camera: { x: 304, y: 186, zoom: 1.34 },
    cardPos: { x: 478, y: 104 },
    accent: '#38BDF8',
    glowRgb: '56, 189, 248',
    recallChoices: ['Lithium', 'Helium', 'Beryllium'],
  },
  {
    id: 3,
    spot: 'Windshield',
    element: 'Lithium',
    symbol: 'Li',
    atomicNumber: 3,
    cueTitle: 'Glowing Light Bulb',
    seeTip: 'Massive bulb snapping onto the glass with a blinding flash',
    startTime: MASTER_CUES.stop3Start,
    impactTime: MASTER_CUES.stop3Impact,
    badgeTime: MASTER_CUES.stop3Badge,
    endTime: MASTER_CUES.stop4Start,
    pinX: 432,
    pinY: 158,
    camera: { x: 468, y: 170, zoom: 1.56 },
    cardPos: { x: 598, y: 114 },
    accent: '#F59E0B',
    glowRgb: '245, 158, 11',
    recallChoices: ['Boron', 'Hydrogen', 'Lithium'],
  },
  {
    id: 4,
    spot: 'Dashboard',
    element: 'Beryllium',
    symbol: 'Be',
    atomicNumber: 4,
    cueTitle: 'Squished Berries',
    seeTip: 'Giant purple berries splattered straight across your speedometer',
    startTime: MASTER_CUES.stop4Start,
    impactTime: MASTER_CUES.stop4Impact,
    badgeTime: MASTER_CUES.stop4Badge,
    endTime: MASTER_CUES.stop5Start,
    pinX: 506,
    pinY: 208,
    camera: { x: 562, y: 202, zoom: 1.54 },
    cardPos: { x: 678, y: 180 },
    accent: '#A78BFA',
    glowRgb: '167, 139, 250',
    recallChoices: ['Beryllium', 'Helium', 'Hydrogen'],
  },
  {
    id: 5,
    spot: 'Rear Trunk',
    element: 'Boron',
    symbol: 'B',
    atomicNumber: 5,
    cueTitle: 'Wild Boar',
    seeTip: 'Loud, muddy wild boar leaping out of the open trunk',
    startTime: MASTER_CUES.stop5Start,
    impactTime: MASTER_CUES.stop5Impact,
    badgeTime: MASTER_CUES.stop5Badge,
    endTime: MASTER_CUES.recapStart,
    pinX: 734,
    pinY: 200,
    camera: { x: 688, y: 192, zoom: 1.48 },
    cardPos: { x: 562, y: 112 },
    accent: '#34D399',
    glowRgb: '52, 211, 153',
    recallChoices: ['Lithium', 'Boron', 'Beryllium'],
  },
];

/** Continuous video chapters shown as clean tick markers along the timeline scrubber */
export const VIDEO_CHAPTERS: VideoChapter[] = [
  { id: 'intro', label: 'Intro', startTime: 0, endTime: MASTER_CUES.stop1Start, accent: '#2DD4BF' },
  ...MEMORY_COMPARTMENTS.map((c) => ({
    id: `stop-${c.id}`,
    label: `#${c.id} ${c.spot}`,
    startTime: c.startTime,
    endTime: c.endTime,
    accent: c.accent,
  })),
  {
    id: 'recap',
    label: 'Recap',
    startTime: MASTER_CUES.recapStart,
    endTime: MASTER_CUES.totalDuration,
    accent: '#F59E0B',
  },
];

export const BACKWARDS_ORDER = [4, 3, 2, 1, 0]; // Trunk #5 -> Grille #1

export type LessonPhase = 'poster' | 'video' | 'recall' | 'complete';

export function getActiveStopIndexAtTime(timeSec: number): number {
  for (let i = 0; i < MEMORY_COMPARTMENTS.length; i += 1) {
    if (timeSec >= MEMORY_COMPARTMENTS[i].startTime && timeSec < MEMORY_COMPARTMENTS[i].endTime) {
      return i;
    }
  }
  return -1;
}
