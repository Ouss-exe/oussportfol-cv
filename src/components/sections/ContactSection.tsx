import { useEffect, useState } from 'react';
import type { JSX } from 'react';
import type { PortfolioData } from '../../types/portfolio';
import './sections.css';

interface ContactSectionProps {
  data: PortfolioData;
  onSwitchToCV: () => void;
}

function formatAlgiersNow(timeZone: string): string {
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

export function ContactSection({
  data,
  onSwitchToCV,
}: ContactSectionProps): JSX.Element {
  const { identity, documents } = data;
  const { contact, location } = identity;
  const emailValue = contact.email;
  const githubUrlValue = contact.githubUrl;
  const linkedinUrlValue = contact.linkedinUrl;
  const timeZone = location.timezone || 'Africa/Algiers';

  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [sysInfoOpen, setSysInfoOpen] = useState<boolean>(false);
  const [algiersClock, setAlgiersClock] = useState<string>(() =>
    formatAlgiersNow(timeZone)
  );

  useEffect(() => {
    if (!sysInfoOpen) return;
    setAlgiersClock(formatAlgiersNow(timeZone));
    const interval = window.setInterval(() => {
      setAlgiersClock(formatAlgiersNow(timeZone));
    }, 1000);
    return () => window.clearInterval(interval);
  }, [sysInfoOpen, timeZone]);

  const handleCopy = async (key: string, value: string) => {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(value);
      } else {
        const helper = document.createElement('textarea');
        helper.value = value;
        helper.setAttribute('readonly', '');
        helper.style.position = 'fixed';
        helper.style.opacity = '0';
        document.body.appendChild(helper);
        helper.select();
        document.execCommand('copy');
        document.body.removeChild(helper);
      }
      setCopiedKey(key);
      window.setTimeout(() => {
        setCopiedKey((current) => (current === key ? null : current));
      }, 2000);
    } catch {
      // Clipboard blocked in restricted context; ignore gracefully
    }
  };

  return (
    <section
      id="contact"
      className="ed-section"
      aria-labelledby="contact-heading"
    >
      <div className="ed-container">
        <header className="ed-section-header">
          <div className="ed-section-header-row">
            <div>
              <span className="ed-eyebrow">
                <span className="ed-eyebrow-rule" aria-hidden="true" />
                <span>05 / CONTACT &amp; RECRUITER ACCESS</span>
              </span>
              <h2 id="contact-heading" className="ed-section-title">
                Direct Contact &amp; Clean CV
              </h2>
            </div>

            <button
              type="button"
              className="ed-sysinfo-trigger"
              aria-expanded={sysInfoOpen}
              aria-controls="contact-sysinfo-drawer"
              onClick={() => setSysInfoOpen((prev) => !prev)}
            >
              <span className="ed-dot" aria-hidden="true" />
              <span>SYS.INFO</span>
            </button>
          </div>
          <p className="ed-section-subtitle">
            Open to internships, academic opportunities, and technical
            collaborations in AI, Cybersecurity, and Autonomous Systems.
          </p>
        </header>

        <div className="ed-contact-grid">
          {/* Left Panel: Contact Channels */}
          <div className="ed-contact-panel">
            <div>
              <div className="ed-channel-list">
                {/* Email */}
                <div
                  className={`ed-channel-row ${
                    contact.email ? '' : 'is-pending'
                  }`}
                >
                  <div className="ed-channel-info">
                    <span className="ed-channel-label">Email</span>
                    {contact.email ? (
                      <a
                        href={`mailto:${contact.email}`}
                        className="ed-channel-link"
                      >
                        {contact.email}
                      </a>
                    ) : (
                      <span className="ed-channel-placeholder">
                        Email · Pending user details
                      </span>
                    )}
                  </div>
                  <div className="ed-channel-actions">
                    {emailValue ? (
                      <button
                        type="button"
                        className="ed-filter-btn"
                        onClick={() => handleCopy('email', emailValue)}
                      >
                        {copiedKey === 'email' ? 'Copied' : 'Copy'}
                      </button>
                    ) : (
                      <span className="ed-pill">PENDING</span>
                    )}
                  </div>
                </div>

                {/* GitHub */}
                <div
                  className={`ed-channel-row ${
                    githubUrlValue ? '' : 'is-pending'
                  }`}
                >
                  <div className="ed-channel-info">
                    <span className="ed-channel-label">GitHub</span>
                    {githubUrlValue ? (
                      <a
                        href={githubUrlValue}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="ed-channel-link"
                      >
                        {contact.githubUsername
                          ? `github.com/${contact.githubUsername}`
                          : githubUrlValue}{' '}
                        ↗
                      </a>
                    ) : (
                      <span className="ed-channel-placeholder">
                        GitHub · Linking soon
                      </span>
                    )}
                  </div>
                  <div className="ed-channel-actions">
                    {githubUrlValue ? (
                      <button
                        type="button"
                        className="ed-filter-btn"
                        onClick={() => handleCopy('github', githubUrlValue)}
                      >
                        {copiedKey === 'github' ? 'Copied' : 'Copy'}
                      </button>
                    ) : (
                      <span className="ed-pill">SOON</span>
                    )}
                  </div>
                </div>

                {/* LinkedIn */}
                <div
                  className={`ed-channel-row ${
                    linkedinUrlValue ? '' : 'is-pending'
                  }`}
                >
                  <div className="ed-channel-info">
                    <span className="ed-channel-label">LinkedIn</span>
                    {linkedinUrlValue ? (
                      <a
                        href={linkedinUrlValue}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="ed-channel-link"
                      >
                        {linkedinUrlValue
                          .replace(/^https?:\/\/(www\.)?/, '')
                          .replace(/\/$/, '')}{' '}
                        ↗
                      </a>
                    ) : (
                      <span className="ed-channel-placeholder">
                        LinkedIn · Pending
                      </span>
                    )}
                  </div>
                  <div className="ed-channel-actions">
                    {linkedinUrlValue ? (
                      <button
                        type="button"
                        className="ed-filter-btn"
                        onClick={() => handleCopy('linkedin', linkedinUrlValue)}
                      >
                        {copiedKey === 'linkedin' ? 'Copied' : 'Copy'}
                      </button>
                    ) : (
                      <span className="ed-pill">PENDING</span>
                    )}
                  </div>
                </div>
              </div>
            </div>

            <div className="ed-location-note">
              <span>
                Based in {location.city}, {location.country} · UTC+1
              </span>
              <span>{identity.domain}</span>
            </div>
          </div>

          {/* Right Panel: Recruiter / Clean CV Mode CTA */}
          <aside className="ed-cv-panel" aria-labelledby="recruiter-cv-title">
            <div>
              <span className="ed-pill ed-pill-teal">
                <span className="ed-dot" aria-hidden="true" />
                <span>ATS-FRIENDLY · PRINT-READY</span>
              </span>
              <h3 id="recruiter-cv-title" className="ed-cv-panel-title">
                Recruiter / Clean CV Mode
              </h3>
              <p className="ed-cv-panel-copy">
                Prefer a distraction-free document? Switch into Clean CV Mode to
                review verified education, projects, and IELTS results or save a
                clean international ATS-ready PDF straight from your browser.
              </p>
            </div>

            <ul className="ed-cv-checklist">
              <li>
                <span className="ed-cv-check" aria-hidden="true">
                  +
                </span>
                <span>Single-column international academic &amp; tech CV</span>
              </li>
              <li>
                <span className="ed-cv-check" aria-hidden="true">
                  +
                </span>
                <span>Print-tuned stylesheet (A4 / Letter PDF export)</span>
              </li>
              <li>
                <span className="ed-cv-check" aria-hidden="true">
                  +
                </span>
                <span>Zero animations, fake bars, or unverified claims</span>
              </li>
            </ul>

            <div className="ed-cv-actions">
              <button
                type="button"
                className="ed-btn ed-btn-primary"
                onClick={onSwitchToCV}
              >
                <span>Open Recruiter CV Mode →</span>
                <kbd className="ed-kbd" aria-hidden="true">
                  C
                </kbd>
              </button>
              <a
                href={documents.cvPdfPath}
                download={documents.cvPdfFilename}
                className="ed-btn ed-btn-secondary"
              >
                <span>Download ATS PDF</span>
                <span aria-hidden="true">↓</span>
              </a>
            </div>
            <p className="ed-cv-doc-meta">
              Direct PDF: {documents.cvPdfFilename} · Updated{' '}
              {documents.lastUpdated}
            </p>
          </aside>
        </div>

        {/* Optional System Note / Diagnostics Easter Egg */}
        {sysInfoOpen && (
          <div
            id="contact-sysinfo-drawer"
            className="ed-sysinfo-drawer"
            role="region"
            aria-label="Site system specifications"
          >
            <div className="ed-sysinfo-head">
              <span>SYS.INFO // {identity.domain.toUpperCase()}</span>
              <span>
                UTC+1 NODE: {algiersClock} ({timeZone})
              </span>
            </div>

            <div className="ed-sysinfo-grid">
              <div className="ed-sysinfo-item">
                <span className="ed-sysinfo-key">Stack</span>
                <span className="ed-sysinfo-val">
                  React · TypeScript (strict) · Vite · Authored CSS tokens
                </span>
              </div>
              <div className="ed-sysinfo-item">
                <span className="ed-sysinfo-key">Architecture</span>
                <span className="ed-sysinfo-val">
                  Single-source data model · Dual Portfolio &amp; ATS CV views ·
                  Direct PDF export &amp; local browser labs
                </span>
              </div>
              <div className="ed-sysinfo-item">
                <span className="ed-sysinfo-key">Keyboard Shortcuts</span>
                <span className="ed-sysinfo-val">
                  [C] Recruiter CV Mode · [T] Light / Dark Theme · [?] Help
                </span>
              </div>
              <div className="ed-sysinfo-item">
                <span className="ed-sysinfo-key">Timezone</span>
                <span className="ed-sysinfo-val">
                  {timeZone} (UTC+1) · International English (IELTS 7.0)
                </span>
              </div>
              <div className="ed-sysinfo-item">
                <span className="ed-sysinfo-key">Telemetry Policy</span>
                <span className="ed-sysinfo-val">
                  100% client-side execution · Zero trackers · Zero external API
                  calls
                </span>
              </div>
              <div className="ed-sysinfo-item">
                <span className="ed-sysinfo-key">Verification Standard</span>
                <span className="ed-sysinfo-val">
                  Strict factual policy: only verified credentials and inspected
                  code are documented
                </span>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
