import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowDown, ArrowRight, ChevronDown } from 'lucide-react';
import { VisualTutorShowcase } from '../components/VisualTutorShowcase';
import { InteractiveMoments } from '../components/InteractiveMoments';
import { WaitlistInlineForm } from '../components/WaitlistInlineForm';
import { useWaitlist } from '../context/WaitlistContext';

interface FaqItem {
  question: string;
  answer: string;
}

const FAQS: FaqItem[] = [
  {
    question: 'When will I get access — and how much does it cost?',
    answer:
      'We’re inviting founding learners in small cohorts each week by subject. Founding cohort access is free while we refine Lucid directly with early students — and founding members lock in our lowest early-supporter rate when we launch publicly.',
  },
  {
    question: 'Why is there a waitlist right now?',
    answer:
      'Instead of guessing what features students need, we’re onboarding small groups closely each week so every diagram, voice walkthrough, and Reverse Review genuinely helps your toughest classes click.',
  },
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
      {/* 1. HERO — 5-Second Grunt Test, Human Photo of Success, Direct Inline Waitlist + Transitional Demo CTA */}
      <section className="hero-section" id="waitlist">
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
              Drop in your lecture slides or ask any question. Lucid draws it out, talks you
              through it, and helps you remember it for good.
            </p>

            <div className="hero-waitlist-wrap">
              <WaitlistInlineForm
                ctaSource="hero"
                variant="hero"
                inputId="hero-waitlist-email"
                buttonId="hero-early-access-cta"
                buttonLabel="Get early access"
              />
            </div>

            <div className="hero-secondary-row">
              <p className="hero-note">
                Free founding access · Opening small subject batches weekly.
              </p>
              <a href="#demo" className="hero-demo-link" id="hero-try-demo-cta">
                <span>Try a live lesson right now</span>
                <ArrowDown size={14} aria-hidden="true" />
              </a>
            </div>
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

      {/* 2. LIVE PLAYGROUND — Experience the real Lucid Spatial Study Desk right on the page */}
      <section className="section section-demo" id="demo">
        <div className="container">
          <div className="section-head centered compact">
            <h2 className="section-heading">Step inside a live Lucid lesson.</h2>
            <p className="section-lead">
              Walk through the whole map, drag the live visual, click any piece to ask Lucid, or
              test your memory with <strong>Reverse Review</strong>.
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

      {/* 5. THE 3-STEP PLAN — Honest, clear Early Access path */}
      <section className="section section-tinted" id="how-it-works">
        <div className="container">
          <div className="section-head centered compact">
            <h2 className="section-heading">How early access works.</h2>
          </div>

          <div className="plan-row">
            <div className="plan-item">
              <span className="plan-num">1</span>
              <h3>Join the founding list</h3>
              <p>Drop your email and tell us the toughest subject or exam on your plate.</p>
            </div>

            <SketchArrow />

            <div className="plan-item">
              <span className="plan-num">2</span>
              <h3>Get your cohort invite</h3>
              <p>We unlock small batches weekly by subject so every lesson fits your coursework.</p>
            </div>

            <SketchArrow />

            <div className="plan-item">
              <span className="plan-num">3</span>
              <h3>Drop your slides &amp; watch it click</h3>
              <p>Explore live visuals, talk it out loud, and lock it in with Reverse Review.</p>
            </div>
          </div>

          <div className="plan-cta">
            <button
              type="button"
              onClick={() => openWaitlistModal({ source: 'how_it_works' })}
              className="btn-cta-primary"
              id="plan-early-access-cta"
            >
              <span>Join early access</span>
              <ArrowRight size={17} aria-hidden="true" />
            </button>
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
              can play with and talk through out loud. Join the founding cohort for free early
              access and help shape how Lucid teaches your hardest classes.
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
              <button
                type="button"
                onClick={() => openWaitlistModal({ source: 'success_section' })}
                className="btn-cta-primary"
                id="success-early-access-cta"
              >
                <span>Join early access</span>
                <ArrowRight size={17} aria-hidden="true" />
              </button>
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

      {/* CLOSING INVITATION — Embedded Inline Waitlist inside Obsidian Card */}
      <section className="section-close">
        <div className="container">
          <div className="close-card">
            <h2>Bring your hardest topic. Watch it click.</h2>
            <p>
              Join the founding cohort for free early access — we invite new students weekly by
              subject.
            </p>
            <div className="close-waitlist-wrap">
              <WaitlistInlineForm
                ctaSource="closing_card"
                variant="dark"
                inputId="closing-waitlist-email"
                buttonId="final-early-access-cta"
                buttonLabel="Join early access"
              />
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
