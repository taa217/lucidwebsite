import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Eye,
  Play,
  RotateCcw,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useWaitlist } from '../context/WaitlistContext';
import { trackEvent } from '../services/analytics';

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
  pinX: number;
  pinY: number;
  accent: string;
  recallChoices: [string, string, string];
}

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
    seeTip: 'See cold water blasting straight into the grille',
    narration:
      'Stop one: your front grille. Picture a bright red fire hydrant jammed right into the grille, spraying cold water everywhere. Fire hydrant sounds like Hydrogen — element number one.',
    pinX: 112,
    pinY: 162,
    accent: '#FB7185',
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
    seeTip: 'Hear them squeak as they lift the heavy metal hood',
    narration:
      'Stop two: the hood. Giant shiny helium balloons are tied to the hood, yanking the whole front of the car up into the air. Balloons mean Helium — element number two.',
    pinX: 205,
    pinY: 126,
    accent: '#38BDF8',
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
    seeTip: 'Feel the bright flash buzzing right on the glass',
    narration:
      'Stop three: the windshield. A giant glowing light bulb is flashing and buzzing right on the glass so bright you squint. Light bulb triggers Lithium — element number three.',
    pinX: 306,
    pinY: 94,
    accent: '#F59E0B',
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
    seeTip: 'See bright purple berries oozing across the speedometer',
    narration:
      'Stop four: inside on the dashboard. Someone smashed a handful of giant juicy berries right across your speedometer, dripping purple juice everywhere. Berries lock in Beryllium — number four.',
    pinX: 368,
    pinY: 120,
    accent: '#A78BFA',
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
    seeTip: 'Hear a muddy wild boar leap out when you pop the trunk',
    narration:
      'Stop five: pop the trunk. Out leaps a loud, muddy wild boar kicking dust across the street! A wild boar locks in Boron — element number five. Ready to test yourself backwards?',
    pinX: 520,
    pinY: 124,
    accent: '#34D399',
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

const BACKWARDS_ORDER = [4, 3, 2, 1, 0]; // indices into MEMORY_COMPARTMENTS (Trunk #5 -> Grille #1)

type LessonPhase = 'intro' | 'learn' | 'recall' | 'complete';

