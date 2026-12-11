import { useMemo, useState } from 'react';
import type { JSX } from 'react';

type CipherMode = 'caesar' | 'xor';
type CaesarDirection = 'encrypt' | 'decrypt';

interface EntropyAnalysis {
  length: number;
  uniqueChars: number;
  poolSize: number;
  keyspaceBits: number;
  shannonPerChar: number;
  shannonTotalBits: number;
  classes: {
    lower: boolean;
    upper: boolean;
    digits: boolean;
    symbols: boolean;
    space: boolean;
    unicode: boolean;
  };
}

interface ByteStep {
  index: number;
  inLabel: string;
  inByte: number;
  keyLabel: string;
  keyByte: number;
  outLabel: string;
  outByte: number;
}

interface FreqItem {
  char: string;
  count: number;
}

const ENTROPY_PRESETS = [
  { label: 'medea2026', value: 'medea2026' },
  { label: 'CorrectHorseBattery', value: 'CorrectHorseBattery' },
  { label: 'k9!vQ2#mP8$z', value: 'k9!vQ2#mP8$z' },
];

const HASH_SCENARIOS = [
  {
    id: 'kdf',
    name: 'Slow KDF (Argon2id / bcrypt)',
    rateLabel: '10^4 guesses/sec',
    log10Rate: 4,
  },
  {
    id: 'gpu',
    name: 'Fast Unsalted Hash (Single GPU)',
    rateLabel: '10^10 guesses/sec',
    log10Rate: 10,
  },
  {
    id: 'cluster',
    name: 'Large Cluster (Fast Hash)',
    rateLabel: '10^12 guesses/sec',
    log10Rate: 12,
  },
];

function analyzeEntropy(input: string): EntropyAnalysis {
  const chars = Array.from(input);
  const length = chars.length;

  const classes = {
    lower: false,
    upper: false,
    digits: false,
    symbols: false,
    space: false,
    unicode: false,
  };

  const counts = new Map<string, number>();

  for (const ch of chars) {
    counts.set(ch, (counts.get(ch) ?? 0) + 1);
    const code = ch.codePointAt(0) ?? 0;
    if (code >= 97 && code <= 122) {
      classes.lower = true;
    } else if (code >= 65 && code <= 90) {
      classes.upper = true;
    } else if (code >= 48 && code <= 57) {
      classes.digits = true;
    } else if (ch === ' ' || ch === '\t') {
      classes.space = true;
    } else if (code >= 33 && code <= 126) {
      classes.symbols = true;
    } else {
      classes.unicode = true;
    }
  }

  let poolSize = 0;
  if (classes.lower) poolSize += 26;
  if (classes.upper) poolSize += 26;
  if (classes.digits) poolSize += 10;
  if (classes.symbols) poolSize += 32;
  if (classes.space) poolSize += 1;
  if (classes.unicode) poolSize += 64;

  const keyspaceBits =
    length > 0 && poolSize > 0 ? length * Math.log2(poolSize) : 0;

  let shannonPerChar = 0;
  if (length > 0) {
    for (const count of counts.values()) {
      const p = count / length;
      shannonPerChar -= p * Math.log2(p);
    }
  }

  return {
    length,
    uniqueChars: counts.size,
    poolSize,
    keyspaceBits,
    shannonPerChar,
    shannonTotalBits: shannonPerChar * length,
    classes,
  };
}

