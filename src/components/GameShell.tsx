import { Suspense, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CATEGORIES } from '../core/games/categories';
import type { GameDefinition } from '../core/games/types';
import { useGameSettings } from '../core/games/useGameSettings';
import { useGameSession } from '../core/session/useGameSession';
import { SHELL_KEYS, useShellShortcuts } from '../core/session/shortcuts';
import { formatDuration } from '../core/utils/format';
import { BestScores } from './BestScores';
import { Confetti } from './Confetti';
import { ControlBar } from './ControlBar';
import { Loading } from './Loading';
import { LogPanel } from './LogPanel';
import { ScoreCard } from './ScoreCard';
import { ScoreHistory } from './ScoreHistory';

type PlayMode = 'solo' | 'local' | 'online';

const PLAY_MODES: { id: PlayMode; label: string; title: string }[] = [
  { id: 'solo', label: '👤 Solo', title: 'Play alone, scored and logged' },
  { id: 'local', label: '👥 Local versus', title: 'Two players on this computer' },
  { id: 'online', label: '🌐 Online', title: 'Race friends on other devices' },
];

export function GameShell<S>({ game }: { game: GameDefinition<S> }) {
  const [settings, setSettings, resetSettings] = useGameSettings(game);
  const session = useGameSession(game.id, settings, (outcome) => game.score(settings, outcome));
  const { status } = session;
  const { Game, SettingsForm } = game;

  // Play mode: solo (the scored game) or one of the game's multiplayer modes. Kept in the URL
  // (…/game/schulte?mode=online), so a link can open a mode directly.
  const [params, setParams] = useSearchParams();
  const modes = game.multiplayer;
  const rawMode = params.get('mode');
  const mode: PlayMode = (rawMode === 'local' && modes?.local) || (rawMode === 'online' && modes?.online) ? rawMode : 'solo';
  const [mpBusy, setMpBusy] = useState(false);
  const locked = mode === 'solo' ? status === 'running' || status === 'paused' : mpBusy;
  const MpMode = mode === 'local' ? modes?.local : mode === 'online' ? modes?.online : undefined;
  const changeMode = (next: PlayMode) => {
    if (next === mode) return;
    if (mode === 'solo') session.stop(); // a solo game in progress ends, like pressing Stop
    setMpBusy(false);
    setParams(
      (p) => {
        const q = new URLSearchParams(p);
        if (next === 'solo') q.delete('mode');
        else q.set('mode', next);
        return q;
      },
      { replace: true },
    );
  };
  useEffect(() => {
    if (mode !== 'solo') void modes?.preload?.().catch(() => {});
  }, [mode, modes]);
  const category = CATEGORIES[game.category];

  // Fetch the board code right away rather than waiting for the first render to suspend.
  useEffect(() => {
    void game.preload?.().catch(() => {}); // a failure surfaces through the Suspense/error boundary
  }, [game]);

  // Starting a game collapses the settings panel above the board and drops the result banner,
  // which moves the board (partly off screen, or on phones to a page that got much shorter)
  // while the clock is already running. Keep the board where it was on screen, and then make
  // sure all of it is visible, so play can start without scrolling.
  const gameAreaRef = useRef<HTMLDivElement>(null);
  const anchorTop = useRef<number | null>(null);
  const { start: sessionStart } = session;
  const start = useCallback(() => {
    anchorTop.current = gameAreaRef.current?.getBoundingClientRect().top ?? null;
    sessionStart();
  }, [sessionStart]);
  useLayoutEffect(() => {
    const before = anchorTop.current;
    anchorTop.current = null;
    const el = gameAreaRef.current;
    if (before == null || !el) return;
    const shift = el.getBoundingClientRect().top - before;
    if (Math.abs(shift) >= 1) window.scrollBy({ top: shift, behavior: 'instant' });
    const margin = 8;
    const { top, bottom } = el.getBoundingClientRect();
    // Scroll down to show the bottom, but never so far that the top goes out of view.
    const delta = top < margin ? top - margin : bottom > window.innerHeight - margin ? Math.min(bottom - window.innerHeight + margin, top - margin) : 0;
    if (Math.abs(delta) >= 1) window.scrollBy({ top: delta, behavior: 'instant' });
  }, [status, session.boardKey]);

  // Keyboard shortcuts, for games that opt in.
  const settingsRef = useRef<HTMLDetailsElement>(null);
  const helpRef = useRef<HTMLDetailsElement>(null);
  /** Moves focus to the game: the overlay button (Start / Resume) if shown, else the board. */
  const focusGame = () => {
    const area = gameAreaRef.current;
    const el = area?.querySelector<HTMLElement>('.board-overlay button') ?? area?.querySelector<HTMLElement>('[tabindex="0"]');
    el?.focus({ preventScroll: true });
  };
  useShellShortcuts(!!game.keyboard && mode === 'solo', status, {
    start,
    pause: session.pause,
    resume: session.resume,
    stop: session.stop,
    settings: () => {
      const panel = settingsRef.current;
      if (!panel) return;
      panel.open = true;
      panel.querySelector<HTMLElement>('.settings-body :is(select, input, button):not(:disabled)')?.focus();
    },
    help: () => {
      const panel = helpRef.current;
      if (!panel) return;
      panel.open = !panel.open;
      if (panel.open) panel.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    },
    leaveField: () => {
      (document.activeElement as HTMLElement | null)?.blur();
      focusGame();
    },
  });

  const changeSettings = (next: S) => {
    setSettings(next);
    session.resetBoard();
  };

  return (
    <div className="game-page">
      <header className="game-header">
        <Link to="/" className="link">← All games</Link>
        <h1>
          <span aria-hidden>{game.icon}</span> {game.name}
        </h1>
        <p className="muted">{game.description}</p>
        <div className="chips">
          <Link className="chip" to={`/?cat=${game.category}`}>{category.icon} {category.label}</Link>
          {game.tags.map((t) => (
            <Link key={t} className="chip chip-tag" to={`/?tags=${encodeURIComponent(t)}`}>#{t}</Link>
          ))}
        </div>
      </header>

      <div className="game-layout">
        <main className="game-main">
          {modes && (
            <div className="segmented play-modes" role="radiogroup" aria-label="Play mode" onPointerEnter={() => void modes.preload?.().catch(() => {})}>
              {PLAY_MODES.filter((m) => m.id === 'solo' || modes[m.id]).map((m) => (
                <label key={m.id} className={mode === m.id ? 'active' : undefined} title={m.title}>
                  <input type="radio" name="play-mode" checked={mode === m.id} onChange={() => changeMode(m.id)} />
                  {m.label}
                </label>
              ))}
            </div>
          )}
          <details className="panel settings" open={!locked} ref={settingsRef}>
            <summary>
              Settings <span className="muted small">· {game.describeSettings(settings)}</span>
            </summary>
            <div className="settings-body">
              <SettingsForm value={settings} onChange={changeSettings} disabled={locked} />
              <div className="settings-footer">
                {locked && <span className="muted small">Stop the game to change settings.</span>}
                <button
                  className="btn small"
                  disabled={locked}
                  onClick={() => {
                    resetSettings();
                    session.resetBoard();
                  }}
                >
                  Reset to defaults
                </button>
              </div>
            </div>
          </details>

          {MpMode ? (
            <Suspense fallback={<Loading label="Loading…" />}>
              <MpMode key={mode} settings={settings} onBusyChange={setMpBusy} />
            </Suspense>
          ) : (
            <>
              <ControlBar
                status={status}
                stats={session.stats}
                getElapsed={session.getElapsed}
                onStart={start}
                onPause={session.pause}
                onResume={session.resume}
                onStop={session.stop}
                shortcuts={!!game.keyboard}
              />

              <div className="game-area" ref={gameAreaRef}>
                <div className={`board-wrap${status === 'paused' ? ' board-hidden' : ''}`}>
                  <Suspense fallback={<Loading label="Loading board…" />}>
                    <Game
                      key={session.boardKey}
                      settings={settings}
                      status={status}
                      log={session.log}
                      setStats={session.setStats}
                      finish={session.finish}
                    />
                  </Suspense>
                </div>
                {(status === 'idle' || status === 'paused') && (
                  <div className="board-overlay">
                    {status === 'idle' ? (
                      <button className="btn primary big" onClick={start}>Start</button>
                    ) : (
                      <>
                        <p>Paused</p>
                        {/* Focused so Enter / Space resumes right away. */}
                        <button className="btn primary big" onClick={session.resume} autoFocus={!!game.keyboard}>Resume</button>
                      </>
                    )}
                  </div>
                )}
              </div>
              {status === 'finished' && session.result && (
                <div className={`result-banner ${session.result.result === 'lost' ? 'lost' : 'won'}`}>
                  <div>
                    <strong>{session.result.result === 'lost' ? 'Game over' : 'Solved!'}</strong> in{' '}
                    {formatDuration(session.result.durationMs)}
                  </div>
                  <ScoreCard score={session.result.score} />
                  {session.result.result === 'won' && <Confetti />}
                </div>
              )}
              {status === 'stopped' && <div className="result-banner neutral">Game stopped. Press New game to play again.</div>}
              <ScoreHistory game={game} settings={settings} highlightId={status === 'finished' ? session.sessionId : null} />
            </>
          )}
        </main>

        <div className="game-side">
          <BestScores game={game} highlightId={status === 'finished' ? session.sessionId : null} />
          {game.keyboard && mode === 'solo' && (
            <details className="panel" ref={helpRef}>
              <summary>Keyboard shortcuts</summary>
              <dl className="shortcuts">
                {[...game.keyboard.keys, ...SHELL_KEYS].map((h) => (
                  <div key={h.action}>
                    <dt>
                      {h.keys.map((k, i) => (
                        <span key={k}>
                          {i > 0 && ' '}
                          <kbd>{k}</kbd>
                        </span>
                      ))}
                    </dt>
                    <dd>{h.action}</dd>
                  </div>
                ))}
              </dl>
            </details>
          )}
          <details className="panel">
            <summary>How scoring works</summary>
            <ul className="rules">
              {game.scoringRules(settings).map((r, i) => (
                <li key={i}>{r}</li>
              ))}
            </ul>
          </details>
          <LogPanel game={game} sessionId={session.sessionId} />
        </div>
      </div>
    </div>
  );
}
