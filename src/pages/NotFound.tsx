import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Home, ArrowRight, ArrowLeft } from 'lucide-react';

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.1, delayChildren: 0.08 },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 18 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.4, ease: 'easeOut' as const } },
};

export const NotFound: React.FC = () => (
  <motion.section
    className="not-found-page"
    variants={containerVariants}
    initial="hidden"
    animate="visible"
  >
    <motion.h1 className="not-found-code" variants={itemVariants}>
      404
    </motion.h1>

    <motion.h2 className="not-found-title" variants={itemVariants}>
      Page not found
    </motion.h2>

    <motion.p className="not-found-description" variants={itemVariants}>
      The page you’re looking for doesn’t exist or has moved.
    </motion.p>

    <motion.div className="not-found-actions" variants={itemVariants}>
      <Link to="/" className="not-found-btn primary">
        <Home size={17} />
        Back to Home
      </Link>
      <a href="https://app.mylucid.space/learn" className="not-found-btn secondary">
        <span>Start Learning</span>
        <ArrowRight size={17} />
      </a>
    </motion.div>

    <motion.button
      type="button"
      className="not-found-back"
      variants={itemVariants}
      onClick={() => window.history.back()}
    >
      <ArrowLeft size={16} />
      Go back
    </motion.button>
  </motion.section>
);
