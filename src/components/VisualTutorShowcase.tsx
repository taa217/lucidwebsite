import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowRight,
  Brain,
  CheckCircle2,
  Compass,
  Eye,
  FileText,
  Link2,
  Mic,
  Pause,
  Play,
  RotateCcw,
  SkipBack,
  SkipForward,
  Sparkles,
  Subtitles,
  Volume2,
} from 'lucide-react';

type StudioMode = 'visual' | 'live';
type AnalogyKey = 'driving' | 'cooking' | 'gaming' | 'sports';

interface AnalogyOption {
  key: AnalogyKey;
  label: string;
  anchor: string;
  headline: string;
  explanation: string;
}

const ANALOGIES: Record<AnalogyKey, AnalogyOption> = {
  driving: {
    key: 'driving',
    label: 'Driving',
    anchor: 'Your car speedometer',
    headline: 'A derivative is your speedometer, not your trip average.',
    explanation:
      'Your odometer tells you how far you drove in an hour. The derivative is the exact needle reading at 2:14:03 PM—your instantaneous rate of change right now.',
  },
  cooking: {
    key: 'cooking',
    label: 'Cooking',
    anchor: 'Roasting pan temperature rise',
    headline: 'A derivative is how fast the oven heats at this exact second.',
    explanation:
      'Instead of waiting 40 minutes to check the roast, the derivative tells you how many degrees per minute the temperature is climbing right at minute 12.',
  },
  gaming: {
    key: 'gaming',
    label: 'Gaming',
    anchor: 'Burst DPS on a boss bar',
    headline: 'A derivative is instant burst DPS, not end-of-match damage.',
    explanation:
      'Total damage is the whole curve. The derivative measures the exact steepness of the boss health bar dropping during your 2-second combo window.',
  },
  sports: {
    key: 'sports',
    label: 'Sports',
    anchor: 'A sprinter exploding off the blocks',
    headline: 'A derivative is radar-gun speed at the 20-meter mark.',
    explanation:
      'A stopwatch gives your average pace for the 100m dash. The derivative is a laser clock capturing your exact velocity at a single stride.',
  },
};

interface MindMapBranch {
  id: string;
  label: string;
  summary: string;
  detail: string;
  color: string;
}

const MIND_MAP_BRANCHES: MindMapBranch[] = [
  {
    id: 'rate',
    label: 'Instant Rate',
    summary: 'How fast a value shifts at one exact moment.',
    detail: 'Replaces rough averages over big intervals with exact local motion.',
    color: '#2DD4BF',
  },
  {
    id: 'tangent',
    label: 'Tangent Slope',
    summary: 'The straight line kissing the curve at one point.',
    detail: 'Steeper tilt means faster change; a flat horizontal line means slope = 0.',
    color: '#38BDF8',
  },
  {
    id: 'limit',
    label: 'Zooming In',
    summary: 'Shrink the gap Δx until curved lines look straight.',
    detail: 'Zoom far enough into any smooth curve and its slope becomes crystal clear.',
    color: '#F59E0B',
  },
  {
    id: 'power',
    label: 'Finding Peaks',
    summary: 'Spot maximums, minimums, and turning points.',
    detail: 'Wherever growth pauses to turn around, f′(x) crosses straight through zero.',
    color: '#34D399',
  },
];

interface LivePrompt {
  id: string;
  question: string;
  highlightX: number;
  boardTag: string;
  tutorReply: string;
}

const LIVE_PROMPTS: LivePrompt[] = [
  {
    id: 'zero',
    question: 'Wait—why does slope hit zero at the bottom?',
    highlightX: 0,
    boardTag: 'Spotlighting vertex x = 0',
    tutorReply:
      'Look at the teal tangent line I just pinned to the bottom of the valley. On the left, the curve falls (negative slope). On the right, it climbs (positive slope). Right at x = 0, it pauses completely flat—so f′(0) = 0.',
  },
  {
    id: 'steep',
    question: 'Show me what happens when x moves further right',
    highlightX: 2.3,
    boardTag: 'Spotlighting steep climb at x = 2.3',
    tutorReply:
      'Watch the slope triangle stretch vertically as I slide x out to 2.3. Because f(x) grows quadratically, each extra step right increases height much faster—jumping the slope up to +1.15.',
  },
  {
    id: 'physics',
    question: 'Connect this curve to velocity in physics',
    highlightX: -1.8,
    boardTag: 'Mapping curve height → position, slope → velocity',
    tutorReply:
      'Picture the curve as an elevator’s height over time. Here at x = -1.8, the downward tilt (-0.90) tells you the elevator is descending. The steeper the tilt, the faster it moves.',
  },
];

