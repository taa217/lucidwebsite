import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowDown,
  ArrowRight,
  Check,
  ChevronDown,
  FileText,
  Mic,
  RotateCcw,
  Sparkles,
  X,
} from 'lucide-react';
import { VisualTutorShowcase } from '../components/VisualTutorShowcase';
import { LearningPillars } from '../components/LearningPillars';

const APP_URL = 'https://app.lucid-ai.co/learn';

interface FaqItem {
  question: string;
  answer: string;
}

const FAQS: FaqItem[] = [
  {
    question: 'How is Lucid different from ChatGPT or watching YouTube lectures?',
    answer:
      'Chatbots hand you walls of text to read, and pre-recorded videos move at someone else’s pace. Lucid builds an interactive, narrated visual lesson tailored to your exact question and level—complete with clickable diagrams, Own Link analogies, Active Recall checks, Reverse Review, and a live voice tutor you can interrupt anytime.',
  },
  {
    question: 'Can I upload my own lecture slides, textbook chapters, or study notes?',
    answer:
      'Yes. Upload PDFs, readings, or class notes and mention them with @ right in your prompt. Lucid grounds every diagram, key term, and worked example directly in your own course material.',
  },
  {
    question: 'What subjects does Lucid teach visually?',
    answer:
      'Lucid adapts its visual strategy to what you’re studying: interactive simulations for calculus, physics, and CS algorithms; spatial memory routes for biology, anatomy, and history; radial mind maps for dense readings; and SEE visual mnemonics for terminology and formulas.',
  },
  {
    question: 'How does Lucid help me actually remember concepts for exams?',
    answer:
      'Every lesson applies cognitive memory principles: big-picture Spatial Maps, concrete visual anchors stored in your Memory Vault, gentle Active Recall checkpoints, and a 60-second Reverse Review that masks labels so you practice retrieval on a 1d → 3d → 7d → 14d spaced schedule.',
  },
  {
    question: 'Can I talk to Lucid out loud when I get confused mid-lesson?',
    answer:
      'Yes. Click Ask Live from any visual scene to open Live Classroom. Your voice tutor sees the exact diagram on your screen, listens when you interrupt with a question, highlights specific steps on the board, and sketches new 2D diagrams in real time.',
  },
  {
    question: 'Is Lucid free to try, and do I control my study data?',
    answer:
      'You can start learning free with no credit card required. When you want higher monthly lesson and narration limits, Lucid Pro includes a 7-day trial for $1 ($24/month billed annually or $30/month, cancel anytime). Your uploaded documents and Memory Vault stay private—you can edit or clear your memory anytime.',
  },
];

interface SubjectExample {
  field: string;
  format: string;
  prompt: string;
  outcome: string;
}

const SUBJECT_EXAMPLES: SubjectExample[] = [
  {
    field: 'Calculus & Math',
    format: 'Interactive Simulation',
    prompt: '“Explain derivatives and the chain rule visually and intuitively”',
    outcome: 'Live tangent sliders, rate-of-change graphs, and zero-jargon intuition.',
  },
  {
    field: 'Biology & Pre-Med',
    format: 'Memory Route',
    prompt: '“Walk me through how an action potential fires across a neuron”',
    outcome: 'Ordered Memory Palace stations with vivid anchors you can trace backwards.',
  },
  {
    field: 'Computer Science',
    format: 'Flow Pipeline',
    prompt: '“Show me how recursion and the call stack unfold step by step”',
    outcome: 'Animated execution frames that make base cases and unwinding effortless.',
  },
  {
    field: 'Economics & Finance',
    format: 'Contrast Split',
    prompt: '“Teach me how inflation and interest rates interact with a real example”',
    outcome: 'Cause-and-effect loops plus common-trap vs. reality breakdowns.',
  },
  {
    field: 'Your Own Course PDFs',
    format: 'Spatial Mind Map',
    prompt: '“@[Week_06_Slides.pdf] Turn this lecture into a 5-minute visual lesson”',
    outcome: 'Your professor’s exact definitions mapped into a calm, navigable visual story.',
  },
  {
    field: 'Exam Prep & Revision',
    format: '60s Reverse Review',
    prompt: '“Test me backwards on everything I studied this week”',
    outcome: 'Masked visual diagrams that expose fuzzy gaps before exam day does.',
  },
];

