import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowDown, ArrowRight, ChevronDown } from 'lucide-react';
import { VisualTutorShowcase } from '../components/VisualTutorShowcase';
import { InteractiveMoments } from '../components/InteractiveMoments';

const APP_URL = 'https://app.lucid-ai.co/learn';

interface FaqItem {
  question: string;
  answer: string;
}

const FAQS: FaqItem[] = [
  {
    question: 'How is Lucid different from ChatGPT or YouTube?',
    answer:
      'Chatbots give you walls of text to read, and videos move at someone else’s speed. Lucid builds a live visual lesson for your exact question, lets you swap analogies or interrupt by voice, and helps you lock it in with Reverse Review.',
  },
  {
    question: 'Can I upload my own lecture slides and PDFs?',
    answer:
      'Yes. Drop in PDFs, readings, or class notes and mention them with @ in your prompt. Lucid builds every diagram and example straight from your material.',
  },
  {
    question: 'What subjects does Lucid work best for?',
    answer:
      'Calculus, physics, biology, computer science, economics, medicine, and dense readings. Lucid automatically picks the visual style that fits the topic, from live simulations to memory routes and mind maps.',
  },
  {
    question: 'Is it free to start?',
    answer:
      'Yes, you can start learning free with no card required. When you want higher monthly lesson and narration limits, Lucid Pro offers a 7-day trial for $1, then $24/month billed yearly or $30/month. Cancel anytime.',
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

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.25 }}
      className="page-content"
    >
      {/* 1. HERO — Clear offer above the fold, human photo of success, Direct + Transitional CTA */}
      <section className="hero-section">
        <div className="container hero-grid">
          <div className="hero-copy">
            <h1 className="hero-headline">
              A visual tutor that makes hard topics{' '}
              <span className="hero-underline-word">
                click.
                <HandUnderline />
              </span>
            </h1>

            <p className="hero-sub">
              Ask any question or drop in your slides. Lucid draws it out, talks you through it,
              and helps you remember it for good.
            </p>

            <div className="hero-actions">
              <a href={APP_URL} className="btn-cta-primary" id="hero-start-learning-cta">
                <span>Start learning free</span>
                <ArrowRight size={17} />
              </a>
              <a href="#demo" className="btn-cta-secondary" id="hero-try-demo-cta">
                <span>Try a live lesson</span>
                <ArrowDown size={15} />
              </a>
            </div>

            <p className="hero-note">Free to start. No card needed. Works with your own PDFs.</p>
          </div>

          <div className="hero-media">
            <figure className="photo-frame">
              <img
                src={`${process.env.PUBLIC_URL}/visual-learning-hero.jpg`}
                alt="A smiling student studying visually at a sunlit library desk with Lucid"
                className="editorial-photo"
              />
            </figure>
          </div>
        </div>
      </section>

      {/* Quiet 3-phrase Value Strip */}
      <section className="value-strip" aria-label="Core benefits">
        <div className="container value-strip__grid">
          <div className="value-strip__item">
            <strong>See the whole map first.</strong>
            <span>Before touching a single formula.</span>
          </div>
          <div className="value-strip__item">
            <strong>Learn in your own words.</strong>
            <span>Swap analogies or ask out loud.</span>
          </div>
          <div className="value-strip__item">
            <strong>Keep it past exam day.</strong>
            <span>60-second recall that locks it in.</span>
          </div>
        </div>
      </section>

      {/* 2. LIVE PLAYGROUND — Experience the product alive right on the page */}
      <section className="section section-demo" id="demo">
        <div className="container">
          <div className="section-head centered compact">
            <h2 className="section-heading">Pick a topic. Move it around.</h2>
            <p className="section-lead">
              Drag the slider, switch subjects, tap <strong>Listen</strong>, or test yourself with{' '}
              <strong>Reverse Review</strong>.
            </p>
          </div>

          <VisualTutorShowcase />
        </div>
      </section>

      {/* 3. THE STAKES — Real human photo + plain-spoken frustration */}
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
              Textbooks, long lectures, and chatbots all throw walls of words at you. You spend
              hours highlighting notes and still blank out when the test lands on your desk.
            </p>

            <ul className="plain-list">
              <li>Dense slides hide how the pieces actually fit together.</li>
              <li>Asking AI chat just hands you five more paragraphs to read.</li>
              <li>Cramming gets you through tonight, then disappears by Monday.</li>
            </ul>
          </div>
        </div>
      </section>

      {/* 4. THE GUIDE — Warm empathy + 3 lightweight interactive moments */}
      <section className="section" id="guide">
        <div className="container">
          <div className="section-head centered compact">
            <h2 className="section-heading">Your brain remembers pictures, not paragraphs.</h2>
            <p className="section-lead">
              We built Lucid to feel like sitting beside a patient tutor who sketches things out
              until they click. Try all three below.
            </p>
          </div>

          <InteractiveMoments />
        </div>
      </section>

      {/* 5. THE 3-STEP PLAN — Simple, safe, human */}
      <section className="section section-tinted" id="how-it-works">
        <div className="container">
          <div className="section-head centered compact">
            <h2 className="section-heading">Start in under a minute.</h2>
          </div>

          <div className="plan-row">
            <div className="plan-item">
              <span className="plan-num">1</span>
              <h3>Ask or drop a PDF</h3>
              <p>Bring any tough topic, reading, or slide deck.</p>
            </div>

            <SketchArrow />

            <div className="plan-item">
              <span className="plan-num">2</span>
              <h3>See it &amp; talk it out</h3>
              <p>Explore the live visual or interrupt by voice.</p>
            </div>

            <SketchArrow />

            <div className="plan-item">
              <span className="plan-num">3</span>
              <h3>Lock it in</h3>
              <p>Finish with a 60-second Reverse Review.</p>
            </div>
          </div>

          <div className="plan-cta">
            <a href={APP_URL} className="btn-cta-primary" id="plan-start-learning-cta">
              <span>Start learning free</span>
              <ArrowRight size={17} />
            </a>
          </div>
        </div>
      </section>

      {/* 6. SUCCESS + EXPLANATORY PARAGRAPH — Closing image of calm readiness */}
      <section className="section" id="success">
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
              Studying doesn’t have to eat your whole week. Lucid turns hard subjects like calculus,
              biology, coding, economics, or your own class notes into narrated visual lessons you
              can play with and talk through out loud. Start free today, and if you want more
              monthly lessons later, try Lucid Pro for $1 for 7 days.
            </p>

            <div className="shift-rows">
              <div className="shift-row">
                <span className="shift-before">Rereading walls of text</span>
                <ArrowRight size={14} className="shift-arrow" />
                <strong className="shift-after">Seeing the whole system at once</strong>
              </div>
              <div className="shift-row">
                <span className="shift-before">Hoping cramming holds</span>
                <ArrowRight size={14} className="shift-arrow" />
                <strong className="shift-after">Recalling visual anchors weeks later</strong>
              </div>
              <div className="shift-row">
                <span className="shift-before">Getting stuck alone</span>
                <ArrowRight size={14} className="shift-arrow" />
                <strong className="shift-after">Talking it through live, anytime</strong>
              </div>
            </div>

            <div className="story-cta">
              <a href={APP_URL} className="btn-cta-primary" id="success-start-learning-cta">
                <span>Try your first lesson free</span>
                <ArrowRight size={17} />
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* 7. COMPACT FAQ */}
      <section className="section section-tinted" id="faq">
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
                    onClick={() => setOpenFaqIndex((prev) => (prev === index ? null : index))}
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

      {/* CLOSING INVITATION */}
      <section className="section-close">
        <div className="container">
          <div className="close-card">
            <h2>Bring your hardest topic. Watch it click.</h2>
            <p>Start your first visual lesson free in seconds.</p>
            <a href={APP_URL} className="btn-cta-primary on-dark" id="final-start-learning-cta">
              <span>Start learning free</span>
              <ArrowRight size={17} />
            </a>
          </div>
        </div>
      </section>
    </motion.div>
  );
};
