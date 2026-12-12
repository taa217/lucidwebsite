import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Sun, Moon, ArrowRight, Check } from 'lucide-react';
import logo from '../../logo.svg';
import { useWaitlist } from '../../context/WaitlistContext';

type NavbarProps = {
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
};

export const Navbar: React.FC<NavbarProps> = ({ theme, onToggleTheme }) => {
  const [scrolled, setScrolled] = useState(false);
  const location = useLocation();
  const isHome = location.pathname === '/';
  const { openWaitlistModal, record } = useWaitlist();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 18);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const sectionHref = (hash: string) => (isHome ? hash : `/${hash}`);

  const handleOpenEarlyAccess = () => {
    openWaitlistModal({ source: 'navbar' });
  };

  return (
    <header className={`site-header ${scrolled ? 'site-header--scrolled' : ''}`}>
      <div className="site-header__inner">
        <Link to="/" className="logo-container" aria-label="Lucid Home">
          <img src={logo} alt="Lucid logo" />
          <span className="logo-text">Lucid</span>
        </Link>

        <nav className="header-nav desktop-nav" aria-label="Primary navigation">
          <a href={sectionHref('#demo')} className="nav-link">
            60s Lesson
          </a>
          <a href={sectionHref('#how-it-works')} className="nav-link">
            How it works
          </a>
          <a href={sectionHref('#faq')} className="nav-link">
            FAQ
          </a>
        </nav>

        <div className="header-actions desktop-actions">
          <button
            type="button"
            onClick={handleOpenEarlyAccess}
            className="btn-primary-nav"
            id="nav-early-access-cta"
          >
            {record?.email ? (
              <>
                <Check size={14} aria-hidden="true" />
                <span>On the list</span>
              </>
            ) : (
              <>
                <span>Get Free Early Access</span>
                <ArrowRight size={15} aria-hidden="true" />
              </>
            )}
          </button>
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
          <button
            type="button"
            onClick={handleOpenEarlyAccess}
            className="btn-primary-nav compact"
            id="mobile-nav-early-access-cta"
          >
            <span>{record?.email ? 'On the list' : 'Early Access'}</span>
          </button>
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
