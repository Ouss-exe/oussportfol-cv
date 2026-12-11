import { useEffect, useState } from 'react';
import type { PortfolioData } from '../types/portfolio';
import { Monogram } from './Monogram';

export interface FooterProps {
  data: PortfolioData;
  cvMode: boolean;
  onToggleCVMode: () => void;
  onToggleTheme: () => void;
  onOpenShortcuts: () => void;
}

function formatAlgiersTime(timezone: string): string {
  try {
    return new Intl.DateTimeFormat('en-GB', {
      timeZone: timezone,
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    }).format(new Date());
  } catch {
    return '--:--:--';
  }
}

export function Footer({
  data,
  cvMode,
  onToggleCVMode,
  onToggleTheme,
  onOpenShortcuts,
}: FooterProps) {
  const { identity, education } = data;
  const [algiersTime, setAlgiersTime] = useState<string>(() =>
    formatAlgiersTime(identity.location.timezone)
  );

  useEffect(() => {
    const timer = window.setInterval(() => {
      setAlgiersTime(formatAlgiersTime(identity.location.timezone));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [identity.location.timezone]);

  return (
    <footer className="site-footer no-print">
      <div className="container">
        <div className="site-footer__inner">
          <div className="site-footer__identity">
            <Monogram size={28} decorative />
            <div>
              <div className="site-footer__title">
                {identity.fullName} · <span>{identity.domain}</span>
              </div>
              <div className="site-footer__subtitle">
                {education.degree} ({education.currentYear}) · {education.institution}
              </div>
            </div>
          </div>

          <div className="site-footer__telemetry" aria-label="Location and availability status">
            <span className="site-footer__status-row">
              <span className="site-footer__status-dot" aria-hidden="true" />
              <span>Open to internships &amp; academic collaboration</span>
            </span>
            <span>
              {identity.location.country} · UTC+1 · {algiersTime}
            </span>
          </div>

          <div className="site-footer__actions">
            <button
              type="button"
              className="site-footer__btn"
              onClick={onToggleCVMode}
            >
              <kbd className="kbd-hint" aria-hidden="true">
                C
              </kbd>
              <span>{cvMode ? 'Exit CV Mode' : 'CV Mode'}</span>
            </button>
            <button
              type="button"
              className="site-footer__btn"
              onClick={onToggleTheme}
            >
              <kbd className="kbd-hint" aria-hidden="true">
                T
              </kbd>
              <span>Theme</span>
            </button>
            <button
              type="button"
              className="site-footer__btn"
              onClick={onOpenShortcuts}
              aria-label="Open keyboard shortcuts"
            >
              <kbd className="kbd-hint" aria-hidden="true">
                ?
              </kbd>
              <span>Keys</span>
            </button>
          </div>
        </div>

        <div className="site-footer__bottom">
          <span>{identity.domain} — Built with React, TypeScript &amp; authored CSS.</span>
          <span>
            Verified undergraduate record · Direct recruiter CV &amp; ATS PDF included.
          </span>
        </div>
      </div>
    </footer>
  );
}
