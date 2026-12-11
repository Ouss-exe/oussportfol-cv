import { useState } from 'react';
import type { JSX } from 'react';
import type { LabTab, PortfolioData } from '../../types/portfolio';
import './sections.css';

interface ProjectsSectionProps {
  data: PortfolioData;
  onJumpToLab: (tab: LabTab) => void;
}

const LAB_CTA_LABELS: Record<LabTab, string> = {
  lexer: 'Try Live Lexer →',
  concurrency: 'Open Concurrency Sandbox →',
  security: 'Open Security Lab →',
};

export function ProjectsSection({
  data,
  onJumpToLab,
}: ProjectsSectionProps): JSX.Element {
  const { flagship, labs, futureConcepts } = data.projects;
  const [selectedSectionKey, setSelectedSectionKey] = useState<string>(
    flagship.sections[0]?.key ?? ''
  );
  const [showAllSections, setShowAllSections] = useState<boolean>(false);

  const selectedIndex = Math.max(
    0,
    flagship.sections.findIndex((sec) => sec.key === selectedSectionKey)
  );
  const activeSection = flagship.sections[selectedIndex] ?? flagship.sections[0];
  const pendingCount = flagship.sections.filter(
    (sec) => sec.pendingVerification
  ).length;
  const isAllVerified = flagship.sections.length > 0 && pendingCount === 0;
  const repoDisplayLabel = flagship.repoUrl
    ? flagship.repoUrl.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '')
    : null;

  const handleStep = (delta: number) => {
    if (flagship.sections.length === 0) return;
    const nextIndex =
      (selectedIndex + delta + flagship.sections.length) %
      flagship.sections.length;
    const nextSection = flagship.sections[nextIndex];
    if (nextSection) {
      setSelectedSectionKey(nextSection.key);
    }
  };

  return (
    <section
      id="projects"
      className="ed-section"
      aria-labelledby="projects-heading"
    >
      <div className="ed-container">
        <header className="ed-section-header">
          <span className="ed-eyebrow">
            <span className="ed-eyebrow-rule" aria-hidden="true" />
            <span>03 / PROJECTS &amp; TECHNICAL WORK</span>
          </span>
          <h2 id="projects-heading" className="ed-section-title">
            Systems, Coursework &amp; Technical Direction
          </h2>
          <p className="ed-section-subtitle">
            Structured separation between flagship systems work, verified
            university coursework, and unbuilt future concepts—documenting only
            what can be inspected directly.
          </p>
        </header>

        {/* Flagship Centerpiece: osconcurrency */}
        <article
          className="ed-flagship-card"
          aria-labelledby="flagship-project-title"
        >
          <div className="ed-flagship-top">
            <span className="ed-flagship-class">
              <span className="ed-dot" aria-hidden="true" />
              <span>FLAGSHIP PROJECT · OPERATING SYSTEMS &amp; CONCURRENCY</span>
            </span>
            <span
              className={`ed-pill ${
                isAllVerified ? 'ed-pill-teal' : 'ed-pill-orange'
              }`}
            >
              <span className="ed-dot" aria-hidden="true" />
              <span>{flagship.status}</span>
            </span>
          </div>

          <div className="ed-flagship-overview">
            <div className="ed-flagship-head">
              <div className="ed-flagship-title-wrap">
                <h3 id="flagship-project-title" className="ed-flagship-name">
                  {flagship.name}
                </h3>
                <p className="ed-flagship-tagline">{flagship.tagline}</p>
              </div>

              <div className="ed-flagship-actions">
                {flagship.repoUrl ? (
                  <a
                    href={flagship.repoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="ed-btn ed-btn-secondary ed-btn-sm"
                  >
                    <span>{repoDisplayLabel ?? 'GitHub Repository'}</span>
                    <span aria-hidden="true">↗</span>
                  </a>
                ) : (
                  <span
                    className="ed-disabled-repo"
                    aria-disabled="true"
                    title="Repository link will be published once source inspection is complete"
                  >
                    <span>GitHub repo — linking soon</span>
                  </span>
                )}

                <button
                  type="button"
                  className="ed-btn ed-btn-accent"
                  onClick={() => onJumpToLab('concurrency')}
                >
                  Open Concurrency Sandbox →
                </button>
              </div>
            </div>

            <div
              className={`ed-verification-banner ${
                isAllVerified ? 'ed-verification-banner--verified' : ''
              }`}
              role="note"
            >
              <span className="ed-verification-tag">
                {isAllVerified ? 'SOURCE VERIFIED' : 'TRANSPARENCY'}
              </span>
              <span>{flagship.verificationNote}</span>
            </div>
          </div>

          {/* Interactive 9-Section Engineering Documentation Inspector */}
          {flagship.sections.length > 0 && (
            <div className="ed-inspector">
              <div className="ed-inspector-bar">
                <span className="ed-inspector-title">
                  <span>Engineering Documentation Inspector</span>
                  <span className="ed-inspector-count">
                    {isAllVerified
                      ? `${flagship.sections.length} SLOTS · ALL VERIFIED FROM SOURCE`
                      : `${flagship.sections.length} SLOTS · ${pendingCount} AWAITING CODE INSPECTION`}
                  </span>
                </span>

                <button
                  type="button"
                  className="ed-filter-btn"
                  aria-pressed={showAllSections}
                  onClick={() => setShowAllSections((prev) => !prev)}
                >
                  {showAllSections ? 'Inspector View' : 'Show All 9 Slots'}
                </button>
              </div>

              {showAllSections ? (
                <div className="ed-inspector-all">
                  {flagship.sections.map((section, idx) => {
                    const num = String(idx + 1).padStart(2, '0');
                    return (
                      <div key={section.key} className="ed-inspector-all-item">
                        <div className="ed-inspector-all-head">
                          <h4 className="ed-inspector-all-title">
                            <span className="ed-inspector-idx">{num}</span>{' '}
                            {section.title}
                          </h4>
                          {section.pendingVerification ? (
                            <span className="ed-pill ed-pill-orange">
                              AWAITING CODE INSPECTION
                            </span>
                          ) : (
                            <span
                              className="ed-inspector-status-dot is-verified"
                              title="Verified from source"
                              aria-label="Verified from source"
                            />
                          )}
                        </div>
                        <p className="ed-inspector-all-content">
                          {section.content}
                        </p>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="ed-inspector-grid">
                  <div
                    className="ed-inspector-nav"
                    role="tablist"
                    aria-label="osconcurrency documentation sections"
                  >
                    {flagship.sections.map((section, idx) => {
                      const num = String(idx + 1).padStart(2, '0');
                      const isSelected = activeSection?.key === section.key;
                      return (
                        <button
                          key={section.key}
                          type="button"
                          role="tab"
                          id={`dossier-tab-${section.key}`}
                          aria-selected={isSelected}
                          aria-controls={`dossier-panel-${section.key}`}
                          className="ed-inspector-tab"
                          onClick={() => setSelectedSectionKey(section.key)}
                        >
                          <span className="ed-inspector-tab-left">
                            <span className="ed-inspector-idx">{num}</span>
                            <span>{section.title}</span>
                          </span>
                          <span
                            className={`ed-inspector-status-dot ${
                              section.pendingVerification
                                ? 'is-pending'
                                : 'is-verified'
                            }`}
                            title={
                              section.pendingVerification
                                ? 'Awaiting code inspection'
                                : 'Verified'
                            }
                            aria-hidden="true"
                          />
                        </button>
                      );
                    })}
                  </div>

                  {activeSection && (
                    <div
                      role="tabpanel"
                      id={`dossier-panel-${activeSection.key}`}
                      aria-labelledby={`dossier-tab-${activeSection.key}`}
                      className="ed-inspector-pane"
                    >
                      <div>
                        <div className="ed-inspector-pane-head">
                          <h4 className="ed-inspector-slot-title">
                            <span className="ed-inspector-slot-num">
                              {String(selectedIndex + 1).padStart(2, '0')} /{' '}
                              {String(flagship.sections.length).padStart(2, '0')}
                            </span>
                            <span>{activeSection.title}</span>
                          </h4>
                          {activeSection.pendingVerification ? (
                            <span className="ed-pill ed-pill-orange">
                              <span className="ed-dot" aria-hidden="true" />
                              <span>AWAITING CODE INSPECTION</span>
                            </span>
                          ) : (
                            <span className="ed-pill ed-pill-teal">
                              <span className="ed-dot" aria-hidden="true" />
                              <span>VERIFIED</span>
                            </span>
                          )}
                        </div>

                        <p className="ed-inspector-body">
                          {activeSection.content}
                        </p>
                      </div>

                      <div className="ed-inspector-pane-foot">
                        <span className="ed-inspector-key">
                          SLOT KEY: {flagship.id}.{activeSection.key}
                        </span>
                        <div className="ed-inspector-pager">
                          <button
                            type="button"
                            className="ed-filter-btn"
                            onClick={() => handleStep(-1)}
                          >
                            ← Prev
                          </button>
                          <button
                            type="button"
                            className="ed-filter-btn"
                            onClick={() => handleStep(1)}
                          >
                            Next →
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </article>

        {/* Two-Column Lower Shelf: Labs & Coursework | Ideas & Future Work */}
        <div className="ed-projects-shelf">
          <div className="ed-shelf-col">
            <div className="ed-shelf-label">
              <span>LABS &amp; COURSEWORK</span>
              <span>{String(labs.length).padStart(2, '0')}</span>
            </div>

            {labs.map((lab) => {
              const targetLab = lab.interactiveTab;
              return (
                <article key={lab.id} className="ed-lab-card">
                  <div className="ed-card-head">
                    <div className="ed-card-meta-row">
                      <span className="ed-pill ed-pill-teal">{lab.status}</span>
                      <span className="ed-pill">{lab.language}</span>
                    </div>
                    <h3 className="ed-card-title">{lab.name}</h3>
                    <p className="ed-card-summary">{lab.summary}</p>
                    <ul className="ed-detail-list">
                      {lab.details.map((detail) => (
                        <li key={detail}>{detail}</li>
                      ))}
                    </ul>
                  </div>

                  {targetLab && (
                    <div>
                      <button
                        type="button"
                        className="ed-btn ed-btn-accent"
                        onClick={() => onJumpToLab(targetLab)}
                      >
                        {LAB_CTA_LABELS[targetLab]}
                      </button>
                    </div>
                  )}
                </article>
              );
            })}
          </div>

          <div className="ed-shelf-col">
            <div className="ed-shelf-label">
              <span>IDEAS &amp; FUTURE WORK</span>
              <span>{String(futureConcepts.length).padStart(2, '0')}</span>
            </div>

            {futureConcepts.map((concept) => {
              const prototypeUrl = concept.prototypeRepoUrl;
              const prototypeLabel =
                concept.prototypeRepoLabel ??
                (prototypeUrl
                  ? prototypeUrl
                      .replace(/^https?:\/\/(www\.)?/, '')
                      .replace(/\/$/, '')
                  : null);
              return (
                <article key={concept.id} className="ed-concept-card">
                  <div className="ed-card-head">
                    <div className="ed-card-meta-row">
                      <span className="ed-pill ed-pill-orange">
                        <span className="ed-dot" aria-hidden="true" />
                        <span>CONCEPT · NOT YET IMPLEMENTED</span>
                      </span>
                      {prototypeUrl && (
                        <span className="ed-pill ed-pill-blue">
                          2D SIM PROTOTYPE
                        </span>
                      )}
                    </div>
                    <h3 className="ed-card-title">{concept.name}</h3>
                    <p className="ed-card-summary">{concept.summary}</p>
                    <ul
                      className="ed-chip-list"
                      aria-label="Planned conceptual capabilities"
                    >
                      {concept.capabilities.map((cap) => (
                        <li key={cap} className="ed-chip">
                          {cap}
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="ed-concept-footer">
                    <div className="ed-concept-disclaimer" role="note">
                      {concept.disclaimer}
                    </div>
                    {prototypeUrl && prototypeLabel && (
                      <div>
                        <a
                          href={prototypeUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="ed-btn ed-btn-secondary ed-btn-sm ed-concept-repo-btn"
                        >
                          <span>{prototypeLabel}</span>
                          <span aria-hidden="true">↗</span>
                        </a>
                      </div>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