function formatDurationFromKeyspace(
  length: number,
  poolSize: number,
  log10Rate: number
): { text: string; tone: 'weak' | 'neutral' | 'strong' } {
  if (length === 0 || poolSize === 0) {
    return { text: '—', tone: 'neutral' };
  }
  // Average brute-force search visits 50% of R^L
  const log10Guesses = Math.log10(0.5) + length * Math.log10(poolSize);
  const log10Sec = log10Guesses - log10Rate;

  if (log10Sec < -3) {
    return { text: '< 1 ms', tone: 'weak' };
  }
  if (log10Sec < 0) {
    return { text: `${(Math.pow(10, log10Sec) * 1000).toFixed(1)} ms`, tone: 'weak' };
  }
  const sec = log10Sec < 15 ? Math.pow(10, log10Sec) : Number.POSITIVE_INFINITY;
  if (sec < 60) {
    return { text: `${sec.toFixed(1)} sec`, tone: 'weak' };
  }
  if (sec < 3600) {
    return { text: `${(sec / 60).toFixed(1)} min`, tone: 'weak' };
  }
  if (sec < 86400) {
    return { text: `${(sec / 3600).toFixed(1)} hrs`, tone: 'weak' };
  }
  if (sec < 31557600) {
    const days = sec / 86400;
    return { text: `${days.toFixed(1)} days`, tone: days < 30 ? 'weak' : 'neutral' };
  }

  const log10Years = log10Sec - Math.log10(31557600);
  if (log10Years < 3) {
    const yrs = Math.pow(10, log10Years);
    return { text: `${yrs.toFixed(1)} yrs`, tone: yrs >= 100 ? 'strong' : 'neutral' };
  }
  if (log10Years < 6) {
    return { text: `${(Math.pow(10, log10Years) / 1e3).toFixed(1)}k yrs`, tone: 'strong' };
  }
  if (log10Years < 9) {
    return { text: `${(Math.pow(10, log10Years) / 1e6).toFixed(1)}M yrs`, tone: 'strong' };
  }
  if (log10Years < 12) {
    return { text: `${(Math.pow(10, log10Years) / 1e9).toFixed(1)}B yrs`, tone: 'strong' };
  }
  return { text: `~10^${Math.round(log10Years)} yrs`, tone: 'strong' };
}

function toBin8(byteVal: number): string {
  return (byteVal & 0xff).toString(2).padStart(8, '0');
}

function toHex2(byteVal: number): string {
  return (byteVal & 0xff).toString(16).toUpperCase().padStart(2, '0');
}

function formatPrintableByte(byteVal: number): string {
  if (byteVal === 32) return 'SP';
  if (byteVal >= 33 && byteVal <= 126) return String.fromCharCode(byteVal);
  return `0x${toHex2(byteVal)}`;
}

function topLetterFrequencies(text: string): FreqItem[] {
  const counts = new Map<string, number>();
  for (const ch of text.toUpperCase()) {
    if (ch >= 'A' && ch <= 'Z') {
      counts.set(ch, (counts.get(ch) ?? 0) + 1);
    }
  }
  return Array.from(counts.entries())
    .map(([char, count]) => ({ char, count }))
    .sort((a, b) => b.count - a.count || a.char.localeCompare(b.char))
    .slice(0, 8);
}