/** Bespoke vivid mini-illustrations for each SEE visual anchor (Senses + Exaggeration + Motion) */
const VisualAnchorArt: React.FC<{ id: number; accent: string }> = ({ id, accent }) => {
  switch (id) {
    case 1:
      // Red Fire Hydrant spraying water
      return (
        <svg viewBox="0 0 64 64" className="ml-anchor-svg" aria-hidden="true">
          <rect x="23" y="20" width="18" height="28" rx="4" fill={accent} />
          <path d="M21 20 C21 11, 43 11, 43 20 Z" fill={accent} />
          <rect x="29" y="8" width="6" height="5" rx="2" fill="#FDA4AF" />
          <rect x="17" y="27" width="6" height="7" rx="2" fill="#FECDD3" />
          <rect x="41" y="27" width="6" height="7" rx="2" fill="#FECDD3" />
          <rect x="19" y="48" width="26" height="6" rx="3" fill="#9F1239" />
          {/* Animated water jets */}
          <path
            d="M15 30 Q7 27 4 33"
            stroke="#38BDF8"
            strokeWidth="3"
            strokeLinecap="round"
            fill="none"
          />
          <path
            d="M49 30 Q57 27 60 33"
            stroke="#38BDF8"
            strokeWidth="3"
            strokeLinecap="round"
            fill="none"
          />
          <circle cx="8" cy="39" r="2" fill="#7DD3FC" />
          <circle cx="56" cy="39" r="2" fill="#7DD3FC" />
        </svg>
      );
    case 2:
      // Giant floating Helium balloons
      return (
        <svg viewBox="0 0 64 64" className="ml-anchor-svg" aria-hidden="true">
          <path d="M24 38 Q26 48 32 56" stroke="#94A3B8" strokeWidth="2" fill="none" />
          <path d="M40 36 Q38 46 32 56" stroke="#94A3B8" strokeWidth="2" fill="none" />
          <path d="M32 34 L32 56" stroke="#CBD5E1" strokeWidth="2" fill="none" />
          <ellipse cx="22" cy="24" rx="11" ry="14" fill="#38BDF8" />
          <ellipse cx="42" cy="22" rx="11" ry="14" fill="#2DD4BF" />
          <ellipse cx="32" cy="18" rx="11" ry="14" fill="#7DD3FC" />
          <ellipse cx="28" cy="13" rx="3" ry="5" fill="rgba(255,255,255,0.45)" />
        </svg>
      );
    case 3:
      // Glowing Light Bulb
      return (
        <svg viewBox="0 0 64 64" className="ml-anchor-svg" aria-hidden="true">
          <line x1="32" y1="4" x2="32" y2="10" stroke="#FCD34D" strokeWidth="3" strokeLinecap="round" />
          <line x1="12" y1="14" x2="17" y2="18" stroke="#FCD34D" strokeWidth="3" strokeLinecap="round" />
          <line x1="52" y1="14" x2="47" y2="18" stroke="#FCD34D" strokeWidth="3" strokeLinecap="round" />
          <line x1="8" y1="30" x2="14" y2="30" stroke="#FCD34D" strokeWidth="3" strokeLinecap="round" />
          <line x1="56" y1="30" x2="50" y2="30" stroke="#FCD34D" strokeWidth="3" strokeLinecap="round" />
          <path
            d="M20 29 C20 20, 44 20, 44 29 C44 35, 39 38, 39 43 L25 43 C25 38, 20 35, 20 29 Z"
            fill={accent}
          />
          <rect x="25" y="45" width="14" height="5" rx="2" fill="#94A3B8" />
          <rect x="27" y="52" width="10" height="4" rx="2" fill="#64748B" />
          <path d="M29 31 L32 25 L35 31" stroke="#FEF3C7" strokeWidth="2.5" fill="none" strokeLinecap="round" />
        </svg>
      );
    case 4:
      // Juicy purple Berries cluster
      return (
        <svg viewBox="0 0 64 64" className="ml-anchor-svg" aria-hidden="true">
          <path d="M24 16 Q32 8 42 14 Q34 22 24 16 Z" fill="#34D399" />
          <path d="M32 18 L32 10" stroke="#10B981" strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="24" cy="30" r="10" fill="#A78BFA" />
          <circle cx="40" cy="30" r="10" fill="#8B5CF6" />
          <circle cx="32" cy="42" r="11" fill="#C084FC" />
          <circle cx="21" cy="27" r="2.5" fill="rgba(255,255,255,0.45)" />
          <circle cx="37" cy="27" r="2.5" fill="rgba(255,255,255,0.45)" />
          <circle cx="29" cy="39" r="3" fill="rgba(255,255,255,0.45)" />
        </svg>
      );
    case 5:
    default:
      // Playful Wild Boar with tusks
      return (
        <svg viewBox="0 0 64 64" className="ml-anchor-svg" aria-hidden="true">
          <ellipse cx="32" cy="34" rx="19" ry="15" fill="#92400E" />
          <polygon points="16,22 22,12 27,21" fill="#78350F" />
          <polygon points="48,22 42,12 37,21" fill="#78350F" />
          <ellipse cx="32" cy="40" rx="10" ry="7" fill="#D97706" />
          <circle cx="28" cy="40" r="2" fill="#451A03" />
          <circle cx="36" cy="40" r="2" fill="#451A03" />
          {/* Curved white tusks */}
          <path d="M22 42 Q15 39 17 32" stroke="#FEF3C7" strokeWidth="3.5" strokeLinecap="round" fill="none" />
          <path d="M42 42 Q49 39 47 32" stroke="#FEF3C7" strokeWidth="3.5" strokeLinecap="round" fill="none" />
          <circle cx="24" cy="29" r="2.5" fill="#F8FAFC" />
          <circle cx="40" cy="29" r="2.5" fill="#F8FAFC" />
          <circle cx="24" cy="29" r="1.2" fill="#0F172A" />
          <circle cx="40" cy="29" r="1.2" fill="#0F172A" />
        </svg>
      );
  }
};

