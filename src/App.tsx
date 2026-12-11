import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { portfolioData } from './data/portfolio';
import type { LabTab, ThemeMode } from './types/portfolio';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { AutonomousCanvas } from './components/workbench/AutonomousCanvas';
import { WorkbenchSection } from './components/workbench/WorkbenchSection';
import { HeroSection } from './components/sections/HeroSection';
import { ProjectsSection } from './components/sections/ProjectsSection';
import { BackgroundSection } from './components/sections/BackgroundSection';
import { ContactSection } from './components/sections/ContactSection';
import { RecruiterCVView } from './components/cv/RecruiterCVView';

const THEME_STORAGE_KEY = 'oussportfol-theme';

function getInitialTheme(): ThemeMode {
  if (typeof window === 'undefined') return 'light';
  try {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'light' || saved === 'dark') return saved;
  } catch {
    // Ignore storage restriction errors
  }
  if (
    window.matchMedia &&
    window.matchMedia('(prefers-color-scheme: dark)').matches
  ) {
    return 'dark';
  }
  return 'light';
}

function getInitialCVMode(): boolean {
  if (typeof window === 'undefined') return false;
  const params = new URLSearchParams(window.location.search);
  return params.get('mode') === 'cv' || window.location.hash === '#cv';
}

function isEditableElement(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  if (target.isContentEditable) return true;
  const tagName = target.tagName;
  return tagName === 'INPUT' || tagName === 'TEXTAREA' || tagName === 'SELECT';
}

