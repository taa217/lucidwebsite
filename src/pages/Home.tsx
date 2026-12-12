import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowDown, ArrowRight, Check, ChevronDown, Sparkles } from 'lucide-react';
import { MemoryLessonShowcase } from '../components/MemoryLessonShowcase';
import { WaitlistInlineForm } from '../components/WaitlistInlineForm';
import { useWaitlist } from '../context/WaitlistContext';
import { trackEvent } from '../services/analytics';

interface FaqItem {
  question: string;
  answer: string;
}

const FAQS: FaqItem[] = [
  {
    question: 'When will I get access — and is early access really free?',
    answer:
      'Yes. Founding students get free access as we open small weekly batches by subject — and lock in our lowest early-supporter rate when Lucid launches publicly. You also get our 5-Minute Visual Memory Cheat Sheet the moment you sign up.',
  },
  {
    question: 'How is Lucid different from ChatGPT or YouTube?',
    answer:
      'Chatbots hand you five more paragraphs to read, and videos move at someone else’s pace. Lucid turns your exact slides or questions into interactive visual lessons you can explore, reframe with your own analogies, and test backwards in 60 seconds.',
  },
  {
    question: 'Can I upload my own lecture slides and PDFs?',
    answer:
      'Yes. Drop in your PDFs, lecture decks, or class notes. Lucid builds visual maps, analogies, and memory checks straight from the exact material your professor tests you on.',
  },
  {
    question: 'What subjects does Lucid work best for?',
    answer:
      'Tough, concept-heavy classes like biology, chemistry, calculus, physics, computer science, economics, medicine, and dense readings — anywhere walls of text make it hard to see how the whole system fits together.',
  },
  {
    question: 'Why are you inviting students in weekly cohorts?',
    answer:
      'Instead of guessing what helps, we onboard small groups by subject each week so we can tune every visual lesson and voice walkthrough directly around real classes and upcoming exams.',
  },
];

const HandUnderline = () => (
  <svg
    className="hand-underline"
    viewBox="0 0 140 14"
    fill="none"
    preserveAspectRatio="none"
    aria-hidden="true"
  >
    <path
      d="M3 10.5C38 4.8 98 3.6 137 9.2"
      stroke="currentColor"
      strokeWidth="4"
      strokeLinecap="round"
    />
  </svg>
);

