import React from 'react';
import { Link } from 'react-router-dom';
import { Home, ArrowRight, ArrowLeft } from 'lucide-react';

export const NotFound: React.FC = () => (
  <section className="not-found-page">
    <h1 className="not-found-code">404</h1>

    <h2 className="not-found-title">Page not found</h2>

    <p className="not-found-description">
      The page you’re looking for doesn’t exist or has moved.
    </p>

    <div className="not-found-actions">
      <Link to="/" className="not-found-btn primary">
        <Home size={17} />
        Back to Home
      </Link>
      <Link to="/#demo" className="not-found-btn secondary">
        <span>Try a live lesson</span>
        <ArrowRight size={17} />
      </Link>
    </div>

    <button
      type="button"
      className="not-found-back"
      onClick={() => window.history.back()}
    >
      <ArrowLeft size={16} />
      Go back
    </button>
  </section>
);
