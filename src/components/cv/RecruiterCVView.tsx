import type { JSX } from 'react';
import type { PortfolioData } from '../../types/portfolio';
import './cv.css';

export interface RecruiterCVViewProps {
  data: PortfolioData;
  onExitCVMode: () => void;
}

function formatDisplayUrl(url: string, fallback?: string): string {
  if (fallback) return fallback;
  return url.replace(/^https?:\/\/(www\.)?/i, '').replace(/\/$/, '');
}

function formatFocusAreasSubtitle(data: PortfolioData): string {
  const labels = data.identity.focusAreas.map((area) =>
    area.id === 'ai' ? 'AI' : area.title
  );

  if (labels.length === 0) return data.identity.positioningLine;
  if (labels.length === 1) return labels[0];

  const allButLast = labels.slice(0, -1).join(', ');
  const last = labels[labels.length - 1];
  return `${allButLast} & ${last}`;
}

export function RecruiterCVView({
  data,
  onExitCVMode,
}: RecruiterCVViewProps): JSX.Element {
  const {
    identity,
    documents,
    education,
    projects,
    skills,
    experience,
    achievements,
    languages,
  } = data;

  const focusSubtitle = formatFocusAreasSubtitle(data);

  const academicHighlights = education.highlights.filter(
    (item) => item.label.toLowerCase() !== 'current stage'
  );
  const completedCoursework = education.coursework.filter(
    (course) => course.status === 'completed'
  );
  const inProgressCoursework = education.coursework.filter(
    (course) => course.status === 'in-progress'
  );

  const isFlagshipVerified =
    projects.flagship.sections.length > 0 &&
    projects.flagship.sections.every((section) => !section.pendingVerification);

  const flagshipOverview = isFlagshipVerified
    ? projects.flagship.tagline
    : (projects.flagship.sections.find((section) => section.key === 'overview')
        ?.content ?? projects.flagship.tagline);

  const flagshipHighlights: string[] = isFlagshipVerified
    ? projects.flagship.id === 'osconcurrency'
      ? [
          projects.flagship.verificationNote,
          'Implements strong FIFO counting semaphores (empty/full), ownership-enforced BinaryMutex, O(1) circular ring buffer, 5 scenarios (including cached-slot pointer races & deadlock_swap circular wait), and 2,000-step O(1) time-travel rewind.',
          'Includes a 100% offline pure-Python Multinomial Naive Bayes intent classifier (526 samples, 26 intents, 907 features, 85.58% holdout accuracy), 37-entry Okapi BM25 knowledge base, and real Python threading.Thread stress verifier (up to 6P/6C, 600/600 items, 0 races).',
        ]
      : [projects.flagship.verificationNote]
    : [];

  const educationLocationLabel = education.institution
    .toLowerCase()
    .includes(identity.location.city.toLowerCase())
    ? identity.location.country
    : education.location;

  const formalAssessments = achievements.filter(
    (item) =>
      item.id !== 'networking-18-20' && item.id !== 'thirduni-acceptance'
  );

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="cv-view">
      <div
        className="cv-action-bar no-print"
        role="region"
        aria-label="Recruiter CV actions"
      >
        <div className="cv-action-bar__main">
          <div className="cv-action-bar__info">
            <span className="cv-action-bar__eyebrow">
              ATS Format · Print Ready · Updated {documents.lastUpdated}
            </span>
            <p className="cv-action-bar__title">
              Recruiter / Clean CV Mode — Distraction-free &amp; print-ready
            </p>
          </div>

          <div className="cv-action-bar__controls">
            <button
              type="button"
              className="cv-btn cv-btn--secondary"
              onClick={onExitCVMode}
            >
              ← Back to Interactive Portfolio
            </button>
            <button
              type="button"
              className="cv-btn cv-btn--secondary"
              onClick={handlePrint}
            >
              Print View
            </button>
            <a
              href={documents.cvPdfPath}
              download={documents.cvPdfFilename}
              className="cv-btn cv-btn--primary"
            >
              Download ATS PDF
            </a>
          </div>
        </div>

        <p className="cv-action-bar__tip">
          Download the pre-generated A4 ATS PDF directly, or use Print View
          (tip: disable browser headers/footers in the print dialog for a clean
          PDF).
        </p>
      </div>

      <article
        className="cv-sheet"
        aria-label={`Curriculum Vitae — ${identity.fullName}`}
      >
        {/* 1. Header */}
        <header className="cv-header">
          <h1 className="cv-name">{identity.fullName}</h1>
          <p className="cv-subtitle">
            Computer Science Undergraduate · {focusSubtitle}
          </p>

          <div className="cv-contact-groups" aria-label="Location and contact">
            <ul className="cv-contact-list">
              <li className="cv-contact-item">
                {identity.location.city}, {identity.location.country}
              </li>
              <li className="cv-contact-item">
                <a
                  href={`https://${identity.domain}`}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {identity.domain}
                </a>
              </li>
              {identity.contact.email ? (
                <li className="cv-contact-item">
                  <a href={`mailto:${identity.contact.email}`}>
                    {identity.contact.email}
                  </a>
                </li>
              ) : (
                <li className="cv-contact-item cv-contact-pending">
                  Email: [Pending]
                </li>
              )}
            </ul>

            <ul className="cv-contact-list">
              {identity.contact.githubUrl ? (
                <li className="cv-contact-item">
                  <a
                    href={identity.contact.githubUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {formatDisplayUrl(
                      identity.contact.githubUrl,
                      identity.contact.githubUsername
                        ? `github.com/${identity.contact.githubUsername}`
                        : undefined
                    )}
                  </a>
                </li>
              ) : (
                <li className="cv-contact-item cv-contact-pending">
                  GitHub: [Pending]
                </li>
              )}
              {identity.contact.linkedinUrl ? (
                <li className="cv-contact-item">
                  <a
                    href={identity.contact.linkedinUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {formatDisplayUrl(identity.contact.linkedinUrl)}
                  </a>
                </li>
              ) : (
                <li className="cv-contact-item cv-contact-pending">
                  LinkedIn: [Pending]
                </li>
              )}
            </ul>
          </div>
        </header>

        {/* 2. Profile / Summary */}
        <section
          className="cv-section cv-section--atomic"
          aria-labelledby="cv-profile-heading"
        >
          <h2 id="cv-profile-heading" className="cv-section-title">
            Profile
          </h2>
          <p className="cv-paragraph">{identity.bioFormal}</p>
        </section>

        {/* 3. Education */}
        <section
          className="cv-section cv-section--atomic"
          aria-labelledby="cv-education-heading"
        >
          <h2 id="cv-education-heading" className="cv-section-title">
            Education
          </h2>

          <div className="cv-entry">
            <div className="cv-entry-head">
              <div className="cv-entry-heading-group">
                <h3 className="cv-entry-title">{education.degree}</h3>
                <span className="cv-entry-org">
                  — {education.institution}, {educationLocationLabel}
                </span>
              </div>
              <span className="cv-entry-meta">
                {education.startDate} – {education.expectedGraduation} (
                {education.currentYear})
              </span>
            </div>

            {education.degreeEquivalency && (
              <p className="cv-degree-equivalency">
                {education.degreeEquivalency}
              </p>
            )}

            <dl className="cv-kv-list">
              {education.gpa && (
                <div className="cv-kv-row">
                  <dt className="cv-kv-label">Academic Standing</dt>
                  <dd className="cv-kv-value">{education.gpa}</dd>
                </div>
              )}

              {academicHighlights.map((highlight) => (
                <div className="cv-kv-row" key={highlight.label}>
                  <dt className="cv-kv-label">Academic Highlight</dt>
                  <dd className="cv-kv-value">
                    <strong>
                      {highlight.label}: {highlight.value}
                    </strong>
                    {highlight.note ? ` — ${highlight.note}` : ''}
                  </dd>
                </div>
              ))}

              {completedCoursework.length > 0 && (
                <div className="cv-kv-row">
                  <dt className="cv-kv-label">Completed Coursework</dt>
                  <dd className="cv-kv-value">
                    {completedCoursework.map((item) => item.name).join(', ')}
                  </dd>
                </div>
              )}

              {inProgressCoursework.length > 0 && (
                <div className="cv-kv-row">
                  <dt className="cv-kv-label">In-Progress Coursework</dt>
                  <dd className="cv-kv-value">
                    {inProgressCoursework.map((item) => item.name).join(', ')}
                  </dd>
                </div>
              )}
            </dl>
          </div>
        </section>

        {/* 4. Projects & Technical Work */}
        <section className="cv-section" aria-labelledby="cv-projects-heading">
          <h2 id="cv-projects-heading" className="cv-section-title">
            Projects &amp; Technical Work
          </h2>

          {/* Flagship Project: osconcurrency */}
          <div className="cv-entry">
            <div className="cv-entry-head">
              <div className="cv-entry-heading-group">
                <h3 className="cv-entry-title">
                  <span className="cv-inline-code">
                    {projects.flagship.name}
                  </span>
                </h3>
                <span
                  className={
                    isFlagshipVerified
                      ? 'cv-tag cv-tag--verified'
                      : 'cv-tag cv-tag--muted'
                  }
                >
                  {projects.flagship.status}
                </span>
              </div>
              {projects.flagship.repoUrl ? (
                <span className="cv-entry-meta">
                  <a
                    href={projects.flagship.repoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {formatDisplayUrl(projects.flagship.repoUrl)}
                  </a>
                </span>
              ) : (
                <span className="cv-entry-meta">OS &amp; Concurrency</span>
              )}
            </div>

            <p className="cv-paragraph">{flagshipOverview}</p>

            {flagshipHighlights.length > 0 && (
              <ul className="cv-bullets">
                {flagshipHighlights.map((highlight) => (
                  <li key={highlight}>{highlight}</li>
                ))}
              </ul>
            )}

            {!isFlagshipVerified && (
              <p className="cv-note">
                Documentation in progress: technical architecture,
                synchronization mechanisms, and build/output details will be
                published strictly after direct source-code inspection.
              </p>
            )}
          </div>

          {/* Coursework & Lab Projects */}
          {projects.labs.map((lab) => (
            <div className="cv-entry" key={lab.id}>
              <div className="cv-entry-head">
                <div className="cv-entry-heading-group">
                  <h3 className="cv-entry-title">
                    {lab.name} ({lab.language})
                  </h3>
                  <span className="cv-tag">{lab.status}</span>
                </div>
              </div>
              <p className="cv-paragraph">{lab.summary}</p>
              {lab.details.length > 0 && (
                <ul className="cv-bullets">
                  {lab.details.map((detail) => (
                    <li key={detail}>{detail}</li>
                  ))}
                </ul>
              )}
            </div>
          ))}

          {/* Future PFE Direction */}
          {projects.futureConcepts.map((concept) => (
            <div className="cv-entry" key={concept.id}>
              <div className="cv-entry-head">
                <div className="cv-entry-heading-group">
                  <h3 className="cv-entry-title">{concept.name}</h3>
                  <span className="cv-tag cv-tag--muted">{concept.status}</span>
                </div>
                {concept.prototypeRepoUrl && (
                  <span className="cv-entry-meta">
                    <a
                      href={concept.prototypeRepoUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      {formatDisplayUrl(
                        concept.prototypeRepoUrl,
                        concept.prototypeRepoLabel
                      )}
                    </a>
                  </span>
                )}
              </div>
              <p className="cv-paragraph">{concept.summary}</p>
              {concept.capabilities.length > 0 && (
                <p className="cv-paragraph">
                  <strong>Planned focus areas:</strong>{' '}
                  {concept.capabilities.join(', ')}.
                </p>
              )}
              <p className="cv-note">{concept.disclaimer}</p>
            </div>
          ))}
        </section>

        {/* 5. Technical Skills & Focus Areas */}
        <section
          className="cv-section cv-section--keep-together"
          aria-labelledby="cv-skills-heading"
        >
          <h2 id="cv-skills-heading" className="cv-section-title">
            Technical Skills &amp; Focus Areas
          </h2>

          <dl className="cv-kv-list cv-kv-list--compact">
            {skills.groups.map((group) => (
              <div className="cv-kv-row" key={group.id}>
                <dt
                  className={
                    group.kind === 'exploring'
                      ? 'cv-kv-label cv-kv-label--exploring'
                      : 'cv-kv-label'
                  }
                >
                  {group.title}
                  {group.kind === 'exploring' && (
                    <span className="cv-kv-sublabel">
                      Active study direction
                    </span>
                  )}
                </dt>
                <dd className="cv-kv-value">
                  <ul className="cv-skill-items">
                    {group.items.map((item) => (
                      <li className="cv-skill-item" key={item.name}>
                        <span className="cv-skill-name">{item.name}</span>
                        {item.detail ? ` — ${item.detail}` : ''}
                      </li>
                    ))}
                  </ul>
                </dd>
              </div>
            ))}
          </dl>
        </section>

        {/* 6. Experience & Programmes */}
        <section className="cv-section" aria-labelledby="cv-experience-heading">
          <h2 id="cv-experience-heading" className="cv-section-title">
            Experience &amp; Programmes
          </h2>

          {experience.map((entry) => {
            const showStatusNote =
              Boolean(entry.statusNote) &&
              !entry.highlights.some((bullet) =>
                bullet
                  .toLowerCase()
                  .includes(
                    (entry.statusNote ?? '').toLowerCase().slice(0, 40)
                  )
              );

            return (
              <div className="cv-entry" key={entry.id}>
                <div className="cv-entry-head">
                  <div className="cv-entry-heading-group">
                    <h3 className="cv-entry-title">{entry.role}</h3>
                    <span className="cv-entry-org">— {entry.organization}</span>
                    <span className="cv-tag">{entry.type}</span>
                  </div>
                  <span className="cv-entry-meta">{entry.period}</span>
                </div>

                {showStatusNote && (
                  <p className="cv-note">{entry.statusNote}</p>
                )}

                {entry.highlights.length > 0 && (
                  <ul className="cv-bullets">
                    {entry.highlights.map((bullet) => (
                      <li key={bullet}>{bullet}</li>
                    ))}
                  </ul>
                )}
              </div>
            );
          })}
        </section>

        {/* 7. Certifications, Assessments & Languages */}
        <section className="cv-section" aria-labelledby="cv-certs-heading">
          <h2 id="cv-certs-heading" className="cv-section-title">
            Certifications, Assessments &amp; Languages
          </h2>

          {formalAssessments.map((assessment) => (
            <div className="cv-entry" key={assessment.id}>
              <div className="cv-entry-head">
                <h3 className="cv-entry-title">{assessment.title}</h3>
                <span className="cv-entry-meta">{assessment.date}</span>
              </div>
              {assessment.breakdown && assessment.breakdown.length > 0 && (
                <p className="cv-score-breakdown">
                  {assessment.breakdown
                    .map((score) => `${score.label}: ${score.value}`)
                    .join(' · ')}
                </p>
              )}
              <p className="cv-paragraph">{assessment.summary}</p>
            </div>
          ))}

          {languages.length > 0 && (
            <div className="cv-entry">
              <dl className="cv-kv-list cv-kv-list--compact">
                <div className="cv-kv-row">
                  <dt className="cv-kv-label">Languages</dt>
                  <dd className="cv-kv-value">
                    <ul className="cv-skill-items">
                      {languages.map((lang) => (
                        <li className="cv-skill-item" key={lang.name}>
                          <span className="cv-skill-name">{lang.name}</span> ·{' '}
                          {lang.level}
                          {lang.note ? ` — ${lang.note}` : ''}
                        </li>
                      ))}
                    </ul>
                  </dd>
                </div>
              </dl>
            </div>
          )}
        </section>
      </article>
    </div>
  );
}

export default RecruiterCVView;
