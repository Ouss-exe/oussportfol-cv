import { useMemo, useState } from 'react';
import type { JSX } from 'react';
import type { CourseworkItem, PortfolioData } from '../../types/portfolio';
import './sections.css';

interface BackgroundSectionProps {
  data: PortfolioData;
}

type CourseworkFilter = 'all' | CourseworkItem['status'];

const COURSE_GROUP_LABELS: Record<CourseworkItem['group'], string> = {
  systems: 'Systems',
  theory: 'Theory',
  software: 'Software',
};

export function BackgroundSection({
  data,
}: BackgroundSectionProps): JSX.Element {
  const {
    identity,
    education,
    skills,
    experience,
    achievements,
    languages,
    personal,
  } = data;
  const [courseFilter, setCourseFilter] = useState<CourseworkFilter>('all');

  const englishLanguage = languages.find(
    (lang) => lang.name.toLowerCase() === 'english'
  );
  const ieltsAchievement = achievements.find(
    (entry) => entry.breakdown && entry.breakdown.length > 0
  );
  const ieltsBreakdownLine = ieltsAchievement?.breakdown
    ?.map((sub) => `${sub.label[0]} ${sub.value}`)
    .join(' · ');
  const languageCodes = languages
    .map((lang) => lang.name.slice(0, 2).toUpperCase())
    .join(' / ');
  const languageNames = languages.map((lang) => lang.name).join(' · ');
  const focusSummary = identity.focusAreas
    .map((area) => (area.id === 'ai' ? 'AI' : area.title))
    .join(' · ');

  const courseworkCounts = useMemo(() => {
    let completed = 0;
    let inProgress = 0;
    for (const course of education.coursework) {
      if (course.status === 'completed') completed += 1;
      else inProgress += 1;
    }
    return {
      all: education.coursework.length,
      completed,
      inProgress,
    };
  }, [education.coursework]);

  const filteredCoursework = useMemo(() => {
    if (courseFilter === 'all') return education.coursework;
    return education.coursework.filter((item) => item.status === courseFilter);
  }, [courseFilter, education.coursework]);

  return (
    <section
      id="background"
      className="ed-section"
      aria-labelledby="background-heading"
    >
      <div className="ed-container">
        <header className="ed-section-header">
          <span className="ed-eyebrow">
            <span className="ed-eyebrow-rule" aria-hidden="true" />
            <span>04 / ACADEMIC &amp; TECHNICAL BACKGROUND</span>
          </span>
          <h2 id="background-heading" className="ed-section-title">
            Education, Skills &amp; Experience
          </h2>
          <p className="ed-section-subtitle">
            Academic foundations in Computer Science, structured technical
            areas without synthetic rating bars, and verified experience.
          </p>
        </header>

        {/* Reviewer Quick-Facts Strip for Foreign Universities & Tech Teams */}
        <aside
          className="ed-quickfacts"
          aria-label="Reviewer quick-facts summary"
        >
          <div className="ed-quickfacts-bar">
            <span className="ed-quickfacts-tag">REVIEWER QUICK-FACTS</span>
            <span>ADMISSIONS &amp; INTERNSHIP OVERVIEW</span>
          </div>
          <div className="ed-quickfacts-grid">
            <div className="ed-quickfact-cell">
              <span className="ed-quickfact-label">Degree</span>
              <span className="ed-quickfact-val">{education.degree}</span>
              <span className="ed-quickfact-sub">
                LMD · {education.expectedGraduation}
              </span>
            </div>
            <div className="ed-quickfact-cell">
              <span className="ed-quickfact-label">English</span>
              <span className="ed-quickfact-val">
                {englishLanguage?.level ?? 'IELTS Academic 7.0'}
              </span>
              {ieltsBreakdownLine && (
                <span className="ed-quickfact-sub">{ieltsBreakdownLine}</span>
              )}
            </div>
            <div className="ed-quickfact-cell">
              <span className="ed-quickfact-label">Languages</span>
              <span className="ed-quickfact-val">{languageCodes}</span>
              <span className="ed-quickfact-sub">{languageNames}</span>
            </div>
            <div className="ed-quickfact-cell">
              <span className="ed-quickfact-label">Timezone / Base</span>
              <span className="ed-quickfact-val">
                UTC+1 · {identity.location.country}
              </span>
              <span className="ed-quickfact-sub">
                {identity.location.timezone}
              </span>
            </div>
            <div className="ed-quickfact-cell">
              <span className="ed-quickfact-label">Focus</span>
              <span className="ed-quickfact-val">{focusSummary}</span>
              <span className="ed-quickfact-sub">
                {education.currentYear} · {education.institution}
              </span>
            </div>
          </div>
        </aside>

        <div className="ed-bands">
          {/* Band 1: Education & Coursework */}
          <div className="ed-band" aria-labelledby="bg-education-title">
            <div className="ed-band-head">
              <h3 id="bg-education-title" className="ed-band-title">
                Education &amp; Coursework
              </h3>
              <span className="ed-band-note">
                {education.startDate} — {education.expectedGraduation}
              </span>
            </div>

            <div className="ed-edu-grid">
              <article className="ed-edu-main">
                <div>
                  <h4 className="ed-edu-degree">{education.degree}</h4>
                  <p className="ed-edu-inst">
                    {education.institution} · {identity.location.country}
                  </p>
                  {education.degreeEquivalency && (
                    <p className="ed-edu-equiv">
                      {education.degreeEquivalency}
                    </p>
                  )}
                </div>

                <div className="ed-edu-meta">
                  <span className="ed-pill ed-pill-blue">
                    {education.currentYear}
                  </span>
                  <span className="ed-pill">
                    {education.startDate} – {education.expectedGraduation}
                  </span>
                  {education.gpa && (
                    <span className="ed-pill ed-pill-teal">
                      GPA: {education.gpa}
                    </span>
                  )}
                </div>
              </article>

              <div className="ed-highlight-stack">
                {education.highlights.map((item, index) => (
                  <div
                    key={item.label}
                    className={`ed-highlight-card ${
                      index === 0 ? 'ed-highlight-card--featured' : ''
                    }`}
                  >
                    <span className="ed-highlight-label">{item.label}</span>
                    <span className="ed-highlight-value">{item.value}</span>
                    <p className="ed-highlight-note">{item.note}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="ed-coursework-box">
              <div className="ed-coursework-bar">
                <span className="ed-coursework-label">
                  Relevant Coursework Progression
                </span>
                <div
                  className="ed-filter-group"
                  role="group"
                  aria-label="Filter coursework by completion status"
                >
                  <button
                    type="button"
                    className="ed-filter-btn"
                    aria-pressed={courseFilter === 'all'}
                    onClick={() => setCourseFilter('all')}
                  >
                    All ({courseworkCounts.all})
                  </button>
                  <button
                    type="button"
                    className="ed-filter-btn"
                    aria-pressed={courseFilter === 'completed'}
                    onClick={() => setCourseFilter('completed')}
                  >
                    Completed ({courseworkCounts.completed})
                  </button>
                  <button
                    type="button"
                    className="ed-filter-btn"
                    aria-pressed={courseFilter === 'in-progress'}
                    onClick={() => setCourseFilter('in-progress')}
                  >
                    In Progress ({courseworkCounts.inProgress})
                  </button>
                </div>
              </div>

              <div className="ed-coursework-grid">
                {filteredCoursework.map((course) => (
                  <div key={course.name} className="ed-course-item">
                    <span className="ed-course-name">{course.name}</span>
                    <div className="ed-course-meta">
                      <span
                        className={`ed-course-status ${
                          course.status === 'completed'
                            ? 'is-completed'
                            : 'is-in-progress'
                        }`}
                      >
                        <span className="ed-dot" aria-hidden="true" />
                        <span>
                          {course.status === 'completed'
                            ? 'Completed'
                            : 'In Progress'}
                        </span>
                      </span>
                      <span className="ed-course-group">
                        {COURSE_GROUP_LABELS[course.group]}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Band 2: Technical Skills Taxonomy */}
          <div className="ed-band" aria-labelledby="bg-skills-title">
            <div className="ed-band-head">
              <h3 id="bg-skills-title" className="ed-band-title">
                Technical Skills Taxonomy
              </h3>
              <span className="ed-band-note">
                Grouped by foundation vs. active exploration — no percentage
                bars
              </span>
            </div>

            <div className="ed-skills-grid">
              {skills.groups.map((group) => {
                const isExploring = group.kind === 'exploring';
                return (
                  <article
                    key={group.id}
                    className={`ed-skill-card ${
                      isExploring ? 'is-exploring' : ''
                    }`}
                  >
                    <div className="ed-skill-head">
                      <span className="ed-skill-kind">
                        {isExploring
                          ? 'CURRENTLY EXPLORING'
                          : 'FOUNDATION / COURSEWORK'}
                      </span>
                      <h4 className="ed-skill-title">{group.title}</h4>
                      <p className="ed-skill-subtitle">{group.subtitle}</p>
                    </div>

                    <ul className="ed-skill-list">
                      {group.items.map((item) => (
                        <li key={item.name} className="ed-skill-row">
                          <span className="ed-skill-name">{item.name}</span>
                          <span className="ed-skill-detail">{item.detail}</span>
                        </li>
                      ))}
                    </ul>
                  </article>
                );
              })}
            </div>
          </div>

          {/* Band 3: Experience & Programmes */}
          <div className="ed-band" aria-labelledby="bg-experience-title">
            <div className="ed-band-head">
              <h3 id="bg-experience-title" className="ed-band-title">
                Experience &amp; Programmes
              </h3>
              <span className="ed-band-note">
                Documented candidly without inflated titles
              </span>
            </div>

            <div className="ed-exp-list">
              {experience.map((entry) => (
                <article key={entry.id} className="ed-exp-card">
                  <div className="ed-exp-aside">
                    <span className="ed-exp-period">{entry.period}</span>
                    <span className="ed-exp-type">{entry.type}</span>
                  </div>

                  <div className="ed-exp-main">
                    <div>
                      <h4 className="ed-exp-role">{entry.role}</h4>
                      <div className="ed-exp-org">{entry.organization}</div>
                    </div>

                    {entry.statusNote && (
                      <div className="ed-exp-status" role="note">
                        {entry.statusNote}
                      </div>
                    )}

                    <ul className="ed-detail-list">
                      {entry.highlights.map((bullet) => (
                        <li key={bullet}>{bullet}</li>
                      ))}
                    </ul>
                  </div>
                </article>
              ))}
            </div>
          </div>

          {/* Band 4: Achievements, Languages & Beyond the Screen */}
          <div className="ed-band" aria-labelledby="bg-achievements-title">
            <div className="ed-band-head">
              <h3 id="bg-achievements-title" className="ed-band-title">
                Achievements, Languages &amp; Outside the Terminal
              </h3>
            </div>

            <div className="ed-triple-grid">
              <div className="ed-triple-col">
                <div className="ed-subcard">
                  <span className="ed-subcard-label">
                    Verified Assessments &amp; Academic Results
                  </span>

                  {achievements.map((achievement) => (
                    <article
                      key={achievement.id}
                      className="ed-achievement-entry"
                    >
                      <div className="ed-achievement-head">
                        <h4 className="ed-achievement-title">
                          {achievement.title}
                        </h4>
                        <span className="ed-achievement-date">
                          {achievement.date}
                        </span>
                      </div>
                      <p className="ed-achievement-summary">
                        {achievement.summary}
                      </p>
                      {achievement.breakdown &&
                        achievement.breakdown.length > 0 && (
                          <div
                            className="ed-breakdown-grid"
                            aria-label={`${achievement.title} sub-scores`}
                          >
                            {achievement.breakdown.map((sub) => (
                              <div
                                key={sub.label}
                                className="ed-breakdown-cell"
                              >
                                <span className="ed-breakdown-label">
                                  {sub.label}
                                </span>
                                <span className="ed-breakdown-val">
                                  {sub.value}
                                </span>
                              </div>
                            ))}
                          </div>
                        )}
                    </article>
                  ))}
                </div>
              </div>

              <div className="ed-triple-col">
                <div className="ed-subcard">
                  <span className="ed-subcard-label">Languages</span>
                  <ul className="ed-lang-list">
                    {languages.map((lang) => (
                      <li key={lang.name} className="ed-lang-row">
                        <span className="ed-lang-name">{lang.name}</span>
                        <span className="ed-pill">{lang.level}</span>
                        <span className="ed-lang-note">{lang.note}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="ed-subcard">
                  <span className="ed-subcard-label">Outside the Terminal</span>
                  <p className="ed-personal-summary">{personal.summary}</p>
                  <div className="ed-interest-grid">
                    {personal.interests.map((interest) => (
                      <div key={interest.label} className="ed-interest-item">
                        <span className="ed-interest-label">
                          {interest.label}
                        </span>
                        <span className="ed-interest-detail">
                          {interest.detail}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