const SketchArrow = () => (
  <svg className="plan-sketch-arrow" viewBox="0 0 64 24" fill="none" aria-hidden="true">
    <path
      d="M4 15C20 7 40 7 56 12"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
    />
    <path
      d="M49 7L57 12.2L49.5 17.5"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const Home: React.FC = () => {
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);
  const { openWaitlistModal } = useWaitlist();

  return (
    <div className="page-content">
      {/* =====================================================================
          1. HERO — 5-Second Grunt Test, Customer-as-Hero, Direct + Transitional CTAs
          ===================================================================== */}
      <section className="hero-section" id="waitlist">
        <div className="container hero-grid">
          <div className="hero-copy">
            <h1 className="hero-headline">
              Understand your hardest classes in{' '}
              <span className="hero-underline-word">
                half the time.
                <HandUnderline />
              </span>
            </h1>

            <p className="hero-sub">
              Drop in your lecture slides or ask any question. Lucid turns walls of text into
              interactive visual lessons—so hard concepts finally make sense and stick on exam day.
            </p>

            <div className="hero-waitlist-wrap">
              <WaitlistInlineForm
                ctaSource="hero"
                variant="hero"
                inputId="hero-waitlist-email"
                buttonId="hero-early-access-cta"
                buttonLabel="Get Free Early Access"
              />
            </div>

            <div className="hero-transitional-row">
              <a
                href="#demo"
                className="btn-cta-secondary hero-demo-btn"
                id="hero-try-demo-cta"
                onClick={() => trackEvent('hero_try_lesson_clicked')}
              >
                <span>Try a 60-Second Lesson</span>
                <ArrowDown size={15} aria-hidden="true" />
              </a>
              <p className="hero-note">
                Free founding access + instant <strong>5-Minute Visual Memory Cheat Sheet</strong>.
              </p>
            </div>
          </div>

          <div className="hero-media">
            <figure className="photo-frame hero-photo-frame">
              <img
                src={`${process.env.PUBLIC_URL}/visual-learning-hero.jpg`}
                alt="A smiling student studying visually at a sunlit library desk with Lucid"
                className="editorial-photo"
              />
              <figcaption className="hero-visual-chip" aria-hidden="true">
                <span className="hero-visual-chip__icon">
                  <Sparkles size={13} />
                </span>
                <span className="hero-visual-chip__text">
                  <strong>Visual Lesson Ready</strong>
                  <span>42-page PDF → 5 visual memory stops</span>
                </span>
              </figcaption>
            </figure>
          </div>
        </div>
      </section>

      {/* =====================================================================
          2. QUIET 3-WIN VALUE STRIP — Plain English, Zero Jargon
          ===================================================================== */}
      <section className="value-strip" aria-label="Core benefits">
        <div className="container value-strip__grid">
          <div className="value-strip__item">
            <strong>See the big picture first.</strong>
            <span>Turn 40-page PDFs into one clear visual map.</span>
          </div>
          <div className="value-strip__item">
            <strong>Learn in plain English.</strong>
            <span>Swap analogies or talk it through anytime.</span>
          </div>
          <div className="value-strip__item">
            <strong>Remember it on exam day.</strong>
            <span>60-second backwards recall that locks it in.</span>
          </div>
        </div>
      </section>

      {/* =====================================================================
          3. THE STAKES — Villain + Internal Doubt + Pinch of Failure (BEFORE Demo!)
          ===================================================================== */}
      <section className="section section-tinted" id="stakes">
        <div className="container split-story">
          <figure className="story-photo-col">
            <div className="photo-frame">
              <img
                src={`${process.env.PUBLIC_URL}/stakes-textbook.jpg`}
                alt="A tired student looking down at a thick highlighted textbook late in the afternoon"
                className="editorial-photo"
              />
            </div>
            <figcaption className="photo-caption">
              4:45 PM, page 312, reading the same paragraph again.
            </figcaption>
          </figure>

          <div className="story-text-col">
            <h2 className="section-heading">
              You shouldn’t have to read the same page four times.
            </h2>
            <p className="story-body">
              Textbooks, dense slides, and AI chatbots all bury you in <strong>walls of text</strong>.
              You put in the hours, highlight every page, and still feel that sinking dread wondering
              if you’re falling behind—or just not cut out for the class.
            </p>

            <ul className="plain-list">
              <li>
                <strong>Hours wasted</strong> rereading slides that hide how the pieces fit together.
              </li>
              <li>
                <strong>ChatGPT dead ends</strong> that answer confusion with five more paragraphs.
              </li>
              <li>
                <strong>Exam-day blanks</strong> when last night’s cramming vanishes under pressure.
              </li>
            </ul>
          </div>
        </div>
      </section>

      {/* =====================================================================
          4. THE GUIDE — Empathy + StoryBrand One-Liner + Science-Backed Authority
          ===================================================================== */}
      <section className="section" id="guide">
        <div className="container">
          <div className="section-head centered compact">
            <h2 className="section-heading">
              You’re not bad at hard subjects—text-only studying fights how your brain works.
            </h2>
            <p className="section-lead guide-oneliner">
              Most students waste hours rereading dense lecture slides and rambling AI chats—only to
              blank out on exam day. <strong>Lucid</strong> turns your own notes into interactive
              visual lessons you can talk through, so hard classes finally make sense and stick.
            </p>
          </div>

          <div className="authority-grid" aria-label="Why visual memory works">
            <article className="authority-card">
              <span className="authority-stat">65% vs. 10%</span>
              <h3>Pictures beat paragraphs</h3>
              <p>
                Read or hear dry text and three days later you recall ~10%. Add a clear visual image
                and retention jumps to <strong>65%</strong> (John Medina, <em>Brain Rules</em>).
              </p>
            </article>

            <article className="authority-card">
              <span className="authority-stat">82% lost</span>
              <h3>Rereading fades by exam week</h3>
              <p>
                Without active visual recall, students lose <strong>82%</strong> of textbook
                material within 28 days—forcing you to relearn from scratch every test.
              </p>
            </article>

            <article className="authority-card">
              <span className="authority-stat">Backwards recall</span>
              <h3>How memory pros lock it in</h3>
              <p>
                Parking new facts inside familiar visual compartments and testing{' '}
                <strong>backwards</strong> turns fragile cramming into instant, calm recall.
              </p>
            </article>
          </div>
        </div>
      </section>

      {/* =====================================================================
          5. THE 60-SECOND LESSON — Prove It to Your Own Brain Right Now
          ===================================================================== */}
      <section className="section section-tinted section-demo" id="demo">
        <div className="container">
          <div className="section-head centered compact">
            <h2 className="section-heading">Prove it to your own brain in 60 seconds.</h2>
            <p className="section-lead">
              Try one quick visual lesson below—no signup, no heavy setup—and watch yourself recall
              5 chemistry elements <strong>backwards</strong> on your very first try.
            </p>
          </div>

          <MemoryLessonShowcase />
        </div>
      </section>

      {/* =====================================================================
          6. THE 3-STEP PLAN + AGREEMENT STRIP — Effortless Path to Winning
          ===================================================================== */}
      <section className="section" id="how-it-works">
        <div className="container">
          <div className="section-head centered compact">
            <h2 className="section-heading">Three steps to make hard classes click.</h2>
          </div>

          <div className="plan-row">
            <div className="plan-item">
              <span className="plan-num">1</span>
              <h3>Claim free early access</h3>
              <p>
                Enter your email, tell us your toughest class, and grab our free 5-Minute Visual
                Memory Cheat Sheet immediately.
              </p>
            </div>

            <SketchArrow />

            <div className="plan-item">
              <span className="plan-num">2</span>
              <h3>Drop in your slides or topic</h3>
              <p>
                Upload lecture PDFs or ask any question. Lucid turns dense material into an
                interactive visual lesson built for you.
              </p>
            </div>

            <SketchArrow />

            <div className="plan-item">
              <span className="plan-num">3</span>
              <h3>Walk into your exam ready</h3>
              <p>
                Talk through confusing steps out loud and lock everything in with 60-second
                backwards recall.
              </p>
            </div>
          </div>

          <div className="agreement-strip" aria-label="Our early access promise">
            <span>
              <Check size={14} aria-hidden="true" />
              Free during founding access
            </span>
            <span>
              <Check size={14} aria-hidden="true" />
              Built around your real classes
            </span>
            <span>
              <Check size={14} aria-hidden="true" />
              Zero spam — leave anytime
            </span>
          </div>

          <div className="plan-cta">
            <button
              type="button"
              onClick={() => openWaitlistModal({ source: 'how_it_works' })}
              className="btn-cta-primary"
              id="plan-early-access-cta"
            >
              <span>Get Free Early Access</span>
              <ArrowRight size={17} aria-hidden="true" />
            </button>
          </div>
        </div>
      </section>

      {/* =====================================================================
          7. SUCCESS & IDENTITY TRANSFORMATION — Before -> After Who You Become
          ===================================================================== */}
      <section className="section section-tinted" id="success">
        <div className="container split-story reverse-on-desktop">
          <figure className="story-photo-col">
            <div className="photo-frame">
              <img
                src={`${process.env.PUBLIC_URL}/success-calm.jpg`}
                alt="A relaxed, smiling student sitting outside on campus holding a closed notebook and coffee"
                className="editorial-photo"
              />
            </div>
          </figure>

          <div className="story-text-col">
            <h2 className="section-heading">Walk into your next exam feeling calm.</h2>
            <p className="story-body">
              Studying shouldn’t swallow your whole week. When you can actually <em>see</em> how a
              hard subject works, you stop second-guessing yourself—and finish with your evenings
              back.
            </p>

            <div className="shift-rows">
              <div className="shift-row">
                <span className="shift-before">Drowning in 60-page lecture decks</span>
                <ArrowRight size={14} className="shift-arrow" />
                <strong className="shift-after">Seeing the whole system in minutes</strong>
              </div>
              <div className="shift-row">
                <span className="shift-before">Doubting if you’re cut out for the class</span>
                <ArrowRight size={14} className="shift-arrow" />
                <strong className="shift-after">Walking into exams calm and sharp</strong>
              </div>
              <div className="shift-row">
                <span className="shift-before">Losing every weekend to cramming</span>
                <ArrowRight size={14} className="shift-arrow" />
                <strong className="shift-after">Remembering it weeks later—with free time back</strong>
              </div>
            </div>

            <div className="story-cta">
              <button
                type="button"
                onClick={() => openWaitlistModal({ source: 'success_section' })}
                className="btn-cta-primary"
                id="success-early-access-cta"
              >
                <span>Get Free Early Access</span>
                <ArrowRight size={17} aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================================
          8. COMPACT FAQ — Plain English, Zero Jargon
          ===================================================================== */}
      <section className="section" id="faq">
        <div className="container">
          <div className="section-head centered compact">
            <h2 className="section-heading">Quick answers</h2>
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
                    onClick={() => {
                      const willOpen = openFaqIndex !== index;
                      trackEvent('faq_toggled', {
                        question: faq.question,
                        opened: willOpen,
                      });
                      setOpenFaqIndex((prev) => (prev === index ? null : index));
                    }}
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
                        transition={{ duration: 0.2 }}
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

      {/* =====================================================================
          9. CLOSING INVITATION — Embedded Waitlist + Instant Cheat Sheet
          ===================================================================== */}
      <section className="section-close">
        <div className="container">
          <div className="close-card">
            <h2>Bring your hardest class. Watch it click.</h2>
            <p>
              Claim free founding access — plus unlock our 5-Minute Visual Memory Cheat Sheet the
              moment you join.
            </p>
            <div className="close-waitlist-wrap">
              <WaitlistInlineForm
                ctaSource="closing_card"
                variant="dark"
                inputId="closing-waitlist-email"
                buttonId="final-early-access-cta"
                buttonLabel="Get Free Early Access"
              />
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