export function SecurityLab(): JSX.Element {
  // Panel A: Entropy Estimator
  const [sampleText, setSampleText] = useState<string>('medea2026');
  const entropy = useMemo(() => analyzeEntropy(sampleText), [sampleText]);

  // Panel B: Cipher Pipeline
  const [cipherMode, setCipherMode] = useState<CipherMode>('caesar');
  const [plainText, setPlainText] = useState<string>('SYSTEMS 2026');
  const [caesarShift, setCaesarShift] = useState<number>(7);
  const [caesarDir, setCaesarDir] = useState<CaesarDirection>('encrypt');
  const [xorKey, setXorKey] = useState<string>('KEY');

  const cipherResult = useMemo(() => {
    const encoder = new TextEncoder();
    const steps: ByteStep[] = [];
    let outputText = '';
    const hexParts: string[] = [];

    if (cipherMode === 'caesar') {
      const signedShift = caesarDir === 'encrypt' ? caesarShift : (26 - caesarShift) % 26;
      const chars = Array.from(plainText);

      chars.forEach((ch, idx) => {
        const code = ch.charCodeAt(0) & 0xff;
        let outChar = ch;
        let outCode = code;

        if (code >= 65 && code <= 90) {
          outCode = ((code - 65 + signedShift) % 26) + 65;
          outChar = String.fromCharCode(outCode);
        } else if (code >= 97 && code <= 122) {
          outCode = ((code - 97 + signedShift) % 26) + 97;
          outChar = String.fromCharCode(outCode);
        }

        outputText += outChar;
        hexParts.push(toHex2(outCode));
        steps.push({
          index: idx,
          inLabel: ch === ' ' ? 'SP' : ch,
          inByte: code,
          keyLabel: `${caesarDir === 'encrypt' ? '+' : '-'}${caesarShift}`,
          keyByte: signedShift,
          outLabel: outChar === ' ' ? 'SP' : outChar,
          outByte: outCode,
        });
      });
    } else {
      const textBytes = encoder.encode(plainText);
      const effectiveKey = xorKey.length > 0 ? xorKey : 'K';
      const keyBytes = encoder.encode(effectiveKey);

      for (let i = 0; i < textBytes.length; i += 1) {
        const inB = textBytes[i];
        const kB = keyBytes[i % keyBytes.length];
        const outB = inB ^ kB;
        outputText += outB >= 32 && outB <= 126 ? String.fromCharCode(outB) : '·';
        hexParts.push(toHex2(outB));
        steps.push({
          index: i,
          inLabel: formatPrintableByte(inB),
          inByte: inB,
          keyLabel: formatPrintableByte(kB),
          keyByte: kB,
          outLabel: formatPrintableByte(outB),
          outByte: outB,
        });
      }
    }

    return {
      outputText,
      hexStream: hexParts.join(' '),
      steps,
      inFreq: topLetterFrequencies(plainText),
      outFreq: topLetterFrequencies(outputText),
    };
  }, [cipherMode, plainText, caesarShift, caesarDir, xorKey]);

  const maxFreq = Math.max(
    1,
    ...cipherResult.inFreq.map((f) => f.count),
    ...cipherResult.outFreq.map((f) => f.count)
  );

  const bitsTone =
    entropy.keyspaceBits < 45
      ? 'wb-metric-value--orange'
      : entropy.keyspaceBits >= 72
        ? 'wb-metric-value--teal'
        : 'wb-metric-value--blue';

  return (
    <div>
      <div className="wb-honesty-banner" role="note">
        <span className="wb-honesty-badge">Client-Side Math</span>
        <span>
          Educational fundamentals lab — client-side math only, no data leaves your
          browser. Use sample test strings, never real passwords.
        </span>
      </div>

      <div className="wb-sec-grid">
        {/* Panel A: Shannon Entropy & Keyspace Estimator */}
        <section className="wb-sec-card" aria-labelledby="wb-entropy-heading">
          <div className="wb-sec-card-header">
            <h3 id="wb-entropy-heading" className="wb-sec-card-title">
              A. Shannon Entropy &amp; Keyspace Estimator
            </h3>
            <span className="wb-mono-label">H = L &middot; log2(R)</span>
          </div>

          <div className="wb-field-group">
            <div className="wb-field-label-row">
              <label htmlFor="wb-entropy-input" className="wb-mono-label">
                Sample String
              </label>
              <span className="wb-mono-label">
                L = {entropy.length} chars ({entropy.uniqueChars} unique)
              </span>
            </div>
            <input
              id="wb-entropy-input"
              type="text"
              className="wb-input"
              value={sampleText}
              maxLength={64}
              spellCheck={false}
              autoComplete="off"
              placeholder="Enter a sample string..."
              onChange={(e) => setSampleText(e.target.value)}
            />
            <div className="wb-presets" role="group" aria-label="Entropy sample presets">
              {ENTROPY_PRESETS.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  className={`wb-btn wb-btn--sm ${
                    sampleText === preset.value ? 'wb-btn--active' : ''
                  }`}
                  onClick={() => setSampleText(preset.value)}
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          <div className="wb-class-pills" aria-label="Detected character classes">
            <span
              className={`wb-class-pill ${
                entropy.classes.lower ? 'wb-class-pill--on' : ''
              }`}
            >
              a-z (26)
            </span>
            <span
              className={`wb-class-pill ${
                entropy.classes.upper ? 'wb-class-pill--on' : ''
              }`}
            >
              A-Z (26)
            </span>
            <span
              className={`wb-class-pill ${
                entropy.classes.digits ? 'wb-class-pill--on' : ''
              }`}
            >
              0-9 (10)
            </span>
            <span
              className={`wb-class-pill ${
                entropy.classes.symbols ? 'wb-class-pill--on' : ''
              }`}
            >
              sym (32)
            </span>
            {entropy.classes.space && (
              <span className="wb-class-pill wb-class-pill--on">space (1)</span>
            )}
            {entropy.classes.unicode && (
              <span className="wb-class-pill wb-class-pill--on">unicode (+64)</span>
            )}
          </div>

          <div className="wb-metrics-grid">
            <div className="wb-metric-tile">
              <span className="wb-mono-label">Character Pool (R)</span>
              <span className="wb-metric-value">{entropy.poolSize}</span>
              <span className="wb-metric-sub">active alphabet size</span>
            </div>
            <div className="wb-metric-tile">
              <span className="wb-mono-label">Keyspace Entropy</span>
              <span className={`wb-metric-value ${bitsTone}`}>
                {entropy.keyspaceBits.toFixed(1)} bits
              </span>
              <span className="wb-metric-sub">
                exact log2({entropy.poolSize || 0}^{entropy.length})
              </span>
            </div>
            <div className="wb-metric-tile">
              <span className="wb-mono-label">Shannon / Char</span>
              <span className="wb-metric-value wb-metric-value--blue">
                {entropy.shannonPerChar.toFixed(2)} b/ch
              </span>
              <span className="wb-metric-sub">observed &minus;&Sigma; p log2(p)</span>
            </div>
            <div className="wb-metric-tile">
              <span className="wb-mono-label">Empirical Total</span>
              <span className="wb-metric-value">
                {entropy.shannonTotalBits.toFixed(1)} bits
              </span>
              <span className="wb-metric-sub">penalizes repeated chars</span>
            </div>
          </div>

          <div className="wb-crack-table">
            <span className="wb-mono-label">
              Illustrative Offline Search (50% of R^L)
            </span>
            {HASH_SCENARIOS.map((sc) => {
              const est = formatDurationFromKeyspace(
                entropy.length,
                entropy.poolSize,
                sc.log10Rate
              );
              const toneClass =
                est.tone === 'weak'
                  ? 'wb-crack-time--weak'
                  : est.tone === 'strong'
                    ? 'wb-crack-time--strong'
                    : '';
              return (
                <div key={sc.id} className="wb-crack-row">
                  <span className="wb-crack-scenario">
                    {sc.name}
                    <span className="wb-crack-rate">{sc.rateLabel}</span>
                  </span>
                  <span className={`wb-crack-time ${toneClass}`}>{est.text}</span>
                </div>
              );
            })}
            <p className="wb-note-small">
              Assumption: uniform brute-force over the full pool R^L with no dictionary
              or mutation rules. Predictable words/years (like &ldquo;medea2026&rdquo;)
              fall far faster to real wordlist attacks.
            </p>
          </div>
        </section>

        {/* Panel B: Interactive Cipher Pipeline */}
        <section className="wb-sec-card" aria-labelledby="wb-cipher-heading">
          <div className="wb-sec-card-header">
            <h3 id="wb-cipher-heading" className="wb-sec-card-title">
              B. Interactive Cipher Pipeline
            </h3>
            <div className="wb-segmented" role="group" aria-label="Cipher algorithm">
              <button
                type="button"
                className="wb-seg-btn wb-seg-btn--blue"
                aria-pressed={cipherMode === 'caesar'}
                onClick={() => setCipherMode('caesar')}
              >
                Caesar Shift
              </button>
              <button
                type="button"
                className="wb-seg-btn wb-seg-btn--blue"
                aria-pressed={cipherMode === 'xor'}
                onClick={() => setCipherMode('xor')}
              >
                Bytewise XOR
              </button>
            </div>
          </div>

          <div className="wb-cipher-controls">
            <div className="wb-field-group">
              <label htmlFor="wb-cipher-input" className="wb-mono-label">
                Input Text (max 28 chars)
              </label>
              <input
                id="wb-cipher-input"
                type="text"
                className="wb-input"
                value={plainText}
                maxLength={28}
                spellCheck={false}
                autoComplete="off"
                onChange={(e) => setPlainText(e.target.value)}
              />
            </div>

            {cipherMode === 'caesar' ? (
              <div className="wb-field-group">
                <div className="wb-field-label-row">
                  <label htmlFor="wb-caesar-shift" className="wb-mono-label">
                    Shift (k = {caesarShift})
                  </label>
                  <button
                    type="button"
                    className="wb-btn wb-btn--sm"
                    onClick={() =>
                      setCaesarDir((d) => (d === 'encrypt' ? 'decrypt' : 'encrypt'))
                    }
                  >
                    {caesarDir === 'encrypt' ? '+k Enc' : '-k Dec'}
                  </button>
                </div>
                <div className="wb-range-row">
                  <input
                    id="wb-caesar-shift"
                    type="range"
                    className="wb-range"
                    min={0}
                    max={25}
                    value={caesarShift}
                    onChange={(e) => setCaesarShift(Number(e.target.value))}
                  />
                </div>
              </div>
            ) : (
              <div className="wb-field-group">
                <label htmlFor="wb-xor-key" className="wb-mono-label">
                  Repeating ASCII Key
                </label>
                <input
                  id="wb-xor-key"
                  type="text"
                  className="wb-input"
                  value={xorKey}
                  maxLength={10}
                  spellCheck={false}
                  autoComplete="off"
                  placeholder="KEY"
                  onChange={(e) => setXorKey(e.target.value)}
                />
              </div>
            )}
          </div>

          <div className="wb-cipher-output" aria-live="polite">
            <span className="wb-mono-label">
              {cipherMode === 'caesar'
                ? 'Transformed Output'
                : 'Printable Preview · Hex Bytes'}
            </span>
            <div className="wb-cipher-result">
              {cipherResult.outputText || '—'}
            </div>
            <div className="wb-cipher-hex">
              HEX: {cipherResult.hexStream || '—'}
            </div>
          </div>

          <div className="wb-field-group">
            <span className="wb-mono-label">
              {cipherMode === 'caesar'
                ? 'Character -> Binary Transformation'
                : 'Byte-by-Byte XOR (In ^ Key = Out)'}
            </span>
            <div className="wb-byte-strip">
              {cipherResult.steps.slice(0, 12).map((st) => (
                <div key={st.index} className="wb-byte-cell">
                  <div className="wb-byte-pair">
                    <span>{st.inLabel}</span>
                    <span className="wb-byte-arrow">
                      {cipherMode === 'caesar' ? st.keyLabel : `^ ${st.keyLabel}`}
                    </span>
                    <span>{st.outLabel}</span>
                  </div>
                  <span className="wb-byte-bits">in: {toBin8(st.inByte)}</span>
                  {cipherMode === 'xor' && (
                    <span className="wb-byte-bits">ky: {toBin8(st.keyByte)}</span>
                  )}
                  <span className="wb-byte-bits">out:{toBin8(st.outByte)}</span>
                </div>
              ))}
              {cipherResult.steps.length === 0 && (
                <p className="wb-note-small">Type text above to inspect byte steps.</p>
              )}
            </div>
          </div>

          <div className="wb-freq-box">
            <span className="wb-mono-label">
              Letter Frequency Distribution (Input vs Output)
            </span>
            {cipherMode === 'caesar' && cipherResult.inFreq.length > 0 ? (
              <div className="wb-freq-compare">
                <div>
                  <span className="wb-mono-label">Plaintext</span>
                  <div className="wb-freq-bars" aria-label="Plaintext letter frequency">
                    {cipherResult.inFreq.map((item) => (
                      <div key={item.char} className="wb-freq-col">
                        <div
                          className="wb-freq-bar"
                          style={{ height: `${Math.round((item.count / maxFreq) * 28)}px` }}
                          title={`${item.char}: ${item.count}`}
                        />
                        <span className="wb-freq-char">{item.char}</span>
                      </div>
                    ))}
                  </div>
                </div>
                <div>
                  <span className="wb-mono-label">Ciphertext (identical shape)</span>
                  <div className="wb-freq-bars" aria-label="Ciphertext letter frequency">
                    {cipherResult.outFreq.map((item) => (
                      <div key={item.char} className="wb-freq-col">
                        <div
                          className="wb-freq-bar wb-freq-bar--out"
                          style={{ height: `${Math.round((item.count / maxFreq) * 28)}px` }}
                          title={`${item.char}: ${item.count}`}
                        />
                        <span className="wb-freq-char">{item.char}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <p className="wb-note-small">
                {cipherMode === 'xor'
                  ? 'XOR is self-inverse ((M ^ K) ^ K = M), but repeating a short key leaks key length via periodic byte patterns and crib dragging.'
                  : 'Enter letters A–Z to observe how monoalphabetic substitution preserves exact bar heights.'}
              </p>
            )}
            <p className="wb-note-small">
              Why classical ciphers fail: monoalphabetic shifts preserve exact letter
              frequencies, and repeating-key XOR exposes structure. Production systems
              rely on modern authenticated encryption (e.g., AES-GCM or
              ChaCha20-Poly1305) with unique nonces.
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}
