#!/usr/bin/env node
/**
 * Zero-dependency Open Graph card generator for oussportfol.cv
 * Renders a 1200x630 PNG to public/og-image.png using locally installed
 * Chrome or Microsoft Edge in headless mode.
 *
 * Usage:
 *   node scripts/generate-og-image.mjs
 *   npm run og
 */

import { execFileSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const ROOT_DIR = resolve(__dirname, '..');
const PUBLIC_OUT = join(ROOT_DIR, 'public', 'og-image.png');
const DIST_DIR = join(ROOT_DIR, 'dist');
const DIST_OUT = join(DIST_DIR, 'og-image.png');

const TARGET_WIDTH = 1200;
const TARGET_HEIGHT = 630;

function findBrowserExecutable() {
  if (process.env.CHROME_PATH && existsSync(process.env.CHROME_PATH)) {
    return process.env.CHROME_PATH;
  }

  const candidates =
    process.platform === 'win32'
      ? [
          join(process.env.PROGRAMFILES || 'C:\\Program Files', 'Google', 'Chrome', 'Application', 'chrome.exe'),
          join(process.env['PROGRAMFILES(X86)'] || 'C:\\Program Files (x86)', 'Google', 'Chrome', 'Application', 'chrome.exe'),
          join(process.env.LOCALAPPDATA || '', 'Google', 'Chrome', 'Application', 'chrome.exe'),
          join(process.env.PROGRAMFILES || 'C:\\Program Files', 'Microsoft', 'Edge', 'Application', 'msedge.exe'),
          join(process.env['PROGRAMFILES(X86)'] || 'C:\\Program Files (x86)', 'Microsoft', 'Edge', 'Application', 'msedge.exe'),
        ]
      : process.platform === 'darwin'
        ? [
            '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
            '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
            '/Applications/Chromium.app/Contents/MacOS/Chromium',
          ]
        : [
            '/usr/bin/google-chrome',
            '/usr/bin/google-chrome-stable',
            '/usr/bin/chromium',
            '/usr/bin/chromium-browser',
            '/usr/bin/microsoft-edge',
          ];

  for (const candidate of candidates) {
    if (candidate && existsSync(candidate)) {
      return candidate;
    }
  }

  throw new Error(
    'No supported headless browser found (Chrome, Chromium, or Microsoft Edge). Set CHROME_PATH to a Chromium-based binary.'
  );
}

function readPngDimensions(filePath) {
  const buf = readFileSync(filePath);
  const pngSig = '89504e470d0a1a0a';
  if (buf.length < 24 || buf.subarray(0, 8).toString('hex') !== pngSig) {
    throw new Error(`Generated file is not a valid PNG: ${filePath}`);
  }
  return {
    width: buf.readUInt32BE(16),
    height: buf.readUInt32BE(20),
  };
}

function buildHtmlTemplate() {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=1200, initial-scale=1.0" />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link
    href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans:wght@400;500;600&family=JetBrains+Mono:wght@400;500;600&family=Space+Grotesk:wght@600;700&display=swap"
    rel="stylesheet"
  />
  <style>
    * {
      box-sizing: border-box;
      margin: 0;
      padding: 0;
    }

    html, body {
      width: 1200px;
      height: 630px;
      overflow: hidden;
      background-color: #F6F4EF;
      color: #14171C;
      font-family: 'IBM Plex Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
      -webkit-font-smoothing: antialiased;
      text-rendering: geometricPrecision;
    }

    .sheet {
      position: relative;
      width: 1200px;
      height: 630px;
      background-color: #F6F4EF;
      background-image:
        linear-gradient(to right, rgba(20, 23, 28, 0.042) 1px, transparent 1px),
        linear-gradient(to bottom, rgba(20, 23, 28, 0.042) 1px, transparent 1px),
        linear-gradient(to right, rgba(20, 23, 28, 0.075) 1px, transparent 1px),
        linear-gradient(to bottom, rgba(20, 23, 28, 0.075) 1px, transparent 1px);
      background-size: 30px 30px, 30px 30px, 150px 150px, 150px 150px;
      padding: 32px;
      display: flex;
    }

    .frame {
      position: relative;
      flex: 1;
      border: 1.5px solid #BFB7A6;
      border-radius: 12px;
      background: rgba(246, 244, 239, 0.72);
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      padding: 34px 40px 30px 40px;
      overflow: hidden;
    }

    /* Corner registration ticks */
    .tick {
      position: absolute;
      width: 12px;
      height: 12px;
      pointer-events: none;
    }
    .tick::before,
    .tick::after {
      content: '';
      position: absolute;
      background: #14171C;
      opacity: 0.35;
    }
    .tick::before { width: 12px; height: 1.5px; top: 5.25px; left: 0; }
    .tick::after  { width: 1.5px; height: 12px; left: 5.25px; top: 0; }
    .tick.tl { top: 10px; left: 10px; }
    .tick.tr { top: 10px; right: 10px; }
    .tick.bl { bottom: 10px; left: 10px; }
    .tick.br { bottom: 10px; right: 10px; }

    /* Top bar */
    .topbar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding-bottom: 22px;
      border-bottom: 1px solid #DDD7CA;
    }

    .brand-row {
      display: flex;
      align-items: center;
      gap: 16px;
    }

    .brand-meta {
      display: flex;
      flex-direction: column;
      gap: 4px;
    }

    .eyebrow {
      font-family: 'JetBrains Mono', Consolas, monospace;
      font-size: 12px;
      font-weight: 600;
      letter-spacing: 0.11em;
      text-transform: uppercase;
      color: #6C7380;
    }

    .brand-sub {
      font-family: 'JetBrains Mono', Consolas, monospace;
      font-size: 13px;
      font-weight: 500;
      color: #434A56;
    }

    .domain-badge {
      display: inline-flex;
      align-items: center;
      gap: 10px;
      padding: 10px 18px;
      background: #FFFFFF;
      border: 1.5px solid #BFB7A6;
      border-radius: 8px;
      font-family: 'JetBrains Mono', Consolas, monospace;
      font-size: 16px;
      font-weight: 600;
      color: #14171C;
      letter-spacing: -0.01em;
      box-shadow: 0 2px 6px rgba(20, 23, 28, 0.05);
    }

    .domain-dot {
      width: 9px;
      height: 9px;
      border-radius: 50%;
      background: #127862;
      box-shadow: 0 0 0 3px rgba(18, 120, 98, 0.16);
    }

    /* Main two-column grid */
    .content {
      display: grid;
      grid-template-columns: 1fr 390px;
      gap: 40px;
      align-items: center;
      flex: 1;
      padding: 20px 0;
    }

    .left-col {
      display: flex;
      flex-direction: column;
      justify-content: center;
      gap: 20px;
    }

    .name {
      font-family: 'Space Grotesk', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
      font-size: 64px;
      font-weight: 700;
      line-height: 1.03;
      letter-spacing: -0.032em;
      color: #14171C;
    }

    .positioning {
      font-size: 27px;
      font-weight: 500;
      line-height: 1.34;
      letter-spacing: -0.012em;
      color: #434A56;
      max-width: 610px;
    }

    .hl-ai {
      color: #1F54A3;
      font-weight: 600;
    }
    .hl-sec {
      color: #127862;
      font-weight: 600;
    }
    .hl-auto {
      color: #C9521E;
      font-weight: 600;
    }

    .credential-strip {
      display: inline-flex;
      align-items: center;
      gap: 12px;
      width: fit-content;
      padding: 11px 16px;
      background: #FFFFFF;
      border: 1px solid #DDD7CA;
      border-left: 3.5px solid #14171C;
      border-radius: 6px;
      font-family: 'JetBrains Mono', Consolas, monospace;
      font-size: 14.5px;
      font-weight: 500;
      color: #14171C;
      box-shadow: 0 1px 2px rgba(20, 23, 28, 0.04);
    }

    .cred-sep {
      color: #8F8879;
      font-weight: 500;
    }

    /* Right column: Architectural Drone-Trajectory Schematic */
    .diagram-card {
      background: #FFFFFF;
      border: 1.5px solid #BFB7A6;
      border-radius: 10px;
      overflow: hidden;
      box-shadow: 0 10px 26px -12px rgba(20, 23, 28, 0.12), 0 1px 2px rgba(20, 23, 28, 0.05);
      display: flex;
      flex-direction: column;
    }

    .diagram-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 9px 14px;
      background: #ECE8DF;
      border-bottom: 1px solid #DDD7CA;
      font-family: 'JetBrains Mono', Consolas, monospace;
      font-size: 11px;
      font-weight: 600;
      letter-spacing: 0.06em;
      color: #434A56;
    }

    .diagram-dots {
      display: flex;
      gap: 6px;
      align-items: center;
    }

    .diagram-dots span {
      width: 7px;
      height: 7px;
      border-radius: 50%;
    }

    .diagram-body {
      padding: 0;
      background: #FAF9F6;
      display: block;
      line-height: 0;
    }

    .diagram-footer {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      border-top: 1px solid #DDD7CA;
      background: #FFFFFF;
    }

    .stat-cell {
      padding: 10px 12px;
      display: flex;
      flex-direction: column;
      gap: 2px;
      border-right: 1px solid #DDD7CA;
    }

    .stat-cell:last-child {
      border-right: none;
    }

    .stat-label {
      font-family: 'JetBrains Mono', Consolas, monospace;
      font-size: 10px;
      font-weight: 500;
      letter-spacing: 0.08em;
      color: #6C7380;
      text-transform: uppercase;
    }

    .stat-val {
      font-family: 'JetBrains Mono', Consolas, monospace;
      font-size: 13.5px;
      font-weight: 600;
      color: #14171C;
    }

    /* Bottom bar */
    .bottombar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding-top: 18px;
      border-top: 1px solid #DDD7CA;
      font-family: 'JetBrains Mono', Consolas, monospace;
      font-size: 12.5px;
      color: #434A56;
    }

    .pillars {
      display: flex;
      align-items: center;
      gap: 22px;
    }

    .pillar {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      font-weight: 500;
    }

    .p-dot {
      width: 8px;
      height: 8px;
      border-radius: 50%;
    }

    .locale {
      color: #6C7380;
      letter-spacing: 0.04em;
    }
  </style>
