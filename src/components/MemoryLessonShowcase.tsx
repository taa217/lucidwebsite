import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight,
  CheckCircle2,
  Eye,
  Pause,
  Play,
  RotateCcw,
  SkipBack,
  SkipForward,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useWaitlist } from '../context/WaitlistContext';
import { trackEvent } from '../services/analytics';
import { CinematicCarCanvas } from './memory-lesson/CinematicCarCanvas';
import {
  BACKWARDS_ORDER,
  LESSON_EXTRA_CLIPS,
  MEMORY_COMPARTMENTS,
  type LessonPhase,
} from './memory-lesson/lessonData';

export { MEMORY_COMPARTMENTS, LESSON_EXTRA_CLIPS } from './memory-lesson/lessonData';
export type { LessonCompartment } from './memory-lesson/lessonData';

export const MemoryLessonShowcase: React.FC = () => {
  const { openWaitlistModal, markDemoInteracted } = useWaitlist();

  const [phase, setPhase] = useState<LessonPhase>('intro');
  const [stepIdx, setStepIdx] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [recallPos, setRecallPos] = useState<number>(0);
  const [recallAnswers, setRecallAnswers] = useState<Record<number, boolean>>({});
  const [selectedChoice, setSelectedChoice] = useState<string | null>(null);
  const [showHint, setShowHint] = useState<boolean>(false);

  // ElevenLabs pre-rendered studio voice playback (zero browser speechSynthesis!)
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const [audioAvailable, setAudioAvailable] = useState<boolean>(false);
  const [isAudioSpeaking, setIsAudioSpeaking] = useState<boolean>(false);
  const [litWordCount, setLitWordCount] = useState<number>(999);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioBlockedRef = useRef<boolean>(false);
  const preloadCacheRef = useRef<Record<string, HTMLAudioElement>>({});
  const clipProgressRef = useRef<number>(0);
  const progressBarRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const silentElapsedRef = useRef<number>(0);

  const getOrCreatePlayer = useCallback((): HTMLAudioElement | null => {
    if (typeof window === 'undefined' || typeof Audio === 'undefined') return null;
    if (!audioRef.current) {
      const el = new Audio();
      el.preload = 'auto';
      audioRef.current = el;
    }
    return audioRef.current;
  }, []);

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
      ? LESSON_EXTRA_CLIPS.recall
      : LESSON_EXTRA_CLIPS.complete;

  const activeClipId =
    phase === 'learn'
      ? MEMORY_COMPARTMENTS[stepIdx].clipId
      : phase === 'recall' && recallPos === 0
      ? 'recall'
      : phase === 'complete'
      ? 'complete'
      : null;

  const activeNarrationRef = useRef<string>(activeNarration);
  activeNarrationRef.current = activeNarration;

  const isPlayingRef = useRef<boolean>(isPlaying);
  isPlayingRef.current = isPlaying;

  // Update the 5-segment YouTube/Stories chapter progress bar directly via DOM transforms (60fps, zero React re-renders)
  const syncProgressBars = useCallback(
    (currentStep: number, progress01: number, currentPhase: LessonPhase) => {
      for (let i = 0; i < MEMORY_COMPARTMENTS.length; i += 1) {
        const el = progressBarRefs.current[i];
        if (!el) continue;
        let fill = 0;
        if (currentPhase === 'recall' || currentPhase === 'complete') {
          fill = 1;
        } else if (currentPhase === 'learn') {
          if (i < currentStep) fill = 1;
          else if (i === currentStep) fill = Math.max(0, Math.min(1, progress01));
        }
        el.style.transform = `scaleX(${fill})`;
      }
    },
    [],
  );

  const stopAudio = useCallback(() => {
    if (audioRef.current) {
      try {
        audioRef.current.onended = null;
        audioRef.current.ontimeupdate = null;
        audioRef.current.onplay = null;
        audioRef.current.onerror = null;
        audioRef.current.pause();
        audioRef.current.currentTime = 0;
      } catch {
        // ignore jsdom unimplemented pause
      }
    }
    setIsAudioSpeaking(false);
  }, []);

  // Preload an upcoming ElevenLabs clip so scene transitions have 0ms dead air
  const preloadClip = useCallback((clipId: string | null) => {
    if (!clipId || typeof window === 'undefined' || typeof Audio === 'undefined') return;
    if (preloadCacheRef.current[clipId]) return;
    try {
      const src = `${process.env.PUBLIC_URL || ''}/audio/lesson/${clipId}.mp3`;
      const el = new Audio();
      el.preload = 'auto';
      el.src = src;
      preloadCacheRef.current[clipId] = el;
    } catch {
      // ignore in non-browser environments
    }
  }, []);

  // Probe once whether pre-rendered ElevenLabs MP3 clips are available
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
          preloadClip('spot-1');
          preloadClip('spot-2');
        }
      })
      .catch(() => {
        // Static MP3s unavailable — cinema timer mode still plays seamlessly
      });
    return () => {
      cancelled = true;
    };
  }, [preloadClip]);

  // Clean up audio element on unmount
  useEffect(() => {
    return () => {
      stopAudio();
    };
  }, [stopAudio]);

  // Advance cleanly to next stop or straight into Backwards Memory Test
  const advanceLearnStep = useCallback(() => {
    setStepIdx((prev) => {
      if (prev < MEMORY_COMPARTMENTS.length - 1) {
        const nextIdx = prev + 1;
        const nextComp = MEMORY_COMPARTMENTS[nextIdx];
        trackEvent('memory_lesson_step_viewed', {
          step_id: nextComp.id,
          spot: nextComp.spot,
          element: nextComp.element,
          auto_advanced: true,
        });
        return nextIdx;
      }
      // Finished Stop 5 -> seamlessly enter Backwards Recall!
      trackEvent('memory_lesson_recall_started');
      setPhase('recall');
      setRecallPos(0);
      setSelectedChoice(null);
      setShowHint(false);
      setIsPlaying(false);
      return prev;
    });
  }, []);

  // Main ElevenLabs Audio + Preload controller (reuses single unlocked HTMLAudioElement)
  useEffect(() => {
    stopAudio();
    audioBlockedRef.current = false;
    clipProgressRef.current = 0;
    silentElapsedRef.current = 0;
    syncProgressBars(stepIdx, 0, phase);
    setLitWordCount(activeNarrationRef.current.split(' ').length);

    if (phase === 'intro' || !activeClipId) return;
    if (phase === 'learn' && !isPlayingRef.current) return;

    // Preload the next clip in sequence
    if (phase === 'learn') {
      const nextClip =
        stepIdx < MEMORY_COMPARTMENTS.length - 1
          ? MEMORY_COMPARTMENTS[stepIdx + 1].clipId
          : 'recall';
      preloadClip(nextClip);
    } else if (phase === 'recall') {
      preloadClip('complete');
    }

    if (!audioAvailable || !soundEnabled) {
      return;
    }

    const audio = getOrCreatePlayer();
    if (!audio) return;

    const src = `${process.env.PUBLIC_URL || ''}/audio/lesson/${activeClipId}.mp3`;
    try {
      audio.src = src;
      audio.currentTime = 0;

      audio.onplay = () => {
        audioBlockedRef.current = false;
        setIsAudioSpeaking(true);
        setLitWordCount(2);
      };

      audio.ontimeupdate = () => {
        if (audio.duration && Number.isFinite(audio.duration) && audio.duration > 0) {
          const ratio = Math.min(1, audio.currentTime / audio.duration);
          clipProgressRef.current = ratio;
          syncProgressBars(stepIdx, ratio, phase);
          const totalWords = activeNarrationRef.current.split(' ').length;
          setLitWordCount(Math.max(2, Math.ceil(ratio * totalWords)));
        }
      };

      audio.onended = () => {
        setIsAudioSpeaking(false);
        clipProgressRef.current = 1;
        syncProgressBars(stepIdx, 1, phase);
        setLitWordCount(activeNarrationRef.current.split(' ').length);
        if (phase === 'learn') {
          advanceLearnStep();
        }
      };

      audio.onerror = () => {
        audioBlockedRef.current = true;
        setIsAudioSpeaking(false);
        setLitWordCount(activeNarrationRef.current.split(' ').length);
      };

      const playPromise = audio.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(() => {
          audioBlockedRef.current = true;
          setIsAudioSpeaking(false);
          setLitWordCount(activeNarrationRef.current.split(' ').length);
        });
      }
    } catch {
      audioBlockedRef.current = true;
      setIsAudioSpeaking(false);
    }

    return () => {
      stopAudio();
    };
  }, [
    phase,
    stepIdx,
    activeClipId,
    audioAvailable,
    soundEnabled,
    getOrCreatePlayer,
    preloadClip,
    stopAudio,
    syncProgressBars,
    advanceLearnStep,
  ]);

  // Smooth 60fps master fallback timeline clock (drives progress & auto-advance when muted or autoplay-blocked)
  useEffect(() => {
    if (phase !== 'learn' || !isPlaying) return;
    let rafId = 0;
    let lastTs = 0;

    const tick = (ts: number) => {
      rafId = requestAnimationFrame(tick);
      if (lastTs === 0) {
        lastTs = ts;
        return;
      }
      const dt = Math.min(0.05, (ts - lastTs) / 1000);
      lastTs = ts;

      const audio = audioRef.current;
      // If real audio is actively playing, let audio.currentTime drive the 60fps bar smoothly
      if (audio && !audio.paused && audio.duration && Number.isFinite(audio.duration) && audio.duration > 0) {
        const ratio = Math.min(1, audio.currentTime / audio.duration);
        clipProgressRef.current = ratio;
        syncProgressBars(stepIdx, ratio, 'learn');
        return;
      }

      // Otherwise drive smoothly with our silent cinema clock so muted viewers still get a true video!
      if (!soundEnabled || !audioAvailable || audioBlockedRef.current) {
        const duration = MEMORY_COMPARTMENTS[stepIdx].fallbackDuration;
        silentElapsedRef.current += dt;
        const ratio = Math.min(1, silentElapsedRef.current / duration);
        clipProgressRef.current = ratio;
        syncProgressBars(stepIdx, ratio, 'learn');
        if (ratio >= 1) {
          cancelAnimationFrame(rafId);
          advanceLearnStep();
        }
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [phase, stepIdx, isPlaying, soundEnabled, audioAvailable, syncProgressBars, advanceLearnStep]);

  const handleStartLesson = () => {
    markDemoInteracted('memory_lesson');
    trackEvent('memory_lesson_started', {
      voice_available: audioAvailable,
      sound_enabled: soundEnabled,
    });
    // Touch/unlock persistent audio element synchronously inside user click gesture for iOS Safari
    if (audioAvailable && soundEnabled) {
      const player = getOrCreatePlayer();
      if (player) {
        try {
          player.src = `${process.env.PUBLIC_URL || ''}/audio/lesson/spot-1.mp3`;
          player.load();
        } catch {
          // ignore
        }
      }
    }
    setPhase('learn');
    setStepIdx(0);
    setIsPlaying(true);
    setRecallPos(0);
    setRecallAnswers({});
    setSelectedChoice(null);
    setShowHint(false);
  };

  const handleTogglePlay = () => {
    if (phase !== 'learn') return;
    if (isPlaying) {
      setIsPlaying(false);
      if (audioRef.current) {
        try {
          audioRef.current.pause();
        } catch {
          // ignore
        }
      }
      setIsAudioSpeaking(false);
      trackEvent('memory_lesson_paused', { step_id: MEMORY_COMPARTMENTS[stepIdx].id });
    } else {
      setIsPlaying(true);
      if (audioRef.current && soundEnabled && audioAvailable) {
        const p = audioRef.current.play();
        if (p && typeof p.catch === 'function') p.catch(() => {});
      }
    }
  };

  const handleJumpToStep = (targetIdx: number) => {
    if (targetIdx < 0 || targetIdx >= MEMORY_COMPARTMENTS.length) return;
    markDemoInteracted('memory_lesson');
    const comp = MEMORY_COMPARTMENTS[targetIdx];
    trackEvent('memory_lesson_step_viewed', {
      step_id: comp.id,
      spot: comp.spot,
      element: comp.element,
      auto_advanced: false,
    });
    setStepIdx(targetIdx);
    setIsPlaying(true);
  };

  const handleNextStop = () => {
    markDemoInteracted('memory_lesson');
    if (stepIdx < MEMORY_COMPARTMENTS.length - 1) {
      handleJumpToStep(stepIdx + 1);
    } else {
      stopAudio();
      trackEvent('memory_lesson_recall_started');
      setPhase('recall');
      setRecallPos(0);
      setSelectedChoice(null);
      setShowHint(false);
      setIsPlaying(false);
    }
  };

  const handlePrevStop = () => {
    if (stepIdx > 0) {
      handleJumpToStep(stepIdx - 1);
    }
  };

  const handleToggleSound = () => {
    if (soundEnabled) {
      stopAudio();
      setSoundEnabled(false);
    } else {
      setSoundEnabled(true);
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
    setPhase('learn');
    setStepIdx(0);
    setIsPlaying(true);
    setRecallPos(0);
    setRecallAnswers({});
    setSelectedChoice(null);
    setShowHint(false);
  };

  const correctCount = Object.values(recallAnswers).filter(Boolean).length;
  const captionWords = activeNarration.split(' ');

  return (
    <div className="ml-shell ml-cinema-shell" id="memory-lesson-stage">
      {/* 1. Cinema Top Bar */}
      <div className="ml-chrome">
        <div className="ml-chrome__left">
          <span className={`ml-live-dot ${isPlaying || phase === 'recall' ? 'pulsing' : ''}`} aria-hidden="true" />
          <span className="ml-chrome__title">60-Second Animated Visual Lesson</span>
        </div>

        <div className="ml-chrome__right">
          <div className="ml-phase-pills" aria-label="Lesson progress">
            <span className={`ml-phase-pill ${phase === 'intro' ? 'active' : 'done'}`}>1. Challenge</span>
            <span
              className={`ml-phase-pill ${
                phase === 'learn' ? 'active' : phase === 'recall' || phase === 'complete' ? 'done' : ''
              }`}
            >
              2. Watch Story
            </span>
            <span
              className={`ml-phase-pill ${
                phase === 'recall' ? 'active' : phase === 'complete' ? 'done' : ''
              }`}
            >
              3. Backwards Test
            </span>
          </div>

          <button
            type="button"
            className={`ml-sound-btn ${soundEnabled ? 'active' : ''}`}
            onClick={handleToggleSound}
            aria-label={soundEnabled ? 'Mute tutor voice' : 'Unmute tutor voice'}
          >
            {isAudioSpeaking && soundEnabled ? (
              <span className="ml-eq-bars" aria-hidden="true">
                <i />
                <i />
                <i />
              </span>
            ) : soundEnabled ? (
              <Volume2 size={14} aria-hidden="true" />
            ) : (
              <VolumeX size={14} aria-hidden="true" />
            )}
            <span>
              {!soundEnabled ? 'Muted' : isAudioSpeaking ? 'Alice speaking' : 'Voice on'}
            </span>
          </button>
        </div>
      </div>

      {/* 2. Widescreen 60fps Motion Canvas Viewport */}
      <div className="ml-viewport">
        <CinematicCarCanvas
          phase={phase}
          stepIdx={stepIdx}
          recallPos={recallPos}
          isPlaying={isPlaying}
          clipProgressRef={clipProgressRef}
          recallAnswers={recallAnswers}
          recallRevealed={selectedChoice !== null}
          onSelectCompartment={handleJumpToStep}
        />

        {/* Floating HUD Top Overlay inside Cinema Frame (during Watch & Recall) */}
        {(phase === 'learn' || phase === 'recall') && (
          <div className="ml-hud-top">
            <div className="ml-hud-pill">
              <span
                className="ml-hud-pill__dot"
                style={{ backgroundColor: activeCompartment.accent }}
                aria-hidden="true"
              />
              <span>
                {phase === 'learn'
                  ? `Stop ${activeCompartment.id} of 5 · ${activeCompartment.spot}`
                  : `Backwards Check ${recallPos + 1} of 5 · Spot #${activeCompartment.id}: ${activeCompartment.spot}`}
              </span>
            </div>

            {phase === 'learn' && (
              <h4 className="ml-hud-cue-badge">
                <span>{activeCompartment.cueTitle}</span>
                <span className="ml-hud-cue-arrow">→</span>
                <strong style={{ color: activeCompartment.accent }}>
                  {activeCompartment.element} ({activeCompartment.symbol})
                </strong>
              </h4>
            )}

            {phase === 'recall' && (
              <span className="ml-recall-pill">5 → 4 → 3 → 2 → 1</span>
            )}
          </div>
        )}

        {/* Phase 1: Cinema Video Poster Overlay (over live breathing 60fps car!) */}
        <AnimatePresence>
          {phase === 'intro' && (
            <motion.div
              key="cinema-intro-overlay"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.22 }}
              className="ml-poster-overlay"
            >
              <div className="ml-poster-card">
                <div className="ml-intro__eyebrow">
                  <Sparkles size={13} aria-hidden="true" />
                  <span>60-second animated lesson · Human voice</span>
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

                <p className="ml-poster-desc">
                  Press play and watch Lucid park each element inside a moving visual compartment
                  on this car — then test your memory backwards.
                </p>

                <button
                  type="button"
                  id="start-60s-lesson-btn"
                  className="ml-btn-primary ml-btn-hero-play"
                  onClick={handleStartLesson}
                >
                  <Play size={16} fill="currentColor" aria-hidden="true" />
                  <span>Start 60-Second Lesson</span>
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* 3. Cinema Dock Below Canvas: Synchronized Captions + Video Transport OR Backwards Test OR Complete Card */}
      <div className="ml-dock">
        <AnimatePresence mode="wait">
          {phase === 'learn' && (
            <motion.div
              key="dock-learn"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.18 }}
              className="ml-cinema-dock"
            >
              {/* Synchronized Cinema Captions */}
              <div className="ml-cinema-caption" aria-live="polite">
                <div className="ml-cinema-caption__meta">
                  <span className="ml-tutor-label">Lucid Visual Tutor</span>
                  <span className="ml-see-micro">{activeCompartment.seeTip}</span>
                </div>
                <p className="ml-kinetic-text">
                  {captionWords.map((word, idx) => (
                    <span
                      key={`${activeCompartment.id}-${idx}`}
                      className={!isAudioSpeaking || idx < litWordCount ? 'lit' : 'dim'}
                    >
                      {word}{' '}
                    </span>
                  ))}
                </p>
              </div>

              {/* 5-Segment Video Chapter Scrubber */}
              <div className="ml-chapter-track" role="tablist" aria-label="Animated lesson stops">
                {MEMORY_COMPARTMENTS.map((comp, idx) => {
                  const isActive = idx === stepIdx;
                  const isDone = idx < stepIdx;
                  return (
                    <button
                      key={comp.id}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      className={`ml-chapter-seg ${isActive ? 'active' : ''} ${isDone ? 'done' : ''}`}
                      onClick={() => handleJumpToStep(idx)}
                    >
                      <span className="ml-chapter-seg__bar">
                        <span
                          ref={(el) => {
                            progressBarRefs.current[idx] = el;
                          }}
                          className="ml-chapter-seg__fill"
                          style={{ backgroundColor: comp.accent }}
                        />
                      </span>
                      <span className="ml-chapter-seg__label">
                        <strong>#{comp.id}</strong>{' '}
                        <span>{idx <= stepIdx ? comp.element : comp.spot}</span>
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Video Transport Controls */}
              <div className="ml-transport-row">
                <div className="ml-transport-left">
                  <button
                    type="button"
                    className="ml-play-circle"
                    onClick={handleTogglePlay}
                    aria-label={isPlaying ? 'Pause lesson' : 'Play lesson'}
                  >
                    {isPlaying ? (
                      <Pause size={15} fill="currentColor" aria-hidden="true" />
                    ) : (
                      <Play size={15} fill="currentColor" aria-hidden="true" />
                    )}
                  </button>

                  <button
                    type="button"
                    className="ml-icon-btn"
                    onClick={handlePrevStop}
                    disabled={stepIdx === 0}
                    aria-label="Previous stop"
                  >
                    <SkipBack size={15} aria-hidden="true" />
                  </button>

                  <span className="ml-transport-status">
                    {isPlaying ? 'Auto-playing' : 'Paused'} · {stepIdx + 1} / 5
                  </span>
                </div>

                <div className="ml-transport-right">
                  <button
                    type="button"
                    id="lesson-next-step-btn"
                    className="ml-btn-primary compact"
                    onClick={handleNextStop}
                  >
                    <span>
                      {stepIdx < MEMORY_COMPARTMENTS.length - 1
                        ? `Next: ${MEMORY_COMPARTMENTS[stepIdx + 1].spot}`
                        : 'Test My Memory Backwards'}
                    </span>
                    {stepIdx < MEMORY_COMPARTMENTS.length - 1 ? (
                      <SkipForward size={14} aria-hidden="true" />
                    ) : (
                      <ArrowRight size={15} aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>
            </motion.div>
          )}

          {/* PHASE 3: BACKWARDS MEMORY TEST DOCK */}
          {phase === 'recall' && (
            <motion.div
              key="dock-recall"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.18 }}
              className="ml-recall-dock"
            >
              <div className="ml-recall-dock__head">
                <div>
                  <span className="ml-recall-eyebrow">
                    Backwards Memory Test · {recallPos + 1} of 5
                  </span>
                  <h4 className="ml-recall-question">
                    Look at compartment #{activeCompartment.id}:{' '}
                    <span>{activeCompartment.spot}</span>. Which element did you park there?
                  </h4>
                </div>

                {!showHint && selectedChoice === null && (
                  <button
                    type="button"
                    className="ml-hint-btn"
                    onClick={() => setShowHint(true)}
                  >
                    <Eye size={13} aria-hidden="true" />
                    <span>Peek cue</span>
                  </button>
                )}
              </div>

              {showHint && (
                <div className="ml-hint-box">
                  Picture the <strong>{activeCompartment.cueTitle.toLowerCase()}</strong> —{' '}
                  {activeCompartment.seeTip.toLowerCase()}.
                </div>
              )}

              <div className="ml-choice-grid">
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
                  initial={{ opacity: 0, y: 5 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="ml-recall-feedback-row"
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
                        Almost — picture the <strong>{activeCompartment.cueTitle}</strong> on the{' '}
                        {activeCompartment.spot.toLowerCase()} for{' '}
                        <strong>{activeCompartment.element}</strong>.
                      </>
                    )}
                  </p>

                  <button
                    type="button"
                    id="lesson-recall-next-btn"
                    className="ml-btn-primary compact"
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
            </motion.div>
          )}

          {/* PHASE 4: HERO FINALE DOCK */}
          {phase === 'complete' && (
            <motion.div
              key="dock-complete"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="ml-complete"
            >
              <div className="ml-complete__score">
                <CheckCircle2 size={19} aria-hidden="true" />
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
                    <strong style={{ color: comp.accent }}>{comp.element}</strong>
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
