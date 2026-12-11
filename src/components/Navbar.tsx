import { useEffect, useState } from 'react';
import type { ThemeMode } from '../types/portfolio';
import { Monogram } from './Monogram';

export interface NavbarProps {
  fullName: string;
  domain: string;
  theme: ThemeMode;
  cvMode: boolean;
  onToggleTheme: () => void;
  onToggleCVMode: () => void;
  onExitCVMode: () => void;
}

const NAV_ITEMS = [
  { href: '#overview', label: 'Overview', index: '01' },
  { href: '#workbench', label: 'Workbench', index: '02' },
  { href: '#projects', label: 'Projects', index: '03' },
  { href: '#background', label: 'Background', index: '04' },
  { href: '#contact', label: 'Contact', index: '05' },
] as const;

export function Navbar({
  fullName,
  domain,
  theme,
  cvMode,
  onToggleTheme,
  onToggleCVMode,
  onExitCVMode,
}: NavbarProps) {
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    if (cvMode) {
      setMenuOpen(false);
    }
  }, [cvMode]);

  useEffect(() => {
    if (!menuOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMenuOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [menuOpen]);

  const handleBrandClick = (event: React.MouseEvent<HTMLAnchorElement>) => {
    if (cvMode) {
      event.preventDefault();
      onExitCVMode();
    }
    setMenuOpen(false);
  };

  return (
    <header className="site-navbar no-print">
      <div className="container site-navbar__inner">
        <a
          href="#overview"
          className="site-navbar__brand"
          onClick={handleBrandClick}
          aria-label={`${fullName} — return to top`}
        >
          <Monogram size={34} decorative />
          <span className="site-navbar__brand-meta">
            <span className="site-navbar__name">{fullName}</span>
            <span className="site-navbar__domain">{domain}</span>
          </span>
        </a>

        {cvMode ? (
          <div className="site-navbar__cv-indicator" role="status">
            <span className="site-navbar__cv-indicator-dot" aria-hidden="true" />
            <span>RECRUITER CV MODE · PRINT-READY</span>
          </div>
        ) : (
          <nav className="site-navbar__nav" aria-label="Primary navigation">
            {NAV_ITEMS.map((item) => (
              <a key={item.href} href={item.href} className="site-navbar__link">
                {item.label}
              </a>
            ))}
          </nav>
        )}

        <div className="site-navbar__controls">
          <button
            type="button"
            className="cv-mode-switch"
            aria-pressed={cvMode}
            onClick={onToggleCVMode}
            title="Toggle Recruiter / Clean CV Mode (Shortcut: C)"
          >
            <span className="cv-mode-switch__led" aria-hidden="true" />
            <span className="cv-mode-switch__label-full">
              {cvMode ? 'Portfolio Mode' : 'Recruiter CV'}
            </span>
            <span className="cv-mode-switch__label-short">
              {cvMode ? 'Portfolio' : 'CV Mode'}
            </span>
            <kbd className="kbd-hint" aria-hidden="true">
              C
            </kbd>
          </button>

          <button
            type="button"
            className="theme-toggle"
            onClick={onToggleTheme}
            aria-label={
              theme === 'light'
                ? 'Switch to Graphite Workbench dark theme'
                : 'Switch to Drafting Paper light theme'
            }
            title="Toggle Light / Dark theme (Shortcut: T)"
          >
            {theme === 'light' ? (
              <svg
                width="15"
                height="15"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
              </svg>
            ) : (
              <svg
                width="15"
                height="15"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <circle cx="12" cy="12" r="4" />
                <line x1="12" y1="2" x2="12" y2="5" />
                <line x1="12" y1="19" x2="12" y2="22" />
                <line x1="4.93" y1="4.93" x2="7.05" y2="7.05" />
                <line x1="16.95" y1="16.95" x2="19.07" y2="19.07" />
                <line x1="2" y1="12" x2="5" y2="12" />
                <line x1="19" y1="12" x2="22" y2="12" />
                <line x1="4.93" y1="19.07" x2="7.05" y2="16.95" />
                <line x1="16.95" y1="7.05" x2="19.07" y2="4.93" />
              </svg>
            )}
            <span className="theme-toggle__label">
              {theme === 'light' ? 'Dark' : 'Light'}
            </span>
          </button>

          {!cvMode && (
            <button
              type="button"
              className="site-navbar__menu-btn"
              aria-expanded={menuOpen}
              aria-controls="mobile-nav-drawer"
              aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              onClick={() => setMenuOpen((prev) => !prev)}
            >
              {menuOpen ? (
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  aria-hidden="true"
                >
                  <line x1="6" y1="6" x2="18" y2="18" />
                  <line x1="18" y1="6" x2="6" y2="18" />
                </svg>
              ) : (
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  aria-hidden="true"
                >
                  <line x1="4" y1="7" x2="20" y2="7" />
                  <line x1="4" y1="12" x2="20" y2="12" />
                  <line x1="4" y1="17" x2="20" y2="17" />
                </svg>
              )}
            </button>
          )}
        </div>
      </div>

      {!cvMode && menuOpen && (
        <div id="mobile-nav-drawer" className="site-navbar__drawer">
          <nav className="container site-navbar__drawer-links" aria-label="Mobile navigation">
            {NAV_ITEMS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="site-navbar__drawer-link"
                onClick={() => setMenuOpen(false)}
              >
                <span>{item.label}</span>
                <span className="site-navbar__drawer-index">{item.index}</span>
              </a>
            ))}
          </nav>
        </div>
      )}
    </header>
  );
}
