import { useMemo, useState } from 'react';
import type { JSX } from 'react';

type TokenType = 'MOT_CLE' | 'NOMBRE' | 'FIN' | 'IDENT' | 'OP' | 'INCONNU';

interface Token {
  index: number;
  type: TokenType;
  lexeme: string;
  line: number;
  col: number;
  endCol: number;
}

interface LexResult {
  tokens: Token[];
  trailingTokens: Token[];
  finToken: Token | null;
  counts: Record<TokenType, number>;
}

const KEYWORDS = new Set<string>([
  'si',
  'alors',
  'sinon',
  'tantque',
  'pour',
  'faire',
  'afficher',
  'lire',
  'debut',
  'jusqua',
]);

const TWO_CHAR_OPS = new Set<string>(['==', '!=', '<=', '>=', ':=', '<>']);
const ONE_CHAR_OPS = new Set<string>([
  '=',
  '+',
  '-',
  '*',
  '/',
  '<',
  '>',
  '(',
  ')',
  ',',
  ';',
]);

const TOKEN_TYPES: TokenType[] = [
  'MOT_CLE',
  'NOMBRE',
  'FIN',
  'IDENT',
  'OP',
  'INCONNU',
];

const LEXER_PRESETS = [
  {
    label: 'Conditional',
    code: 'si x = 42 alors afficher 18 fin',
  },
  {
    label: 'Loop',
    code: 'pour i = 0 jusqua 10 faire somme = 20 fin',
  },
  {
    label: 'Trailing after FIN',
    code: 'debut\nlire n\nsi n >= 10.5 alors afficher n sinon afficher 0 fin\nafficher 999',
  },
  {
    label: 'Unknown Symbols',
    code: 'tantque x != 3.14 faire x = x + 1 @ # fin',
  },
];

function isAsciiLetter(ch: string): boolean {
  const code = ch.charCodeAt(0);
  return (code >= 65 && code <= 90) || (code >= 97 && code <= 122) || ch === '_';
}

function isAsciiDigit(ch: string): boolean {
  const code = ch.charCodeAt(0);
  return code >= 48 && code <= 57;
}

function tokenizeSource(source: string): LexResult {
  const tokens: Token[] = [];
  const trailingTokens: Token[] = [];
  let finToken: Token | null = null;
  const counts: Record<TokenType, number> = {
    MOT_CLE: 0,
    NOMBRE: 0,
    FIN: 0,
    IDENT: 0,
    OP: 0,
    INCONNU: 0,
  };

  let i = 0;
  let line = 1;
  let col = 1;
  let tokenIndex = 1;

  while (i < source.length) {
    const ch = source[i];

    // Whitespace handling
    if (ch === '\r') {
      if (source[i + 1] === '\n') {
        i += 2;
      } else {
        i += 1;
      }
      line += 1;
      col = 1;
      continue;
    }
    if (ch === '\n') {
      i += 1;
      line += 1;
      col = 1;
      continue;
    }
    if (ch === ' ' || ch === '\t') {
      i += 1;
      col += 1;
      continue;
    }

    const startCol = col;
    let type: TokenType;
    let lexeme: string;

    if (isAsciiLetter(ch)) {
      const start = i;
      while (i < source.length && (isAsciiLetter(source[i]) || isAsciiDigit(source[i]))) {
        i += 1;
        col += 1;
      }
      lexeme = source.slice(start, i);
      const lower = lexeme.toLowerCase();
      if (lower === 'fin') {
        type = 'FIN';
      } else if (KEYWORDS.has(lower)) {
        type = 'MOT_CLE';
      } else {
        type = 'IDENT';
      }
    } else if (isAsciiDigit(ch)) {
      const start = i;
      while (i < source.length && isAsciiDigit(source[i])) {
        i += 1;
        col += 1;
      }
      if (
        i < source.length &&
        source[i] === '.' &&
        i + 1 < source.length &&
        isAsciiDigit(source[i + 1])
      ) {
        i += 1;
        col += 1;
        while (i < source.length && isAsciiDigit(source[i])) {
          i += 1;
          col += 1;
        }
      }
      lexeme = source.slice(start, i);
      type = 'NOMBRE';
    } else if (i + 1 < source.length && TWO_CHAR_OPS.has(source.slice(i, i + 2))) {
      lexeme = source.slice(i, i + 2);
      type = 'OP';
      i += 2;
      col += 2;
    } else if (ONE_CHAR_OPS.has(ch)) {
      lexeme = ch;
      type = 'OP';
      i += 1;
      col += 1;
    } else {
      lexeme = ch;
      type = 'INCONNU';
      i += 1;
      col += 1;
    }

    const token: Token = {
      index: tokenIndex,
      type,
      lexeme,
      line,
      col: startCol,
      endCol: col - 1,
    };
    tokenIndex += 1;

    if (finToken !== null) {
      trailingTokens.push(token);
    } else {
      tokens.push(token);
      counts[type] += 1;
      if (type === 'FIN') {
        finToken = token;
      }
    }
  }

  return { tokens, trailingTokens, finToken, counts };
}

