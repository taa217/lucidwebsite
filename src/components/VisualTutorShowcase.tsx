import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowRight,
  Eye,
  FileText,
  Link2,
  Mic,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';

type SubjectKey = 'calculus' | 'biology' | 'cs';
type StudioMode = 'visual' | 'live';
type AnalogyKey = 'driving' | 'cooking' | 'gaming' | 'music';

interface AnalogyCopy {
  label: string;
  short: string;
}

const SUBJECT_ANALOGIES: Record<SubjectKey, Record<AnalogyKey, AnalogyCopy>> = {
  calculus: {
    driving: {
      label: 'Driving',
      short: 'Like your car speedometer at one exact second, not your trip average.',
    },
    cooking: {
      label: 'Cooking',
      short: 'Like how fast the oven climbs at minute 12, not the whole roast.',
    },
    gaming: {
      label: 'Gaming',
      short: 'Like burst DPS during a two-second combo, not total match damage.',
    },
    music: {
      label: 'Music',
      short: 'Like the exact tempo shift in one measure of a song.',
    },
  },
  biology: {
    driving: {
      label: 'Driving',
      short: 'Like pressing the gas past a click-point that launches the car forward.',
    },
    cooking: {
      label: 'Cooking',
      short: 'Like water staying calm until 100°C, then snapping into a full boil.',
    },
    gaming: {
      label: 'Gaming',
      short: 'Like filling an ultimate meter: once it hits threshold, it fires at full power.',
    },
    music: {
      label: 'Music',
      short: 'Like plucking a guitar string hard enough to send one crisp wave down the neck.',
    },
  },
  cs: {
    driving: {
      label: 'Driving',
      short: 'Like following detour signs inward, then retracing every turn back home.',
    },
    cooking: {
      label: 'Cooking',
      short: 'Like stacking bowls while prepping, then lifting them off from the top down.',
    },
    gaming: {
      label: 'Gaming',
      short: 'Like opening nested treasure chests until you find the key, then unlocking back out.',
    },
    music: {
      label: 'Music',
      short: 'Like a melody repeating one step lower until it lands on the root note.',
    },
  },
};

interface LiveQA {
  id: string;
  question: string;
  focusProgress: number;
  tag: string;
  answer: string;
}

const LIVE_QA: Record<SubjectKey, LiveQA[]> = {
  calculus: [
    {
      id: 'zero',
      question: 'Why does the slope hit zero at the bottom?',
      focusProgress: 0.5,
      tag: 'Pinning tangent at x = 0',
      answer:
        'Right at the valley, the curve stops falling and hasn’t started climbing yet. For one frozen moment the tangent lies completely flat, so its slope is 0.',
    },
    {
      id: 'steep',
      question: 'What happens as x moves further right?',
      focusProgress: 0.88,
      tag: 'Highlighting steep climb at x = +2.1',
      answer:
        'Watch the amber rise-over-run triangle stretch taller. Because x is squared, each step right lifts the curve faster than the one before.',
    },
  ],
  biology: [
    {
      id: 'thresh',
      question: 'Why doesn’t a tiny signal fire the neuron?',
      focusProgress: 0.28,
      tag: 'Spotlighting −55 mV threshold',
      answer:
        'Sodium gates stay shut until voltage crosses −55 mV. Below that line, nothing fires. Cross it, and the whole spike fires at full strength every time.',
    },
    {
      id: 'reset',
      question: 'How does the cell reset so fast?',
      focusProgress: 0.62,
      tag: 'Spotlighting K⁺ repolarization gate',
      answer:
        'Right at +30 mV, sodium gates snap shut and potassium gates swing open, letting positive charge rush back out so the neuron drops back to rest.',
    },
  ],
  cs: [
    {
      id: 'base',
      question: 'What happens if I forget the base case?',
      focusProgress: 0.52,
      tag: 'Spotlighting base case n === 1',
      answer:
        'Without n === 1 returning 1, each call keeps stacking a new frame forever until memory runs out—that’s a stack overflow.',
    },
    {
      id: 'unwind',
      question: 'Why do the numbers multiply on the way back up?',
      focusProgress: 0.88,
      tag: 'Tracing return values unwinding',
      answer:
        'Each waiting frame holds its own n until the call below hands back a result. Once 1 returns, every frame finishes in reverse order: 2, then 6, then 24.',
    },
  ],
};

