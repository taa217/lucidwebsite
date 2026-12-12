import React, { useEffect, useState } from 'react';
import { BrowserRouter as Router, Routes, Route, useLocation, Link } from 'react-router-dom';
import { Instagram, Twitter, Facebook, Linkedin } from 'lucide-react';
import './App.css';
import { Navbar } from './components/layout/Navbar';
import { WaitlistModal } from './components/WaitlistModal';
import { WaitlistProvider, useWaitlist } from './context/WaitlistContext';
import { Home } from './pages/Home';
import { NotFound } from './pages/NotFound';
import { PrivacyPolicy } from './pages/PrivacyPolicy';
import { TermsOfService } from './pages/TermsOfService';
import logo from './logo.svg';

function detectRouterBasename(): string {
  if (typeof document === 'undefined' || typeof window === 'undefined') {
    return '';
  }
  const scripts = Array.from(document.querySelectorAll('script[src]'));
  for (const script of scripts) {
    const src = script.getAttribute('src') || '';
    const idx = src.indexOf('/static/js/');
    if (idx > 0) {
      try {
        const parsed = new URL(src, window.location.origin);
        const prefix = parsed.pathname.slice(0, parsed.pathname.indexOf('/static/js/'));
        if (prefix && prefix !== '/' && window.location.pathname.startsWith(prefix)) {
          return prefix;
        }
      } catch {
        // ignore malformed script src
      }
    }
  }
  return '';
}

const ScrollToHash: React.FC = () => {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    if (!hash) return;
    const id = hash.replace(/^#/, '');
    if (!id) return;
    const timer = window.setTimeout(() => {
      const target = document.getElementById(id);
      if (target) {
        target.scrollIntoView({ behavior: 'smooth' });
      }
    }, 60);
    return () => window.clearTimeout(timer);
  }, [pathname, hash]);

  return null;
};

const AppRoutes = () => (
  <Routes>
    <Route path="/" element={<Home />} />
    <Route path="/index.html" element={<Home />} />
    <Route path="/privacy" element={<PrivacyPolicy />} />
    <Route path="/privacy-policy" element={<PrivacyPolicy />} />
    <Route path="/terms" element={<TermsOfService />} />
    <Route path="/terms-of-service" element={<TermsOfService />} />
    <Route path="/terms-and-conditions" element={<TermsOfService />} />
    <Route path="*" element={<NotFound />} />
  </Routes>
);

const FooterWaitlistTrigger: React.FC = () => {
  const { openWaitlistModal } = useWaitlist();
  return (
    <button
      type="button"
      className="footer-link-btn"
      onClick={() => openWaitlistModal({ source: 'footer' })}
    >
      Get Free Early Access
    </button>
  );
};

function App() {
  const basename = detectRouterBasename();
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    try {
      const saved = window.localStorage.getItem('lucid-site-theme');
      if (saved === 'dark' || saved === 'light') return saved;
    } catch {
      // ignore storage errors
    }
    return 'light';
  });

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try {
      window.localStorage.setItem('lucid-site-theme', theme);
    } catch {
      // ignore storage errors
    }
  }, [theme]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  };

  return (
    <Router basename={basename}>
      <ScrollToHash />
      <WaitlistProvider>
        <div className="lucid-site">
          <Navbar theme={theme} onToggleTheme={toggleTheme} />

          <main className="main-content">
            <AppRoutes />
          </main>

          <footer className="site-footer">
            <div className="container">
              <div className="footer-grid">
                <div className="footer-brand-col">
                  <Link to="/" className="logo-container small">
                    <img src={logo} alt="Lucid logo" />
                    <span className="logo-text">Lucid</span>
                  </Link>
                  <p className="footer-tagline">
                    Interactive visual lessons that turn dense slides into lasting memory.
                  </p>
                  <div className="footer-socials">
                    <a
                      href="https://instagram.com/lucidai_company"
                      aria-label="Instagram"
                      rel="noopener noreferrer"
                      target="_blank"
                    >
                      <Instagram size={17} />
                    </a>
                    <a
                      href="https://x.com/lucid_startup"
                      aria-label="Twitter"
                      rel="noopener noreferrer"
                      target="_blank"
                    >
                      <Twitter size={17} />
                    </a>
                    <a
                      href="https://facebook.com/lucidai.company"
                      aria-label="Facebook"
                      rel="noopener noreferrer"
                      target="_blank"
                    >
                      <Facebook size={17} />
                    </a>
                    <a
                      href="https://linkedin.com/company/lucidcompany"
                      aria-label="LinkedIn"
                      rel="noopener noreferrer"
                      target="_blank"
                    >
                      <Linkedin size={17} />
                    </a>
                  </div>
                </div>

                <div>
                  <h4>Explore</h4>
                  <a href="/#demo">60s Lesson</a>
                  <a href="/#how-it-works">How it works</a>
                  <a href="/#faq">FAQ</a>
                  <FooterWaitlistTrigger />
                </div>

                <div>
                  <h4>Legal</h4>
                  <Link to="/privacy">Privacy Policy</Link>
                  <Link to="/terms">Terms &amp; Conditions</Link>
                </div>
              </div>

              <div className="footer-bottom">
                <p>© {new Date().getFullYear()} Lucid AI.</p>
              </div>
            </div>
          </footer>

          <WaitlistModal />
        </div>
      </WaitlistProvider>
    </Router>
  );
}

export default App;