const SCENE_META = [
  {
    id: 1,
    shortTitle: 'Spatial Map',
    strategy: 'Mind Map',
    caption:
      'Start with the whole system first: every derivative connects four simple ideas—click any branch to inspect it.',
  },
  {
    id: 2,
    shortTitle: 'Interactive Slope',
    strategy: 'Simulation',
    caption:
      'Drag x along the curve to see the tangent line tilt in real time—steep climbs give big positive slopes, valleys flatten to zero.',
  },
  {
    id: 3,
    shortTitle: 'Trap vs. Reality',
    strategy: 'Contrast + Own Link',
    caption:
      'Forget memorizing rules blind. Use Own Link to connect derivatives to a world you already know intuitively.',
  },
  {
    id: 4,
    shortTitle: 'Recall Check',
    strategy: 'Active Recall',
    caption:
      'Every few scenes, Lucid checks your memory gently—no failure, only visual feedback that locks the idea in.',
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

// Map mathematical coordinates x in [-3, 3], y in [-0.6, 2.4] to SVG viewBox 520 x 240
const mapX = (x: number) => 260 + x * 72;
const mapY = (y: number) => 195 - y * 68;
const curveFn = (x: number) => 0.25 * x * x - 0.15;
const derivFn = (x: number) => 0.5 * x;

function buildParabolaPath(): string {
  const pts: string[] = [];
  for (let i = -30; i <= 30; i++) {
    const x = i / 10;
    const y = curveFn(x);
    pts.push(`${i === -30 ? 'M' : 'L'} ${mapX(x).toFixed(1)} ${mapY(y).toFixed(1)}`);
  }
  return pts.join(' ');
}

const PARABOLA_PATH = buildParabolaPath();

export const VisualTutorShowcase: React.FC = () => {
  const [mode, setMode] = useState<StudioMode>('visual');
  const [activeScene, setActiveScene] = useState<number>(2); // Open on Interactive Slope Lab for immediate wow!
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [showCaptions, setShowCaptions] = useState<boolean>(true);
  const [reverseReview, setReverseReview] = useState<boolean>(false);
  const [revealedKeys, setRevealedKeys] = useState<Record<string, boolean>>({});
  const [analogy, setAnalogy] = useState<AnalogyKey>('driving');
  const [showOwnLinkPopover, setShowOwnLinkPopover] = useState<boolean>(false);

  // Scene 1 state
  const [activeBranchId, setActiveBranchId] = useState<string>('tangent');

  // Scene 2 interactive tangent state
  const [sliderX, setSliderX] = useState<number>(1.5);

  // Scene 4 recall quiz state
  const [selectedOption, setSelectedOption] = useState<number | null>(null);

  // Live voice classroom state
  const [activePromptId, setActivePromptId] = useState<string>('zero');

  // Gentle auto-advance only when user explicitly clicks Play
  useEffect(() => {
    if (!isPlaying || mode !== 'visual') return;
    const timer = window.setInterval(() => {
      setActiveScene((prev) => (prev >= 4 ? 1 : prev + 1));
    }, 5500);
    return () => window.clearInterval(timer);
  }, [isPlaying, mode]);

  const toggleReverseReview = () => {
    setIsPlaying(false);
    setShowOwnLinkPopover(false);
    setReverseReview((prev) => {
      if (!prev) {
        setRevealedKeys({});
        if (activeScene === 4) setActiveScene(1);
      }
      return !prev;
    });
  };

  const revealItem = (key: string) => {
    setRevealedKeys((prev) => ({ ...prev, [key]: true }));
  };

  const currentMeta = SCENE_META[activeScene - 1];
  const currentAnalogy = ANALOGIES[analogy];
  const activeBranch =
    MIND_MAP_BRANCHES.find((b) => b.id === activeBranchId) || MIND_MAP_BRANCHES[0];

  // Tangent geometry for Scene 2 and Live Voice board
  const activeX =
    mode === 'live'
      ? (LIVE_PROMPTS.find((p) => p.id === activePromptId)?.highlightX ?? 0)
      : sliderX;
  const activeY = curveFn(activeX);
  const slope = derivFn(activeX);
  const formattedSlope =
    Math.abs(slope) < 0.005 ? '0.00' : `${slope > 0 ? '+' : ''}${slope.toFixed(2)}`;

  const tanSpan = 1.25;
  const tanX1 = activeX - tanSpan;
  const tanY1 = activeY - slope * tanSpan;
  const tanX2 = activeX + tanSpan;
  const tanY2 = activeY + slope * tanSpan;

  const slopeDescription =
    Math.abs(slope) < 0.08
      ? 'Momentarily flat — turning point'
      : slope > 0.75
        ? 'Climbing rapidly (steep positive rate)'
        : slope > 0
          ? 'Climbing gently (positive rate)'
          : slope < -0.75
            ? 'Falling rapidly (steep negative rate)'
            : 'Falling gently (negative rate)';

  const activeLivePrompt =
    LIVE_PROMPTS.find((p) => p.id === activePromptId) || LIVE_PROMPTS[0];

  const recallOptions = [
    'Negative — the curve is still falling',
    'Zero — the tangent line is momentarily flat',
    'Undefined — curves cannot have a slope at a valley',
  ];
  const correctRecallIdx = 1;

  return (
    <div className="vts-shell" id="visual-studio-preview">
      {/* Top Prompt & Studio Mode Chrome */}
      <div className="vts-chrome">
        <div className="vts-chrome__left">
          <div className="vts-traffic" aria-hidden="true">
            <span />
            <span />
            <span />
          </div>
          <div className="vts-prompt-pill">
            <span className="vts-prompt-doc">
              <FileText size={12} />
              <span>@Lecture_04_Calculus.pdf</span>
            </span>
            <span className="vts-prompt-text">Explain derivatives visually and intuitively</span>
          </div>
        </div>

        <div className="vts-mode-switch" role="tablist" aria-label="Lucid workspace mode">
          <button
            type="button"
            role="tab"
            id="demo-mode-visual"
            aria-selected={mode === 'visual'}
            className={`vts-mode-btn ${mode === 'visual' ? 'active' : ''}`}
            onClick={() => setMode('visual')}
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
              setIsPlaying(false);
              setMode('live');
            }}
          >
            <Mic size={13} />
            <span>Live Voice</span>
          </button>
        </div>
      </div>

      {/* Main Cinema Stage */}
      <div className="vts-stage">
        {mode === 'visual' ? (
          <>
            {/* Stage HUD Bar (Mirrors verity VisualTutorStage topbar) */}
            <div className="vts-hud">
              <div className="vts-crumb">
                <span className="vts-crumb__dot" />
                <span className="vts-crumb__strategy">{currentMeta.strategy}</span>
                <span className="vts-crumb__sep">/</span>
                <span className="vts-crumb__title">{currentMeta.shortTitle}</span>
              </div>

              <div className="vts-hud__tools">
                <div className="vts-popover-anchor">
                  <button
                    type="button"
                    id="demo-own-link-btn"
                    className={`vts-tool-btn ${showOwnLinkPopover ? 'active' : ''}`}
                    onClick={() => {
                      setIsPlaying(false);
                      setShowOwnLinkPopover((v) => !v);
                    }}
                  >
                    <Link2 size={13} />
                    <span>Own Link: {currentAnalogy.label}</span>
                  </button>

                  <AnimatePresence>
                    {showOwnLinkPopover && (
                      <motion.div
                        initial={{ opacity: 0, y: -6, scale: 0.97 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: -6, scale: 0.97 }}
                        transition={{ duration: 0.16 }}
                        className="vts-ownlink-popover"
                      >
                        <div className="vts-ownlink-popover__title">
                          Reframe with something you know
                        </div>
                        <p className="vts-ownlink-popover__sub">
                          Lucid adapts the lesson analogy in seconds without restarting.
                        </p>
                        <div className="vts-ownlink-chips">
                          {(Object.keys(ANALOGIES) as AnalogyKey[]).map((key) => (
                            <button
                              key={key}
                              type="button"
                              className={`vts-ownlink-chip ${analogy === key ? 'selected' : ''}`}
                              onClick={() => {
                                setAnalogy(key);
                                setShowOwnLinkPopover(false);
                                setActiveScene(3);
                              }}
                            >
                              {ANALOGIES[key].label}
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
                  onClick={toggleReverseReview}
                >
                  <RotateCcw size={13} />
                  <span>{reverseReview ? 'Exit Review' : 'Reverse Review'}</span>
                </button>

                <button
                  type="button"
                  className={`vts-tool-btn icon-only ${!showCaptions ? 'muted' : ''}`}
                  onClick={() => setShowCaptions((v) => !v)}
                  aria-label={showCaptions ? 'Hide captions' : 'Show captions'}
                  title={showCaptions ? 'Hide captions' : 'Show captions'}
                >
                  <Subtitles size={14} />
                </button>
              </div>
            </div>

            {reverseReview && (
              <div className="vts-review-banner" role="status">
                <RotateCcw size={13} />
                <span>
                  <strong>Reverse Review Active:</strong> Key terms are masked. Click any{' '}
                  <em>Recall</em> pill to test your memory.
                </span>
              </div>
            )}

            {/* Scene Canvas */}
            <div className="vts-canvas">
              <AnimatePresence mode="wait">
                {/* SCENE 1: SPATIAL MAP */}
                {activeScene === 1 && (
                  <motion.div
                    key="scene-1"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.24 }}
                    className="vts-scene vts-mindmap"
                  >
                    <div className="vts-mindmap__hub">
                      <Compass size={16} className="vts-accent-icon" />
                      <div>
                        <div className="vts-mindmap__hub-title">Derivative f′(x)</div>
                        <div className="vts-mindmap__hub-sub">Instantaneous Rate of Change</div>
                      </div>
                    </div>

                    {/* Subtle curved SVG connector lines */}
                    <svg
                      className="vts-mindmap__lines"
                      viewBox="0 0 760 44"
                      preserveAspectRatio="none"
                      aria-hidden="true"
                    >
                      <path
                        d="M 380 0 C 380 26, 95 16, 95 44"
                        fill="none"
                        stroke={activeBranchId === 'rate' ? '#2DD4BF' : 'rgba(148,163,184,0.28)'}
                        strokeWidth={activeBranchId === 'rate' ? '2.2' : '1.4'}
                      />
                      <path
                        d="M 380 0 C 380 26, 285 16, 285 44"
                        fill="none"
                        stroke={activeBranchId === 'tangent' ? '#38BDF8' : 'rgba(148,163,184,0.28)'}
                        strokeWidth={activeBranchId === 'tangent' ? '2.2' : '1.4'}
                      />
                      <path
                        d="M 380 0 C 380 26, 475 16, 475 44"
                        fill="none"
                        stroke={activeBranchId === 'limit' ? '#F59E0B' : 'rgba(148,163,184,0.28)'}
                        strokeWidth={activeBranchId === 'limit' ? '2.2' : '1.4'}
                      />
                      <path
                        d="M 380 0 C 380 26, 665 16, 665 44"
                        fill="none"
                        stroke={activeBranchId === 'power' ? '#34D399' : 'rgba(148,163,184,0.28)'}
                        strokeWidth={activeBranchId === 'power' ? '2.2' : '1.4'}
                      />
                    </svg>

                    <div className="vts-mindmap__grid">
                      {MIND_MAP_BRANCHES.map((branch) => {
                        const isSelected = branch.id === activeBranchId;
                        return (
                          <button
                            key={branch.id}
                            type="button"
                            className={`vts-branch-card ${isSelected ? 'selected' : ''}`}
                            onClick={() => {
                              setIsPlaying(false);
                              setActiveBranchId(branch.id);
                            }}
                          >
                            <div className="vts-branch-card__top">
                              <span
                                className="vts-branch-dot"
                                style={{ background: branch.color }}
                              />
                              <span className="vts-branch-label">
                                <RecallMask
                                  text={branch.label}
                                  masked={reverseReview}
                                  revealed={Boolean(revealedKeys[`mm-${branch.id}`])}
                                  onReveal={() => revealItem(`mm-${branch.id}`)}
                                />
                              </span>
                            </div>
                            <p className="vts-branch-summary">{branch.summary}</p>
                          </button>
                        );
                      })}
                    </div>

                    <div className="vts-mindmap__focus-note">
                      <span
                        className="vts-branch-dot"
                        style={{ background: activeBranch.color }}
                      />
                      <span>
                        <strong>
                          <RecallMask
                            text={activeBranch.label}
                            masked={reverseReview}
                            revealed={Boolean(revealedKeys[`mm-${activeBranch.id}`])}
                            onReveal={() => revealItem(`mm-${activeBranch.id}`)}
                          />
                          :
                        </strong>{' '}
                        {activeBranch.detail}
                      </span>
                    </div>
                  </motion.div>
                )}

                {/* SCENE 2: INTERACTIVE TANGENT SIMULATION */}
                {activeScene === 2 && (
                  <motion.div
                    key="scene-2"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.24 }}
                    className="vts-scene vts-sim"
                  >
                    <div className="vts-sim__plot-wrap">
                      <svg
                        viewBox="0 0 520 240"
                        className="vts-sim__svg"
                        role="img"
                        aria-label="Interactive parabola curve with live tangent slope line"
                      >
                        {/* Minimal axes */}
                        <line
                          x1="28"
                          y1={mapY(0)}
                          x2="492"
                          y2={mapY(0)}
                          stroke="rgba(148,163,184,0.22)"
                          strokeWidth="1"
                        />
                        <line
                          x1={mapX(0)}
                          y1="16"
                          x2={mapX(0)}
                          y2="224"
                          stroke="rgba(148,163,184,0.22)"
                          strokeWidth="1"
                        />

                        {/* Axis labels */}
                        <text
                          x="484"
                          y={mapY(0) - 8}
                          fill="#64748B"
                          fontSize="11"
                          fontFamily="JetBrains Mono, monospace"
                          textAnchor="end"
                        >
                          x
                        </text>
                        <text
                          x={mapX(0) + 8}
                          y="26"
                          fill="#64748B"
                          fontSize="11"
                          fontFamily="JetBrains Mono, monospace"
                        >
                          f(x) = 0.25x²
                        </text>

                        {/* Rise/run slope helper triangle */}
                        <line
                          x1={mapX(activeX)}
                          y1={mapY(activeY)}
                          x2={mapX(activeX + 0.85)}
                          y2={mapY(activeY)}
                          stroke="#F59E0B"
                          strokeWidth="1.5"
                          strokeDasharray="4 3"
                          opacity="0.75"
                        />
                        <line
                          x1={mapX(activeX + 0.85)}
                          y1={mapY(activeY)}
                          x2={mapX(activeX + 0.85)}
                          y2={mapY(activeY + slope * 0.85)}
                          stroke="#F59E0B"
                          strokeWidth="1.5"
                          strokeDasharray="4 3"
                          opacity="0.75"
                        />

                        {/* Parabola curve */}
                        <path
                          d={PARABOLA_PATH}
                          fill="none"
                          stroke="#38BDF8"
                          strokeWidth="2.8"
                          strokeLinecap="round"
                        />

                        {/* Live tangent line */}
                        <line
                          x1={mapX(tanX1)}
                          y1={mapY(tanY1)}
                          x2={mapX(tanX2)}
                          y2={mapY(tanY2)}
                          stroke="#2DD4BF"
                          strokeWidth="2.6"
                          strokeLinecap="round"
                        />

                        {/* Active point on curve */}
                        <circle
                          cx={mapX(activeX)}
                          cy={mapY(activeY)}
                          r="11"
                          fill="rgba(45, 212, 191, 0.2)"
                        />
                        <circle
                          cx={mapX(activeX)}
                          cy={mapY(activeY)}
                          r="5.5"
                          fill="#2DD4BF"
                          stroke="#0D1320"
                          strokeWidth="2"
                        />
                      </svg>
                    </div>

                    <div className="vts-sim__controls">
                      <div className="vts-sim__readouts">
                        <div className="vts-metric">
                          <span className="vts-metric__label">Point x</span>
                          <span className="vts-metric__value">{activeX.toFixed(1)}</span>
                        </div>
                        <div className="vts-metric accent">
                          <span className="vts-metric__label">Slope f′(x)</span>
                          <span className="vts-metric__value">
                            <RecallMask
                              text={formattedSlope}
                              masked={reverseReview}
                              revealed={Boolean(revealedKeys['sim-slope'])}
                              onReveal={() => revealItem('sim-slope')}
                            />
                          </span>
                        </div>
                      </div>

                      <div className="vts-sim__status">{slopeDescription}</div>

                      <div className="vts-slider-block">
                        <div className="vts-slider-label-row">
                          <label htmlFor="tangent-x-slider">Drag x along the curve</label>
                          <span className="vts-slider-hint">Live tangent</span>
                        </div>
                        <input
                          id="tangent-x-slider"
                          type="range"
                          min={-2.6}
                          max={2.6}
                          step={0.1}
                          value={sliderX}
                          onChange={(e) => {
                            setIsPlaying(false);
                            setSliderX(parseFloat(e.target.value));
                          }}
                          className="vts-range"
                        />
                        <div className="vts-preset-row">
                          <button
                            type="button"
                            className={`vts-preset-chip ${Math.abs(sliderX + 2.2) < 0.15 ? 'active' : ''}`}
                            onClick={() => {
                              setIsPlaying(false);
                              setSliderX(-2.2);
                            }}
                          >
                            Falling (-2.2)
                          </button>
                          <button
                            type="button"
                            className={`vts-preset-chip ${Math.abs(sliderX) < 0.05 ? 'active' : ''}`}
                            onClick={() => {
                              setIsPlaying(false);
                              setSliderX(0);
                            }}
                          >
                            Valley (0)
                          </button>
                          <button
                            type="button"
                            className={`vts-preset-chip ${Math.abs(sliderX - 2.2) < 0.15 ? 'active' : ''}`}
                            onClick={() => {
                              setIsPlaying(false);
                              setSliderX(2.2);
                            }}
                          >
                            Steep (+2.2)
                          </button>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                )}

                {/* SCENE 3: COMPARISON + OWN LINK ANALOGY */}
                {activeScene === 3 && (
                  <motion.div
                    key="scene-3"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.24 }}
                    className="vts-scene vts-compare"
                  >
                    <div className="vts-compare__grid">
                      <div className="vts-compare__panel trap">
                        <span className="vts-compare__kicker warning">Common Trap</span>
                        <h4>Treating calculus as symbol memorization</h4>
                        <ul>
                          <li>Memorizing “bring the exponent down” without knowing why</li>
                          <li>Freezing when a graph or word problem looks unfamiliar</li>
                        </ul>
                      </div>

                      <div className="vts-compare__panel reality">
                        <span className="vts-compare__kicker success">Visual Intuition</span>
                        <h4>
                          <RecallMask
                            text="Measuring exact rate at one frozen instant"
                            masked={reverseReview}
                            revealed={Boolean(revealedKeys['cmp-title'])}
                            onReveal={() => revealItem('cmp-title')}
                          />
                        </h4>
                        <ul>
                          <li>Zoom in on any smooth curve until it behaves like a straight line</li>
                          <li>Read its tilt directly—positive climbs, zero flattens, negative falls</li>
                        </ul>
                      </div>
                    </div>

                    <div className="vts-analogy-strip">
                      <div className="vts-analogy-strip__head">
                        <div className="vts-analogy-strip__badge">
                          <Link2 size={13} />
                          <span>Own Link · {currentAnalogy.anchor}</span>
                        </div>
                        <div className="vts-analogy-mini-tabs">
                          {(Object.keys(ANALOGIES) as AnalogyKey[]).map((key) => (
                            <button
                              key={key}
                              type="button"
                              className={`vts-mini-pill ${analogy === key ? 'active' : ''}`}
                              onClick={() => {
                                setIsPlaying(false);
                                setAnalogy(key);
                              }}
                            >
                              {ANALOGIES[key].label}
                            </button>
                          ))}
                        </div>
                      </div>
                      <p className="vts-analogy-strip__body">
                        <strong>{currentAnalogy.headline}</strong> {currentAnalogy.explanation}
                      </p>
                    </div>
                  </motion.div>
                )}

                {/* SCENE 4: ACTIVE RECALL CHECKPOINT */}
                {activeScene === 4 && (
                  <motion.div
                    key="scene-4"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.24 }}
                    className="vts-scene vts-recall-scene"
                  >
                    <div className="vts-recall-box">
                      <div className="vts-recall-box__eyebrow">
                        <Brain size={14} />
                        <span>Active Recall Checkpoint · Scene 4 of 4</span>
                      </div>
                      <h4 className="vts-recall-box__prompt">
                        At the exact lowest point of a smooth U-shaped curve, what is the derivative f′(x)?
                      </h4>

                      <div className="vts-recall-options">
                        {recallOptions.map((option, idx) => {
                          const answered = selectedOption !== null;
                          const chosen = selectedOption === idx;
                          const isRight = idx === correctRecallIdx;
                          let stateClass = '';
                          if (answered) {
                            if (isRight) stateClass = 'correct';
                            else if (chosen) stateClass = 'miss';
                          }
                          return (
                            <button
                              key={option}
                              type="button"
                              className={`vts-recall-opt ${stateClass}`}
                              onClick={() => {
                                setIsPlaying(false);
                                setSelectedOption(idx);
                              }}
                            >
                              <span>{option}</span>
                              {answered && isRight && <CheckCircle2 size={16} />}
                            </button>
                          );
                        })}
                      </div>

                      {selectedOption !== null && (
                        <motion.div
                          initial={{ opacity: 0, y: 6 }}
                          animate={{ opacity: 1, y: 0 }}
                          className={`vts-recall-feedback ${
                            selectedOption === correctRecallIdx ? 'good' : 'coach'
                          }`}
                        >
                          {selectedOption === correctRecallIdx ? (
                            <>
                              <strong>Locked in — clean recall.</strong> At the valley, motion pauses for a split second before turning upward, so the tangent line lies flat at slope 0.
                            </>
                          ) : (
                            <>
                              <strong>Good feedback — picture the tangent line at the valley.</strong> Just like a ball pausing at the top of a toss before falling, the curve briefly flattens out horizontally: slope = 0.
                            </>
                          )}
                          <div className="vts-recall-feedback__actions">
                            <button
                              type="button"
                              className="vts-inline-action"
                              onClick={() => {
                                setSelectedOption(null);
                                setReverseReview(true);
                                setRevealedKeys({});
                                setActiveScene(1);
                              }}
                            >
                              <RotateCcw size={13} />
                              <span>Try 60s Reverse Review</span>
                            </button>
                          </div>
                        </motion.div>
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Synced Kinetic Caption */}
            {showCaptions && !reverseReview && (
              <div className="vts-caption-bar">
                <Volume2 size={14} className="vts-caption-icon" />
                <p>{currentMeta.caption}</p>
              </div>
            )}

            {/* Video-style Playback Controls (Mirrors verity PlayerControls.tsx) */}
            <div className="vts-player">
              <div className="vts-chapter-tabs" role="tablist" aria-label="Lesson scenes">
                {SCENE_META.map((scene) => (
                  <button
                    key={scene.id}
                    type="button"
                    role="tab"
                    aria-selected={activeScene === scene.id}
                    className={`vts-chapter-btn ${activeScene === scene.id ? 'active' : ''}`}
                    onClick={() => {
                      setIsPlaying(false);
                      setActiveScene(scene.id);
                    }}
                  >
                    <span className="vts-chapter-num">0{scene.id}</span>
                    <span className="vts-chapter-label">{scene.shortTitle}</span>
                  </button>
                ))}
              </div>

              <div className="vts-player-controls">
                <button
                  type="button"
                  className="vts-ctrl-btn"
                  aria-label="Previous scene"
                  onClick={() => {
                    setIsPlaying(false);
                    setActiveScene((prev) => (prev <= 1 ? 4 : prev - 1));
                  }}
                >
                  <SkipBack size={15} />
                </button>
                <button
                  type="button"
                  className="vts-ctrl-btn main"
                  aria-label={isPlaying ? 'Pause auto-walkthrough' : 'Play auto-walkthrough'}
                  onClick={() => setIsPlaying((v) => !v)}
                >
                  {isPlaying ? <Pause size={15} /> : <Play size={15} fill="currentColor" />}
                </button>
                <button
                  type="button"
                  className="vts-ctrl-btn"
                  aria-label="Next scene"
                  onClick={() => {
                    setIsPlaying(false);
                    setActiveScene((prev) => (prev >= 4 ? 1 : prev + 1));
                  }}
                >
                  <SkipForward size={15} />
                </button>
              </div>
            </div>
          </>
        ) : (
          /* LIVE VOICE CLASSROOM PREVIEW */
          <div className="vts-live">
            <div className="vts-live__board">
              <div className="vts-live__board-bar">
                <span className="vts-live-tag">
                  <Sparkles size={12} />
                  <span>Shared Visual Board · {activeLivePrompt.boardTag}</span>
                </span>
                <button
                  type="button"
                  className="vts-tool-btn"
                  onClick={() => setMode('visual')}
                >
                  <span>Back to Studio</span>
                </button>
              </div>

              <svg
                viewBox="0 0 520 240"
                className="vts-sim__svg"
                role="img"
                aria-label="Live tutor highlighting derivative tangent slope"
              >
                <line
                  x1="28"
                  y1={mapY(0)}
                  x2="492"
                  y2={mapY(0)}
                  stroke="rgba(148,163,184,0.22)"
                  strokeWidth="1"
                />
                <line
                  x1={mapX(0)}
                  y1="16"
                  x2={mapX(0)}
                  y2="224"
                  stroke="rgba(148,163,184,0.22)"
                  strokeWidth="1"
                />
                <path
                  d={PARABOLA_PATH}
                  fill="none"
                  stroke="#38BDF8"
                  strokeWidth="2.8"
                  strokeLinecap="round"
                />
                <line
                  x1={mapX(tanX1)}
                  y1={mapY(tanY1)}
                  x2={mapX(tanX2)}
                  y2={mapY(tanY2)}
                  stroke="#2DD4BF"
                  strokeWidth="3"
                  strokeLinecap="round"
                />
                <circle
                  cx={mapX(activeX)}
                  cy={mapY(activeY)}
                  r="14"
                  fill="rgba(45, 212, 191, 0.22)"
                />
                <circle
                  cx={mapX(activeX)}
                  cy={mapY(activeY)}
                  r="6"
                  fill="#2DD4BF"
                  stroke="#0D1320"
                  strokeWidth="2"
                />
                <text
                  x={Math.min(410, Math.max(80, mapX(activeX)))}
                  y={Math.max(30, mapY(activeY) - 24)}
                  fill="#F8FAFC"
                  fontSize="12"
                  fontWeight="600"
                  fontFamily="JetBrains Mono, monospace"
                  textAnchor="middle"
                >
                  f′({activeX.toFixed(1)}) = {formattedSlope}
                </text>
              </svg>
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
                  <div className="vts-live__title">Lucid Live Voice Tutor</div>
                  <div className="vts-live__sub">
                    Interrupt anytime—Lucid sees your board and spotlights steps live.
                  </div>
                </div>
              </div>

              <div className="vts-live__prompt-list">
                <span className="vts-live__eyebrow">Tap a question to hear how Lucid responds:</span>
                {LIVE_PROMPTS.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    className={`vts-live-prompt-btn ${activePromptId === item.id ? 'active' : ''}`}
                    onClick={() => setActivePromptId(item.id)}
                  >
                    <Mic size={13} />
                    <span>“{item.question}”</span>
                  </button>
                ))}
              </div>

              <AnimatePresence mode="wait">
                <motion.div
                  key={activeLivePrompt.id}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.2 }}
                  className="vts-live__reply"
                >
                  <div className="vts-live__reply-label">Lucid Tutor (speaking live)</div>
                  <p>{activeLivePrompt.tutorReply}</p>
                </motion.div>
              </AnimatePresence>

              <a
                href="https://app.lucid-ai.co/learn"
                className="vts-live__cta"
              >
                <span>Try Live Voice with Your Own Topic</span>
                <ArrowRight size={14} />
              </a>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
