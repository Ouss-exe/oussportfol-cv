import { useRef, useState } from 'react';
import type { JSX, KeyboardEvent } from 'react';
import { ConcurrencySim } from './ConcurrencySim';
import { SecurityLab } from './SecurityLab';
import { LexerLab } from './LexerLab';
import './workbench.css';

export type WorkbenchTab = 'concurrency' | 'security' | 'lexer';

export interface WorkbenchSectionProps {
  activeTab?: WorkbenchTab;
  onTabChange?: (tab: WorkbenchTab) => void;
}

interface TabDescriptor {
  id: WorkbenchTab;
  index: string;
  label: string;
  tag: string;
}

const TABS: TabDescriptor[] = [
  {
    id: 'concurrency',
    index: '01',
    label: 'Concurrency Sandbox',
    tag: 'Producer–Consumer',
  },
  {
    id: 'security',
    index: '02',
    label: 'Entropy & Cipher Lab',
    tag: 'InfoSec Math',
  },
  {
    id: 'lexer',
    index: '03',
    label: 'Mini Lexical Analyzer',
    tag: 'Tokenization',
  },
];

export function WorkbenchSection({
  activeTab,
  onTabChange,
}: WorkbenchSectionProps): JSX.Element {
  const [internalTab, setInternalTab] = useState<WorkbenchTab>('concurrency');
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const currentTab: WorkbenchTab = activeTab ?? internalTab;

  const selectTab = (next: WorkbenchTab): void => {
    if (activeTab === undefined) {
      setInternalTab(next);
    }
    onTabChange?.(next);
  };

  const handleTabKeyDown = (
    event: KeyboardEvent<HTMLButtonElement>,
    idx: number
  ): void => {
    let nextIdx: number | null = null;
    if (event.key === 'ArrowRight') {
      nextIdx = (idx + 1) % TABS.length;
    } else if (event.key === 'ArrowLeft') {
      nextIdx = (idx - 1 + TABS.length) % TABS.length;
    } else if (event.key === 'Home') {
      nextIdx = 0;
    } else if (event.key === 'End') {
      nextIdx = TABS.length - 1;
    }

    if (nextIdx !== null) {
      event.preventDefault();
      selectTab(TABS[nextIdx].id);
      tabRefs.current[nextIdx]?.focus();
    }
  };

  return (
    <section
      id="workbench"
      className="wb-section"
      aria-labelledby="wb-section-heading"
    >
      <div className="wb-container">
        <header className="wb-section-header">
          <div className="wb-section-heading-group">
            <p className="wb-eyebrow">
              <span className="wb-eyebrow-dot wb-eyebrow-dot--blue" aria-hidden="true" />
              02 / INTERACTIVE WORKBENCH
            </p>
            <h2 id="wb-section-heading" className="wb-section-title">
              Interactive Workbench
            </h2>
            <p className="wb-section-subtitle">
              Working fundamentals, zero smoke and mirrors — three interactive browser
              experiments grounded in operating systems, security math, and lexical
              analysis.
            </p>
          </div>
          <span className="wb-section-meta">CLIENT-SIDE · ZERO BACKEND</span>
        </header>

        <div className="wb-chassis">
          <div
            className="wb-tablist"
            role="tablist"
            aria-label="Interactive engineering workbench labs"
          >
            {TABS.map((tab, idx) => {
              const selected = currentTab === tab.id;
              return (
                <button
                  key={tab.id}
                  ref={(el) => {
                    tabRefs.current[idx] = el;
                  }}
                  id={`wb-tab-${tab.id}`}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  aria-controls={`wb-panel-${tab.id}`}
                  tabIndex={selected ? 0 : -1}
                  className="wb-tab"
                  onClick={() => selectTab(tab.id)}
                  onKeyDown={(e) => handleTabKeyDown(e, idx)}
                >
                  <span className="wb-tab-top">
                    <span className="wb-tab-index">
                      {tab.index} &middot; LAB
                    </span>
                    <span className="wb-tab-tag">{tab.tag}</span>
                  </span>
                  <span className="wb-tab-label">
                    {tab.index} &middot; {tab.label}
                  </span>
                </button>
              );
            })}
          </div>

          <div
            id={`wb-panel-${currentTab}`}
            role="tabpanel"
            aria-labelledby={`wb-tab-${currentTab}`}
            className="wb-panel"
          >
            {currentTab === 'concurrency' && <ConcurrencySim />}
            {currentTab === 'security' && <SecurityLab />}
            {currentTab === 'lexer' && <LexerLab />}
          </div>
        </div>
      </div>
    </section>
  );
}
