#!/usr/bin/env node
/**
 * Generates an ATS-friendly, print-ready PDF of Oussama Ben Allal's Recruiter CV
 * directly from the built Vite bundle at `/?mode=cv` using local Chrome or Edge.
 *
 * Output:
 *   - public/Oussama-Ben-Allal-CV.pdf
 *   - dist/Oussama-Ben-Allal-CV.pdf (copied when dist/ already exists)
 *
 * Zero extra npm dependencies required.
 */

import { spawn, spawnSync } from 'node:child_process';
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  statSync,
} from 'node:fs';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const ROOT_DIR = resolve(__dirname, '..');

const PDF_FILENAME = 'Oussama-Ben-Allal-CV.pdf';
const PUBLIC_DIR = join(ROOT_DIR, 'public');
const DIST_DIR = join(ROOT_DIR, 'dist');
const PUBLIC_PDF_PATH = join(PUBLIC_DIR, PDF_FILENAME);
const DIST_PDF_PATH = join(DIST_DIR, PDF_FILENAME);
const VITE_BIN = join(ROOT_DIR, 'node_modules', 'vite', 'bin', 'vite.js');

function findBrowserExecutable() {
  const envOverride = process.env.CHROME_BIN || process.env.EDGE_BIN;
  if (envOverride && existsSync(envOverride)) {
    return envOverride;
  }

  const localAppData = process.env.LOCALAPPDATA || '';
  const programFiles = process.env.ProgramFiles || 'C:\\Program Files';
  const programFilesX86 =
    process.env['ProgramFiles(x86)'] || 'C:\\Program Files (x86)';

  const candidates =
    process.platform === 'win32'
      ? [
          join(programFiles, 'Google', 'Chrome', 'Application', 'chrome.exe'),
          join(
            programFilesX86,
            'Google',
            'Chrome',
            'Application',
            'chrome.exe'
          ),
          localAppData
            ? join(
                localAppData,
                'Google',
                'Chrome',
                'Application',
                'chrome.exe'
              )
            : '',
          join(
            programFilesX86,
            'Microsoft',
            'Edge',
            'Application',
            'msedge.exe'
          ),
          join(programFiles, 'Microsoft', 'Edge', 'Application', 'msedge.exe'),
          localAppData
            ? join(
                localAppData,
                'Microsoft',
                'Edge',
                'Application',
                'msedge.exe'
              )
            : '',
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
    'No local Chrome, Edge, or Chromium executable found. Set CHROME_BIN or EDGE_BIN to your browser binary path.'
  );
}

function getAvailablePort(preferredPort = 4179) {
  return new Promise((resolvePort, rejectPort) => {
    const server = createServer();
    server.unref();
    server.on('error', () => {
      const fallback = createServer();
      fallback.unref();
      fallback.on('error', rejectPort);
      fallback.listen(0, '127.0.0.1', () => {
        const address = fallback.address();
        const port = typeof address === 'object' && address ? address.port : 0;
        fallback.close(() => resolvePort(port));
      });
    });
    server.listen(preferredPort, '127.0.0.1', () => {
      server.close(() => resolvePort(preferredPort));
    });
  });
}

async function waitForServer(url, timeoutMs = 15000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const response = await fetch(url);
      if (response.ok) return;
    } catch {
      // Server not ready yet
    }
    await new Promise((r) => setTimeout(r, 200));
  }
  throw new Error(`Timed out waiting for preview server at ${url}`);
}

function ensureDistBuilt() {
  const distIndex = join(DIST_DIR, 'index.html');
  if (existsSync(distIndex)) return;

  console.log('[export-cv-pdf] dist/ not found; building production bundle...');
  const npmCmd = process.platform === 'win32' ? 'npm.cmd' : 'npm';
  const buildResult = spawnSync(npmCmd, ['run', 'build'], {
    cwd: ROOT_DIR,
    stdio: 'inherit',
  });
  if (buildResult.status !== 0) {
    throw new Error(`Production build failed with exit code ${buildResult.status}`);
  }
}

