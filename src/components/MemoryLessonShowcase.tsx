import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight,
  CheckCircle2,
  Eye,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useWaitlist } from '../context/WaitlistContext';
import { trackEvent } from '../services/analytics';
import { CinematicCarCanvas } from './memory-lesson/CinematicCarCanvas';
import {
  MASTER_CUES,
  MASTER_SUBTITLES,
  MASTER_VOICE_NAME,
  type SubtitleLine,
} from './memory-lesson/generatedTimeline';
import {
  BACKWARDS_ORDER,
  MEMORY_COMPARTMENTS,
  VIDEO_CHAPTERS,
  getActiveStopIndexAtTime,
  type LessonPhase,
} from './memory-lesson/lessonData';
import { cinemaSfx } from './memory-lesson/soundEffects';

export { MEMORY_COMPARTMENTS } from './memory-lesson/lessonData';
export type { LessonCompartment } from './memory-lesson/lessonData';

function formatTime(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${rem < 10 ? '0' : ''}${rem}`;
}

function findActiveSubtitleIndex(timeSec: number): number {
  for (let i = 0; i < MASTER_SUBTITLES.length; i += 1) {
    const line = MASTER_SUBTITLES[i];
    const nextStart = i < MASTER_SUBTITLES.length - 1 ? MASTER_SUBTITLES[i + 1].start : line.end + 0.8;
    if (timeSec >= line.start - 0.08 && timeSec < nextStart) {
      return i;
    }
  }
  return MASTER_SUBTITLES.length - 1;
}

const IS_TEST_ENV =
  typeof process !== 'undefined' && process.env && process.env.NODE_ENV === 'test';

export const MemoryLessonShowcase: React.FC = () => {
  const { openWaitlistModal, markDemoInteracted } = useWaitlist();

  const [phase, setPhase] = useState<LessonPhase>('poster');
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const [audioAvailable, setAudioAvailable] = useState<boolean>(!IS_TEST_ENV);
  const [isAudioSpeaking, setIsAudioSpeaking] = useState<boolean>(false);

  // Discrete UI state synced gently from the continuous 60fps clock (never 60Hz setState!)
  const [displaySeconds, setDisplaySeconds] = useState<number>(0);
  const [activeStopIdx, setActiveStopIdx] = useState<number>(-1);
  const [activeSubIdx, setActiveSubIdx] = useState<number>(0);
  const [activeWordIdx, setActiveWordIdx] = useState<number>(0);

  // Backwards Recall Test state
  const [recallPos, setRecallPos] = useState<number>(0);
  const [recallAnswers, setRecallAnswers] = useState<Record<number, boolean>>({});
  const [selectedChoice, setSelectedChoice] = useState<string | null>(null);
  const [showHint, setShowHint] = useState<boolean>(false);

  // High-frequency refs (zero React re-renders during 60fps playback!)
  const videoTimeRef = useRef<number>(0);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioBlockedRef = useRef<boolean>(false);
  const audioReadyRef = useRef<boolean>(false);
  const pendingAudioSeekRef = useRef<number | null>(null);
  const scrubberFillRef = useRef<HTMLSpanElement | null>(null);
  const scrubberThumbRef = useRef<HTMLSpanElement | null>(null);
  const scrubberTrackRef = useRef<HTMLDivElement | null>(null);
  const isScrubbingRef = useRef<boolean>(false);
  const lastDiscreteSyncRef = useRef({ sec: -1, stop: -2, sub: -1, word: -1 });
  const visitedStopsRef = useRef<Set<number>>(new Set());

  const totalDuration = MASTER_CUES.totalDuration;

  const getOrCreatePlayer = useCallback((): HTMLAudioElement | null => {
    if (IS_TEST_ENV || typeof window === 'undefined' || typeof Audio === 'undefined') return null;
    if (!audioRef.current) {
      const el = new Audio();
      el.preload = 'auto';
      audioRef.current = el;
    }
    return audioRef.current;
  }, []);

  const syncScrubberDom = useCallback(
    (timeSec: number) => {
      const ratio = Math.max(0, Math.min(1, timeSec / totalDuration));
      if (scrubberFillRef.current) {
        scrubberFillRef.current.style.transform = `scaleX(${ratio})`;
      }
      if (scrubberThumbRef.current) {
        scrubberThumbRef.current.style.left = `${ratio * 100}%`;
      }
    },
    [totalDuration],
  );

  const stopAudio = useCallback(() => {
    pendingAudioSeekRef.current = null;
    if (audioRef.current) {
      try {
        audioRef.current.onloadedmetadata = null;
        audioRef.current.onplaying = null;
        audioRef.current.onended = null;
        audioRef.current.onplay = null;
        audioRef.current.onpause = null;
        audioRef.current.onerror = null;
        audioRef.current.pause();
      } catch {
        // ignore jsdom unimplemented pause
      }
    }
    setIsAudioSpeaking(false);
  }, []);

  // Warm-preload the bundled ElevenLabs master MP3 on mount so clicking Play starts with zero lag
  useEffect(() => {
    if (IS_TEST_ENV || typeof window === 'undefined') return;
    const p = getOrCreatePlayer();
    const masterUrl = `${process.env.PUBLIC_URL || ''}/audio/lesson/master-lesson.mp3`;
    if (p && !p.src) {
      p.src = masterUrl;
    }
  }, [getOrCreatePlayer]);

  useEffect(() => {
    return () => stopAudio();
  }, [stopAudio]);

  const enterBackwardsRecall = useCallback(() => {
    stopAudio();
    trackEvent('memory_lesson_recall_started');
    setIsPlaying(false);
    setPhase('recall');
    setRecallPos(0);
    setSelectedChoice(null);
    setShowHint(false);
  }, [stopAudio]);

  const attachMasterAudioHandlers = useCallback(
    (player: HTMLAudioElement) => {
      player.onloadedmetadata = () => {
        const hasDuration = Number.isFinite(player.duration) && player.duration > 0;
        audioReadyRef.current = hasDuration;
        if (hasDuration && pendingAudioSeekRef.current !== null) {
          try {
            player.currentTime = pendingAudioSeekRef.current;
          } catch {
            // ignore seek error before buffer ready
          }
        }
      };
      player.onplaying = () => {
        const hasDuration = Number.isFinite(player.duration) && player.duration > 0;
        audioReadyRef.current = hasDuration;
        if (!hasDuration || player.error) return;
        audioBlockedRef.current = false;
        setAudioAvailable(true);
        setIsAudioSpeaking(true);
      };
      player.onplay = null;
      player.onpause = () => setIsAudioSpeaking(false);
      player.onended = () => {
        setIsAudioSpeaking(false);
        enterBackwardsRecall();
      };
      player.onerror = () => {
        audioBlockedRef.current = true;
        audioReadyRef.current = false;
        pendingAudioSeekRef.current = null;
        setAudioAvailable(false);
        setIsAudioSpeaking(false);
      };
    },
    [enterBackwardsRecall],
  );

  const syncDiscreteUiForTime = useCallback((t: number) => {
    const sec = Math.floor(t);
    const stop = getActiveStopIndexAtTime(t);
    const subIdx = findActiveSubtitleIndex(t);
    const line: SubtitleLine | undefined = MASTER_SUBTITLES[subIdx];
    let wIdx = 0;
    if (line) {
      for (let i = 0; i < line.words.length; i += 1) {
        if (t >= line.words[i].start - 0.05) {
          wIdx = i;
        }
      }
    }

    const prev = lastDiscreteSyncRef.current;
    if (sec !== prev.sec) {
      prev.sec = sec;
      setDisplaySeconds(sec);
    }
    if (stop !== prev.stop) {
      prev.stop = stop;
      setActiveStopIdx(stop);
      if (stop >= 0 && !visitedStopsRef.current.has(stop)) {
        visitedStopsRef.current.add(stop);
        const comp = MEMORY_COMPARTMENTS[stop];
        trackEvent('memory_lesson_step_viewed', {
          step_id: comp.id,
          spot: comp.spot,
          element: comp.element,
        });
      }
    }
    if (subIdx !== prev.sub) {
      prev.sub = subIdx;
      setActiveSubIdx(subIdx);
    }
    if (wIdx !== prev.word) {
      prev.word = wIdx;
      setActiveWordIdx(wIdx);
    }
  }, []);

  // Seek both video timeline AND Liam's audio synchronously to any exact timestamp
  const seekToTime = useCallback(
    (targetSec: number, autoPlay = true) => {
      const clamped = Math.max(0, Math.min(totalDuration - 0.05, targetSec));
      videoTimeRef.current = clamped;
      syncScrubberDom(clamped);
      syncDiscreteUiForTime(clamped);

      const audio = getOrCreatePlayer();
      const masterUrl = `${process.env.PUBLIC_URL || ''}/audio/lesson/master-lesson.mp3`;
      if (audio && audioAvailable && !audioBlockedRef.current && !audio.error && phase === 'video') {
        try {
          if (!audio.src || !audio.src.endsWith('master-lesson.mp3')) {
            audio.src = masterUrl;
          }
          attachMasterAudioHandlers(audio);
          const canSeekNow =
            audio.readyState >= 1 && Number.isFinite(audio.duration) && audio.duration > 0;
          if (canSeekNow) {
            pendingAudioSeekRef.current = clamped;
            if (Math.abs((audio.currentTime || 0) - clamped) > 0.12) {
              audio.currentTime = clamped;
            }
          } else {
            pendingAudioSeekRef.current = clamped;
          }
          if (autoPlay && soundEnabled && canSeekNow) {
            const p = audio.play();
            if (p && typeof p.catch === 'function') {
              p.catch(() => {
                audioBlockedRef.current = true;
              });
            }
          }
        } catch {
          // ignore
        }
      }
      if (autoPlay) setIsPlaying(true);
    },
    [
      attachMasterAudioHandlers,
      audioAvailable,
      getOrCreatePlayer,
      phase,
      soundEnabled,
      syncDiscreteUiForTime,
      syncScrubberDom,
      totalDuration,
    ],
  );

  // Master 60fps video clock: syncs cleanly to audio.currentTime when playing audio, or runs smooth fallback clock when muted
  useEffect(() => {
    if (phase !== 'video' || !isPlaying) return;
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

      if (isScrubbingRef.current) return;

      const audio = audioRef.current;
      const hasValidAudio = Boolean(
        audioAvailable &&
          soundEnabled &&
          !audioBlockedRef.current &&
          audioReadyRef.current &&
          audio &&
          !audio.error &&
          !audio.paused &&
          !audio.ended &&
          !audio.seeking &&
          audio.readyState >= 2 &&
          Number.isFinite(audio.duration) &&
          audio.duration > 0,
      );

      let nextT = videoTimeRef.current + dt;
      if (hasValidAudio && audio) {
        if (pendingAudioSeekRef.current !== null) {
          if (Math.abs(audio.currentTime - pendingAudioSeekRef.current) < 0.45) {
            pendingAudioSeekRef.current = null;
            nextT = audio.currentTime;
          }
        } else {
          nextT = audio.currentTime;
        }
      }

      if (nextT >= totalDuration) {
        videoTimeRef.current = totalDuration;
        syncScrubberDom(totalDuration);
        cancelAnimationFrame(rafId);
        enterBackwardsRecall();
        return;
      }

      videoTimeRef.current = nextT;
      syncScrubberDom(nextT);
      syncDiscreteUiForTime(nextT);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [
    phase,
    isPlaying,
    audioAvailable,
    soundEnabled,
    totalDuration,
    syncScrubberDom,
    syncDiscreteUiForTime,
    enterBackwardsRecall,
  ]);

  // Play Liam's celebratory victory clip on Complete phase
  useEffect(() => {
    if (phase !== 'complete' || !audioAvailable || !soundEnabled) return;
    const player = getOrCreatePlayer();
    if (!player) return;
    const completeUrl = `${process.env.PUBLIC_URL || ''}/audio/lesson/complete.mp3`;
    try {
      player.src = completeUrl;
      player.currentTime = 0;
      player.onplaying = () => setIsAudioSpeaking(true);
      player.onplay = null;
      player.onpause = () => setIsAudioSpeaking(false);
      player.onended = () => setIsAudioSpeaking(false);
      player.onerror = () => setIsAudioSpeaking(false);
      const p = player.play();
      if (p && typeof p.catch === 'function') p.catch(() => setIsAudioSpeaking(false));
    } catch {
      setIsAudioSpeaking(false);
    }
    return () => stopAudio();
  }, [phase, audioAvailable, soundEnabled, getOrCreatePlayer, stopAudio]);

  // Start the continuous studio video from 0:00 (directly inside user click gesture -> 100% iOS Safari safe!)
  const startMasterVideo = useCallback(
    (fromTime = 0) => {
      markDemoInteracted('memory_lesson');
      cinemaSfx.unlock();
      visitedStopsRef.current.clear();
      lastDiscreteSyncRef.current = { sec: -1, stop: -2, sub: -1, word: -1 };
      videoTimeRef.current = fromTime;
      syncScrubberDom(fromTime);
      syncDiscreteUiForTime(fromTime);

      audioBlockedRef.current = false;
      pendingAudioSeekRef.current = fromTime > 0 ? fromTime : null;
      const player = getOrCreatePlayer();
      const masterUrl = `${process.env.PUBLIC_URL || ''}/audio/lesson/master-lesson.mp3`;

      if (player && soundEnabled) {
        try {
          if (!player.src || !player.src.endsWith('master-lesson.mp3')) {
            audioReadyRef.current = false;
            player.src = masterUrl;
          }
          attachMasterAudioHandlers(player);
          if (player.readyState >= 1 && Number.isFinite(player.duration) && player.duration > 0) {
            audioReadyRef.current = true;
            player.currentTime = fromTime;
          }
          const p = player.play();
          if (p && typeof p.catch === 'function') {
            p.catch(() => {
              audioBlockedRef.current = true;
              setIsAudioSpeaking(false);
            });
          }
        } catch {
          audioBlockedRef.current = true;
        }
      }

      setPhase('video');
      setIsPlaying(true);
      setRecallPos(0);
      setRecallAnswers({});
      setSelectedChoice(null);
      setShowHint(false);
    },
    [
      attachMasterAudioHandlers,
      getOrCreatePlayer,
      markDemoInteracted,
      soundEnabled,
      syncDiscreteUiForTime,
      syncScrubberDom,
    ],
  );

  const handleStartLesson = () => {
    trackEvent('memory_lesson_started', {
      voice_available: audioAvailable,
      sound_enabled: soundEnabled,
    });
    startMasterVideo(0);
  };

  const handleTogglePlay = () => {
    if (phase !== 'video') return;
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
      trackEvent('memory_lesson_paused', { timestamp_sec: Math.round(videoTimeRef.current) });
    } else {
      setIsPlaying(true);
      const player = getOrCreatePlayer();
      const masterUrl = `${process.env.PUBLIC_URL || ''}/audio/lesson/master-lesson.mp3`;
      if (player && audioAvailable && !audioBlockedRef.current && !player.error && soundEnabled) {
        try {
          if (!player.src || !player.src.endsWith('master-lesson.mp3')) {
            audioReadyRef.current = false;
            player.src = masterUrl;
          }
          attachMasterAudioHandlers(player);
          pendingAudioSeekRef.current = videoTimeRef.current;
          if (player.readyState >= 1 && Number.isFinite(player.duration) && player.duration > 0) {
            player.currentTime = videoTimeRef.current;
          }
          const p = player.play();
          if (p && typeof p.catch === 'function') {
            p.catch(() => {
              audioBlockedRef.current = true;
            });
          }
        } catch {
          audioBlockedRef.current = true;
        }
      }
    }
  };

  const handleToggleSound = () => {
    if (soundEnabled) {
      setSoundEnabled(false);
      if (audioRef.current) {
        try {
          audioRef.current.pause();
        } catch {
          // ignore
        }
      }
      setIsAudioSpeaking(false);
    } else {
      setSoundEnabled(true);
      cinemaSfx.unlock();
      if (phase === 'video' && isPlaying && audioAvailable) {
        const player = getOrCreatePlayer();
        const masterUrl = `${process.env.PUBLIC_URL || ''}/audio/lesson/master-lesson.mp3`;
        if (player && !player.error) {
          try {
            if (!player.src || !player.src.endsWith('master-lesson.mp3')) {
              audioReadyRef.current = false;
              player.src = masterUrl;
            }
            attachMasterAudioHandlers(player);
            pendingAudioSeekRef.current = videoTimeRef.current;
            if (player.readyState >= 1 && Number.isFinite(player.duration) && player.duration > 0) {
              player.currentTime = videoTimeRef.current;
            }
            audioBlockedRef.current = false;
            const p = player.play();
            if (p && typeof p.catch === 'function') {
              p.catch(() => {
                audioBlockedRef.current = true;
              });
            }
          } catch {
            audioBlockedRef.current = true;
          }
        }
      }
    }
  };

  const handleJumpToCompartment = (compIdx: number) => {
    const comp = MEMORY_COMPARTMENTS[compIdx];
    if (!comp) return;
    trackEvent('memory_lesson_scrubbed', { target: `stop-${comp.id}` });
    seekToTime(comp.startTime + 0.05, true);
  };

  // Pointer drag / click scrubbing on the continuous video timeline bar
  const seekFromClientX = (clientX: number) => {
    const track = scrubberTrackRef.current;
    if (!track) return;
    const rect = track.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / Math.max(1, rect.width)));
    seekToTime(ratio * totalDuration, isPlaying);
  };

  const handleScrubPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    isScrubbingRef.current = true;
    event.currentTarget.setPointerCapture?.(event.pointerId);
    seekFromClientX(event.clientX);
  };

  const handleScrubPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!isScrubbingRef.current) return;
    seekFromClientX(event.clientX);
  };

  const handleScrubPointerUp = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!isScrubbingRef.current) return;
    isScrubbingRef.current = false;
    event.currentTarget.releasePointerCapture?.(event.pointerId);
    trackEvent('memory_lesson_scrubbed', { timestamp_sec: Math.round(videoTimeRef.current) });
  };

  const handlePickRecallChoice = (choice: string) => {
    if (selectedChoice !== null) return;
    markDemoInteracted('memory_lesson');
    cinemaSfx.unlock();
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
    trackEvent('memory_lesson_replayed');
    startMasterVideo(0);
  };

  const recallTarget = MEMORY_COMPARTMENTS[BACKWARDS_ORDER[recallPos]];
  const activeVideoComp = activeStopIdx >= 0 ? MEMORY_COMPARTMENTS[activeStopIdx] : null;
  const activeSubtitle = MASTER_SUBTITLES[activeSubIdx];
  const correctCount = Object.values(recallAnswers).filter(Boolean).length;

  return (
    <div className="ml-shell ml-cinema-shell" id="memory-lesson-stage">
      {/* 1. Minimal Studio Header Bar */}
      <div className="ml-chrome">
        <div className="ml-chrome__left">
          <span
            className={`ml-live-dot ${isPlaying || phase === 'recall' ? 'pulsing' : ''}`}
            aria-hidden="true"
          />
          <span className="ml-chrome__title">60-Second Interactive Visual Lesson</span>
        </div>

        <div className="ml-chrome__right">
          <div className="ml-phase-pills" aria-label="Lesson stages">
            <span className={`ml-phase-pill ${phase === 'poster' ? 'active' : 'done'}`}>1. Intro</span>
            <span
              className={`ml-phase-pill ${
                phase === 'video' ? 'active' : phase === 'recall' || phase === 'complete' ? 'done' : ''
              }`}
            >
              2. Watch Video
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
            aria-label={soundEnabled ? 'Mute voiceover' : 'Unmute voiceover'}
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
              {!soundEnabled
                ? 'Muted'
                : isAudioSpeaking
                ? `${MASTER_VOICE_NAME} speaking`
                : 'Sound on'}
            </span>
          </button>
        </div>
      </div>

      {/* 2. Widescreen 60fps Continuous Video Viewport */}
      <div
        className={`ml-viewport ${phase === 'video' ? 'ml-viewport--clickable' : ''}`}
        onClick={() => {
          if (phase === 'video') handleTogglePlay();
        }}
      >
        <CinematicCarCanvas
          phase={phase}
          videoTimeRef={videoTimeRef}
          isPlaying={isPlaying}
          soundEnabled={soundEnabled}
          recallPos={recallPos}
          recallAnswers={recallAnswers}
          recallRevealed={selectedChoice !== null}
          onSelectCompartment={handleJumpToCompartment}
        />

        {/* Floating Minimal Scene Tag (Top-Left / Top-Right inside Video Frame) */}
        {(phase === 'video' || phase === 'recall') && (
          <div className="ml-hud-top">
            <div className="ml-hud-pill">
              <span
                className="ml-hud-pill__dot"
                style={{
                  backgroundColor:
                    phase === 'recall'
                      ? '#F59E0B'
                      : activeVideoComp
                      ? activeVideoComp.accent
                      : '#2DD4BF',
                }}
                aria-hidden="true"
              />
              <span>
                {phase === 'recall'
                  ? `Backwards Test ${recallPos + 1} of 5 · Spot #${recallTarget.id}: ${recallTarget.spot}`
                  : activeVideoComp
                  ? `Stop ${activeVideoComp.id} of 5 · ${activeVideoComp.spot}`
                  : displaySeconds >= MASTER_CUES.recapStart
                  ? 'Full Visual Map · All 5 Locked In'
                  : 'Visual Memory Intro'}
              </span>
            </div>

            {phase === 'video' && activeVideoComp && (
              <h4 className="ml-hud-cue-badge">
                <span>{activeVideoComp.cueTitle}</span>
                <span className="ml-hud-cue-arrow">→</span>
                <strong style={{ color: activeVideoComp.accent }}>
                  {activeVideoComp.element} ({activeVideoComp.symbol})
                </strong>
              </h4>
            )}

            {phase === 'recall' && <span className="ml-recall-pill">5 → 4 → 3 → 2 → 1</span>}
          </div>
        )}

        {/* Centered Paused Indicator (YouTube / Vimeo feel when paused mid-video) */}
        <AnimatePresence>
          {phase === 'video' && !isPlaying && (
            <motion.div
              key="paused-pill"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              transition={{ duration: 0.14 }}
              className="ml-center-play-indicator"
              aria-hidden="true"
            >
              <Play size={28} fill="currentColor" />
            </motion.div>
          )}
        </AnimatePresence>

        {/* On-Video Reels / Apple-Style Kinetic Subtitles (Exact Millisecond Word Sync!) */}
        {phase === 'video' && activeSubtitle && (
          <div
            className="ml-video-subtitles"
            aria-live="off"
            onClick={(e) => e.stopPropagation()}
          >
            <p className="ml-subtitle-pill">
              {activeSubtitle.words.map((tw, idx) => (
                <span
                  key={`${activeSubIdx}-${idx}`}
                  className={
                    idx === activeWordIdx
                      ? 'ml-sub-word current'
                      : idx < activeWordIdx
                      ? 'ml-sub-word spoken'
                      : 'ml-sub-word upcoming'
                  }
                >
                  {tw.word}{' '}
                </span>
              ))}
            </p>
          </div>
        )}

        {/* Phase 1: Cinema Video Thumbnail Poster (over live breathing 60fps car!) */}
        <AnimatePresence>
          {phase === 'poster' && (
            <motion.div
              key="cinema-poster-overlay"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.22 }}
              className="ml-poster-overlay"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="ml-poster-card">
                <div className="ml-intro__eyebrow">
                  <Sparkles size={13} aria-hidden="true" />
                  <span>Animated Visual Lesson · 1:20 · Turn Sound On</span>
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
                  Press play to watch the full animated visual lesson from start to finish — then
                  prove to your own brain that you can name all five backwards.
                </p>

                <button
                  type="button"
                  id="start-60s-lesson-btn"
                  className="ml-btn-primary ml-btn-hero-play"
                  onClick={handleStartLesson}
                >
                  <Play size={17} fill="currentColor" aria-hidden="true" />
                  <span>Play Visual Lesson</span>
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* 3. Real Continuous Video Control Bar (Video Phase) OR Backwards Test OR Complete Card */}
      <div className="ml-dock">
        <AnimatePresence mode="wait">
          {phase === 'video' && (
            <motion.div
              key="dock-video"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.16 }}
              className="ml-video-bar"
            >
              {/* True Continuous Scrubbable Video Timeline with Chapter Markers */}
              <div
                ref={scrubberTrackRef}
                className="ml-scrubber"
                role="slider"
                tabIndex={0}
                aria-label="Video timeline"
                aria-valuemin={0}
                aria-valuemax={Math.round(totalDuration)}
                aria-valuenow={displaySeconds}
                onPointerDown={handleScrubPointerDown}
                onPointerMove={handleScrubPointerMove}
                onPointerUp={handleScrubPointerUp}
                onKeyDown={(e) => {
                  if (e.key === 'ArrowRight') seekToTime(videoTimeRef.current + 5, isPlaying);
                  if (e.key === 'ArrowLeft') seekToTime(videoTimeRef.current - 5, isPlaying);
                }}
              >
                <div className="ml-scrubber__rail">
                  <span ref={scrubberFillRef} className="ml-scrubber__fill" />
                  {VIDEO_CHAPTERS.slice(1).map((ch) => (
                    <span
                      key={ch.id}
                      className="ml-scrubber__tick"
                      style={{ left: `${(ch.startTime / totalDuration) * 100}%` }}
                      title={ch.label}
                    />
                  ))}
                  <span ref={scrubberThumbRef} className="ml-scrubber__thumb" />
                </div>
              </div>

              {/* Video Transport Row + Chapter Jump Pills */}
              <div className="ml-transport-row">
                <div className="ml-transport-left">
                  <button
                    type="button"
                    className="ml-play-circle"
                    onClick={handleTogglePlay}
                    aria-label={isPlaying ? 'Pause video' : 'Play video'}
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
                    onClick={handleReplay}
                    aria-label="Restart video from beginning"
                    title="Restart from 0:00"
                  >
                    <RotateCcw size={14} aria-hidden="true" />
                  </button>

                  <span className="ml-timecode" aria-label="Video time">
                    {formatTime(displaySeconds)} / {formatTime(totalDuration)}
                  </span>
                </div>

                {/* Quick-Jump Chapter Pills (cleanly jump to any stop on click) */}
                <div className="ml-chapter-pills" role="tablist" aria-label="Jump to chapter">
                  {MEMORY_COMPARTMENTS.map((comp, idx) => (
                    <button
                      key={comp.id}
                      type="button"
                      role="tab"
                      aria-selected={activeStopIdx === idx}
                      className={`ml-chap-chip ${activeStopIdx === idx ? 'active' : ''}`}
                      onClick={() => handleJumpToCompartment(idx)}
                    >
                      <span>#{comp.id} {comp.spot}</span>
                    </button>
                  ))}
                </div>

                <div className="ml-transport-right">
                  <button
                    type="button"
                    id="skip-to-recall-btn"
                    className="ml-btn-primary compact"
                    onClick={enterBackwardsRecall}
                  >
                    <span>Test My Memory Backwards</span>
                    <ArrowRight size={14} aria-hidden="true" />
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
                    Look at compartment #{recallTarget.id}: <span>{recallTarget.spot}</span>. Which
                    element did you park there?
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
                  Picture the <strong>{recallTarget.cueTitle.toLowerCase()}</strong> —{' '}
                  {recallTarget.seeTip.toLowerCase()}.
                </div>
              )}

              <div className="ml-choice-grid">
                {recallTarget.recallChoices.map((choice) => {
                  const isPicked = selectedChoice === choice;
                  const isRight = choice === recallTarget.element;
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
                    {selectedChoice === recallTarget.element ? (
                      <>
                        <strong>Locked in!</strong> {recallTarget.cueTitle} on the{' '}
                        {recallTarget.spot.toLowerCase()} → <strong>{recallTarget.element}</strong>.
                      </>
                    ) : (
                      <>
                        Almost — picture the <strong>{recallTarget.cueTitle}</strong> on the{' '}
                        {recallTarget.spot.toLowerCase()} for{' '}
                        <strong>{recallTarget.element}</strong>.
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
                  <span>Watch Video Again</span>
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};
