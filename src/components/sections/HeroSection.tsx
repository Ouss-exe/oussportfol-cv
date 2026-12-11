import { useEffect, useState } from 'react';
import type { JSX, ReactNode } from 'react';
import type { FocusAreaId, LabTab, PortfolioData } from '../../types/portfolio';
import './sections.css';

interface HeroSectionProps {
  data: PortfolioData;
  onSwitchToCV: () => void;
  onJumpToLab: (tab: LabTab) => void;
  canvasSlot: ReactNode;
}

const FOCUS_LAB_MAP: Record<FocusAreaId, { tab: LabTab; label: string }> = {
  ai: {
    tab: 'lexer',
    label: 'Open Mini Lexer Lab →',
  },
  cybersecurity: {
    tab: 'security',
    label: 'Open Entropy & Cipher Lab →',
  },
  autonomous: {
    tab: 'concurrency',
    label: 'Open Concurrency Sandbox →',
  },
};

function formatAlgiersTime(timeZone: string): string {
  try {
    return new Intl.DateTimeFormat('en-GB', {
      timeZone,
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    }).format(new Date());
  } catch {
    return new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Africa/Algiers',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    }).format(new Date());
  }
}

export function HeroSection({
  data,
  onSwitchToCV,
  onJumpToLab,
  canvasSlot,
}: HeroSectionProps): JSX.Element {
  const { identity, education } = data;
  const timeZone = identity.location.timezone || 'Africa/Algiers';

  const [algiersTime, setAlgiersTime] = useState<string>(() =>
    formatAlgiersTime(timeZone)
  );
  const [bioMode, setBioMode] = useState<'direct' | 'formal'>('direct');
  const [selectedFocusId, setSelectedFocusId] = useState<FocusAreaId>(
    identity.focusAreas[0]?.id ?? 'ai'
  );

  useEffect(() => {
    const updateClock = () => setAlgiersTime(formatAlgiersTime(timeZone));
    updateClock();
    const timer = window.setInterval(updateClock, 1000);
    return () => window.clearInterval(timer);
  }, [timeZone]);

  const activeFocus =
    identity.focusAreas.find((area) => area.id === selectedFocusId) ??
    identity.focusAreas[0];

  const labMapping = activeFocus ? FOCUS_LAB_MAP[activeFocus.id] : null;
  const activeBio = bioMode === 'direct' ? identity.bioCasual : identity.bioFormal;
  const yearLabel = education.currentYear.toUpperCase();
  const institutionLabel = education.institution.toUpperCase();

  return (
    <section
      id="overview"
      className="ed-section ed-section--hero"
      aria-labelledby="hero-heading"
    >
      <div className="ed-container ed-hero-container">
        <div className="ed-hero-grid">
          <div className="ed-hero-left">
            <div className="ed-hero-status">
              <span className="ed-status-label">
                <span className="ed-status-dot" aria-hidden="true" />
                <span>
                  LICENCE CS · {yearLabel} · {institutionLabel}
                </span>
              </span>
              <span
                className="ed-clock"
                aria-label={`Current local time in ${identity.location.city}, ${identity.location.country}: ${algiersTime} UTC+1`}
              >
                <span>{algiersTime}</span>
                <span className="ed-clock-tz">ALG · UTC+1</span>
              </span>
            </div>

            <div className="ed-hero-heading-group">
              <div className="ed-hero-title-row">
                <h1 id="hero-heading" className="ed-hero-title">
                  {identity.fullName}
                </h1>
                <span className="ed-domain-pill">{identity.domain}</span>
              </div>
              <p className="ed-hero-lead">{identity.positioningLine}</p>
            </div>

            <div className="ed-hero-bio-box">
              <div className="ed-bio-controls">
                <span className="ed-bio-label">Profile Summary</span>
                <div
                  className="ed-segmented"
                  role="group"
                  aria-label="Bio phrasing style"
                >
                  <button
                    type="button"
                    className="ed-segmented-btn"
                    aria-pressed={bioMode === 'direct'}
                    onClick={() => setBioMode('direct')}
                  >
                    Direct
                  </button>
                  <button
                    type="button"
                    className="ed-segmented-btn"
                    aria-pressed={bioMode === 'formal'}
                    onClick={() => setBioMode('formal')}
                  >
                    Formal
                  </button>
                </div>
              </div>
              <p className="ed-hero-bio">{activeBio}</p>
            </div>

            {identity.focusAreas.length > 0 && activeFocus && (
              <div className="ed-focus-deck">
                <div
                  className="ed-focus-tabs"
                  role="tablist"
                  aria-label="Primary technical focus areas"
                >
                  {identity.focusAreas.map((area) => {
                    const isSelected = area.id === activeFocus.id;
                    return (
                      <button
                        key={area.id}
                        type="button"
                        role="tab"
                        id={`focus-tab-${area.id}`}
                        aria-selected={isSelected}
                        aria-controls={`focus-panel-${area.id}`}
                        data-pillar={area.id}
                        className="ed-focus-tab"
                        onClick={() => setSelectedFocusId(area.id)}
                      >
                        <span className="ed-focus-code">{area.code}</span>
                        <span className="ed-focus-name">{area.title}</span>
                      </button>
                    );
                  })}
                </div>

                <div
                  role="tabpanel"
                  id={`focus-panel-${activeFocus.id}`}
                  aria-labelledby={`focus-tab-${activeFocus.id}`}
                  className="ed-focus-panel"
                >
                  <p className="ed-focus-summary">{activeFocus.summary}</p>
                  <div className="ed-focus-footer">
                    <ul className="ed-chip-list" aria-label="Related foundations">
                      {activeFocus.connections.map((item) => (
                        <li key={item} className="ed-chip">
                          {item}
                        </li>
                      ))}
                    </ul>
                    {labMapping && (
                      <button
                        type="button"
                        className="ed-inline-jump"
                        onClick={() => onJumpToLab(labMapping.tab)}
                      >
                        {labMapping.label}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )}

            <div className="ed-hero-actions">
              <a href="#workbench" className="ed-btn ed-btn-primary">
                <span>Explore Workbench</span>
                <span aria-hidden="true">↓</span>
              </a>
              <button
                type="button"
                className="ed-btn ed-btn-secondary"
                onClick={onSwitchToCV}
              >
                <span>Recruiter CV Mode</span>
                <kbd className="ed-kbd" aria-hidden="true">
                  C
                </kbd>
              </button>
            </div>
          </div>

          <div className="ed-hero-right">
            <div className="ed-canvas-card">
              <div className="ed-canvas-card-meta">
                <span>FIG. 01 · WORKBENCH INSTRUMENT</span>
                <span>2D VECTOR KINEMATICS</span>
              </div>
              <div className="ed-canvas-card-slot">{canvasSlot}</div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