export const Home: React.FC = () => {
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);

  const toggleFaq = (index: number) => {
    setOpenFaqIndex((prev) => (prev === index ? null : index));
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.3 }}
      className="page-content"
    >
      {/* ──────────────────────────────────────────────────────────────
          1. HERO — StoryBrand 5-Second Grunt Test
             • What we offer: AI visual tutor turning any topic/PDF into
               narrated, interactive visual lessons
             • How it makes life better: Complex ideas click in minutes
               and stay in memory
             • Direct CTA + Transitional CTA
         ────────────────────────────────────────────────────────────── */}
      <section className="hero-section">
        <div className="container hero-grid">
          <div className="hero-copy">
            <p className="hero-kicker">AI Visual Tutor · Visual Studio &amp; Live Voice</p>

            <h1 className="hero-headline">
              Stop rereading.
              <br />
              Start <em>seeing</em> how ideas work.
            </h1>

            <p className="hero-sub">
              Lucid turns any complex concept, lecture slide, or PDF into an interactive, narrated
              visual lesson—so hard subjects click in minutes and stay in memory on exam day.
            </p>

            <div className="hero-actions">
              <a href={APP_URL} className="btn-cta-primary" id="hero-start-learning-cta">
                <span>Start Learning Free</span>
                <ArrowRight size={17} />
              </a>
              <a href="#studio-demo" className="btn-cta-secondary" id="hero-try-demo-cta">
                <span>Try Interactive Demo</span>
                <ArrowDown size={16} />
              </a>
            </div>

            <ul className="hero-reassurance" aria-label="Key highlights">
              <li>
                <Sparkles size={14} />
                <span>Free to start — no card needed</span>
              </li>
              <li>
                <FileText size={14} />
                <span>Upload PDFs &amp; slides</span>
              </li>
              <li>
                <Mic size={14} />
                <span>Live voice tutor included</span>
              </li>
            </ul>
          </div>

          <div className="hero-media">
            <figure className="hero-photo-frame">
              <img
                src={`${process.env.PUBLIC_URL}/visual-learning-hero.jpg`}
                alt="A smiling student experiencing a clear visual breakthrough at a sunlit library desk with Lucid"
                className="hero-photo"
              />
            </figure>
          </div>
        </div>
      </section>

      {/* ──────────────────────────────────────────────────────────────
          2. VALUE STACK — 3 Immediate Outcomes (StoryBrand Clarity Bar)
         ────────────────────────────────────────────────────────────── */}
      <section className="value-stack-band" aria-label="Core learning outcomes">
        <div className="container value-stack-grid">
          <div className="value-item">
            <span className="value-num">01</span>
            <h2>See the big picture first</h2>
            <p>
              Every lesson opens with a clean Spatial Map so you grasp how pieces connect before
              diving into equations or terminology.
            </p>
          </div>

          <div className="value-item">
            <span className="value-num">02</span>
            <h2>Explore—don’t just skim</h2>
            <p>
              Manipulate live diagrams, reframe tricky steps into personal analogies with{' '}
              <em>Own Link</em>, or ask questions out loud by voice.
            </p>
          </div>

          <div className="value-item">
            <span className="value-num">03</span>
            <h2>Remember it when it counts</h2>
            <p>
              Active recall checkpoints and 60-second <em>Reverse Review</em> cement what you saw
              into long-term memory automatically.
            </p>
          </div>
        </div>
      </section>

      {/* ──────────────────────────────────────────────────────────────
          3. INTERACTIVE PRODUCT EXPERIENCE — Transitional Call to Action
             Visitors experience Visual Studio, Own Link, Reverse Review,
             Active Recall, and Live Voice directly on the homepage.
         ────────────────────────────────────────────────────────────── */}
      <section className="section section-demo" id="studio-demo">
        <div className="container">
          <div className="section-head centered">
            <p className="section-eyebrow">Experience Lucid in 30 Seconds</p>
            <h2 className="section-heading">
              Don’t take our word for it—<em>feel a concept click.</em>
            </h2>
            <p className="section-lead">
              Drag the tangent slider below, click <strong>Own Link</strong> to change the analogy,
              toggle <strong>Reverse Review</strong> to test your memory, or switch to{' '}
              <strong>Live Voice</strong>.
            </p>
          </div>

          <VisualTutorShowcase />
        </div>
      </section>

      {/* ──────────────────────────────────────────────────────────────
          4. THE PROBLEM & THE STAKES — StoryBrand Villain & Pain Points
             Villain: Passive walls of text & forgettable cramming
         ────────────────────────────────────────────────────────────── */}
      <section className="section section-tinted" id="problem">
        <div className="container">
          <div className="section-head">
            <p className="section-eyebrow">The Real Obstacle</p>
            <h2 className="section-heading">
              You’re not bad at hard subjects.
              <br />
              You’ve been forced to learn them from <em>walls of text.</em>
            </h2>
            <p className="section-lead">
              Your brain processes visual structure in milliseconds—yet almost every textbook,
              lecture recording, and AI chatbot still expects you to absorb abstract systems through
              endless static paragraphs.
            </p>
          </div>

          <div className="problem-grid">
            <article className="problem-item">
              <span className="problem-tag">External Friction</span>
              <h3>Dense slides hide how the system fits together</h3>
              <p>
                You get dropped straight into formulas, jargon, and 60-slide decks without ever
                seeing the mental map connecting step one to step ten.
              </p>
            </article>

            <article className="problem-item">
              <span className="problem-tag">Internal Frustration</span>
              <h3>Rereading feels productive—until exam day</h3>
              <p>
                Staring at the same paragraph four times and highlighting half the page creates the
                illusion of understanding, only to go blank when the test paper lands in front of
                you.
              </p>
            </article>

            <article className="problem-item">
              <span className="problem-tag">Why Generic AI Fails</span>
              <h3>Chatbots answer with five more paragraphs</h3>
              <p>
                When you’re already overwhelmed, another wall of text doesn’t untangle the idea. You
                don’t need more words—you need to <em>see</em> the mechanism move.
              </p>
            </article>
          </div>
        </div>
      </section>

      {/* ──────────────────────────────────────────────────────────────
          5. THE GUIDE — StoryBrand Empathy + Authority
             Lucid is the Guide (Yoda), the Learner is the Hero.
         ────────────────────────────────────────────────────────────── */}
      <section className="section" id="guide">
        <div className="container">
          <div className="guide-intro">
            <p className="section-eyebrow">Your Visual Learning Guide</p>
            <h2 className="section-heading">
              We know how exhausting it feels to study for hours and still feel lost.
            </h2>
            <p className="guide-authority-copy">
              That’s why Lucid isn’t another chat box. Every lesson is engineered around proven
              cognitive memory principles—<strong>Concentrate, Create, Connect, and Recall</strong>
              —turning passive reading into interactive visual understanding that stays with you.
            </p>
          </div>

          <LearningPillars />
        </div>
      </section>

      {/* ──────────────────────────────────────────────────────────────
          6. THE 3-STEP PLAN — StoryBrand Process Plan
             Removes confusion and lowers the barrier to action.
         ────────────────────────────────────────────────────────────── */}
      <section className="section section-tinted" id="plan">
        <div className="container">
          <div className="section-head centered">
            <p className="section-eyebrow">Simple 3-Step Plan</p>
            <h2 className="section-heading">
              From confused to crystal clear in <em>three steps.</em>
            </h2>
            <p className="section-lead">
              No setup overhead or steep learning curve. Bring whatever you’re studying today and
              watch it turn into a lesson built for how your mind actually learns.
            </p>
          </div>

          <div className="plan-grid">
            <div className="plan-step">
              <div className="plan-step__num">01</div>
              <h3>Ask a topic or drop your notes</h3>
              <p>
                Type what you’re trying to master—or upload lecture slides, readings, and PDFs so
                Lucid teaches directly from your actual course material.
              </p>
              <span className="plan-step__meta">Any Question · PDFs · Lecture Slides</span>
            </div>

            <div className="plan-step">
              <div className="plan-step__num">02</div>
              <h3>Watch, interact &amp; ask out loud</h3>
              <p>
                Step through narrated visual scenes at your own speed, swap analogies with{' '}
                <em>Own Link</em>, or tap <em>Ask Live</em> to talk through tricky spots by voice.
              </p>
              <span className="plan-step__meta">Visual Studio · Own Link · Live Voice</span>
            </div>

            <div className="plan-step">
              <div className="plan-step__num">03</div>
              <h3>Lock it in with Reverse Review</h3>
              <p>
                Spend 60 seconds walking backwards through masked labels to cement the diagram in
                long-term memory—with automatic spaced refreshers before your exam.
              </p>
              <span className="plan-step__meta">Active Recall · 1d → 3d → 7d → 14d</span>
            </div>
          </div>

          <div className="plan-cta-wrap">
            <a href={APP_URL} className="btn-cta-primary" id="plan-start-learning-cta">
              <span>Start Your First Visual Lesson Free</span>
              <ArrowRight size={17} />
            </a>
          </div>
        </div>
      </section>

      {/* ──────────────────────────────────────────────────────────────
          7. THE TRANSFORMATION — Avoiding Failure & Achieving Success
         ────────────────────────────────────────────────────────────── */}
      <section className="section" id="transformation">
        <div className="container">
          <div className="section-head centered">
            <p className="section-eyebrow">The Shift</p>
            <h2 className="section-heading">
              What changes when you learn with your <em>eyes</em>, not just a highlighter.
            </h2>
          </div>

          <div className="transform-grid">
            <div className="transform-card before">
              <span className="transform-label muted">The Old Way · Passive Grinding</span>
              <h3>Hours spent reading, little retained</h3>
              <ul className="transform-list">
                <li>
                  <X size={16} className="icon-miss" />
                  <span>Rereading dense chapters three times without seeing the big picture</span>
                </li>
                <li>
                  <X size={16} className="icon-miss" />
                  <span>Skimming 90-minute recorded lectures at 2x speed and spacing out</span>
                </li>
                <li>
                  <X size={16} className="icon-miss" />
                  <span>Asking AI chat and getting another wall of text you forget by morning</span>
                </li>
                <li>
                  <X size={16} className="icon-miss" />
                  <span>Late-night cramming and hoping fragile memorization survives the exam</span>
                </li>
              </ul>
            </div>

            <div className="transform-card after">
              <span className="transform-label accent">With Lucid · Visual Mastery</span>
              <h3>Deep clarity you can explain in your own words</h3>
              <ul className="transform-list">
                <li>
                  <Check size={16} className="icon-hit" />
                  <span>See the entire Spatial Map in the first minute so every detail has a home</span>
                </li>
                <li>
                  <Check size={16} className="icon-hit" />
                  <span>Watch mechanisms move, click to inspect, and tune analogies to your world</span>
                </li>
                <li>
                  <Check size={16} className="icon-hit" />
                  <span>Talk naturally with a live voice tutor who highlights and draws on your board</span>
                </li>
                <li>
                  <Check size={16} className="icon-hit" />
                  <span>Walk into exams calm—recalling visual anchors weeks later with ease</span>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* ──────────────────────────────────────────────────────────────
          8. ACROSS EVERY SUBJECT — Identity Mirror (Picture Yourself Succeeding)
         ────────────────────────────────────────────────────────────── */}
      <section className="section section-tinted" id="subjects">
        <div className="container">
          <div className="section-head centered">
            <p className="section-eyebrow">Built for What You’re Studying Right Now</p>
            <h2 className="section-heading">
              One visual studio. <em>Every demanding subject.</em>
            </h2>
            <p className="section-lead">
              Whether you’re preparing for university midterms, learning to code, or mastering a new
              field on your own, Lucid adapts its pace, depth, and visual style to fit you.
            </p>
          </div>

          <div className="subjects-grid">
            {SUBJECT_EXAMPLES.map((item) => (
              <a key={item.field} href={APP_URL} className="subject-card">
                <div className="subject-card__meta">
                  <span className="subject-card__field">{item.field}</span>
                  <span className="subject-card__format">{item.format}</span>
                </div>
                <p className="subject-card__prompt">{item.prompt}</p>
                <p className="subject-card__outcome">{item.outcome}</p>
                <span className="subject-card__link">
                  <span>Open in Lucid</span>
                  <ArrowRight size={13} />
                </span>
              </a>
            ))}
          </div>
        </div>
      </section>

      {/* ──────────────────────────────────────────────────────────────
          9. FAQ — StoryBrand Objection Handling
         ────────────────────────────────────────────────────────────── */}
      <section className="section" id="faq">
        <div className="container">
          <div className="section-head centered">
            <p className="section-eyebrow">Questions &amp; Answers</p>
            <h2 className="section-heading">Everything you’re wondering, answered clearly.</h2>
          </div>

          <div className="faq-list">
            {FAQS.map((faq, index) => {
              const isOpen = openFaqIndex === index;
              return (
                <div key={faq.question} className={`faq-item ${isOpen ? 'open' : ''}`}>
                  <button
                    type="button"
                    className="faq-trigger"
                    aria-expanded={isOpen}
                    onClick={() => toggleFaq(index)}
                  >
                    <span>{faq.question}</span>
                    <ChevronDown size={18} className={`faq-chevron ${isOpen ? 'rotated' : ''}`} />
                  </button>
                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.22 }}
                        className="faq-panel"
                      >
                        <p>{faq.answer}</p>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ──────────────────────────────────────────────────────────────
          10. FINAL DIRECT CTA — StoryBrand Close
         ────────────────────────────────────────────────────────────── */}
      <section className="section-cta-close">
        <div className="container">
          <div className="cta-banner">
            <p className="cta-banner__eyebrow">Ready when you are</p>
            <h2>Stop memorizing walls of text you’ll forget by Friday.</h2>
            <p className="cta-banner__sub">
              Bring your hardest concept or next lecture PDF—and experience what it feels like when
              an idea finally clicks visually.
            </p>
            <div className="cta-banner__actions">
              <a href={APP_URL} className="btn-cta-primary on-dark" id="final-start-learning-cta">
                <span>Start Learning Free</span>
                <ArrowRight size={17} />
              </a>
              <span className="cta-banner__note">
                <RotateCcw size={13} />
                <span>Visual Studio · Live Voice · Spaced Reverse Review</span>
              </span>
            </div>
          </div>
        </div>
      </section>
    </motion.div>
  );
};
