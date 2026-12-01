import React from 'react';
import { CalendarClock, Compass, Link2, Mic, RotateCcw, Sparkles } from 'lucide-react';

const FORMAT_ITEMS = [
  { name: 'Mind Map', use: 'Big-picture chapters & dense PDFs' },
  { name: 'Memory Route', use: 'Pathways, anatomy, historical steps' },
  { name: 'Live Simulation', use: 'Physics, calculus, CS algorithms' },
  { name: 'Flow Pipeline', use: 'Processes, circuits, cause & effect' },
  { name: 'Contrast Split', use: 'Common traps vs. true mechanics' },
  { name: 'SEE Mnemonic', use: 'Formulas, terminology, definitions' },
];

const ANCHOR_ITEMS = [
  {
    concept: 'Derivative',
    symbol: 'Speedometer',
    metaphor: 'Exact needle reading at one frozen instant—not trip average.',
    accent: '#0D9488',
  },
  {
    concept: 'ATP Molecule',
    symbol: 'Battery Pack',
    metaphor: 'Snaps off one phosphate like releasing a coiled spring to power cells.',
    accent: '#0EA5E9',
  },
  {
    concept: 'Recursion',
    symbol: 'Hall of Mirrors',
    metaphor: 'A problem calling a smaller copy of itself until it hits the base floor.',
    accent: '#D97706',
  },
];

const SPACED_STEPS = [
  { day: 'Day 1', label: 'Reverse Review', strength: 92, status: 'Done' },
  { day: 'Day 3', label: 'Quick Recall', strength: 88, status: 'Due' },
  { day: 'Day 7', label: 'Anchor Check', strength: 95, status: 'Scheduled' },
  { day: 'Day 14', label: 'Long-Term Lock', strength: 98, status: 'Scheduled' },
];

export const LearningPillars: React.FC = () => {
  return (
    <div className="pillars-stack">
      {/* Pillar 1: 8 Adaptive Visual Formats */}
      <article className="pillar-row">
        <div className="pillar-copy">
          <span className="pillar-index">01 · Visual Studio</span>
          <h3>The right visual format for every subject—ready with zero wait.</h3>
          <p>
            Not every concept fits the same diagram. Lucid reads your question or uploaded lecture
            PDF and selects the clearest visual architecture automatically—from spatial mind maps
            and memory palace routes to interactive simulations with synced HD narration.
          </p>
        </div>

        <div className="pillar-exhibit" aria-label="Six visual lesson formats supported by Lucid">
          <div className="exhibit-header">
            <Compass size={14} />
            <span>Adaptive Scene Engine</span>
          </div>
          <div className="format-list-grid">
            {FORMAT_ITEMS.map((item) => (
              <div key={item.name} className="format-tile">
                <strong>{item.name}</strong>
                <span>{item.use}</span>
              </div>
            ))}
          </div>
        </div>
      </article>

      {/* Pillar 2: Own Link & Persistent Memory Vault */}
      <article className="pillar-row reverse">
        <div className="pillar-copy">
          <span className="pillar-index">02 · Own Link &amp; Memory Vault</span>
          <h3>Connect new ideas to worlds you already understand.</h3>
          <p>
            Click <strong>Own Link</strong> on any scene to reframe a tough explanation through
            cooking, sports, gaming, music, or coding in two seconds. Lucid stores your favorite
            visual metaphors in a private Memory Vault so every lesson builds on the last.
          </p>
        </div>

        <div className="pillar-exhibit" aria-label="Reusable Image Vocabulary in Lucid Memory Vault">
          <div className="exhibit-header">
            <Link2 size={14} />
            <span>Reusable Image Vocabulary</span>
          </div>
          <div className="anchor-exhibit-list">
            {ANCHOR_ITEMS.map((item) => (
              <div key={item.concept} className="anchor-exhibit-item">
                <span className="anchor-dot" style={{ background: item.accent }} />
                <div>
                  <div className="anchor-exhibit-head">
                    <strong>{item.concept}</strong>
                    <span className="anchor-symbol">{item.symbol}</span>
                  </div>
                  <p>{item.metaphor}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </article>

      {/* Pillar 3: Active Recall & 60-Second Reverse Review */}
      <article className="pillar-row">
        <div className="pillar-copy">
          <span className="pillar-index">03 · Engineered for Retention</span>
          <h3>Built to stick past Friday’s quiz—not evaporate overnight.</h3>
          <p>
            Passive watching tricks your brain into thinking you understand. Lucid embeds gentle
            active-recall checkpoints during every lesson and finishes with a 60-second{' '}
            <strong>Reverse Review</strong>—walking backwards with masked labels on a 1d → 3d → 7d
            → 14d spaced-retrieval cadence.
          </p>
        </div>

        <div className="pillar-exhibit" aria-label="Spaced recall review schedule">
          <div className="exhibit-header">
            <CalendarClock size={14} />
            <span>Spaced Retrieval Cadence</span>
          </div>
          <div className="spaced-list">
            {SPACED_STEPS.map((step) => (
              <div key={step.day} className="spaced-row">
                <div className="spaced-meta">
                  <strong>{step.day}</strong>
                  <span>{step.label}</span>
                </div>
                <div className="spaced-bar-track" aria-hidden="true">
                  <div
                    className={`spaced-bar-fill ${step.status === 'Due' ? 'due' : ''}`}
                    style={{ width: `${step.strength}%` }}
                  />
                </div>
                <span className={`spaced-status ${step.status.toLowerCase()}`}>
                  {step.status === 'Due' && <RotateCcw size={11} />}
                  {step.status}
                </span>
              </div>
            ))}
          </div>
        </div>
      </article>

      {/* Pillar 4: Live Voice Classroom */}
      <article className="pillar-row reverse">
        <div className="pillar-copy">
          <span className="pillar-index">04 · Live Voice Classroom</span>
          <h3>Stuck on step three? Just speak out loud.</h3>
          <p>
            Tap <strong>Ask Live</strong> from any visual scene to talk with Lucid naturally by
            voice—just like sitting beside a patient 1-on-1 tutor. Interrupt whenever something feels
            fuzzy, and watch Lucid highlight parts of your shared diagram or sketch new 2D visuals
            on the spot.
          </p>
        </div>

        <div className="pillar-exhibit" aria-label="Live Voice Classroom dialogue example">
          <div className="exhibit-header">
            <Mic size={14} />
            <span>Shared Board · Real-Time Voice</span>
          </div>
          <div className="live-exhibit-thread">
            <div className="live-bubble student">
              <span className="live-bubble-role">You (speaking)</span>
              <p>“Hold on—can you slow down on why the membrane flips polarity?”</p>
            </div>
            <div className="live-bubble tutor">
              <div className="live-bubble-head">
                <span className="live-bubble-role accent">Lucid Tutor</span>
                <span className="live-board-badge">
                  <Sparkles size={11} />
                  Spotlighting Channel 2
                </span>
              </div>
              <p>
                “Sure—watch the sodium gate I just highlighted. Once voltage passes −55 mV, it snaps
                open and positive ions rush inward.”
              </p>
            </div>
          </div>
        </div>
      </article>
    </div>
  );
};