export function LexerLab(): JSX.Element {
  const [source, setSource] = useState<string>(LEXER_PRESETS[0].code);
  const [filterType, setFilterType] = useState<TokenType | 'ALL'>('ALL');
  const [selectedIndex, setSelectedIndex] = useState<number | null>(1);

  const result = useMemo(() => tokenizeSource(source), [source]);

  const visibleTokens = useMemo(() => {
    if (filterType === 'ALL') return result.tokens;
    return result.tokens.filter((t) => t.type === filterType);
  }, [result.tokens, filterType]);

  const inspectedToken = useMemo(() => {
    if (selectedIndex !== null) {
      const found = result.tokens.find((t) => t.index === selectedIndex);
      if (found) return found;
    }
    return result.tokens[0] ?? null;
  }, [result.tokens, selectedIndex]);

  const lineCount = source.length === 0 ? 1 : source.split(/\r\n|\r|\n/).length;

  return (
    <div>
      <div className="wb-honesty-banner" role="note">
        <span className="wb-honesty-badge">Coursework Inspired</span>
        <span>
          Inspired by university Python coursework (lexical analyzer handling{' '}
          <code>MOT_CLE</code>, <code>NOMBRE</code>, and <code>FIN</code> terminator) —
          interactive TypeScript re-implementation for browser exploration.
        </span>
      </div>

      <div className="wb-lexer-layout">
        <div className="wb-lexer-editor">
          <div className="wb-field-group">
            <div className="wb-field-label-row">
              <label htmlFor="wb-lexer-source" className="wb-mono-label">
                Source Input
              </label>
              <span className="wb-mono-label">
                {lineCount} {lineCount === 1 ? 'line' : 'lines'} &middot; {source.length} chars
              </span>
            </div>
            <textarea
              id="wb-lexer-source"
              className="wb-textarea"
              value={source}
              spellCheck={false}
              rows={5}
              placeholder="e.g. si x = 42 alors afficher 18 fin"
              onChange={(e) => setSource(e.target.value)}
            />
          </div>

          <div className="wb-field-group">
            <span className="wb-mono-label">Quick Presets</span>
            <div className="wb-presets" role="group" aria-label="Lexer code presets">
              {LEXER_PRESETS.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  className={`wb-btn wb-btn--sm ${
                    source === preset.code ? 'wb-btn--active' : ''
                  }`}
                  onClick={() => {
                    setSource(preset.code);
                    setFilterType('ALL');
                    setSelectedIndex(1);
                  }}
                >
                  {preset.label}
                </button>
              ))}
              <button
                type="button"
                className="wb-btn wb-btn--sm"
                onClick={() => {
                  setSource('');
                  setFilterType('ALL');
                  setSelectedIndex(null);
                }}
              >
                Clear
              </button>
            </div>
          </div>

          <div className="wb-lexer-spec">
            <span className="wb-mono-label">Lexical Rules</span>
            <p className="wb-note-small">
              <strong>MOT_CLE:</strong> si, alors, sinon, tantque, pour, faire,
              afficher, lire, debut, jusqua
            </p>
            <p className="wb-note-small">
              <strong>NOMBRE:</strong> integers &amp; decimals (e.g. 42, 10.5) &middot;{' '}
              <strong>FIN:</strong> halts active scan and flags trailing tokens &middot;{' '}
              <strong>IDENT / OP / INCONNU</strong>
            </p>
          </div>
        </div>

        <div className="wb-lexer-output">
          <div className="wb-lexer-summary">
            <div className="wb-lexer-counts" role="group" aria-label="Filter tokens by type">
              <button
                type="button"
                className="wb-count-chip"
                aria-pressed={filterType === 'ALL'}
                onClick={() => setFilterType('ALL')}
              >
                ALL ({result.tokens.length})
              </button>
              {TOKEN_TYPES.map((tType) => (
                <button
                  key={tType}
                  type="button"
                  className="wb-count-chip"
                  aria-pressed={filterType === tType}
                  onClick={() =>
                    setFilterType((prev) => (prev === tType ? 'ALL' : tType))
                  }
                >
                  {tType} ({result.counts[tType]})
                </button>
              ))}
            </div>

            <span
              className={`wb-fin-status ${
                result.finToken ? 'wb-fin-status--ok' : 'wb-fin-status--missing'
              }`}
            >
              {result.finToken
                ? `HALTED AT FIN (${result.finToken.line}:${result.finToken.col})`
                : 'NO FIN TERMINATOR'}
            </span>
          </div>

          <div className="wb-token-stream" aria-label="Tokenized output stream" aria-live="polite">
            {visibleTokens.length === 0 ? (
              <p className="wb-note-small">
                {result.tokens.length === 0
                  ? 'Enter source code on the left to stream tokens.'
                  : `No tokens of type ${filterType} in active stream.`}
              </p>
            ) : (
              visibleTokens.map((tok) => {
                const isSelected = inspectedToken?.index === tok.index;
                return (
                  <button
                    key={tok.index}
                    type="button"
                    className={`wb-token-pill wb-token--${tok.type} ${
                      isSelected ? 'wb-token-pill--selected' : ''
                    }`}
                    onClick={() => setSelectedIndex(tok.index)}
                  >
                    <span className="wb-token-type">{tok.type}</span>
                    <span className="wb-token-lexeme">{tok.lexeme}</span>
                    <span className="wb-token-pos">
                      {tok.line}:{tok.col}
                    </span>
                  </button>
                );
              })
            )}
          </div>

          {inspectedToken && (
            <div className="wb-token-inspector" aria-label="Selected token details">
              <span>
                Token <strong>#{inspectedToken.index}</strong> &middot; Type{' '}
                <strong>{inspectedToken.type}</strong> &middot; Lexeme{' '}
                <strong>&ldquo;{inspectedToken.lexeme}&rdquo;</strong>
              </span>
              <span>
                Span: line {inspectedToken.line}, col {inspectedToken.col}
                {inspectedToken.endCol > inspectedToken.col
                  ? `–${inspectedToken.endCol}`
                  : ''}{' '}
                (len {inspectedToken.lexeme.length})
              </span>
            </div>
          )}

          {result.trailingTokens.length > 0 && result.finToken && (
            <div className="wb-trailing-box" role="alert">
              <div className="wb-trailing-header">
                TRAILING INPUT FLAGGED AFTER FIN ({result.finToken.line}:
                {result.finToken.col}) — {result.trailingTokens.length}{' '}
                {result.trailingTokens.length === 1 ? 'token' : 'tokens'} ignored
              </div>
              <div className="wb-trailing-pills">
                {result.trailingTokens.map((tok) => (
                  <span key={tok.index} className="wb-trailing-pill">
                    {tok.type}: &ldquo;{tok.lexeme}&rdquo; ({tok.line}:{tok.col})
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