</head>
<body>
  <div class="sheet">
    <div class="frame">
      <div class="tick tl"></div>
      <div class="tick tr"></div>
      <div class="tick bl"></div>
      <div class="tick br"></div>

      <!-- Top Instrumentation Header -->
      <header class="topbar">
        <div class="brand-row">
          <!-- Exact geometric OBA monogram matching src/components/Monogram.tsx -->
          <svg width="54" height="54" viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
            <rect x="2" y="2" width="60" height="60" rx="10" fill="#14171C" stroke="#394152" stroke-width="2" />
            <line x1="10" y1="48" x2="54" y2="48" stroke="#394152" stroke-width="1.5" />
            <rect x="10" y="17.5" width="12" height="22" rx="6" stroke="#ECEAE2" stroke-width="2.6" />
            <path d="M27.5 17.5H34.5C37.26 17.5 39.2 19.22 39.2 21.8C39.2 23.9 37.8 25.35 35.9 25.8C38.2 26.25 39.8 27.9 39.8 30.35C39.8 33.25 37.6 35.2 34.4 35.2H27.5V17.5Z" stroke="#ECEAE2" stroke-width="2.6" stroke-linejoin="round" />
            <line x1="27.5" y1="26" x2="35.6" y2="26" stroke="#ECEAE2" stroke-width="2.4" />
            <path d="M44 39.5L49.5 18L55 39.5" stroke="#ECEAE2" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" />
            <line x1="46" y1="33" x2="53" y2="33" stroke="#ECEAE2" stroke-width="2.4" />
            <circle cx="13" cy="54" r="2.2" fill="#E87642" />
            <circle cx="21" cy="54" r="2.2" fill="#5E97EB" />
            <circle cx="29" cy="54" r="2.2" fill="#34B89A" />
          </svg>
          <div class="brand-meta">
            <span class="eyebrow">CS PORTFOLIO &amp; RECRUITER CV</span>
            <span class="brand-sub">INTERACTIVE WORKBENCH · ATS PDF READY</span>
          </div>
        </div>

        <div class="domain-badge">
          <span class="domain-dot"></span>
          <span>oussportfol.cv</span>
        </div>
      </header>

      <!-- Main Editorial Content + Vector Trajectory Diagram -->
      <main class="content">
        <div class="left-col">
          <h1 class="name">Oussama Ben Allal</h1>
          <p class="positioning">
            Exploring the intersection of <span class="hl-ai">AI</span>, <span class="hl-sec">Cybersecurity</span> &amp; <span class="hl-auto">Autonomous Systems</span>.
          </p>
          <div class="credential-strip">
            <span>Licence CS (LMD)</span>
            <span class="cred-sep">·</span>
            <span>University of Médéa</span>
            <span class="cred-sep">·</span>
            <span>IELTS 7.0</span>
          </div>
        </div>

        <aside class="diagram-card">
          <div class="diagram-header">
            <span>FIG 01 · AUTONOMOUS TRAJECTORY</span>
            <div class="diagram-dots">
              <span style="background:#C9521E"></span>
              <span style="background:#1F54A3"></span>
              <span style="background:#127862"></span>
            </div>
          </div>

          <div class="diagram-body">
            <svg width="387" height="236" viewBox="0 0 387 236" fill="none" xmlns="http://www.w3.org/2000/svg">
              <!-- Subtle coordinate drafting grid -->
              <defs>
                <pattern id="smallGrid" width="24" height="24" patternUnits="userSpaceOnUse">
                  <path d="M 24 0 L 0 0 0 24" fill="none" stroke="rgba(20,23,28,0.06)" stroke-width="1" />
                </pattern>
                <marker id="arrowBlue" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                  <path d="M 0 1.5 L 8.5 5 L 0 8.5 z" fill="#1F54A3" />
                </marker>
              </defs>
              <rect width="387" height="236" fill="url(#smallGrid)" />

              <!-- Axis reference crosshairs -->
              <line x1="20" y1="208" x2="366" y2="208" stroke="#DDD7CA" stroke-width="1" />
              <line x1="34" y1="20" x2="34" y2="220" stroke="#DDD7CA" stroke-width="1" />
              <text x="352" y="222" fill="#6C7380" font-family="JetBrains Mono, Consolas, monospace" font-size="9">X</text>
              <text x="22" y="28" fill="#6C7380" font-family="JetBrains Mono, Consolas, monospace" font-size="9">Y</text>

              <!-- Target Orbit Zone (Teal) -->
              <circle cx="294" cy="96" r="56" fill="rgba(18,120,98,0.045)" stroke="#127862" stroke-width="1.4" stroke-dasharray="5 4" />
              <circle cx="294" cy="96" r="24" fill="rgba(18,120,98,0.08)" stroke="#127862" stroke-width="1" stroke-dasharray="2 3" />
              <circle cx="294" cy="96" r="4.5" fill="#127862" />
              <line x1="286" y1="96" x2="302" y2="96" stroke="#127862" stroke-width="1.2" />
              <line x1="294" y1="88" x2="294" y2="104" stroke="#127862" stroke-width="1.2" />
              <text x="266" y="166" fill="#127862" font-family="JetBrains Mono, Consolas, monospace" font-size="9.5" font-weight="600">ORBIT LOCK</text>

              <!-- Safety / Obstacle Avoidance Buffer (Orange) -->
              <circle cx="176" cy="144" r="34" fill="rgba(201,82,30,0.075)" stroke="#C9521E" stroke-width="1.3" stroke-dasharray="4 3" />
              <rect x="167" y="135" width="18" height="18" rx="3" fill="#FFFFFF" stroke="#C9521E" stroke-width="1.5" />
              <line x1="171" y1="139" x2="181" y2="149" stroke="#C9521E" stroke-width="1.4" />
              <line x1="181" y1="139" x2="171" y2="149" stroke="#C9521E" stroke-width="1.4" />
              <text x="145" y="191" fill="#C9521E" font-family="JetBrains Mono, Consolas, monospace" font-size="9" font-weight="600">AVOID ZONE</text>

              <!-- Planned Smooth Trajectory Spline (Blue) -->
              <path
                d="M 56 176 C 84 150, 96 74, 152 68 C 194 64, 212 96, 238 96"
                stroke="#1F54A3"
                stroke-width="2.4"
                stroke-linecap="round"
                fill="none"
                marker-end="url(#arrowBlue)"
              />
              <!-- Predicted Orbital Arc Continuation -->
              <path
                d="M 238 96 A 56 56 0 1 1 324 143"
                stroke="#127862"
                stroke-width="2"
                stroke-linecap="round"
                fill="none"
              />

              <!-- Waypoint Nodes -->
              <circle cx="56" cy="176" r="5" fill="#FFFFFF" stroke="#14171C" stroke-width="2" />
              <text x="48" y="196" fill="#434A56" font-family="JetBrains Mono, Consolas, monospace" font-size="9.5" font-weight="600">WP-00</text>

              <circle cx="144" cy="70" r="4.5" fill="#FFFFFF" stroke="#1F54A3" stroke-width="2" />
              <text x="122" y="54" fill="#1F54A3" font-family="JetBrains Mono, Consolas, monospace" font-size="9.5" font-weight="600">WP-01</text>

              <!-- Quadcopter Agent Marker along Spline -->
              <g transform="translate(204, 83) rotate(16)">
                <line x1="-11" y1="-11" x2="11" y2="11" stroke="#14171C" stroke-width="2" stroke-linecap="round" />
                <line x1="11" y1="-11" x2="-11" y2="11" stroke="#14171C" stroke-width="2" stroke-linecap="round" />
                <circle cx="-11" cy="-11" r="4.5" fill="#FAF9F6" stroke="#1F54A3" stroke-width="1.6" />
                <circle cx="11" cy="-11" r="4.5" fill="#FAF9F6" stroke="#C9521E" stroke-width="1.6" />
                <circle cx="-11" cy="11" r="4.5" fill="#FAF9F6" stroke="#1F54A3" stroke-width="1.6" />
                <circle cx="11" cy="11" r="4.5" fill="#FAF9F6" stroke="#C9521E" stroke-width="1.6" />
                <rect x="-4.5" y="-4.5" width="9" height="9" rx="2" fill="#14171C" />
              </g>
              <text x="195" y="54" fill="#14171C" font-family="JetBrains Mono, Consolas, monospace" font-size="9" font-weight="600">UAV · SIM</text>

              <!-- Micro legend top-left -->
              <rect x="44" y="14" width="124" height="22" rx="4" fill="#FFFFFF" stroke="#DDD7CA" stroke-width="1" />
              <text x="53" y="28" fill="#434A56" font-family="JetBrains Mono, Consolas, monospace" font-size="9.5" font-weight="500">PFE CONCEPT · SIM</text>
            </svg>
          </div>

          <div class="diagram-footer">
            <div class="stat-cell">
              <span class="stat-label">Networking</span>
              <span class="stat-val">18 / 20</span>
            </div>
            <div class="stat-cell">
              <span class="stat-label">English</span>
              <span class="stat-val">IELTS 7.0</span>
            </div>
            <div class="stat-cell">
              <span class="stat-label">Licence CS</span>
              <span class="stat-val">2024–2027</span>
            </div>
          </div>
        </aside>
      </main>

      <!-- Bottom Calibration Index Bar -->
      <footer class="bottombar">
        <div class="pillars">
          <span class="pillar"><span class="p-dot" style="background:#1F54A3"></span>01 · AI</span>
          <span class="pillar"><span class="p-dot" style="background:#127862"></span>02 · CYBERSECURITY</span>
          <span class="pillar"><span class="p-dot" style="background:#C9521E"></span>03 · AUTONOMOUS SYSTEMS</span>
        </div>
        <div class="locale">ALGERIA · UTC+1 · AR / EN / FR</div>
      </footer>
    </div>
  </div>
