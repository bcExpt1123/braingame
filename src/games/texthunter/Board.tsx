import { useEffect, useRef, type CSSProperties, type MouseEvent } from 'react';
import { inSpan, passageById, passageTokens, summarize, type Round, type RoundResult, type TextHunterState, type Token } from './engine';

export type Phase = 'brief' | 'hunt' | 'result' | 'done';

interface Props {
  state: TextHunterState;
  phase: Phase;
  elapsed: number;
  limitMs: number;
  last: RoundResult | null;
  miss: { i: number; key: number } | null;
  started: boolean;
  paused: boolean;
  won: boolean;
  onGo: () => void;
  onTap: (i: number) => void;
}

function Page({ tokens, round, wrong, reveal, miss, paused, onTap }: { tokens: Token[]; round: Round; wrong: number[]; reveal: 'found' | 'missed' | null; miss: Props['miss']; paused: boolean; onTap: (i: number) => void }) {
  const click = (e: MouseEvent<HTMLDivElement>) => {
    const el = (e.target as HTMLElement).closest<HTMLElement>('[data-i]');
    if (el) onTap(Number(el.dataset.i));
  };
  const paras: { tokens: { t: Token; i: number }[] }[] = [];
  tokens.forEach((t, i) => {
    (paras[t.para] ??= { tokens: [] }).tokens.push({ t, i });
  });
  return (
    <div className={`th-page${paused ? ' is-paused' : ''}${reveal ? ' is-revealed' : ''}`} onClick={click}>
      {paras.map((p, pi) => (
        <p key={pi}>
          {p.tokens.map(({ t, i }) => {
            const answer = reveal && inSpan(round, i);
            const cls = answer ? ` is-answer is-${reveal}` : wrong.includes(i) ? ' is-wrong' : '';
            return (
              <span key={i}>
                {t.br && <br />}
                <span data-i={i} className={`th-word${cls}`} key={miss?.i === i ? `${i}-${miss.key}` : i}>
                  {t.text}
                </span>{' '}
              </span>
            );
          })}
        </p>
      ))}
    </div>
  );
}

export function Board({ state, phase, elapsed, limitMs, last, miss, started, paused, won, onGo, onTap }: Props) {
  const goRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (phase === 'brief' && started) goRef.current?.focus({ preventScroll: true });
  }, [phase, started]);

  const idx = phase === 'result' ? state.results.length - 1 : state.results.length;
  const round = state.rounds[idx];
  const sum = summarize(state.results);
  if (!state.rounds.length) return <div className="th-board">No passages for these settings.</div>;
  const passage = round ? passageById(round.passageId) : undefined;
  const tokens = passage ? passageTokens(passage) : [];
  const n = Math.min(idx + 1, state.rounds.length);

  return (
    <div className={`th-board${won ? ' is-won' : ''}`}>
      <div className="th-top">
        <span className="qm-chip">Round {n}/{state.rounds.length}</span>
        <span className="qm-chip">✓ {sum.finds}</span>
        {sum.wrongTaps + state.wrong.length > 0 && <span className="qm-chip">✗ {sum.wrongTaps + state.wrong.length}</span>}
      </div>

      {started && !won && round && (phase === 'hunt' || phase === 'result') && (
        <div className={`th-target is-${round.kind}`}>
          <span className="th-kind">{round.kind === 'fact' ? 'Find the answer' : 'Find'}</span>
          <strong>{round.prompt}</strong>
        </div>
      )}
      {started && !won && phase === 'hunt' && round && (
        <div className="th-clock" aria-hidden>
          <span className="th-clock-fill" style={{ width: `${Math.min(100, (elapsed / (limitMs || 2 * round.parMs)) * 100)}%` }} />
          <span className="th-par" style={{ left: `${Math.min(100, (round.parMs / (limitMs || 2 * round.parMs)) * 100)}%` }} title="Par" />
        </div>
      )}

      <div className="th-card">
        {!started && (
          <div className="th-intro">
            <p>You get a question or a word to find, then a page of text. Tap the word that answers it as fast as you can.</p>
            <p className="muted small">Any word of the answer counts. Wrong taps cost points.</p>
          </div>
        )}
        {started && !won && phase === 'brief' && round && (
          <div className="th-brief">
            <p className="muted small">
              Round {n} of {state.rounds.length} · {passage?.title}
            </p>
            <span className={`th-kind is-${round.kind}`}>{round.kind === 'fact' ? 'Find the answer to' : 'Find this word'}</span>
            <h3 className="th-prompt">{round.prompt}</h3>
            <button ref={goRef} type="button" className="btn primary" onClick={onGo}>
              Show the page
            </button>
          </div>
        )}
        {started && !won && (phase === 'hunt' || phase === 'result') && round && (
          <>
            <h3 className="th-title">{passage?.title}</h3>
            <Page
              tokens={tokens}
              round={round}
              wrong={phase === 'hunt' ? state.wrong : []}
              reveal={phase === 'result' && last ? (last.found ? 'found' : 'missed') : null}
              miss={miss}
              paused={paused}
              onTap={onTap}
            />
          </>
        )}
        {won && (
          <div className="th-done">
            <div className="qm-done">
              {sum.finds}/{sum.rounds}
              <small>found{sum.finds ? ` · median ${(sum.medianMs / 1000).toFixed(1)} s` : ''}</small>
            </div>
            <ol className="th-results">
              {state.results.map((r, i) => (
                <li key={i} style={{ '--i': i } as CSSProperties} className={r.found ? (r.ms <= r.parMs ? 'is-par' : 'is-found') : 'is-missed'}>
                  <span className="th-r-prompt">{state.rounds[i].prompt}</span>
                  <span className="qm-chip">{r.found ? `${(r.ms / 1000).toFixed(1)} s` : 'missed'}</span>
                  {r.wrongTaps > 0 && <span className="qm-chip">✗ {r.wrongTaps}</span>}
                </li>
              ))}
            </ol>
            <p className="muted small">
              {sum.underPar} under par · {sum.wrongTaps} wrong tap{sum.wrongTaps === 1 ? '' : 's'}
            </p>
          </div>
        )}
      </div>
      {phase === 'result' && last && !won && (
        <p className={`th-flash${last.found ? ' is-ok' : ' is-bad'}`} aria-live="polite">
          {last.found
            ? `✓ Found in ${(last.ms / 1000).toFixed(1)} s${last.ms <= last.parMs ? ' · under par' : ''} · +${50 + last.bonus}`
            : `Time’s up: the answer was “${round?.answer}”.`}
        </p>
      )}
      <p className="th-hint muted small" hidden={won || !started || phase === 'result'}>
        {phase === 'brief' ? 'Enter: show the page' : 'Tap the word.'}
      </p>
    </div>
  );
}
