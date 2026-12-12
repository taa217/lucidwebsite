import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowRight,
  BookOpen,
  Brain,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Compass,
  Eye,
  EyeOff,
  FileText,
  HelpCircle,
  Lightbulb,
  Link2,
  MessageSquare,
  Mic,
  MousePointerClick,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  PYTHON_FACTORIAL_LINES,
  RECURSION_STEPS,
  SUBJECT_LESSONS,
  type AnalogyKey,
  type InspectableElement,
  type SceneId,
  type StudioMode,
  type SubjectKey,
} from './showcaseLessons';
import { useWaitlist } from '../context/WaitlistContext';

/* --- Calculus geometry helpers --- */
const mapCalcX = (x: number) => 280 + x * 82;
const mapCalcY = (y: number) => 196 - y * 70;
const calcFn = (x: number) => 0.25 * x * x;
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
    return -70 + (t / 0.22) * 15;
  }
  if (t < 0.42) {
    const u = (t - 0.22) / 0.2;
    const smooth = u * u * (3 - 2 * u);
    return -55 + smooth * 85;
  }
  if (t < 0.68) {
    const u = (t - 0.42) / 0.26;
    const smooth = u * u * (3 - 2 * u);
    return 30 - smooth * 110;
  }
  const u = (t - 0.68) / 0.32;
  const smooth = u * u * (3 - 2 * u);
  return -80 + smooth * 10;
}

const mapBioX = (t: number) => 38 + t * 316;
const mapBioY = (mv: number) => 198 - ((mv + 90) / 135) * 164;