</body>
</html>`;
}

function main() {
  const browser = findBrowserExecutable();
  const tempDir = mkdtempSync(join(tmpdir(), 'oussportfol-og-'));
  const htmlPath = join(tempDir, 'og-card.html');
  const profileDir = join(tempDir, 'chrome-profile');

  try {
    writeFileSync(htmlPath, buildHtmlTemplate(), 'utf8');
    const fileUrl = pathToFileURL(htmlPath).href;

    const args = [
      '--headless=new',
      '--disable-gpu',
      '--no-sandbox',
      '--hide-scrollbars',
      '--force-device-scale-factor=1',
      `--user-data-dir=${profileDir}`,
      `--window-size=${TARGET_WIDTH},${TARGET_HEIGHT}`,
      '--virtual-time-budget=5000',
      `--screenshot=${PUBLIC_OUT}`,
      fileUrl,
    ];

    execFileSync(browser, args, {
      stdio: 'pipe',
      timeout: 30000,
    });

    if (!existsSync(PUBLIC_OUT)) {
      throw new Error(`Browser exited cleanly but did not write ${PUBLIC_OUT}`);
    }

    const { width, height } = readPngDimensions(PUBLIC_OUT);
    const sizeKb = (statSync(PUBLIC_OUT).size / 1024).toFixed(1);

    if (width !== TARGET_WIDTH || height !== TARGET_HEIGHT) {
      throw new Error(
        `Unexpected OG image dimensions: got ${width}x${height}, expected ${TARGET_WIDTH}x${TARGET_HEIGHT}`
      );
    }

    if (existsSync(DIST_DIR)) {
      copyFileSync(PUBLIC_OUT, DIST_OUT);
    }

    console.log(
      `[og] Generated ${PUBLIC_OUT} (${width}x${height}, ${sizeKb} KB) via ${browser}`
    );
  } finally {
    rmSync(tempDir, { recursive: true, force: true });
  }
}

main();