const SUBJECT_META: Record<
  SubjectKey,
  {
    tab: string;
    doc: string;
    prompt: string;
    caption: string;
  }
> = {
  calculus: {
    tab: 'Calculus',
    doc: '@Calc_Week3.pdf',
    prompt: 'Why is a derivative just instant slope?',
    caption:
      'Watch the teal tangent line glide along the curve. Steep climbs give positive slopes, valleys flatten to zero, and drops turn negative.',
  },
  biology: {
    tab: 'Biology',
    doc: '@Neuro_Slides.pdf',
    prompt: 'How does a neuron fire a signal?',
    caption:
      'Once membrane voltage crosses −55 mV, sodium gates snap open and voltage spikes to +30 mV before potassium gates reset the cell.',
  },
  cs: {
    tab: 'Computer Science',
    doc: '@Algorithms_Ch4.pdf',
    prompt: 'How does recursion actually unwind?',
    caption:
      'Each recursive call stacks a smaller problem until it hits the base case at 1, then multiplies its way cleanly back to the top.',
  },
};

/* --- Calculus geometry helpers --- */
const mapCalcX = (x: number) => 260 + x * 76;
const mapCalcY = (y: number) => 192 - y * 68;
const calcFn = (x: number) => 0.25 * x * x - 0.14;
const calcDeriv = (x: number) => 0.5 * x;

const PARABOLA_PATH = (() => {
  const pts: string[] = [];
  for (let i = -28; i <= 28; i++) {
    const x = i / 10;
    pts.push(`${i === -28 ? 'M' : 'L'} ${mapCalcX(x).toFixed(1)} ${mapCalcY(calcFn(x)).toFixed(1)}`);
  }
  return pts.join(' ');
})();

/* --- Biology Action Potential curve (progress t in [0, 1] -> mV in [-85, +40]) --- */
function neuronVoltage(t: number): number {
  if (t < 0.22) {
    // Gentle rise toward threshold
    return -70 + (t / 0.22) * 15;
  }
  if (t < 0.42) {
    // Rapid Na+ depolarization spike to +30 mV
    const u = (t - 0.22) / 0.2;
    const smooth = u * u * (3 - 2 * u);
    return -55 + smooth * 85;
  }
  if (t < 0.68) {
    // Rapid K+ repolarization down to -80 mV overshoot
    const u = (t - 0.42) / 0.26;
    const smooth = u * u * (3 - 2 * u);
    return 30 - smooth * 110;
  }
  // Return smoothly from -80 mV to -70 mV resting
  const u = (t - 0.68) / 0.32;
  const smooth = u * u * (3 - 2 * u);
  return -80 + smooth * 10;
}

const mapBioX = (t: number) => 42 + t * 436;
const mapBioY = (mv: number) => 198 - ((mv + 90) / 135) * 168;

const ACTION_POTENTIAL_PATH = (() => {
  const pts: string[] = [];
  for (let i = 0; i <= 80; i++) {
    const t = i / 80;
    pts.push(`${i === 0 ? 'M' : 'L'} ${mapBioX(t).toFixed(1)} ${mapBioY(neuronVoltage(t)).toFixed(1)}`);
  }
  return pts.join(' ');
})();

/* --- CS Recursion Call Stack steps (0..7) --- */
interface StackStep {
  phase: string;
  frames: Array<{ call: string; state: 'waiting' | 'base' | 'returned'; output?: string }>;
  note: string;
}