const ACTION_POTENTIAL_PATH = (() => {
  const pts: string[] = [];
  for (let i = 0; i <= 80; i++) {
    const t = i / 80;
    pts.push(`${i === 0 ? 'M' : 'L'} ${mapBioX(t).toFixed(1)} ${mapBioY(neuronVoltage(t)).toFixed(1)}`);
  }
  return pts.join(' ');
})();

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
      title="Tap to check your recall"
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
  const { openWaitlistModal, markDemoInteracted } = useWaitlist();
  const [subject, setSubject] = useState<SubjectKey>('calculus');
  const [mode, setMode] = useState<StudioMode>('visual');
  const [sceneId, setSceneId] = useState<SceneId>(2);
  const [isPlaying, setIsPlaying] = useState<boolean>(() => {
    if (typeof window !== 'undefined' && window.matchMedia) {
      return !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    }
    return true;
  });
  const [progress, setProgress] = useState<number>(SUBJECT_LESSONS.calculus.defaultProgress);

  // Studio HUD & Spatial Study Desk state
  const [analogy, setAnalogy] = useState<AnalogyKey>('driving');
  const [showOwnLink, setShowOwnLink] = useState<boolean>(false);
  const [reverseReview, setReverseReview] = useState<boolean>(false);
  const [revealedKeys, setRevealedKeys] = useState<Record<string, boolean>>({});
  const [reviewOutcome, setReviewOutcome] = useState<'none' | 'got_it' | 'fuzzy'>('none');
  const [isSpeaking, setIsSpeaking] = useState<boolean>(false);

  // Collapsible Tutor Thread Drawer + Click-to-Ask + Practice Challenge
  const [threadOpen, setThreadOpen] = useState<boolean>(false);
  const [inspectedEl, setInspectedEl] = useState<InspectableElement | null>(null);
  const [simplerMode, setSimplerMode] = useState<boolean>(false);
  const [showPractice, setShowPractice] = useState<boolean>(false);
  const [practiceChoice, setPracticeChoice] = useState<number | null>(null);
  const [showPracticeHint, setShowPracticeHint] = useState<boolean>(false);
  const [showPracticeSolution, setShowPracticeSolution] = useState<boolean>(false);

  // Scene 3 Active Recall Checkpoint state
  const [recallChoice, setRecallChoice] = useState<number | null>(null);

  // Live Voice Q&A state
  const [activeLiveId, setActiveLiveId] = useState<string>(SUBJECT_LESSONS.calculus.liveQA[0].id);

  const rafRef = useRef<number | null>(null);
  const lastTsRef = useRef<number>(0);

  const lesson = SUBJECT_LESSONS[subject];
  const currentAnalogy = lesson.analogies[analogy];
  const currentLiveQA = lesson.liveQA.find((q) => q.id === activeLiveId) || lesson.liveQA[0];

  // Smooth gentle loop while playing Scene 2 in Visual mode
  useEffect(() => {
    if (!isPlaying || mode !== 'visual' || sceneId !== 2 || reverseReview) {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      lastTsRef.current = 0;
      return;
    }

    const cycleMs = subject === 'cs' ? 10400 : 8800;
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
  }, [isPlaying, mode, sceneId, subject, reverseReview]);

  // Clean up speech synthesis on unmount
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
        : `${lesson.captions[sceneId]} ${currentAnalogy.short}`;
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 1.02;
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);
    setIsSpeaking(true);
    if (mode === 'visual' && sceneId === 2 && !reverseReview) {
      setIsPlaying(true);
    }
    window.speechSynthesis.speak(utterance);
  };

  const handleSwitchSubject = (next: SubjectKey) => {
    stopVoice();
    markDemoInteracted(next);
    const nextLesson = SUBJECT_LESSONS[next];
    setSubject(next);
    setSceneId(2);
    setActiveLiveId(nextLesson.liveQA[0].id);
    setProgress(nextLesson.defaultProgress);
    setRevealedKeys({});
    setReviewOutcome('none');
    setRecallChoice(null);
    setInspectedEl(null);
    setSimplerMode(false);
    setShowPractice(false);
    setPracticeChoice(null);
    setShowPracticeHint(false);
    setShowPracticeSolution(false);
    setShowOwnLink(false);
  };

  const handleInspectStageElement = (elementId: string) => {
    const el = lesson.elements[elementId];
    if (!el) return;
    setIsPlaying(false);
    if (typeof el.focusProgress === 'number') {
      setProgress(el.focusProgress);
    }
    setInspectedEl(el);
    setSimplerMode(false);
    setShowPractice(false);
    setThreadOpen(true);
    setShowOwnLink(false);
  };

  const handleJumpToScene = (target: SceneId) => {
    stopVoice();
    setSceneId(target);
    setShowOwnLink(false);
    if (target === 3) {
      setIsPlaying(false);
      setReverseReview(false);
    }
  };

  const revealItem = (key: string) => {
    setRevealedKeys((prev) => ({ ...prev, [key]: true }));
  };

  const effectiveProgress = mode === 'live' ? currentLiveQA.focusProgress : progress;
  const activeSpotlightId = mode === 'live' ? currentLiveQA.spotlightId : inspectedEl?.id ?? null;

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
  const bioTimeMs = (effectiveProgress * 4.5).toFixed(1);
  const bioStage =
    effectiveProgress < 0.22
      ? 'Resting potential'
      : effectiveProgress < 0.42
        ? 'Depolarizing · Na⁺ rushing in'
        : effectiveProgress < 0.68
          ? 'Repolarizing · K⁺ flowing out'
          : 'Recovering to rest';

  // Derived CS Recursion values
  const csStepIdx = Math.min(
    RECURSION_STEPS.length - 1,
    Math.floor(effectiveProgress * RECURSION_STEPS.length),
  );
  const csStep = RECURSION_STEPS[csStepIdx];

  const stepCodeTrace = (delta: number) => {
    setIsPlaying(false);
    const nextIdx = Math.max(0, Math.min(RECURSION_STEPS.length - 1, csStepIdx + delta));
    setProgress((nextIdx + 0.5) / RECURSION_STEPS.length);
  };

  // Kinetic caption word highlighting
  const activeCaption = lesson.captions[sceneId];
  const captionWords = activeCaption.split(' ');
  const activeWordIdx =
    sceneId === 2
      ? Math.min(captionWords.length - 1, Math.floor(effectiveProgress * captionWords.length))
      : captionWords.length - 1;

  // ---------------------------------------------------------------------------
  // SCENE 1: WHOLE-MAP-FIRST SPATIAL MIND MAP + PDF SOURCE TRANSLATION
  // ---------------------------------------------------------------------------
  const renderSpatialMapScene = () => (
    <div className="vts-map-scene">
      <div className="vts-map-stage">
        <div className="vts-map-hub">
          <span className="vts-map-hub__eyebrow">Whole Map First</span>
          <strong>{lesson.mapCenter}</strong>
          <span>{lesson.mapSubtitle}</span>
        </div>

        <svg className="vts-map-connectors" viewBox="0 0 600 42" fill="none" aria-hidden="true">
          <path d="M300 0 C300 22, 100 16, 100 42" stroke="rgba(56, 189, 248, 0.45)" strokeWidth="1.8" />
          <path d="M300 0 L300 42" stroke="rgba(45, 212, 191, 0.55)" strokeWidth="1.8" />
          <path d="M300 0 C300 22, 500 16, 500 42" stroke="rgba(245, 158, 11, 0.48)" strokeWidth="1.8" />
        </svg>

        <div className="vts-map-branches">
          {lesson.branches.map((branch) => (
            <button
              key={branch.id}
              type="button"
              className={`vts-map-branch vts-map-branch--${branch.accent}`}
              onClick={() => {
                setProgress(branch.focusProgress);
                setIsPlaying(false);
                setInspectedEl({
                  id: branch.id,
                  label: branch.label,
                  eyebrow: `Map Branch ${branch.num}`,
                  detail: branch.inspectDetail,
                  explanation: branch.inspectExplanation,
                  simpler: lesson.analogies[analogy].short,
                  focusProgress: branch.focusProgress,
                });
                setSimplerMode(false);
                setShowPractice(false);
                setThreadOpen(true);
              }}
            >
              <div className="vts-map-branch__top">
                <span className="vts-map-branch__num">{branch.num}</span>
                <span className="vts-map-branch__ask">Ask →</span>
              </div>
              <strong className="vts-map-branch__title">
                <RecallMask
                  text={branch.label}
                  masked={reverseReview}
                  revealed={Boolean(revealedKeys[`branch-${branch.id}`])}
                  onReveal={() => revealItem(`branch-${branch.id}`)}
                />
              </strong>
              <p className="vts-map-branch__summary">{branch.summary}</p>
            </button>
          ))}
        </div>
      </div>

      {/* Grounded PDF Excerpt -> Plain-English Translation */}
      <div className="vts-pdf-bridge">
        <div className="vts-pdf-bridge__source">
          <span className="vts-pdf-bridge__tag">
            <FileText size={11} />
            <span>
              {lesson.doc} · {lesson.docPage}
            </span>
          </span>
          <code>{lesson.pdfExcerpt}</code>
        </div>
        <div className="vts-pdf-bridge__plain">
          <span className="vts-pdf-bridge__tag teal">
            <Sparkles size={11} />
            <span>In plain English</span>
          </span>
          <p>{lesson.pdfPlainEnglish}</p>
        </div>
        <button
          type="button"
          className="vts-btn-stage-primary"
          onClick={() => handleJumpToScene(2)}
        >
          <span>Open Interactive Lab</span>
          <ArrowRight size={13} />
        </button>
      </div>
    </div>
  );

  // ---------------------------------------------------------------------------
  // SCENE 2 (AND SHARED LIVE STAGE): REAL INTERACTIVE PARAMETRIC PRIMITIVES
  // ---------------------------------------------------------------------------
  const renderInteractiveVisualBoard = (compactForLive = false) => {
    if (subject === 'calculus') {
      const valleyHot = activeSpotlightId === 'calc-valley';
      const tangentHot = activeSpotlightId === 'calc-tangent';
      const curveHot = activeSpotlightId === 'calc-curve';
      return (
        <svg
          viewBox="0 0 560 238"
          className="vts-sim__svg"
          role="img"
          aria-label="Live derivative curve with clickable tangent slope and turning point"
        >
          {/* Axes */}
          <line x1="28" y1={mapCalcY(0)} x2="532" y2={mapCalcY(0)} stroke="rgba(148,163,184,0.2)" strokeWidth="1" />
          <line x1={mapCalcX(0)} y1="16" x2={mapCalcX(0)} y2="222" stroke="rgba(148,163,184,0.2)" strokeWidth="1" />
          <text x="526" y={mapCalcY(0) - 8} fill="#64748B" fontSize="11" fontFamily="JetBrains Mono, monospace" textAnchor="end">
            x
          </text>

          {/* Clickable Curve Label */}
          <g
            className="vts-svg-hotspot"
            onClick={() => handleInspectStageElement('calc-curve')}
            role="button"
            tabIndex={0}
            aria-label="Inspect function f(x) = 0.25x squared"
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') handleInspectStageElement('calc-curve');
            }}
          >
            <rect
              x={mapCalcX(0) + 8}
              y="12"
              width="126"
              height="24"
              rx="12"
              fill={curveHot ? 'rgba(56, 189, 248, 0.22)' : 'rgba(56, 189, 248, 0.08)'}
              stroke={curveHot ? '#38BDF8' : 'rgba(56, 189, 248, 0.32)'}
              strokeWidth="1"
            />
            <text x={mapCalcX(0) + 71} y="28" fill="#7DD3FC" fontSize="11" fontFamily="JetBrains Mono, monospace" textAnchor="middle">
              f(x) = 0.25x²
            </text>
          </g>

          {/* Clickable Valley Minimum Hotspot (x = 0) */}
          <g
            className="vts-svg-hotspot"
            onClick={() => handleInspectStageElement('calc-valley')}
            role="button"
            tabIndex={0}
            aria-label="Inspect valley minimum at x = 0"
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') handleInspectStageElement('calc-valley');
            }}
          >
            <circle
              cx={mapCalcX(0)}
              cy={mapCalcY(calcFn(0))}
              r={valleyHot ? 14 : 9}
              fill={valleyHot ? 'rgba(245, 158, 11, 0.24)' : 'rgba(245, 158, 11, 0.12)'}
              stroke="#F59E0B"
              strokeWidth={valleyHot ? 2 : 1.2}
              strokeDasharray={valleyHot ? undefined : '3 2'}
            />
            <text
              x={mapCalcX(0)}
              y={mapCalcY(calcFn(0)) + 23}
              fill="#FCD34D"
              fontSize="10.5"
              fontFamily="JetBrains Mono, monospace"
              textAnchor="middle"
            >
              {reverseReview && !revealedKeys['calc-valley'] ? 'Valley (?)' : 'Valley · slope = 0'}
            </text>
          </g>

          {/* Parabola Curve */}
          <path d={PARABOLA_PATH} fill="none" stroke="#38BDF8" strokeWidth="2.8" strokeLinecap="round" />

          {/* Clickable Amber Rise / Run Triangle */}
          <g
            className="vts-svg-hotspot"
            onClick={() => handleInspectStageElement('calc-tangent')}
            role="button"
            tabIndex={0}
            aria-label="Inspect tangent rise over run slope triangle"
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') handleInspectStageElement('calc-tangent');
            }}
          >
            <polygon
              points={`${mapCalcX(calcX)},${mapCalcY(calcY)} ${mapCalcX(calcX + 0.85)},${mapCalcY(calcY)} ${mapCalcX(calcX + 0.85)},${mapCalcY(calcY + slope * 0.85)}`}
              fill={tangentHot ? 'rgba(245, 158, 11, 0.22)' : 'rgba(245, 158, 11, 0.1)'}
            />
            <line
              x1={mapCalcX(calcX)}
              y1={mapCalcY(calcY)}
              x2={mapCalcX(calcX + 0.85)}
              y2={mapCalcY(calcY)}
              stroke="#F59E0B"
              strokeWidth="1.6"
              strokeDasharray="4 3"
            />
            <line
              x1={mapCalcX(calcX + 0.85)}
              y1={mapCalcY(calcY)}
              x2={mapCalcX(calcX + 0.85)}
              y2={mapCalcY(calcY + slope * 0.85)}
              stroke="#F59E0B"
              strokeWidth="1.6"
              strokeDasharray="4 3"
            />
            <line
              x1={mapCalcX(tanX1)}
              y1={mapCalcY(tanY1)}
              x2={mapCalcX(tanX2)}
              y2={mapCalcY(tanY2)}
              stroke="#2DD4BF"
              strokeWidth={tangentHot ? 3.5 : 2.8}
              strokeLinecap="round"
            />
            <circle cx={mapCalcX(calcX)} cy={mapCalcY(calcY)} r="13" fill="rgba(45, 212, 191, 0.22)" />
            <circle cx={mapCalcX(calcX)} cy={mapCalcY(calcY)} r="5.5" fill="#2DD4BF" stroke="#0D1320" strokeWidth="2" />
            <text
              x={
                calcX < -0.5
                  ? mapCalcX(calcX) + 64
                  : calcX > 0.5
                    ? mapCalcX(calcX) - 64
                    : mapCalcX(calcX)
              }
              y={Math.max(30, mapCalcY(calcY) - 22)}
              fill="#F8FAFC"
              fontSize="12"
              fontWeight="600"
              fontFamily="JetBrains Mono, monospace"
              textAnchor="middle"
            >
              {reverseReview && !revealedKeys['calc-slope']
                ? 'f′(x) = ?'
                : `f′(${calcX.toFixed(1)}) = ${formattedSlope}`}
            </text>
          </g>
        </svg>
      );
    }

    if (subject === 'biology') {
      const cx = mapBioX(effectiveProgress);
      const cy = mapBioY(mv);
      const threshHot = activeSpotlightId === 'bio-thresh';
      const naHot = activeSpotlightId === 'bio-na';
      const kHot = activeSpotlightId === 'bio-k';
      return (
        <div className={`vts-bio-lab ${compactForLive ? 'compact' : ''}`}>
          {/* Left: Live Action Potential Voltage Curve */}
          <div className="vts-bio-wave">
            <svg
              viewBox="0 0 375 224"
              className="vts-sim__svg"
              role="img"
              aria-label="Live neuron action potential voltage wave"
            >
              {/* Threshold line -55 mV (clickable!) */}
              <g
                className="vts-svg-hotspot"
                onClick={() => handleInspectStageElement('bio-thresh')}
                role="button"
                tabIndex={0}
                aria-label="Inspect minus 55 millivolt threshold"
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') handleInspectStageElement('bio-thresh');
                }}
              >
                <line
                  x1="34"
                  y1={mapBioY(-55)}
                  x2="358"
                  y2={mapBioY(-55)}
                  stroke="#F59E0B"
                  strokeWidth={threshHot ? 2.2 : 1.4}
                  strokeDasharray="5 4"
                  opacity={threshHot ? 1 : 0.78}
                />
                <rect
                  x="220"
                  y={mapBioY(-55) - 22}
                  width="136"
                  height="19"
                  rx="9"
                  fill={threshHot ? 'rgba(245, 158, 11, 0.24)' : 'rgba(245, 158, 11, 0.1)'}
                  stroke={threshHot ? '#F59E0B' : 'rgba(245, 158, 11, 0.35)'}
                />
                <text
                  x="288"
                  y={mapBioY(-55) - 9}
                  fill="#FCD34D"
                  fontSize="10"
                  fontFamily="JetBrains Mono, monospace"
                  textAnchor="middle"
                >
                  {reverseReview && !revealedKeys['bio-thresh'] ? 'Threshold (?)' : 'Threshold −55 mV'}
                </text>
              </g>

              {/* Resting baseline */}
              <line x1="34" y1={mapBioY(-70)} x2="358" y2={mapBioY(-70)} stroke="rgba(148,163,184,0.22)" strokeWidth="1" />
              <text x="38" y={mapBioY(-70) + 14} fill="#64748B" fontSize="10" fontFamily="JetBrains Mono, monospace">
                −70 mV rest
              </text>
              <text x="38" y={mapBioY(30) + 4} fill="#64748B" fontSize="10" fontFamily="JetBrains Mono, monospace">
                +30 mV peak
              </text>

              <path d={ACTION_POTENTIAL_PATH} fill="none" stroke="#38BDF8" strokeWidth="2.8" strokeLinecap="round" />

              <circle
                cx={cx}
                cy={cy}
                r="12"
                fill={naOpen ? 'rgba(45, 212, 191, 0.25)' : kOpen ? 'rgba(245, 158, 11, 0.25)' : 'rgba(56, 189, 248, 0.22)'}
              />
              <circle
                cx={cx}
                cy={cy}
                r="5.5"
                fill={naOpen ? '#2DD4BF' : kOpen ? '#F59E0B' : '#38BDF8'}
                stroke="#0D1320"
                strokeWidth="2"
              />
              <text
                x={Math.min(325, Math.max(78, cx))}
                y={Math.max(24, cy - 16)}
                fill="#F8FAFC"
                fontSize="11.5"
                fontWeight="600"
                fontFamily="JetBrains Mono, monospace"
                textAnchor="middle"
              >
                {Math.round(mv)} mV
              </text>
            </svg>
          </div>

          {/* Right: Synchronized Cell Membrane Ion Channels */}
          <div className="vts-bio-membrane">
            <div className="vts-bio-membrane__label">Outside cell (high Na⁺)</div>

            <div className="vts-bio-channels">
              {/* Clickable Na+ Channel */}
              <button
                type="button"
                className={`vts-channel-card ${naOpen ? 'is-open-teal' : ''} ${naHot ? 'is-focused' : ''}`}
                onClick={() => handleInspectStageElement('bio-na')}
              >
                <div className="vts-channel-card__head">
                  <span className="vts-channel-card__name">Na⁺ Gate</span>
                  <span className={`vts-channel-pill ${naOpen ? 'teal' : ''}`}>
                    <RecallMask
                      text={naOpen ? 'OPEN' : 'Closed'}
                      masked={reverseReview}
                      revealed={Boolean(revealedKeys['bio-na'])}
                      onReveal={() => revealItem('bio-na')}
                    />
                  </span>
                </div>
                <div className="vts-channel-pore" aria-hidden="true">
                  <span className={`vts-gate-leaf left ${naOpen ? 'open' : ''}`} />
                  <span className={`vts-ion-flow down ${naOpen ? 'active' : ''}`}>Na⁺ ↓</span>
                  <span className={`vts-gate-leaf right ${naOpen ? 'open' : ''}`} />
                </div>
                <span className="vts-channel-card__foot">
                  {naOpen ? 'Flooding inside (+)' : 'Waits for −55 mV'}
                </span>
              </button>

              {/* Clickable K+ Channel */}
              <button
                type="button"
                className={`vts-channel-card ${kOpen ? 'is-open-amber' : ''} ${kHot ? 'is-focused' : ''}`}
                onClick={() => handleInspectStageElement('bio-k')}
              >
                <div className="vts-channel-card__head">
                  <span className="vts-channel-card__name">K⁺ Gate</span>
                  <span className={`vts-channel-pill ${kOpen ? 'amber' : ''}`}>
                    {kOpen ? 'OPEN' : 'Closed'}
                  </span>
                </div>
                <div className="vts-channel-pore" aria-hidden="true">
                  <span className={`vts-gate-leaf left amber ${kOpen ? 'open' : ''}`} />
                  <span className={`vts-ion-flow up ${kOpen ? 'active' : ''}`}>K⁺ ↑</span>
                  <span className={`vts-gate-leaf right amber ${kOpen ? 'open' : ''}`} />
                </div>
                <span className="vts-channel-card__foot">
                  {kOpen ? 'Rushing out (reset)' : 'Opens at +30 mV'}
                </span>
              </button>
            </div>

            <div className="vts-bio-membrane__label">Inside axon ({Math.round(mv)} mV)</div>
          </div>
        </div>
      );
    }

    // Computer Science: Synchronized Code Execution + Live Call Stack Trace
    return (
      <div className={`vts-code-lab ${compactForLive ? 'compact' : ''}`}>
        {/* Left: Clickable Python Code Lines */}
        <div className="vts-code-pane" role="region" aria-label="Python recursion code trace">
          <div className="vts-code-pane__bar">
            <span>factorial.py</span>
            <span>Click any line to inspect</span>
          </div>
          <div className="vts-code-lines">
            {PYTHON_FACTORIAL_LINES.map((line, idx) => {
              const lineNum = idx + 1;
              const isExec = csStep.activeLine === lineNum;
              const targetEl =
                lineNum === 1 ? 'cs-line-1' : lineNum === 2 || lineNum === 3 ? 'cs-base' : 'cs-unwind';
              const isHot = activeSpotlightId === targetEl;
              return (
                <button
                  key={lineNum}
                  type="button"
                  className={`vts-code-line ${isExec ? 'active' : ''} ${isHot ? 'focused' : ''}`}
                  onClick={() => handleInspectStageElement(targetEl)}
                >
                  <span className="vts-code-lnum">{lineNum}</span>
                  <code>{line}</code>
                </button>
              );
            })}
          </div>
          <div className="vts-code-vars">
            <span className="vts-var-chip">
              <span>n</span>
              <strong>{csStep.nValue}</strong>
            </span>
            <span className="vts-var-chip teal">
              <span>return</span>
              <strong>
                <RecallMask
                  text={csStep.returnValue}
                  masked={reverseReview && csStep.activeLine === 3}
                  revealed={Boolean(revealedKeys['cs-ret'])}
                  onReveal={() => revealItem('cs-ret')}
                />
              </strong>
            </span>
          </div>
        </div>

        {/* Right: Animated Call Stack */}
        <div className="vts-stack-board">
          <div className="vts-stack-head">
            <span className="vts-stack-phase">{csStep.phase}</span>
            <span className="vts-stack-depth">
              {csStep.frames.length} frame{csStep.frames.length === 1 ? '' : 's'}
            </span>
          </div>

          <div className="vts-stack-frames">
            <AnimatePresence initial={false}>
              {[...csStep.frames].reverse().map((frame) => (
                <motion.button
                  key={frame.call}
                  type="button"
                  layout
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.2 }}
                  className={`vts-stack-frame ${frame.state}`}
                  onClick={() =>
                    handleInspectStageElement(frame.state === 'base' ? 'cs-base' : 'cs-unwind')
                  }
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
                </motion.button>
              ))}
            </AnimatePresence>
          </div>

          <p className="vts-stack-note">{csStep.note}</p>
        </div>
      </div>
    );
  };

  // ---------------------------------------------------------------------------
  // SCENE 3: ACTIVE RECALL CHECKPOINT ON STAGE
  // ---------------------------------------------------------------------------
  const renderRecallCheckpointScene = () => {
    const check = lesson.recall;
    const answered = recallChoice !== null;
    const isCorrect = recallChoice === check.correctIndex;

    return (
      <div className="vts-recall-scene">
        <div className="vts-recall-card">
          <div className="vts-recall-card__eyebrow">
            <Brain size={14} />
            <span>Active Recall Check · Scene 3 of 3</span>
          </div>

          <h3 className="vts-recall-card__prompt">{check.prompt}</h3>

          <div className="vts-recall-options">
            {check.options.map((opt, idx) => {
              const chosen = recallChoice === idx;
              const right = idx === check.correctIndex;
              let cls = 'vts-recall-opt';
              if (answered) {
                if (right) cls += ' correct';
                else if (chosen) cls += ' miss';
              }
              return (
                <button
                  key={opt}
                  type="button"
                  className={cls}
                  onClick={() => setRecallChoice(idx)}
                >
                  <span>{opt}</span>
                  {answered && right && <CheckCircle2 size={15} />}
                </button>
              );
            })}
          </div>

          {answered && (
            <div className={`vts-recall-feedback ${isCorrect ? 'good' : 'coach'}`}>
              <p>{isCorrect ? check.correctFeedback : check.coachFeedback}</p>
              <div className="vts-recall-feedback__actions">
                {!isCorrect ? (
                  <button
                    type="button"
                    className="vts-btn-stage-primary"
                    onClick={() => {
                      setSceneId(2);
                      setProgress(check.remediateProgress);
                      setIsPlaying(false);
                    }}
                  >
                    <Sparkles size={13} />
                    <span>{check.remediateLabel}</span>
                  </button>
                ) : (
                  <>
                    <button
                      type="button"
                      className="vts-tool-btn"
                      onClick={() => {
                        setShowPractice(true);
                        setThreadOpen(true);
                      }}
                    >
                      <BookOpen size={13} />
                      <span>Try practice problem</span>
                    </button>
                    <button
                      type="button"
                      className="vts-btn-stage-primary"
                      onClick={() => {
                        setSceneId(2);
                        setReverseReview(true);
                        setRevealedKeys({});
                        setReviewOutcome('none');
                        setIsPlaying(false);
                      }}
                    >
                      <RotateCcw size={13} />
                      <span>Run 60s Reverse Review</span>
                    </button>
                  </>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    );
  };

  // ---------------------------------------------------------------------------
  // RENDER
  // ---------------------------------------------------------------------------
  return (
    <div
      className="vts-shell"
      id="visual-studio-preview"
      onPointerDown={() => markDemoInteracted(subject)}
    >
      {/* 1. Studio Window Header: Subject Lesson Tabs + Source PDF + Visual / Ask Live */}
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
              {SUBJECT_LESSONS[key].tab}
            </button>
          ))}
        </div>

        <div className="vts-chrome__right">
          <span className="vts-doc-chip" title="Grounded directly in your uploaded slides">
            <FileText size={12} />
            <span>
              {lesson.doc} · {lesson.docPage}
            </span>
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
              <span>Visual Studio</span>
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

      {/* 2. Spatial Study Desk Stage */}
      <div className="vts-stage">
        {mode === 'visual' ? (
          <>
            {/* Real Lucid Stage Topbar */}
            <div className="vts-hud">
              <div className="vts-hud__identity">
                <div className="vts-breadcrumb">
                  <span className="vts-live-dot" aria-hidden="true" />
                  <span>{lesson.strategyLabel}</span>
                  <span className="vts-breadcrumb__sep">/</span>
                  <span>
                    Scene {sceneId} of 3 ·{' '}
                    {sceneId === 1 ? 'Whole Map' : sceneId === 2 ? lesson.scene2Title : 'Active Recall'}
                  </span>
                </div>
                <div className="vts-prompt-line">“{lesson.prompt}”</div>
              </div>

              <div className="vts-hud__tools">
                <button
                  type="button"
                  id="demo-map-btn"
                  className={`vts-tool-btn ${sceneId === 1 ? 'active' : ''}`}
                  onClick={() => handleJumpToScene(sceneId === 1 ? 2 : 1)}
                  title="See the Big-Picture Spatial Map first"
                >
                  <Compass size={13} />
                  <span>Map</span>
                </button>

                <div className="vts-popover-anchor">
                  <button
                    type="button"
                    id="demo-own-link-btn"
                    className={`vts-tool-btn ${showOwnLink ? 'active' : ''}`}
                    onClick={() => setShowOwnLink((v) => !v)}
                    title="Reframe this scene using your own analogy"
                  >
                    <Link2 size={13} />
                    <span>Own Link</span>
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
                        <p className="vts-ownlink-popover__desc">
                          Pick a familiar world — Lucid reframes this scene around it.
                        </p>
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
                              {lesson.analogies[key].label}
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
                    if (sceneId === 3) setSceneId(2);
                    setReverseReview((prev) => {
                      if (!prev) {
                        setRevealedKeys({});
                        setReviewOutcome('none');
                      }
                      return !prev;
                    });
                  }}
                >
                  <RotateCcw size={13} />
                  <span>{reverseReview ? 'Exit Review' : 'Reverse Review'}</span>
                </button>

                <button
                  type="button"
                  id="demo-thread-btn"
                  className={`vts-tool-btn ${threadOpen ? 'active' : ''}`}
                  onClick={() => setThreadOpen((v) => !v)}
                  title="Open Tutor Thread & Practice drawer"
                >
                  <MessageSquare size={13} />
                  <span>Thread</span>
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
                  pill on the visual to test your memory.
                </span>
              </div>
            )}

            {/* Split Spatial Study Desk: Visual Stage + Collapsible Tutor Thread Drawer */}
            <div className={`vts-desk ${threadOpen ? 'has-drawer' : ''}`}>
              <div
                className="vts-desk__stage"
                onClick={() => {
                  if (showOwnLink) setShowOwnLink(false);
                }}
              >
                <motion.div
                  key={`${subject}-scene-${sceneId}`}
                  initial={{ opacity: 0, y: 5 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.16 }}
                  className="vts-scene-panel"
                >
                    {sceneId === 1 && renderSpatialMapScene()}

                    {sceneId === 2 && (
                      <div className="vts-lab-wrap">
                        {/* Click-to-Ask Visual Stage */}
                        <div className="vts-lab-canvas">
                          <div className="vts-lab-hint">
                            <MousePointerClick size={12} />
                            <span>Click any highlighted element to ask Lucid</span>
                          </div>
                          {renderInteractiveVisualBoard(false)}
                        </div>

                        {/* Unified Inline Control Dock (Scrubber + Live Readouts + Own Link Anchor) */}
                        <div className="vts-lab-dock">
                          <div className="vts-lab-dock__slider">
                            <div className="vts-slider-label-row">
                              <label htmlFor="vts-scrubber">
                                {subject === 'calculus'
                                  ? `Drag x along curve (${calcX.toFixed(1)})`
                                  : subject === 'biology'
                                    ? `${bioStage} · ${bioTimeMs} ms`
                                    : `Step ${csStepIdx + 1} of ${RECURSION_STEPS.length} · ${csStep.phase}`}
                              </label>
                              {subject === 'cs' ? (
                                <div className="vts-stepper-btns">
                                  <button
                                    type="button"
                                    className="vts-play-inline"
                                    onClick={() => stepCodeTrace(-1)}
                                    disabled={csStepIdx === 0}
                                    aria-label="Previous step"
                                  >
                                    <ChevronLeft size={12} />
                                    <span>Prev</span>
                                  </button>
                                  <button
                                    type="button"
                                    className="vts-play-inline"
                                    onClick={() => stepCodeTrace(1)}
                                    disabled={csStepIdx === RECURSION_STEPS.length - 1}
                                    aria-label="Next step"
                                  >
                                    <span>Next</span>
                                    <ChevronRight size={12} />
                                  </button>
                                </div>
                              ) : (
                                <span className="vts-dock-readout">
                                  {subject === 'calculus' ? (
                                    <>
                                      Slope:{' '}
                                      <strong>
                                        <RecallMask
                                          text={formattedSlope}
                                          masked={reverseReview}
                                          revealed={Boolean(revealedKeys['calc-slope'])}
                                          onReveal={() => revealItem('calc-slope')}
                                        />
                                      </strong>
                                    </>
                                  ) : (
                                    <>
                                      Voltage:{' '}
                                      <strong>
                                        <RecallMask
                                          text={`${Math.round(mv)} mV`}
                                          masked={reverseReview}
                                          revealed={Boolean(revealedKeys['bio-mv'])}
                                          onReveal={() => revealItem('bio-mv')}
                                        />
                                      </strong>
                                    </>
                                  )}
                                </span>
                              )}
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

                          {/* Single Own-Link Memory Anchor Pill */}
                          <button
                            type="button"
                            className="vts-anchor-pill"
                            onClick={(e) => {
                              e.stopPropagation();
                              setShowOwnLink((v) => !v);
                            }}
                            title="Change analogy world"
                          >
                            <span className="vts-anchor-pill__eyebrow">
                              <Link2 size={11} />
                              <span>Own Link · {currentAnalogy.label}</span>
                            </span>
                            <span className="vts-anchor-pill__text">{currentAnalogy.stageAnchor}</span>
                          </button>
                        </div>
                      </div>
                    )}

                    {sceneId === 3 && renderRecallCheckpointScene()}
                </motion.div>
              </div>

              {/* Collapsible Tutor Thread Drawer (Click-to-Ask Inspector + Python-verified Practice) */}
              <AnimatePresence>
                {threadOpen && (
                  <motion.aside
                    initial={{ opacity: 0, x: 18 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 18 }}
                    transition={{ duration: 0.2 }}
                    className="vts-drawer"
                    aria-label="Lucid Tutor Thread"
                  >
                    <div className="vts-drawer__head">
                      <span className="vts-drawer__title">
                        <MessageSquare size={14} />
                        <span>Tutor Thread</span>
                      </span>
                      <button
                        type="button"
                        className="vts-drawer__close"
                        onClick={() => setThreadOpen(false)}
                        aria-label="Close Tutor Thread"
                      >
                        <X size={14} />
                      </button>
                    </div>

                    <div className="vts-drawer__body">
                      {showPractice ? (
                        <div className="vts-practice-box">
                          <div className="vts-practice-box__top">
                            <span className="vts-practice-eyebrow">Practice Challenge</span>
                            <span className="vts-verified-badge">
                              <CheckCircle2 size={11} />
                              <span>Python-verified</span>
                            </span>
                          </div>
                          <h4>{lesson.practice.title}</h4>
                          <p className="vts-practice-prompt">{lesson.practice.prompt}</p>

                          <div className="vts-practice-opts">
                            {lesson.practice.options.map((opt, idx) => {
                              const chosen = practiceChoice === idx;
                              const right = idx === lesson.practice.correctIndex;
                              let cls = 'vts-practice-opt';
                              if (practiceChoice !== null) {
                                if (right) cls += ' correct';
                                else if (chosen) cls += ' miss';
                              }
                              return (
                                <button
                                  key={opt}
                                  type="button"
                                  className={cls}
                                  onClick={() => setPracticeChoice(idx)}
                                >
                                  {opt}
                                </button>
                              );
                            })}
                          </div>

                          {showPracticeHint && (
                            <div className="vts-practice-hint">
                              <Lightbulb size={12} />
                              <span>{lesson.practice.hint}</span>
                            </div>
                          )}

                          {showPracticeSolution && (
                            <div className="vts-practice-sol">{lesson.practice.solution}</div>
                          )}

                          <div className="vts-drawer-chips">
                            {!showPracticeHint && (
                              <button
                                type="button"
                                className="vts-drawer-chip"
                                onClick={() => setShowPracticeHint(true)}
                              >
                                <HelpCircle size={11} />
                                <span>Hint</span>
                              </button>
                            )}
                            <button
                              type="button"
                              className="vts-drawer-chip"
                              onClick={() => setShowPracticeSolution((v) => !v)}
                            >
                              <BookOpen size={11} />
                              <span>{showPracticeSolution ? 'Hide solution' : 'Show solution'}</span>
                            </button>
                            <button
                              type="button"
                              className="vts-drawer-chip"
                              onClick={() => setShowPractice(false)}
                            >
                              <span>Back to notes</span>
                            </button>
                          </div>
                        </div>
                      ) : inspectedEl ? (
                        <>
                          <div className="vts-inspector-card">
                            <span className="vts-inspector-card__eyebrow">{inspectedEl.eyebrow}</span>
                            <strong>{inspectedEl.label}</strong>
                            <span className="vts-inspector-card__detail">{inspectedEl.detail}</span>
                          </div>

                          <div className="vts-tutor-bubble">
                            <span className="vts-tutor-bubble__role">Lucid Tutor</span>
                            <p>{simplerMode ? inspectedEl.simpler : inspectedEl.explanation}</p>
                          </div>

                          <div className="vts-tutor-bubble subtle">
                            <span className="vts-tutor-bubble__role">
                              Own Link · {currentAnalogy.label}
                            </span>
                            <p>{currentAnalogy.short}</p>
                          </div>
                        </>
                      ) : (
                        <div className="vts-drawer-empty">
                          <p>
                            Click any part of the visual stage — a curve point, ion gate, or line of
                            code — and Lucid explains it right here without restarting your lesson.
                          </p>
                          <div className="vts-tutor-bubble subtle">
                            <span className="vts-tutor-bubble__role">
                              Own Link · {currentAnalogy.label}
                            </span>
                            <p>{currentAnalogy.short}</p>
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="vts-drawer__foot">
                      {inspectedEl && !showPractice && (
                        <button
                          type="button"
                          className={`vts-drawer-chip ${simplerMode ? 'active' : ''}`}
                          onClick={() => setSimplerMode((v) => !v)}
                        >
                          <Sparkles size={11} />
                          <span>{simplerMode ? 'Full intuition' : 'Explain simpler'}</span>
                        </button>
                      )}
                      {!showPractice && (
                        <button
                          type="button"
                          className="vts-drawer-chip accent"
                          onClick={() => {
                            setShowPractice(true);
                            setPracticeChoice(null);
                            setShowPracticeHint(false);
                            setShowPracticeSolution(false);
                          }}
                        >
                          <CheckCircle2 size={11} />
                          <span>Practice problem</span>
                        </button>
                      )}
                      <button
                        type="button"
                        className="vts-drawer-chip"
                        onClick={() => {
                          stopVoice();
                          setIsPlaying(false);
                          setMode('live');
                        }}
                      >
                        <Mic size={11} />
                        <span>Ask Live</span>
                      </button>
                    </div>
                  </motion.aside>
                )}
              </AnimatePresence>
            </div>

            {/* Kinetic Narration Captions (hidden on Scene 3 Recall & Reverse Review) */}
            {sceneId !== 3 && !reverseReview && (
              <div className="vts-caption-bar" aria-live="off">
                <Volume2 size={14} className="vts-caption-icon" />
                <p className="vts-kinetic-line">
                  {captionWords.map((word, idx) => (
                    <span key={`${subject}-${sceneId}-${idx}`} className={idx <= activeWordIdx ? 'lit' : 'dim'}>
                      {word}{' '}
                    </span>
                  ))}
                </p>
              </div>
            )}

            {/* Bottom Video-Style 3-Scene Chapter Player OR Reverse Recall Rating Bar */}
            {reverseReview ? (
              <div className="vts-player-bar vts-player-bar--review">
                {reviewOutcome === 'none' ? (
                  <>
                    <span className="vts-review-bar__label">
                      Reverse Recall · Tap blurred labels above, then rate yourself:
                    </span>
                    <div className="vts-review-bar__actions">
                      <button
                        type="button"
                        className="vts-tool-btn"
                        onClick={() => setReviewOutcome('fuzzy')}
                      >
                        <EyeOff size={13} />
                        <span>Fuzzy — reinforce tomorrow</span>
                      </button>
                      <button
                        type="button"
                        className="vts-btn-stage-primary"
                        onClick={() => setReviewOutcome('got_it')}
                      >
                        <CheckCircle2 size={13} />
                        <span>Got it!</span>
                      </button>
                    </div>
                  </>
                ) : (
                  <div className="vts-review-bar__done">
                    <CheckCircle2 size={15} />
                    <span>
                      {reviewOutcome === 'got_it'
                        ? 'Memory locked in — spaced review interval bumped from 1d → 3d.'
                        : 'No problem — scheduled a quick visual refresher for tomorrow (1d).'}
                    </span>
                    <button
                      type="button"
                      className="vts-tool-btn"
                      onClick={() => {
                        setReverseReview(false);
                        setReviewOutcome('none');
                      }}
                    >
                      <span>Done</span>
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="vts-player-bar">
                <button
                  type="button"
                  className="vts-play-circle"
                  onClick={() => {
                    if (sceneId !== 2) {
                      setSceneId(2);
                      setIsPlaying(true);
                    } else {
                      setIsPlaying((v) => !v);
                    }
                  }}
                  aria-label={isPlaying && sceneId === 2 ? 'Pause lesson' : 'Play lesson'}
                >
                  {isPlaying && sceneId === 2 ? <Pause size={13} /> : <Play size={13} fill="currentColor" />}
                </button>

                <div className="vts-chapters" role="tablist" aria-label="Lesson scenes">
                  {(
                    [
                      { id: 1 as SceneId, label: '1 · Whole Map' },
                      { id: 2 as SceneId, label: `2 · ${lesson.scene2Title}` },
                      { id: 3 as SceneId, label: '3 · Recall Check' },
                    ] as const
                  ).map((chap) => (
                    <button
                      key={chap.id}
                      type="button"
                      role="tab"
                      aria-selected={sceneId === chap.id}
                      className={`vts-chapter-btn ${sceneId === chap.id ? 'active' : ''}`}
                      onClick={() => handleJumpToScene(chap.id)}
                    >
                      {chap.label}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  className="vts-player-try"
                  onClick={() => openWaitlistModal({ source: 'demo_stage', demoSubject: subject })}
                >
                  <span>Request access for your topic</span>
                  <ArrowRight size={13} aria-hidden="true" />
                </button>
              </div>
            )}
          </>
        ) : (
          /* LIVE VOICE CLASSROOM VIEW — Shares the EXACT SAME Interactive Visual Stage */
          <div className="vts-live">
            <div className="vts-live__board">
              <div className="vts-live__board-bar">
                <span className="vts-live-tag">
                  <Sparkles size={12} />
                  <span>{currentLiveQA.toolCallLabel}</span>
                </span>
                <button type="button" className="vts-tool-btn" onClick={() => setMode('visual')}>
                  <span>Back to studio</span>
                </button>
              </div>
              {renderInteractiveVisualBoard(true)}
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
                  <div className="vts-live__sub">
                    Interrupt out loud — Lucid spotlights and drives your exact board.
                  </div>
                </div>
              </div>

              <div className="vts-live__prompt-list">
                {lesson.liveQA.map((item) => (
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

              <motion.div
                key={`${subject}-${currentLiveQA.id}`}
                initial={{ opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.16 }}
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

              <button
                type="button"
                className="vts-live__cta"
                onClick={() =>
                  openWaitlistModal({ source: 'demo_live_voice', demoSubject: subject })
                }
              >
                <span>Request access for your notes</span>
                <ArrowRight size={14} aria-hidden="true" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