function inspectPdfMetadata(pdfPath) {
  const bytes = readFileSync(pdfPath);
  const header = bytes.subarray(0, 8).toString('ascii');
  if (!header.startsWith('%PDF-')) {
    throw new Error(`Generated file is not a valid PDF (header: ${header})`);
  }

  const latinText = bytes.toString('latin1');
  const pageMatches = latinText.match(/\/Type\s*\/Page\b(?!s)/g);
  let pageCount = pageMatches ? pageMatches.length : 0;

  if (pageCount === 0) {
    const countMatches = [...latinText.matchAll(/\/Type\s*\/Pages\b[\s\S]{0,200}?\/Count\s+(\d+)/g)];
    if (countMatches.length > 0) {
      pageCount = Math.max(...countMatches.map((m) => Number(m[1])));
    }
  }

  const sizeBytes = statSync(pdfPath).size;
  return { sizeBytes, pageCount };
}

async function main() {
  const browserBin = findBrowserExecutable();
  ensureDistBuilt();

  if (!existsSync(VITE_BIN)) {
    throw new Error(`Vite CLI not found at ${VITE_BIN}. Run npm install first.`);
  }

  mkdirSync(PUBLIC_DIR, { recursive: true });

  const port = await getAvailablePort(4179);
  const targetUrl = `http://127.0.0.1:${port}/?mode=cv`;
  const tmpProfileDir = mkdtempSync(join(tmpdir(), 'oussportfol-pdf-'));

  let previewProc = null;

  try {
    previewProc = spawn(
      process.execPath,
      [VITE_BIN, 'preview', '--port', String(port), '--host', '127.0.0.1', '--strictPort'],
      {
        cwd: ROOT_DIR,
        stdio: ['ignore', 'pipe', 'pipe'],
      }
    );

    let stderrBuffer = '';
    previewProc.stderr?.on('data', (chunk) => {
      stderrBuffer += chunk.toString();
    });

    await waitForServer(targetUrl);

    console.log(`[export-cv-pdf] Printing ${targetUrl} using ${browserBin}`);

    const printArgs = [
      '--headless=new',
      '--disable-gpu',
      '--no-first-run',
      '--no-default-browser-check',
      '--disable-extensions',
      '--no-pdf-header-footer',
      '--virtual-time-budget=6000',
      `--user-data-dir=${tmpProfileDir}`,
      `--print-to-pdf=${PUBLIC_PDF_PATH}`,
      targetUrl,
    ];

    const printResult = spawnSync(browserBin, printArgs, {
      cwd: ROOT_DIR,
      encoding: 'utf8',
      timeout: 30000,
    });

    if (printResult.status !== 0 || !existsSync(PUBLIC_PDF_PATH)) {
      const details = [
        printResult.stderr?.trim(),
        printResult.stdout?.trim(),
        stderrBuffer.trim(),
      ]
        .filter(Boolean)
        .join('\n');
      throw new Error(
        `Headless PDF export failed (exit ${printResult.status}).\n${details}`
      );
    }

    const { sizeBytes, pageCount } = inspectPdfMetadata(PUBLIC_PDF_PATH);

    if (existsSync(DIST_DIR)) {
      copyFileSync(PUBLIC_PDF_PATH, DIST_PDF_PATH);
    }

    const sizeKB = (sizeBytes / 1024).toFixed(1);
    console.log(
      `[export-cv-pdf] Generated ${PUBLIC_PDF_PATH} (${sizeKB} KB, ${pageCount} page${pageCount === 1 ? '' : 's'})`
    );
    if (existsSync(DIST_PDF_PATH)) {
      console.log(`[export-cv-pdf] Synced copy to ${DIST_PDF_PATH}`);
    }
  } finally {
    if (previewProc && !previewProc.killed) {
      previewProc.kill('SIGTERM');
      await new Promise((r) => setTimeout(r, 250));
      if (previewProc.exitCode === null) {
        previewProc.kill('SIGKILL');
      }
    }
    try {
      rmSync(tmpProfileDir, { recursive: true, force: true });
    } catch {
      // Ignore Windows temp file lock cleanup race
    }
  }
}

main().catch((error) => {
  console.error('[export-cv-pdf] Error:', error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