const RECURSION_STEPS: StackStep[] = [
  {
    phase: 'Push frame 1',
    frames: [{ call: 'factorial(4)', state: 'waiting', output: '4 × factorial(3)' }],
    note: 'Calls factorial(3) and pauses on the stack.',
  },
  {
    phase: 'Push frame 2',
    frames: [
      { call: 'factorial(4)', state: 'waiting', output: '4 × ?' },
      { call: 'factorial(3)', state: 'waiting', output: '3 × factorial(2)' },
    ],
    note: 'Pushes another frame waiting on factorial(2).',
  },
  {
    phase: 'Push frame 3',
    frames: [
      { call: 'factorial(4)', state: 'waiting', output: '4 × ?' },
      { call: 'factorial(3)', state: 'waiting', output: '3 × ?' },
      { call: 'factorial(2)', state: 'waiting', output: '2 × factorial(1)' },
    ],
    note: 'One step away from the bottom.',
  },
  {
    phase: 'Base case reached',
    frames: [
      { call: 'factorial(4)', state: 'waiting', output: '4 × ?' },
      { call: 'factorial(3)', state: 'waiting', output: '3 × ?' },
      { call: 'factorial(2)', state: 'waiting', output: '2 × ?' },
      { call: 'factorial(1)', state: 'base', output: 'returns 1' },
    ],
    note: 'Base case stops the chain and hands back 1.',
  },
  {
    phase: 'Unwind → 2',
    frames: [
      { call: 'factorial(4)', state: 'waiting', output: '4 × ?' },
      { call: 'factorial(3)', state: 'waiting', output: '3 × ?' },
      { call: 'factorial(2)', state: 'returned', output: '2 × 1 = 2' },
    ],
    note: 'factorial(2) gets 1, multiplies, and returns 2.',
  },
  {
    phase: 'Unwind → 6',
    frames: [
      { call: 'factorial(4)', state: 'waiting', output: '4 × ?' },
      { call: 'factorial(3)', state: 'returned', output: '3 × 2 = 6' },
    ],
    note: 'factorial(3) gets 2, multiplies, and returns 6.',
  },
  {
    phase: 'Complete → 24',
    frames: [{ call: 'factorial(4)', state: 'returned', output: '4 × 6 = 24' }],
    note: 'Stack clears cleanly with the final answer: 24.',
  },
];

interface RecallMaskProps {
  text: string;
  masked: boolean;
  revealed: boolean;
  onReveal: () => void;
}

const RecallMask: React.FC<RecallMaskProps> = ({ text, masked, revealed, onReveal }) => {
  if (!masked || revealed) {
    return <span>{text}</span>;
  }
  return (
    <span
      role="button"
      tabIndex={0}
      className="vts-recall-mask"
      onClick={(e) => {
        e.stopPropagation();
        onReveal();
      }}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          e.stopPropagation();
          onReveal();
        }
      }}
      title="Tap to reveal"
    >
      <span className="vts-recall-mask__blur" aria-hidden="true">
        {text}
      </span>
      <span className="vts-recall-mask__label">
        <Eye size={11} />
        Recall
      </span>
    </span>
  );
};