export const MemoryLessonShowcase: React.FC = () => {
  const { openWaitlistModal, markDemoInteracted } = useWaitlist();

  const [phase, setPhase] = useState<LessonPhase>('intro');
  const [stepIdx, setStepIdx] = useState<number>(0);
  const [recallPos, setRecallPos] = useState<number>(0);
  const [recallAnswers, setRecallAnswers] = useState<Record<number, boolean>>({});
  const [selectedChoice, setSelectedChoice] = useState<string | null>(null);
  const [showHint, setShowHint] = useState<boolean>(false);

  // Realistic human voice playback via pre-rendered static MP3 clips in public/audio/lesson/*.mp3
  // Never falls back to robotic browser speechSynthesis — degrades cleanly to smooth kinetic captions.
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const [audioAvailable, setAudioAvailable] = useState<boolean>(false);
  const [isPlayingAudio, setIsPlayingAudio] = useState<boolean>(false);
  const [litWordCount, setLitWordCount] = useState<number>(0);

  const audioRef = useRef<HTMLAudioElement | null>(null);

  const activeCompartment =
    phase === 'recall'
      ? MEMORY_COMPARTMENTS[BACKWARDS_ORDER[recallPos]]
      : MEMORY_COMPARTMENTS[stepIdx];

  const activeNarration =
    phase === 'intro'
      ? LESSON_EXTRA_CLIPS.intro
      : phase === 'learn'
      ? MEMORY_COMPARTMENTS[stepIdx].narration
      : phase === 'recall'
      ? `Pop compartment #${activeCompartment.id}: ${activeCompartment.spot}. Which element did you park here?`
      : LESSON_EXTRA_CLIPS.complete;

  const activeClipId =
    phase === 'intro'
      ? 'intro'
      : phase === 'learn'
      ? MEMORY_COMPARTMENTS[stepIdx].clipId
      : phase === 'recall' && recallPos === 0
      ? 'recall'
      : phase === 'complete'
      ? 'complete'
      : null;

  const activeNarrationRef = useRef<string>(activeNarration);
  activeNarrationRef.current = activeNarration;

  const stopAudio = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
    setIsPlayingAudio(false);
  }, []);

  // Reset lit word count whenever narration text changes
  useEffect(() => {
    const totalWords = activeNarration.split(' ').length;
    setLitWordCount(totalWords);
  }, [activeNarration]);

  // Probe once whether pre-rendered ElevenLabs / human MP3 clips have been added to public/audio/lesson/
  useEffect(() => {
    if (typeof window === 'undefined' || typeof fetch === 'undefined') return;
    let cancelled = false;
    const probeUrl = `${process.env.PUBLIC_URL || ''}/audio/lesson/spot-1.mp3`;
    fetch(probeUrl, { method: 'HEAD' })
      .then((res) => {
        if (cancelled) return;
        const ct = (res.headers.get('content-type') || '').toLowerCase();
        if (res.ok && (ct.includes('audio') || ct.includes('mpeg') || ct.includes('octet-stream'))) {
          setAudioAvailable(true);
        }
      })
      .catch(() => {
        // Static human voice clips not installed yet — cleanly stay in visual captions mode
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Play pre-rendered ElevenLabs human MP3 clip synced with word-by-word caption highlighting
  const playHumanClip = useCallback(
    (clipId: string | null) => {
      stopAudio();
      if (
        !audioAvailable ||
        !clipId ||
        !soundEnabled ||
        typeof window === 'undefined' ||
        typeof Audio === 'undefined'
      ) {
        return;
      }
      const src = `${process.env.PUBLIC_URL || ''}/audio/lesson/${clipId}.mp3`;
      try {
        const audio = new Audio(src);
        audioRef.current = audio;
        audio.onplay = () => {
          setIsPlayingAudio(true);
          setLitWordCount(2);
        };
        audio.ontimeupdate = () => {
          if (audio.duration && Number.isFinite(audio.duration) && audio.duration > 0) {
            const totalWords = activeNarrationRef.current.split(' ').length;
            const ratio = Math.min(1, audio.currentTime / audio.duration);
            setLitWordCount(Math.max(2, Math.ceil(ratio * totalWords)));
          }
        };
        audio.onended = () => {
          setIsPlayingAudio(false);
          setLitWordCount(activeNarrationRef.current.split(' ').length);
        };
        audio.onerror = () => {
          setIsPlayingAudio(false);
          setLitWordCount(activeNarrationRef.current.split(' ').length);
        };
        const playPromise = audio.play();
        if (playPromise && typeof playPromise.catch === 'function') {
          playPromise.catch(() => {
            setIsPlayingAudio(false);
            setLitWordCount(activeNarrationRef.current.split(' ').length);
          });
        }
      } catch {
        setIsPlayingAudio(false);
      }
    },
    [audioAvailable, soundEnabled, stopAudio],
  );

  useEffect(() => {
    if (phase !== 'intro') {
      playHumanClip(activeClipId);
    }
    return () => stopAudio();
  }, [phase, activeClipId, playHumanClip, stopAudio]);

  const handleStartLesson = () => {
    markDemoInteracted('memory_lesson');
    trackEvent('memory_lesson_started', {
      voice_available: audioAvailable,
      sound_enabled: soundEnabled,
    });
    setPhase('learn');
    setStepIdx(0);
    setRecallPos(0);
    setRecallAnswers({});
    setSelectedChoice(null);
    setShowHint(false);
  };

  const handleNextStop = () => {
    markDemoInteracted('memory_lesson');
    if (stepIdx < MEMORY_COMPARTMENTS.length - 1) {
      const nextIdx = stepIdx + 1;
      const nextComp = MEMORY_COMPARTMENTS[nextIdx];
      trackEvent('memory_lesson_step_viewed', {
        step_id: nextComp.id,
        spot: nextComp.spot,
        element: nextComp.element,
      });
      setStepIdx(nextIdx);
    } else {
      trackEvent('memory_lesson_recall_started');
      setPhase('recall');
      setRecallPos(0);
      setSelectedChoice(null);
      setShowHint(false);
    }
  };

  const handlePrevStop = () => {
    if (stepIdx > 0) {
      setStepIdx((prev) => prev - 1);
    }
  };

  const handlePickRecallChoice = (choice: string) => {
    if (selectedChoice !== null) return;
    markDemoInteracted('memory_lesson');
    const target = MEMORY_COMPARTMENTS[BACKWARDS_ORDER[recallPos]];
    const isCorrect = choice === target.element;
    trackEvent('memory_lesson_recall_answered', {
      step_id: target.id,
      spot: target.spot,
      element: target.element,
      selected_choice: choice,
      is_correct: isCorrect,
      used_hint: showHint,
    });
    setSelectedChoice(choice);
    setRecallAnswers((prev) => ({ ...prev, [target.id]: isCorrect }));
  };

  const handleAdvanceRecall = () => {
    if (recallPos < BACKWARDS_ORDER.length - 1) {
      setRecallPos((prev) => prev + 1);
      setSelectedChoice(null);
      setShowHint(false);
    } else {
      const finalScore = Object.values(recallAnswers).filter(Boolean).length;
      trackEvent('memory_lesson_completed', {
        score: finalScore,
        total: MEMORY_COMPARTMENTS.length,
        voice_available: audioAvailable,
      });
      setPhase('complete');
    }
  };

  const handleReplay = () => {
    stopAudio();
    trackEvent('memory_lesson_replayed');
    setPhase('intro');
    setStepIdx(0);
    setRecallPos(0);
    setRecallAnswers({});
    setSelectedChoice(null);
    setShowHint(false);
  };

  const correctCount = Object.values(recallAnswers).filter(Boolean).length;
  const captionWords = activeNarration.split(' ');

  return (
    <div className="ml-shell" id="memory-lesson-stage">
      {/* Clean Top Chrome — Minimal, zero jargon */}
      <div className="ml-chrome">
        <div className="ml-chrome__left">
          <span className="ml-live-dot" aria-hidden="true" />
          <span className="ml-chrome__title">60-Second Visual Memory Lesson</span>
        </div>

        <div className="ml-chrome__right">
          <div className="ml-phase-pills" aria-label="Lesson progress">
            <span className={`ml-phase-pill ${phase === 'intro' ? 'active' : 'done'}`}>1. Challenge</span>
            <span
              className={`ml-phase-pill ${
                phase === 'learn' ? 'active' : phase === 'recall' || phase === 'complete' ? 'done' : ''
              }`}
            >
              2. Place on Car
            </span>
            <span
              className={`ml-phase-pill ${
                phase === 'recall' ? 'active' : phase === 'complete' ? 'done' : ''
              }`}
            >
              3. Backwards Test
            </span>
          </div>

          {audioAvailable && (
            <button
              type="button"
              className={`ml-sound-btn ${soundEnabled ? 'active' : ''}`}
              onClick={() => {
                if (soundEnabled) {
                  stopAudio();
                  setSoundEnabled(false);
                } else {
                  setSoundEnabled(true);
                }
              }}
              aria-label={soundEnabled ? 'Mute tutor voice' : 'Unmute tutor voice'}
            >
              {soundEnabled ? <Volume2 size={14} /> : <VolumeX size={14} />}
              <span>{isPlayingAudio ? 'Speaking' : soundEnabled ? 'Voice on' : 'Muted'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Main Stage Body */}
      <div className="ml-stage">
        <AnimatePresence mode="wait">
          {/* ===============================================================
              PHASE 1: INTRO — The 10-second Challenge
              =============================================================== */}
          {phase === 'intro' && (
            <motion.div
              key="phase-intro"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2 }}
              className="ml-intro"
            >
              <div className="ml-intro__eyebrow">
                <Sparkles size={13} aria-hidden="true" />
                <span>No signup · Takes 60 seconds</span>
              </div>

              <h3 className="ml-intro__title">
                Memorize the first 5 chemistry elements — and recite them backwards.
              </h3>

              <div className="ml-dry-list" aria-label="Five elements to remember">
                {MEMORY_COMPARTMENTS.map((item) => (
                  <span key={item.id} className="ml-dry-chip">
                    <span className="ml-dry-chip__num">{item.id}</span>
                    <span>{item.element}</span>
                  </span>
                ))}
              </div>

              <p className="ml-intro__desc">
                Rereading this list feels boring and fades fast. Instead, Lucid parks each element
                inside a vivid visual compartment on something you already know by heart:{' '}
                <strong>a car</strong>.
              </p>

              <button
                type="button"
                id="start-60s-lesson-btn"
                className="ml-btn-primary"
                onClick={handleStartLesson}
              >
                <Play size={15} fill="currentColor" aria-hidden="true" />
                <span>Start 60-Second Lesson</span>
              </button>
            </motion.div>
          )}

          {/* ===============================================================
              PHASE 2 & 3: INTERACTIVE CAR COMPARTMENTS STAGE (Learn + Backwards Recall)
              =============================================================== */}
          {(phase === 'learn' || phase === 'recall') && (
            <motion.div
              key={`phase-${phase}`}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2 }}
              className="ml-workspace"
            >
              {/* Left: Interactive Visual Car Canvas */}
              <div className="ml-car-stage">
                <div className="ml-car-stage__head">
                  <span className="ml-car-badge">
                    {phase === 'learn'
                      ? `Compartment ${activeCompartment.id} of 5 · ${activeCompartment.spot}`
                      : `Backwards Test · Spot #${activeCompartment.id}: ${activeCompartment.spot}`}
                  </span>
                  {phase === 'learn' && (
                    <span className="ml-see-pill">Picture it vividly</span>
                  )}
                  {phase === 'recall' && (
                    <span className="ml-recall-pill">5 → 4 → 3 → 2 → 1</span>
                  )}
                </div>

                {/* Illustrated Car with 5 Numbered Interactive Compartments */}
                <div className="ml-car-canvas">
                  <svg
                    viewBox="0 0 640 248"
                    className="ml-car-svg"
                    role="img"
                    aria-label="Visual memory car with five numbered storage compartments"
                  >
                    {/* Subtle ground shadow */}
                    <ellipse cx="322" cy="212" rx="242" ry="11" fill="rgba(0,0,0,0.42)" />

                    {/* Car Body Silhouette */}
                    <path
                      d="M92 174 L92 146 Q96 130 124 126 L214 118 L272 78 Q290 68 320 68 L428 68 Q458 68 480 96 L508 118 L544 124 Q560 128 560 148 L560 174 Q560 184 546 184 L106 184 Q92 184 92 174 Z"
                      fill="#182438"
                      stroke="rgba(255,255,255,0.18)"
                      strokeWidth="2.2"
                    />

                    {/* Windshield & Side Windows */}
                    <path
                      d="M236 116 L282 82 Q294 76 318 76 L354 76 L354 116 Z"
                      fill="#0E1729"
                      stroke="rgba(56,189,248,0.34)"
                      strokeWidth="1.6"
                    />
                    <path
                      d="M366 76 L422 76 Q446 76 462 96 L482 116 L366 116 Z"
                      fill="#0E1729"
                      stroke="rgba(255,255,255,0.14)"
                      strokeWidth="1.5"
                    />

                    {/* Subtle Dashboard & Headlight detail */}
                    <line
                      x1="224"
                      y1="126"
                      x2="494"
                      y2="126"
                      stroke="rgba(255,255,255,0.08)"
                      strokeWidth="1.5"
                    />
                    <rect x="94" y="144" width="18" height="10" rx="4" fill="#FDE68A" opacity="0.85" />
                    <rect x="544" y="140" width="14" height="12" rx="3" fill="#FB7185" opacity="0.75" />

                    {/* Wheels */}
                    <circle cx="186" cy="186" r="30" fill="#0B111E" stroke="rgba(255,255,255,0.22)" strokeWidth="2.5" />
                    <circle cx="186" cy="186" r="14" fill="#1E293B" stroke="rgba(255,255,255,0.16)" strokeWidth="1.5" />
                    <circle cx="468" cy="186" r="30" fill="#0B111E" stroke="rgba(255,255,255,0.22)" strokeWidth="2.5" />
                    <circle cx="468" cy="186" r="14" fill="#1E293B" stroke="rgba(255,255,255,0.16)" strokeWidth="1.5" />

                    {/* Subtle connection path linking the 5 compartments */}
                    <path
                      d="M112 162 L205 126 L306 94 L368 120 L520 124"
                      fill="none"
                      stroke="rgba(45,212,191,0.25)"
                      strokeWidth="2"
                      strokeDasharray="5 5"
                    />

                    {/* 5 Interactive Compartment Pins */}
                    {MEMORY_COMPARTMENTS.map((comp, idx) => {
                      const isActive = comp.id === activeCompartment.id;
                      const isVisitedInLearn = phase === 'learn' && idx < stepIdx;
                      const isAnsweredInRecall = phase === 'recall' && recallAnswers[comp.id] !== undefined;
                      const pinFill = isActive
                        ? comp.accent
                        : isAnsweredInRecall
                        ? '#34D399'
                        : isVisitedInLearn
                        ? '#2DD4BF'
                        : '#1E293B';

                      return (
                        <g
                          key={comp.id}
                          className={phase === 'learn' ? 'ml-pin-clickable' : undefined}
                          onClick={() => {
                            if (phase === 'learn') {
                              markDemoInteracted('memory_lesson');
                              setStepIdx(idx);
                            }
                          }}
                        >
                          {isActive && (
                            <circle
                              cx={comp.pinX}
                              cy={comp.pinY}
                              r="24"
                              fill={comp.accent}
                              opacity="0.22"
                            />
                          )}
                          <circle
                            cx={comp.pinX}
                            cy={comp.pinY}
                            r={isActive ? 16 : 13}
                            fill={pinFill}
                            stroke="#0D1320"
                            strokeWidth="2.5"
                          />
                          <text
                            x={comp.pinX}
                            y={comp.pinY + 5}
                            textAnchor="middle"
                            fontSize="13"
                            fontWeight="800"
                            fill={isActive || isVisitedInLearn || isAnsweredInRecall ? '#06151A' : '#CBD5E1'}
                            fontFamily="var(--font-display)"
                          >
                            {comp.id}
                          </text>

                          {/* Compartment spot label */}
                          <text
                            x={comp.pinX}
                            y={comp.pinY + (comp.id === 3 ? -24 : 32)}
                            textAnchor="middle"
                            fontSize="11"
                            fontWeight={isActive ? '700' : '500'}
                            fill={isActive ? '#F8FAFC' : '#94A3B8'}
                            fontFamily="var(--font-sans)"
                          >
                            {comp.spot}
                          </text>
                        </g>
                      );
                    })}
                  </svg>
                </div>

                {/* Compartment Progress Strip */}
                <div className="ml-slot-strip" aria-label="Memory compartments summary">
                  {MEMORY_COMPARTMENTS.map((comp, idx) => {
                    const isActive = comp.id === activeCompartment.id;
                    const showName =
                      (phase === 'learn' && idx <= stepIdx) ||
                      (phase === 'recall' && recallAnswers[comp.id] !== undefined);

                    return (
                      <button
                        key={comp.id}
                        type="button"
                        disabled={phase === 'recall'}
                        className={`ml-slot-chip ${isActive ? 'active' : ''} ${
                          showName ? 'unlocked' : ''
                        }`}
                        onClick={() => {
                          if (phase === 'learn') {
                            markDemoInteracted('memory_lesson');
                            setStepIdx(idx);
                          }
                        }}
                      >
                        <span className="ml-slot-chip__num">#{comp.id}</span>
                        <span className="ml-slot-chip__val">
                          {showName ? comp.element : '???'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Right: Guided Visual Tutor Card OR Backwards Memory Test */}
              <div className="ml-tutor-panel">
                {phase === 'learn' ? (
                  <>
                    <div className="ml-anchor-card">
                      <div
                        className="ml-anchor-card__art"
                        style={{ borderColor: `${activeCompartment.accent}55` }}
                      >
                        <VisualAnchorArt
                          id={activeCompartment.id}
                          accent={activeCompartment.accent}
                        />
                      </div>
                      <div className="ml-anchor-card__info">
                        <span className="ml-anchor-card__eyebrow">
                          #{activeCompartment.id} · {activeCompartment.spot}
                        </span>
                        <h4 className="ml-anchor-card__title">
                          {activeCompartment.cueTitle} →{' '}
                          <span style={{ color: activeCompartment.accent }}>
                            {activeCompartment.element} ({activeCompartment.symbol})
                          </span>
                        </h4>
                        <p className="ml-anchor-card__see">{activeCompartment.seeTip}</p>
                      </div>
                    </div>

                    {/* Kinetic Tutor Narration Box */}
                    <div className="ml-caption-box" aria-live="polite">
                      <div className="ml-caption-box__head">
                        <span className="ml-tutor-label">Lucid Visual Tutor</span>
                        <span className="ml-caption-badge">
                          {isPlayingAudio ? 'Human voice' : 'Guided visual script'}
                        </span>
                      </div>
                      <p className="ml-kinetic-text">
                        {captionWords.map((word, idx) => (
                          <span
                            key={`${activeCompartment.id}-${idx}`}
                            className={!isPlayingAudio || idx < litWordCount ? 'lit' : 'dim'}
                          >
                            {word}{' '}
                          </span>
                        ))}
                      </p>
                    </div>

                    <div className="ml-nav-row">
                      <button
                        type="button"
                        className="ml-btn-ghost"
                        onClick={handlePrevStop}
                        disabled={stepIdx === 0}
                      >
                        <ArrowLeft size={14} aria-hidden="true" />
                        <span>Back</span>
                      </button>

                      <button
                        type="button"
                        id="lesson-next-step-btn"
                        className="ml-btn-primary"
                        onClick={handleNextStop}
                      >
                        <span>
                          {stepIdx < MEMORY_COMPARTMENTS.length - 1
                            ? `Next: ${MEMORY_COMPARTMENTS[stepIdx + 1].spot}`
                            : 'Test My Memory Backwards'}
                        </span>
                        <ArrowRight size={15} aria-hidden="true" />
                      </button>
                    </div>
                  </>
                ) : (
                  /* PHASE 3: BACKWARDS MEMORY TEST */
                  <div className="ml-recall-card">
                    <div className="ml-recall-card__top">
                      <span className="ml-recall-eyebrow">
                        Backwards Check {recallPos + 1} of 5
                      </span>
                      {!showHint && selectedChoice === null && (
                        <button
                          type="button"
                          className="ml-hint-btn"
                          onClick={() => setShowHint(true)}
                        >
                          <Eye size={12} aria-hidden="true" />
                          <span>Peek cue</span>
                        </button>
                      )}
                    </div>

                    <h4 className="ml-recall-question">
                      Look at compartment #{activeCompartment.id}:{' '}
                      <span>{activeCompartment.spot}</span>. Which element did you park there?
                    </h4>

                    {showHint && (
                      <div className="ml-hint-box">
                        Picture the <strong>{activeCompartment.cueTitle.toLowerCase()}</strong> —{' '}
                        {activeCompartment.seeTip.toLowerCase()}.
                      </div>
                    )}

                    <div className="ml-choice-list">
                      {activeCompartment.recallChoices.map((choice) => {
                        const isPicked = selectedChoice === choice;
                        const isRight = choice === activeCompartment.element;
                        let cls = 'ml-choice-btn';
                        if (selectedChoice !== null) {
                          if (isRight) cls += ' correct';
                          else if (isPicked) cls += ' wrong';
                        }
                        return (
                          <button
                            key={choice}
                            type="button"
                            className={cls}
                            onClick={() => handlePickRecallChoice(choice)}
                          >
                            <span>{choice}</span>
                            {selectedChoice !== null && isRight && (
                              <CheckCircle2 size={16} aria-hidden="true" />
                            )}
                          </button>
                        );
                      })}
                    </div>

                    {selectedChoice !== null && (
                      <motion.div
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="ml-recall-feedback"
                      >
                        <p>
                          {selectedChoice === activeCompartment.element ? (
                            <>
                              <strong>Locked in!</strong> {activeCompartment.cueTitle} on the{' '}
                              {activeCompartment.spot.toLowerCase()} →{' '}
                              <strong>{activeCompartment.element}</strong>.
                            </>
                          ) : (
                            <>
                              Almost — picture the <strong>{activeCompartment.cueTitle}</strong> on
                              the {activeCompartment.spot.toLowerCase()} for{' '}
                              <strong>{activeCompartment.element}</strong>.
                            </>
                          )}
                        </p>

                        <button
                          type="button"
                          id="lesson-recall-next-btn"
                          className="ml-btn-primary full"
                          onClick={handleAdvanceRecall}
                        >
                          <span>
                            {recallPos < BACKWARDS_ORDER.length - 1
                              ? `Next Backwards: #${MEMORY_COMPARTMENTS[BACKWARDS_ORDER[recallPos + 1]].id} ${MEMORY_COMPARTMENTS[BACKWARDS_ORDER[recallPos + 1]].spot}`
                              : 'See My Score'}
                          </span>
                          <ArrowRight size={15} aria-hidden="true" />
                        </button>
                      </motion.div>
                    )}
                  </div>
                )}
              </div>
            </motion.div>
          )}

          {/* ===============================================================
              PHASE 4: COMPLETE — The "Whoa, My Brain Actually Did That!" Payoff
              =============================================================== */}
          {phase === 'complete' && (
            <motion.div
              key="phase-complete"
              initial={{ opacity: 0, scale: 0.985 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.22 }}
              className="ml-complete"
            >
              <div className="ml-complete__score">
                <CheckCircle2 size={20} aria-hidden="true" />
                <span>{correctCount} / 5 recalled backwards</span>
              </div>

              <h3 className="ml-complete__title">
                {correctCount >= 4
                  ? 'You just learned 5 chemistry elements backwards in under a minute.'
                  : 'See how fast visual compartments click — even on your first try.'}
              </h3>

              <p className="ml-complete__desc">
                Your brain wasn’t the problem — walls of text were. Now imagine Lucid doing this
                automatically for <strong>your own lecture slides, PDFs, and hardest exams</strong>.
              </p>

              <div className="ml-complete__recap">
                {MEMORY_COMPARTMENTS.map((comp) => (
                  <div key={comp.id} className="ml-recap-pill">
                    <span className="ml-recap-pill__spot">
                      {comp.id}. {comp.spot}
                    </span>
                    <strong>{comp.element}</strong>
                    <span className="ml-recap-pill__cue">{comp.cueTitle}</span>
                  </div>
                ))}
              </div>

              <div className="ml-complete__actions">
                <button
                  type="button"
                  id="lesson-complete-cta"
                  className="ml-btn-primary"
                  onClick={() => openWaitlistModal({ source: 'demo_stage' })}
                >
                  <span>Get Free Early Access</span>
                  <ArrowRight size={15} aria-hidden="true" />
                </button>
                <button type="button" className="ml-btn-ghost" onClick={handleReplay}>
                  <RotateCcw size={14} aria-hidden="true" />
                  <span>Replay 60-Second Lesson</span>
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};