export function App() {
  const [theme, setTheme] = useState<ThemeMode>(getInitialTheme);
  const [cvMode, setCvMode] = useState<boolean>(getInitialCVMode);
  const [activeLabTab, setActiveLabTab] = useState<LabTab>('concurrency');
  const [shortcutsOpen, setShortcutsOpen] = useState<boolean>(false);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const hasMountedCVEffectRef = useRef<boolean>(false);
  const skipNextCVScrollResetRef = useRef<boolean>(false);

  const showToast = useCallback((message: string) => {
    setToast(message);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
      toastTimerRef.current = null;
    }, 2200);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  // Sync theme attribute, meta theme-color, and localStorage
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute('content', theme === 'dark' ? '#101216' : '#F6F4EF');
    }
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Ignore storage restriction errors
    }
  }, [theme]);

  // Keep ?mode=cv synchronized cleanly in URL for direct recruiter sharing
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const url = new URL(window.location.href);
    if (cvMode) {
      url.searchParams.set('mode', 'cv');
      if (url.hash === '#cv') url.hash = '';
    } else {
      url.searchParams.delete('mode');
    }
    window.history.replaceState({}, '', `${url.pathname}${url.search}${url.hash}`);
  }, [cvMode]);

  const toggleTheme = useCallback(
    (announce = false) => {
      setTheme((prev) => {
        const next: ThemeMode = prev === 'light' ? 'dark' : 'light';
        if (announce) {
          showToast(
            next === 'dark'
              ? 'Theme: Graphite Workbench (Dark)'
              : 'Theme: Drafting Paper (Light)'
          );
        }
        return next;
      });
    },
    [showToast]
  );

  // Snap synchronously to top whenever entering or exiting Recruiter CV Mode
  useLayoutEffect(() => {
    if (!hasMountedCVEffectRef.current) {
      hasMountedCVEffectRef.current = true;
      return;
    }
    if (skipNextCVScrollResetRef.current) {
      skipNextCVScrollResetRef.current = false;
      return;
    }
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  }, [cvMode]);

  const setModeWithScroll = useCallback(
    (nextMode: boolean, announce = false) => {
      setCvMode(nextMode);
      if (announce) {
        showToast(
          nextMode ? 'Switched to Recruiter CV Mode' : 'Switched to Interactive Portfolio'
        );
      }
    },
    [showToast]
  );

  const toggleCVMode = useCallback(
    (announce = false) => {
      setCvMode((prev) => {
        const next = !prev;
        if (announce) {
          showToast(
            next ? 'Switched to Recruiter CV Mode' : 'Switched to Interactive Portfolio'
          );
        }
        return next;
      });
    },
    [showToast]
  );

  const handleJumpToLab = useCallback(
    (tab: LabTab) => {
      setActiveLabTab(tab);
      const scrollToWorkbench = () => {
        const el = document.getElementById('workbench');
        if (!el) return;
        const reduced =
          window.matchMedia &&
          window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        el.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
      };

      if (cvMode) {
        skipNextCVScrollResetRef.current = true;
        setCvMode(false);
        window.requestAnimationFrame(() => {
          window.requestAnimationFrame(scrollToWorkbench);
        });
      } else {
        scrollToWorkbench();
      }
    },
    [cvMode]
  );

  // Global keyboard shortcuts (disabled inside text inputs/textareas/selects)
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;

      if (event.key === 'Escape' && shortcutsOpen) {
        event.preventDefault();
        setShortcutsOpen(false);
        return;
      }

      if (isEditableElement(event.target)) return;

      const lower = event.key.toLowerCase();
      if (lower === 'c') {
        event.preventDefault();
        toggleCVMode(true);
      } else if (lower === 't') {
        event.preventDefault();
        toggleTheme(true);
      } else if (event.key === '?') {
        event.preventDefault();
        setShortcutsOpen((prev) => !prev);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [shortcutsOpen, toggleCVMode, toggleTheme]);

  return (
    <>
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>

      <Navbar
        fullName={portfolioData.identity.fullName}
        domain={portfolioData.identity.domain}
        theme={theme}
        cvMode={cvMode}
        onToggleTheme={() => toggleTheme(false)}
        onToggleCVMode={() => toggleCVMode(false)}
        onExitCVMode={() => setModeWithScroll(false, false)}
      />

      <main id="main-content">
        {cvMode ? (
          <RecruiterCVView
            data={portfolioData}
            onExitCVMode={() => setModeWithScroll(false, false)}
          />
        ) : (
          <>
            <HeroSection
              data={portfolioData}
              onSwitchToCV={() => setModeWithScroll(true, false)}
              onJumpToLab={handleJumpToLab}
              canvasSlot={<AutonomousCanvas />}
            />
            <WorkbenchSection
              activeTab={activeLabTab}
              onTabChange={setActiveLabTab}
            />
            <ProjectsSection
              data={portfolioData}
              onJumpToLab={handleJumpToLab}
            />
            <BackgroundSection data={portfolioData} />
            <ContactSection
              data={portfolioData}
              onSwitchToCV={() => setModeWithScroll(true, false)}
            />
          </>
        )}
      </main>

      <Footer
        data={portfolioData}
        cvMode={cvMode}
        onToggleCVMode={() => toggleCVMode(false)}
        onToggleTheme={() => toggleTheme(false)}
        onOpenShortcuts={() => setShortcutsOpen(true)}
      />

      {shortcutsOpen && (
        <div
          className="shortcut-backdrop no-print"
          role="presentation"
          onClick={() => setShortcutsOpen(false)}
        >
          <div
            className="shortcut-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="shortcut-dialog-title"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="shortcut-dialog__header">
              <h2 id="shortcut-dialog-title" className="shortcut-dialog__title">
                Keyboard Shortcuts
              </h2>
              <button
                type="button"
                className="shortcut-dialog__close"
                onClick={() => setShortcutsOpen(false)}
              >
                ESC
              </button>
            </div>
            <ul className="shortcut-dialog__list">
              <li className="shortcut-dialog__item">
                <span>Toggle Recruiter / Clean CV Mode</span>
                <kbd className="kbd-hint">C</kbd>
              </li>
              <li className="shortcut-dialog__item">
                <span>Toggle Drafting Paper / Graphite Theme</span>
                <kbd className="kbd-hint">T</kbd>
              </li>
              <li className="shortcut-dialog__item">
                <span>Open or close this shortcuts reference</span>
                <kbd className="kbd-hint">?</kbd>
              </li>
              <li className="shortcut-dialog__item">
                <span>Close active dialog or menu</span>
                <kbd className="kbd-hint">Esc</kbd>
              </li>
            </ul>
            <p className="shortcut-dialog__note">
              Shortcuts pause automatically while typing in inputs or labs. Direct CV link: ?mode=cv
            </p>
          </div>
        </div>
      )}

      {toast && (
        <div className="status-toast no-print" role="status" aria-live="polite">
          <span className="status-toast__dot" aria-hidden="true" />
          <span>{toast}</span>
        </div>
      )}
    </>
  );
}

export default App;