export const VisualTutorShowcase: React.FC = () => {
  const [subject, setSubject] = useState<SubjectKey>('calculus');
  const [mode, setMode] = useState<StudioMode>('visual');
  const [isPlaying, setIsPlaying] = useState<boolean>(() => {
    if (typeof window !== 'undefined' && window.matchMedia) {
      return !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    }
    return true;
  });
  const [progress, setProgress] = useState<number>(0.72);
  const [reverseReview, setReverseReview] = useState<boolean>(false);
  const [revealedKeys, setRevealedKeys] = useState<Record<string, boolean>>({});
  const [analogy, setAnalogy] = useState<AnalogyKey>('driving');
  const [showOwnLink, setShowOwnLink] = useState<boolean>(false);
  const [isSpeaking, setIsSpeaking] = useState<boolean>(false);
  const [activeLiveId, setActiveLiveId] = useState<string>('zero');

  const rafRef = useRef<number | null>(null);
  const lastTsRef = useRef<number>(0);

  // Smooth live loop when playing in Visual mode
  useEffect(() => {
    if (!isPlaying || mode !== 'visual') {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      lastTsRef.current = 0;
      return;
    }

    const cycleMs = subject === 'cs' ? 9200 : 7600;
    const tick = (ts: number) => {
      if (!lastTsRef.current) lastTsRef.current = ts;
      const dt = Math.min(80, ts - lastTsRef.current);
      lastTsRef.current = ts;
      setProgress((prev) => (prev + dt / cycleMs) % 1);
      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [isPlaying, mode, subject]);

  // Clean up speech synthesis on unmount or topic change
  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const stopVoice = () => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
  };

  const handleToggleVoice = () => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    if (isSpeaking) {
      stopVoice();
      return;
    }
    window.speechSynthesis.cancel();
    const text =
      mode === 'live'
        ? currentLiveQA.answer
        : `${SUBJECT_META[subject].caption} ${SUBJECT_ANALOGIES[subject][analogy].short}`;
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 1.02;
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);
    setIsSpeaking(true);
    setIsPlaying(true);
    window.speechSynthesis.speak(utterance);
  };

  const handleSwitchSubject = (next: SubjectKey) => {
    stopVoice();
    setSubject(next);
    setActiveLiveId(LIVE_QA[next][0].id);
    setRevealedKeys({});
    setProgress(next === 'calculus' ? 0.72 : next === 'biology' ? 0.36 : 0.48);
  };

  const revealItem = (key: string) => {
    setRevealedKeys((prev) => ({ ...prev, [key]: true }));
  };

  const livePrompts = LIVE_QA[subject];
  const currentLiveQA = livePrompts.find((q) => q.id === activeLiveId) || livePrompts[0];
  const effectiveProgress = mode === 'live' ? currentLiveQA.focusProgress : progress;

  // Derived Calculus values
  const calcX = -2.4 + effectiveProgress * 4.8;
  const calcY = calcFn(calcX);
  const slope = calcDeriv(calcX);
  const formattedSlope =
    Math.abs(slope) < 0.04 ? '0.00' : `${slope > 0 ? '+' : ''}${slope.toFixed(2)}`;
  const tanSpan = 1.15;
  const tanX1 = calcX - tanSpan;
  const tanY1 = calcY - slope * tanSpan;
  const tanX2 = calcX + tanSpan;
  const tanY2 = calcY + slope * tanSpan;

  // Derived Biology values
  const mv = neuronVoltage(effectiveProgress);
  const naOpen = effectiveProgress >= 0.22 && effectiveProgress < 0.44;
  const kOpen = effectiveProgress >= 0.42 && effectiveProgress < 0.74;
  const bioStage =
    effectiveProgress < 0.22
      ? 'Resting potential'
      : effectiveProgress < 0.42
        ? 'Depolarizing (Na⁺ rushing in)'
        : effectiveProgress < 0.68
          ? 'Repolarizing (K⁺ flowing out)'
          : 'Recovering to rest';

  // Derived CS Recursion values
  const csStepIdx = Math.min(
    RECURSION_STEPS.length - 1,
    Math.floor(effectiveProgress * RECURSION_STEPS.length),
  );
  const csStep = RECURSION_STEPS[csStepIdx];

  // Kinetic caption word highlight
  const captionWords = SUBJECT_META[subject].caption.split(' ');
  const activeWordIdx = Math.min(
    captionWords.length - 1,
    Math.floor(effectiveProgress * captionWords.length),
  );

  const renderVisualBoard = () => {
    if (subject === 'calculus') {
      return (
        <svg
          viewBox="0 0 520 236"
          className="vts-sim__svg"
          role="img"
          aria-label="Live derivative curve with moving tangent line"
        >
          <line x1="28" y1={mapCalcY(0)} x2="492" y2={mapCalcY(0)} stroke="rgba(148,163,184,0.2)" strokeWidth="1" />
          <line x1={mapCalcX(0)} y1="16" x2={mapCalcX(0)} y2="220" stroke="rgba(148,163,184,0.2)" strokeWidth="1" />
          <text x="484" y={mapCalcY(0) - 8} fill="#64748B" fontSize="11" fontFamily="JetBrains Mono, monospace" textAnchor="end">
            x
          </text>
          <text x={mapCalcX(0) + 10} y="28" fill="#64748B" fontSize="11" fontFamily="JetBrains Mono, monospace">
            f(x) = 0.25x²
          </text>

          {/* Rise / run slope helper */}
          <line
            x1={mapCalcX(calcX)}
            y1={mapCalcY(calcY)}
            x2={mapCalcX(calcX + 0.8)}
            y2={mapCalcY(calcY)}
            stroke="#F59E0B"
            strokeWidth="1.5"
            strokeDasharray="4 3"
            opacity="0.75"
          />
          <line
            x1={mapCalcX(calcX + 0.8)}
            y1={mapCalcY(calcY)}
            x2={mapCalcX(calcX + 0.8)}
            y2={mapCalcY(calcY + slope * 0.8)}
            stroke="#F59E0B"
            strokeWidth="1.5"
            strokeDasharray="4 3"
            opacity="0.75"
          />

          <path d={PARABOLA_PATH} fill="none" stroke="#38BDF8" strokeWidth="2.8" strokeLinecap="round" />

          <line
            x1={mapCalcX(tanX1)}
            y1={mapCalcY(tanY1)}
            x2={mapCalcX(tanX2)}
            y2={mapCalcY(tanY2)}
            stroke="#2DD4BF"
            strokeWidth="2.8"
            strokeLinecap="round"
          />

          <circle cx={mapCalcX(calcX)} cy={mapCalcY(calcY)} r="12" fill="rgba(45, 212, 191, 0.2)" />
          <circle cx={mapCalcX(calcX)} cy={mapCalcY(calcY)} r="5.5" fill="#2DD4BF" stroke="#0D1320" strokeWidth="2" />
          <text
            x={
              calcX < -0.5
                ? mapCalcX(calcX) + 56
                : calcX > 0.5
                  ? mapCalcX(calcX) - 56
                  : mapCalcX(calcX)
            }
            y={Math.max(28, mapCalcY(calcY) - 22)}
            fill="#F8FAFC"
            fontSize="12"
            fontWeight="600"
            fontFamily="JetBrains Mono, monospace"
            textAnchor="middle"
          >
            {reverseReview && !revealedKeys['calc-slope'] ? 'slope = ?' : `f′(${calcX.toFixed(1)}) = ${formattedSlope}`}
          </text>
        </svg>
      );
    }

    if (subject === 'biology') {
      const cx = mapBioX(effectiveProgress);
      const cy = mapBioY(mv);
      return (
        <svg
          viewBox="0 0 520 236"
          className="vts-sim__svg"
          role="img"
          aria-label="Live neuron action potential voltage wave"
        >
          {/* Threshold dashed line at -55 mV */}
          <line
            x1="42"
            y1={mapBioY(-55)}
            x2="482"
            y2={mapBioY(-55)}
            stroke="#F59E0B"
            strokeWidth="1.2"
            strokeDasharray="5 4"
            opacity="0.65"
          />
          <text
            x="480"
            y={mapBioY(-55) - 6}
            fill="#FBBF24"
            fontSize="10.5"
            fontFamily="JetBrains Mono, monospace"
            textAnchor="end"
          >
            {reverseReview && !revealedKeys['bio-thresh'] ? 'Threshold (?)' : 'Threshold −55 mV'}
          </text>

          {/* Resting baseline -70 mV */}
          <line
            x1="42"
            y1={mapBioY(-70)}
            x2="482"
            y2={mapBioY(-70)}
            stroke="rgba(148,163,184,0.22)"
            strokeWidth="1"
          />
          <text x="46" y={mapBioY(-70) + 14} fill="#64748B" fontSize="10.5" fontFamily="JetBrains Mono, monospace">
            −70 mV rest
          </text>

          {/* Peak guide +30 mV */}
          <text x="46" y={mapBioY(30) + 4} fill="#64748B" fontSize="10.5" fontFamily="JetBrains Mono, monospace">
            +30 mV peak
          </text>

          <path d={ACTION_POTENTIAL_PATH} fill="none" stroke="#38BDF8" strokeWidth="2.8" strokeLinecap="round" />

          <circle cx={cx} cy={cy} r="13" fill={naOpen ? 'rgba(45, 212, 191, 0.25)' : 'rgba(56, 189, 248, 0.22)'} />
          <circle cx={cx} cy={cy} r="5.5" fill={naOpen ? '#2DD4BF' : '#38BDF8'} stroke="#0D1320" strokeWidth="2" />
          <text
            x={Math.min(425, Math.max(95, cx))}
            y={Math.max(26, cy - 18)}
            fill="#F8FAFC"
            fontSize="12"
            fontWeight="600"
            fontFamily="JetBrains Mono, monospace"
            textAnchor="middle"
          >
            {Math.round(mv)} mV
          </text>
        </svg>
      );
    }

    // Computer Science: Live Call Stack
    return (
      <div className="vts-stack-board">
        <div className="vts-stack-head">
          <span className="vts-stack-phase">{csStep.phase}</span>
          <span className="vts-stack-depth">{csStep.frames.length} frame{csStep.frames.length === 1 ? '' : 's'} on stack</span>
        </div>

        <div className="vts-stack-frames">
          <AnimatePresence initial={false}>
            {[...csStep.frames].reverse().map((frame) => (
              <motion.div
                key={frame.call}
                layout
                initial={{ opacity: 0, y: -12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                transition={{ duration: 0.22 }}
                className={`vts-stack-frame ${frame.state}`}
              >
                <span className="vts-stack-call">{frame.call}</span>
                <span className="vts-stack-out">
                  {frame.state === 'base' ? (
                    <RecallMask
                      text={frame.output || 'returns 1'}
                      masked={reverseReview}
                      revealed={Boolean(revealedKeys['cs-base'])}
                      onReveal={() => revealItem('cs-base')}
                    />
                  ) : (
                    frame.output
                  )}
                </span>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>

        <p className="vts-stack-note">{csStep.note}</p>
      </div>
    );
  };

  return (
    <div className="vts-shell" id="visual-studio-preview">
      {/* Top Subject Tabs & Studio/Voice Toggle */}
      <div className="vts-chrome">
        <div className="vts-subject-tabs" role="tablist" aria-label="Choose a live visual lesson">
          {(['calculus', 'biology', 'cs'] as SubjectKey[]).map((key) => (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={subject === key}
              className={`vts-subject-btn ${subject === key ? 'active' : ''}`}
              onClick={() => handleSwitchSubject(key)}
            >
              {SUBJECT_META[key].tab}
            </button>
          ))}
        </div>

        <div className="vts-chrome__right">
          <span className="vts-doc-chip">
            <FileText size={12} />
            <span>{SUBJECT_META[subject].doc}</span>
          </span>

          <div className="vts-mode-switch" role="tablist" aria-label="Studio mode">
            <button
              type="button"
              role="tab"
              id="demo-mode-visual"
              aria-selected={mode === 'visual'}
              className={`vts-mode-btn ${mode === 'visual' ? 'active' : ''}`}
              onClick={() => {
                stopVoice();
                setMode('visual');
              }}
            >
              <Sparkles size={13} />
              <span>Visual</span>
            </button>
            <button
              type="button"
              role="tab"
              id="demo-mode-live"
              aria-selected={mode === 'live'}
              className={`vts-mode-btn ${mode === 'live' ? 'active' : ''}`}
              onClick={() => {
                stopVoice();
                setIsPlaying(false);
                setMode('live');
              }}
            >
              <Mic size={13} />
              <span>Ask Live</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Stage */}
      <div className="vts-stage">
        {mode === 'visual' ? (
          <>
            {/* Minimal HUD */}
            <div className="vts-hud">
              <div className="vts-prompt-line">
                <span className="vts-live-dot" aria-hidden="true" />
                <span>“{SUBJECT_META[subject].prompt}”</span>
              </div>

              <div className="vts-hud__tools">
                <div className="vts-popover-anchor">
                  <button
                    type="button"
                    id="demo-own-link-btn"
                    className={`vts-tool-btn ${showOwnLink ? 'active' : ''}`}
                    onClick={() => setShowOwnLink((v) => !v)}
                  >
                    <Link2 size={13} />
                    <span>Analogy: {SUBJECT_ANALOGIES[subject][analogy].label}</span>
                  </button>

                  <AnimatePresence>
                    {showOwnLink && (
                      <motion.div
                        initial={{ opacity: 0, y: -6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -6 }}
                        transition={{ duration: 0.15 }}
                        className="vts-ownlink-popover"
                      >
                        <div className="vts-ownlink-popover__title">Connect to what you know</div>
                        <div className="vts-ownlink-chips">
                          {(['driving', 'cooking', 'gaming', 'music'] as AnalogyKey[]).map((key) => (
                            <button
                              key={key}
                              type="button"
                              className={`vts-ownlink-chip ${analogy === key ? 'selected' : ''}`}
                              onClick={() => {
                                setAnalogy(key);
                                setShowOwnLink(false);
                              }}
                            >
                              {SUBJECT_ANALOGIES[subject][key].label}
                            </button>
                          ))}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                <button
                  type="button"
                  id="demo-reverse-review-btn"
                  className={`vts-tool-btn ${reverseReview ? 'review-active' : ''}`}
                  onClick={() => {
                    setIsPlaying(false);
                    setReverseReview((prev) => {
                      if (!prev) setRevealedKeys({});
                      return !prev;
                    });
                  }}
                >
                  <RotateCcw size={13} />
                  <span>{reverseReview ? 'Exit Review' : 'Reverse Review'}</span>
                </button>

                <button
                  type="button"
                  id="demo-listen-btn"
                  className={`vts-tool-btn ${isSpeaking ? 'active' : ''}`}
                  onClick={handleToggleVoice}
                  title="Hear tutor narration"
                >
                  {isSpeaking ? <VolumeX size={13} /> : <Volume2 size={13} />}
                  <span>{isSpeaking ? 'Mute' : 'Listen'}</span>
                </button>
              </div>
            </div>

            {reverseReview && (
              <div className="vts-review-banner" role="status">
                <RotateCcw size={13} />
                <span>
                  <strong>Reverse Review:</strong> Key answers are blurred. Tap any <em>Recall</em>{' '}
                  pill to check your memory.
                </span>
              </div>
            )}

            {/* Main Interactive Visual Canvas */}
            <div className="vts-canvas">
              <div className="vts-sim">
                <div className="vts-sim__plot-wrap">{renderVisualBoard()}</div>

                <div className="vts-sim__controls">
                  {/* Live readouts tailored to active subject */}
                  {subject === 'calculus' && (
                    <div className="vts-sim__readouts">
                      <div className="vts-metric">
                        <span className="vts-metric__label">Point x</span>
                        <span className="vts-metric__value">{calcX.toFixed(1)}</span>
                      </div>
                      <div className="vts-metric accent">
                        <span className="vts-metric__label">Slope f′(x)</span>
                        <span className="vts-metric__value">
                          <RecallMask
                            text={formattedSlope}
                            masked={reverseReview}
                            revealed={Boolean(revealedKeys['calc-slope'])}
                            onReveal={() => revealItem('calc-slope')}
                          />
                        </span>
                      </div>
                    </div>
                  )}

                  {subject === 'biology' && (
                    <div className="vts-sim__readouts">
                      <div className={`vts-metric ${naOpen ? 'accent' : ''}`}>
                        <span className="vts-metric__label">Na⁺ Sodium Gate</span>
                        <span className="vts-metric__value small">
                          <RecallMask
                            text={naOpen ? 'OPEN' : 'Closed'}
                            masked={reverseReview}
                            revealed={Boolean(revealedKeys['bio-thresh'])}
                            onReveal={() => revealItem('bio-thresh')}
                          />
                        </span>
                      </div>
                      <div className={`vts-metric ${kOpen ? 'amber' : ''}`}>
                        <span className="vts-metric__label">K⁺ Potassium Gate</span>
                        <span className="vts-metric__value small">{kOpen ? 'OPEN' : 'Closed'}</span>
                      </div>
                    </div>
                  )}

                  {subject === 'cs' && (
                    <div className="vts-sim__readouts">
                      <div className="vts-metric">
                        <span className="vts-metric__label">Step</span>
                        <span className="vts-metric__value">
                          {csStepIdx + 1} / {RECURSION_STEPS.length}
                        </span>
                      </div>
                      <div className="vts-metric accent">
                        <span className="vts-metric__label">Direction</span>
                        <span className="vts-metric__value small">
                          {csStepIdx < 3 ? 'Stacking ↓' : csStepIdx === 3 ? 'Base case' : 'Unwinding ↑'}
                        </span>
                      </div>
                    </div>
                  )}

                  {/* Scrubber */}
                  <div className="vts-slider-block">
                    <div className="vts-slider-label-row">
                      <label htmlFor="vts-scrubber">
                        {subject === 'calculus'
                          ? 'Drag x along the curve'
                          : subject === 'biology'
                            ? bioStage
                            : 'Scrub through the call stack'}
                      </label>
                      <button
                        type="button"
                        className="vts-play-inline"
                        onClick={() => setIsPlaying((v) => !v)}
                        aria-label={isPlaying ? 'Pause animation' : 'Play animation'}
                      >
                        {isPlaying ? <Pause size={12} /> : <Play size={12} fill="currentColor" />}
                        <span>{isPlaying ? 'Pause' : 'Play'}</span>
                      </button>
                    </div>

                    <input
                      id="vts-scrubber"
                      type="range"
                      min={0}
                      max={1}
                      step={0.01}
                      value={progress}
                      onChange={(e) => {
                        setIsPlaying(false);
                        setProgress(parseFloat(e.target.value));
                      }}
                      className="vts-range"
                    />
                  </div>

                  {/* Live Own Link Analogy Card */}
                  <div className="vts-analogy-card">
                    <div className="vts-analogy-card__top">
                      <span className="vts-analogy-tag">
                        <Link2 size={12} />
                        <span>Own Link · {SUBJECT_ANALOGIES[subject][analogy].label}</span>
                      </span>
                      <div className="vts-analogy-dots">
                        {(['driving', 'cooking', 'gaming', 'music'] as AnalogyKey[]).map((key) => (
                          <button
                            key={key}
                            type="button"
                            className={`vts-mini-pill ${analogy === key ? 'active' : ''}`}
                            onClick={() => setAnalogy(key)}
                          >
                            {SUBJECT_ANALOGIES[subject][key].label}
                          </button>
                        ))}
                      </div>
                    </div>
                    <p>{SUBJECT_ANALOGIES[subject][analogy].short}</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Live Word-by-Word Kinetic Captions */}
            <div className="vts-caption-bar" aria-live="off">
              <Volume2 size={14} className="vts-caption-icon" />
              <p className="vts-kinetic-line">
                {captionWords.map((word, idx) => (
                  <span
                    key={`${subject}-${idx}`}
                    className={idx <= activeWordIdx ? 'lit' : 'dim'}
                  >
                    {word}{' '}
                  </span>
                ))}
              </p>
            </div>
          </>
        ) : (
          /* LIVE VOICE CLASSROOM VIEW */
          <div className="vts-live">
            <div className="vts-live__board">
              <div className="vts-live__board-bar">
                <span className="vts-live-tag">
                  <Sparkles size={12} />
                  <span>{currentLiveQA.tag}</span>
                </span>
                <button type="button" className="vts-tool-btn" onClick={() => setMode('visual')}>
                  <span>Back to visual</span>
                </button>
              </div>
              {renderVisualBoard()}
            </div>

            <div className="vts-live__conversation">
              <div className="vts-live__header">
                <div className="vts-voice-bars" aria-hidden="true">
                  <span />
                  <span />
                  <span />
                  <span />
                </div>
                <div>
                  <div className="vts-live__title">Lucid Live Voice</div>
                  <div className="vts-live__sub">Interrupt anytime—it sees your board.</div>
                </div>
              </div>

              <div className="vts-live__prompt-list">
                {livePrompts.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    className={`vts-live-prompt-btn ${currentLiveQA.id === item.id ? 'active' : ''}`}
                    onClick={() => {
                      stopVoice();
                      setActiveLiveId(item.id);
                    }}
                  >
                    <Mic size={13} />
                    <span>“{item.question}”</span>
                  </button>
                ))}
              </div>

              <AnimatePresence mode="wait">
                <motion.div
                  key={`${subject}-${currentLiveQA.id}`}
                  initial={{ opacity: 0, y: 5 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.18 }}
                  className="vts-live__reply"
                >
                  <div className="vts-live__reply-top">
                    <span className="vts-live__reply-label">Lucid tutor</span>
                    <button
                      type="button"
                      className="vts-reply-listen"
                      onClick={handleToggleVoice}
                    >
                      {isSpeaking ? <VolumeX size={12} /> : <Volume2 size={12} />}
                      <span>{isSpeaking ? 'Stop' : 'Hear reply'}</span>
                    </button>
                  </div>
                  <p>{currentLiveQA.answer}</p>
                </motion.div>
              </AnimatePresence>

              <a href="https://app.lucid-ai.co/learn" className="vts-live__cta">
                <span>Try it with your own notes</span>
                <ArrowRight size={14} />
              </a>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
