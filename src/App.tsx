import React, { useEffect, useState } from 'react';
import { BrowserRouter as Router, Routes, Route, useLocation, Link } from 'react-router-dom';
import { AnimatePresence } from 'framer-motion';
import { Instagram, Twitter, Facebook, Linkedin } from 'lucide-react';
import './App.css';
import { Navbar } from './components/layout/Navbar';
import { Home } from './pages/Home';
import { NotFound } from './pages/NotFound';
import { PrivacyPolicy } from './pages/PrivacyPolicy';
import { TermsOfService } from './pages/TermsOfService';
import logo from './logo.svg';

const APP_URL = 'https://app.lucid-ai.co/learn';

const AnimatedRoutes = () => {
  const location = useLocation();
  return (
    <AnimatePresence mode="wait">
      <Routes location={location} key={location.pathname}>
        <Route path="/" element={<Home />} />
        <Route path="/privacy" element={<PrivacyPolicy />} />
        <Route path="/privacy-policy" element={<PrivacyPolicy />} />
        <Route path="/terms" element={<TermsOfService />} />
        <Route path="/terms-of-service" element={<TermsOfService />} />
        <Route path="/terms-and-conditions" element={<TermsOfService />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </AnimatePresence>
  );
};

function App() {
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
    <Router>
      <div className="lucid-site">
        <Navbar theme={theme} onToggleTheme={toggleTheme} />

        <main className="main-content">
          <AnimatedRoutes />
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
                  The AI visual tutor that helps you see, understand, and remember complex ideas.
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
                <h4>Product</h4>
                <a href="/#studio-demo">Interactive Demo</a>
                <a href="/#guide">Learning Science</a>
                <a href="/#plan">How It Works</a>
                <a href={APP_URL}>Start Learning Free</a>
              </div>

              <div>
                <h4>Legal</h4>
                <Link to="/privacy">Privacy Policy</Link>
                <Link to="/terms">Terms &amp; Conditions</Link>
              </div>
            </div>

            <div className="footer-bottom">
              <p>© {new Date().getFullYear()} Lucid AI. Built for visual learners everywhere.</p>
            </div>
          </div>
        </footer>
      </div>
    </Router>
  );
}

export default App;
