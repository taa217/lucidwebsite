export interface CameraTarget {
  /** Normalized focal point in car canvas logical coordinates (960 x 460) */
  x: number;
  y: number;
  /** Camera zoom multiplier (1.0 = full wide shot, 1.65 = intimate close-up) */
  zoom: number;
}

export interface LessonCompartment {
  id: number;
  clipId: string;
  spot: string;
  element: string;
  symbol: string;
  atomicNumber: number;
  cueTitle: string;
  seeTip: string;
  narration: string;
  /** Fallback duration (seconds) when sound is muted or audio metadata isn't loaded */
  fallbackDuration: number;
  /** Approximate duration of the ElevenLabs MP3 clip (seconds) */
  audioDuration: number;
  /** Anchor coordinate on the 960x460 logical canvas */
  pinX: number;
  pinY: number;
  /** Cinematic dolly-zoom framing when this compartment is active */
  camera: CameraTarget;
  accent: string;
  glowRgb: string;
  recallChoices: [string, string, string];
}

/**
 * Logical coordinate space of the 60fps Canvas stage (16:7.66 widescreen ratio).
 * Scaled cleanly to any container width with capped Retina DPR (<= 2).
 */
export const STAGE_W = 960;
export const STAGE_H = 416;

export const WIDE_CAMERA: CameraTarget = {
  x: STAGE_W * 0.5,
  y: STAGE_H * 0.52,
  zoom: 0.98,
};

/**
 * 60-Second Interactive Visual Lesson grounded in Kevin Horsley's "Unlimited Memory":
 * - Chapter 5: The SEE Principle (Senses, Exaggeration, Energize)
 * - Chapter 6: The Car Compartments Method (LTM + STM = MTM)
 * - Chapter 13: Periodic Table vivid visual anchors
 * - Chapter 16: Backwards Review ("The first review should always be done backwards")
 */
export const MEMORY_COMPARTMENTS: LessonCompartment[] = [
  {
    id: 1,
    clipId: 'spot-1',
    spot: 'Front Grille',
    element: 'Hydrogen',
    symbol: 'H',
    atomicNumber: 1,
    cueTitle: 'Fire Hydrant',
    seeTip: 'Cold water blasting straight into the front grille',
    narration:
      'Stop one: your front grille. Picture a bright red fire hydrant jammed right into the grille, spraying cold water everywhere. Fire hydrant sounds like Hydrogen — element number one.',
    fallbackDuration: 8.5,
    audioDuration: 12.4,
    pinX: 194,
    pinY: 284,
    camera: { x: 242, y: 242, zoom: 1.52 },
    accent: '#FB7185',
    glowRgb: '251, 113, 133',
    recallChoices: ['Hydrogen', 'Helium', 'Boron'],
  },
  {
    id: 2,
    clipId: 'spot-2',
    spot: 'Car Hood',
    element: 'Helium',
    symbol: 'He',
    atomicNumber: 2,
    cueTitle: 'Floating Balloons',
    seeTip: 'Giant glossy balloons yanking the metal hood skyward',
    narration:
      'Stop two: the hood. Giant shiny helium balloons are tied to the hood, yanking the whole front of the car up into the air. Balloons mean Helium — element number two.',
    fallbackDuration: 8.5,
    audioDuration: 12.5,
    pinX: 306,
    pinY: 216,
    camera: { x: 300, y: 184, zoom: 1.32 },
    accent: '#38BDF8',
    glowRgb: '56, 189, 248',
    recallChoices: ['Lithium', 'Helium', 'Beryllium'],
  },
  {
    id: 3,
    clipId: 'spot-3',
    spot: 'Windshield',
    element: 'Lithium',
    symbol: 'Li',
    atomicNumber: 3,
    cueTitle: 'Glowing Light Bulb',
    seeTip: 'Blinding electric flash buzzing across the glass',
    narration:
      'Stop three: the windshield. A giant glowing light bulb is flashing and buzzing right on the glass so bright you squint. Light bulb triggers Lithium — element number three.',
    fallbackDuration: 8.5,
    audioDuration: 12.4,
    pinX: 432,
    pinY: 168,
    camera: { x: 468, y: 170, zoom: 1.56 },
    accent: '#F59E0B',
    glowRgb: '245, 158, 11',
    recallChoices: ['Boron', 'Hydrogen', 'Lithium'],
  },
  {
    id: 4,
    clipId: 'spot-4',
    spot: 'Dashboard',
    element: 'Beryllium',
    symbol: 'Be',
    atomicNumber: 4,
    cueTitle: 'Squished Berries',
    seeTip: 'Bright purple berries splattering across the speedometer',
    narration:
      'Stop four: inside on the dashboard. Someone smashed a handful of giant juicy berries right across your speedometer, dripping purple juice everywhere. Berries lock in Beryllium — number four.',
    fallbackDuration: 8.8,
    audioDuration: 13.2,
    pinX: 506,
    pinY: 218,
    camera: { x: 562, y: 204, zoom: 1.52 },
    accent: '#A78BFA',
    glowRgb: '167, 139, 250',
    recallChoices: ['Beryllium', 'Helium', 'Hydrogen'],
  },
  {
    id: 5,
    clipId: 'spot-5',
    spot: 'Rear Trunk',
    element: 'Boron',
    symbol: 'B',
    atomicNumber: 5,
    cueTitle: 'Wild Boar',
    seeTip: 'Muddy wild boar bursting out of the open trunk',
    narration:
      'Stop five: pop the trunk. Out leaps a loud, muddy wild boar kicking dust across the street! A wild boar locks in Boron — element number five. Ready to test yourself backwards?',
    fallbackDuration: 8.5,
    audioDuration: 12.3,
    pinX: 734,
    pinY: 210,
    camera: { x: 688, y: 196, zoom: 1.48 },
    accent: '#34D399',
    glowRgb: '52, 211, 153',
    recallChoices: ['Lithium', 'Boron', 'Beryllium'],
  },
];

export const LESSON_EXTRA_CLIPS = {
  intro:
    'Most students reread a list ten times and forget it by tomorrow. Let’s try something different: in sixty seconds, you’ll store five chemistry elements inside compartments on a car you already know — and recite them backwards.',
  recall:
    'Now let’s lock it in. Memory champions always test backwards first. Start at the rear trunk and work your way to the front grille.',
  complete:
    'Look at what your brain just did in under a minute. Now imagine Lucid doing this automatically for your own lecture slides, PDFs, and toughest exams.',
};

export const BACKWARDS_ORDER = [4, 3, 2, 1, 0]; // Trunk #5 -> Grille #1

export type LessonPhase = 'intro' | 'learn' | 'recall' | 'complete';
