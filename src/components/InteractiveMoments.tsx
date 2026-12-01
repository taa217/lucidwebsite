import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Check, Eye, FileText, RotateCcw, Sparkles } from 'lucide-react';

type MiniAnalogy = 'cooking' | 'sports' | 'music';

const ATP_ANALOGIES: Record<MiniAnalogy, { label: string; line: string }> = {
  cooking: {
    label: 'Cooking',
    line: 'Like snapping a fresh gas canister onto a stove right when you need heat.',
  },
  sports: {
    label: 'Sports',
    line: 'Like a coiled starting block releasing quick burst power on the whistle.',
  },
  music: {
    label: 'Music',
    line: 'Like a charged amp delivering instant juice the moment you strike a chord.',
  },
};

export const InteractiveMoments: React.FC = () => {
  const [pdfMapped, setPdfMapped] = useState<boolean>(true);
  const [miniAnalogy, setMiniAnalogy] = useState<MiniAnalogy>('cooking');
  const [recalled, setRecalled] = useState<boolean>(false);

  return (
    <div className="moments-grid">
      {/* Moment 1: Drop PDF -> Visual Map */}
      <article className="moment-card">
        <div className="moment-toy">
          <div className="toy-top-row">
            <span className="toy-file">
              <FileText size={13} />
              <span>Neuro_Ch4.pdf · 42 pages</span>
            </span>
            <button
              type="button"
              className="toy-action-btn"
              onClick={() => setPdfMapped((v) => !v)}
            >
              <Sparkles size={12} />
              <span>{pdfMapped ? 'View raw text' : 'Turn visual'}</span>
            </button>
          </div>

          <AnimatePresence mode="wait">
            {pdfMapped ? (
              <motion.div
                key="mapped"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.18 }}
                className="toy-nodes"
              >
                <div className="toy-node">
                  <span className="toy-dot teal" />
                  <span>1. Resting −70 mV</span>
                </div>
                <div className="toy-node">
                  <span className="toy-dot amber" />
                  <span>2. Threshold −55 mV</span>
                </div>
                <div className="toy-node">
                  <span className="toy-dot sky" />
                  <span>3. Spike +30 mV</span>
                </div>
              </motion.div>
            ) : (
              <motion.div
                key="raw"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.18 }}
                className="toy-raw-text"
              >
                “Depolarization occurs when voltage-gated sodium channels respond to membrane
                potential shifts exceeding depolarization threshold parameters…”
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <div className="moment-copy">
          <h3>Drop in your own slides</h3>
          <p>Turn a 40-page lecture PDF into a clear visual flow you can follow in minutes.</p>
        </div>
      </article>

      {/* Moment 2: Own Link Analogy Swap */}
      <article className="moment-card">
        <div className="moment-toy">
          <div className="toy-top-row">
            <span className="toy-label">Explain ATP through:</span>
            <div className="toy-pills">
              {(['cooking', 'sports', 'music'] as MiniAnalogy[]).map((key) => (
                <button
                  key={key}
                  type="button"
                  className={`toy-pill ${miniAnalogy === key ? 'active' : ''}`}
                  onClick={() => setMiniAnalogy(key)}
                >
                  {ATP_ANALOGIES[key].label}
                </button>
              ))}
            </div>
          </div>

          <AnimatePresence mode="wait">
            <motion.p
              key={miniAnalogy}
              initial={{ opacity: 0, y: 5 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -5 }}
              transition={{ duration: 0.16 }}
              className="toy-analogy-quote"
            >
              “{ATP_ANALOGIES[miniAnalogy].line}”
            </motion.p>
          </AnimatePresence>
        </div>

        <div className="moment-copy">
          <h3>Hear it in your own world</h3>
          <p>Tap once to reframe any confusing step using something you already know by heart.</p>
        </div>
      </article>

      {/* Moment 3: Reverse Review Tap-to-Recall */}
      <article className="moment-card">
        <div className="moment-toy">
          <div className="toy-top-row">
            <span className="toy-label">60-second Reverse Review</span>
            {recalled && (
              <button
                type="button"
                className="toy-reset-btn"
                onClick={() => setRecalled(false)}
              >
                <RotateCcw size={11} />
                <span>Hide</span>
              </button>
            )}
          </div>

          <div className="toy-recall-box">
            <span className="toy-recall-q">What voltage triggers a neuron to fire?</span>
            <button
              type="button"
              className={`toy-recall-chip ${recalled ? 'revealed' : ''}`}
              onClick={() => setRecalled((v) => !v)}
            >
              {recalled ? (
                <>
                  <Check size={13} />
                  <span>−55 mV threshold</span>
                </>
              ) : (
                <>
                  <Eye size={13} />
                  <span>Tap to test your memory</span>
                </>
              )}
            </button>
          </div>
        </div>

        <div className="moment-copy">
          <h3>Remember it next week</h3>
          <p>Walk backwards through blurred labels so ideas stick long after you close the tab.</p>
        </div>
      </article>
    </div>
  );
};
