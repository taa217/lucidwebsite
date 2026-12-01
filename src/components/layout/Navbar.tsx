import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Sun, Moon, ArrowRight } from 'lucide-react';
import logo from '../../logo.svg';

type NavbarProps = {
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
};

const APP_URL = 'https://app.lucid-ai.co/learn';

export const Navbar: React.FC<NavbarProps> = ({ theme, onToggleTheme }) => {
  const [scrolled, setScrolled] = useState(false);
  const location = useLocation();
  const isHome = location.pathname === '/';

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 18);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const sectionHref = (hash: string) => (isHome ? hash : `/${hash}`);

  return (
    <header className={`site-header ${scrolled ? 'site-header--scrolled' : ''}`}>
      <div className="site-header__inner">
        <Link to="/" className="logo-container" aria-label="Lucid Home">
          <img src={logo} alt="Lucid logo" />
          <span className="logo-text">Lucid</span>
        </Link>

        <nav className="header-nav desktop-nav" aria-label="Primary navigation">
          <a href={sectionHref('#studio-demo')} className="nav-link">
            Live Demo
          </a>
          <a href={sectionHref('#guide')} className="nav-link">
            Learning Science
          </a>
          <a href={sectionHref('#plan')} className="nav-link">
            How It Works
          </a>
          <a href={sectionHref('#faq')} className="nav-link">
            FAQ
          </a>
        </nav>

        <div className="header-actions desktop-actions">
          <a href={APP_URL} className="nav-link external">
            Log in
          </a>
          <a href={APP_URL} className="btn-primary-nav" id="nav-start-learning-cta">
            <span>Start Learning Free</span>
            <ArrowRight size={15} />
          </a>
          <button
            type="button"
            className="theme-toggle"
            onClick={onToggleTheme}
            aria-label={theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
            title={theme === 'light' ? 'Dark mode' : 'Light mode'}
          >
            {theme === 'light' ? <Moon size={16} /> : <Sun size={16} />}
          </button>
        </div>

        <div className="mobile-actions">
          <a href={APP_URL} className="nav-link external">
            Log in
          </a>
          <a href={APP_URL} className="btn-primary-nav compact">
            <span>Start Free</span>
          </a>
          <button
            type="button"
            className="theme-toggle"
            onClick={onToggleTheme}
            aria-label={theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
          >
            {theme === 'light' ? <Moon size={16} /> : <Sun size={16} />}
          </button>
        </div>
      </div>
    </header>
  );
};
