import { useEffect, useMemo, useRef, useState, useSyncExternalStore, type KeyboardEvent, type PointerEvent } from 'react';
import type { AnyGameDefinition } from '../core/games/types';
import { mean } from '../core/trials/stats';
import { byDay, getScoreHistory, groupBySettings, removeScores, stableKey, subscribeScoreHistory } from '../core/scoring/scoreHistory';
import { formatDuration } from '../core/utils/format';
import { readJSON, writeJSON } from '../core/storage/localStore';

const RECENT = 10;
type View = 'games' | 'days';

const shortDate = (t: number) => new Date(t).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
const shortTime = (t: number) => new Date(t).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
const num = (v: number) => v.toLocaleString();

/**
 * Score over time for one game, one graph per settings combination: each combination is
 * scored differently, so mixing them on one line would compare unlike numbers. Two views:
 * every game, or one point per day (that day's average) to show day-to-day improvement.
 */
export function ScoreHistory({ game, settings, highlightId }: { game: AnyGameDefinition; settings: unknown; highlightId?: string | null }) {
  const all = useSyncExternalStore(subscribeScoreHistory, getScoreHistory);
  const groups = useMemo(() => groupBySettings(all, game.id, game.normalizeSettings), [all, game]);
  const currentKey = stableKey(game.normalizeSettings(settings));
  // null = follow the settings currently chosen above the board.
  const [picked, setPicked] = useState<string | null>(null);
  const [view, setViewState] = useState<View>(() => (readJSON<string>('scoreHistoryView', 'games') === 'days' ? 'days' : 'games'));
  const setView = (v: View) => {
    setViewState(v);
    writeJSON('scoreHistoryView', v);
  };
  const selectedKey = picked != null && groups.has(picked) ? picked : currentKey;
  const group = groups.get(selectedKey);
  const list = group?.entries ?? [];
  const days = useMemo(() => byDay(list), [list]);

  // The current settings first (even with no games yet), then the rest by games played.
  const options = [
    { key: currentKey, label: game.describeSettings(game.normalizeSettings(settings)), count: groups.get(currentKey)?.entries.length ?? 0, current: true },
    ...[...groups.values()]
      .filter((g) => g.key !== currentKey)
      .sort((a, b) => b.entries.length - a.entries.length)
      .map((g) => ({ key: g.key, label: game.describeSettings(g.settings), count: g.entries.length, current: false })),
  ];

  const scores = list.map((e) => e.score);
  const points: ChartPoint[] =
    view === 'games'
      ? list.map((e, i) => ({
          id: e.id,
          value: e.score,
          axis: String(i + 1),
          hollow: e.result === 'lost',
          isNew: e.id === highlightId,
          tip: [`Game ${i + 1} · ${shortDate(e.at)} ${shortTime(e.at)}`, `${formatDuration(e.durationMs)}${e.result === 'lost' ? ' · lost' : ''}`],
        }))
      : days.map((d) => ({
          id: d.day,
          value: d.average,
          axis: shortDate(d.at),
          isNew: !!highlightId && d.ids.includes(highlightId),
          tip: [`${shortDate(d.at)} · ${d.games} ${d.games === 1 ? 'game' : 'games'}`, `Best ${num(d.best)}`],
        }));

  const first = days[0];
  const last = days[days.length - 1];
  const change = days.length > 1 && first.average > 0 ? Math.round(((last.average - first.average) / first.average) * 100) : null;

  return (
    <section className="panel score-history">
      <div className="panel-head">
        <h2>Score history</h2>
        {list.length > 0 && (
          <button
            className="btn small"
            onClick={() => confirm(`Delete the score history for ${game.describeSettings(group!.settings)}? This cannot be undone.`) && removeScores(new Set(list.map((e) => e.id)))}
          >
            Clear
          </button>
        )}
      </div>
      <div className="sh-filters">
        <label className="sh-filter">
          <span className="muted small">Settings</span>
          <select value={selectedKey} onChange={(e) => setPicked(e.target.value === currentKey ? null : e.target.value)}>
            {options.map((o) => (
              <option key={o.key} value={o.key}>
                {o.label} · {o.count} {o.count === 1 ? 'game' : 'games'}
                {o.current ? ' (current)' : ''}
              </option>
            ))}
          </select>
        </label>
        <div className="chips sh-view" role="group" aria-label="Show">
          <button className={`chip${view === 'games' ? ' active' : ''}`} aria-pressed={view === 'games'} onClick={() => setView('games')}>Each game</button>
          <button className={`chip${view === 'days' ? ' active' : ''}`} aria-pressed={view === 'days'} onClick={() => setView('days')}>By day</button>
        </div>
      </div>

      {list.length === 0 ? (
        <p className="muted small">
          No finished games with these settings yet.
          {groups.size > 0 ? ' Pick other settings above to see their graph.' : ' Finish a game to start the graph.'}
        </p>
      ) : (
        <>
          {view === 'games' ? (
            <dl className="sh-tiles">
              <div><dt>Games</dt><dd>{list.length}</dd></div>
              <div><dt>Best</dt><dd>{num(Math.max(...scores))}</dd></div>
              <div><dt>Average, last {Math.min(RECENT, scores.length)}</dt><dd>{num(Math.round(mean(scores.slice(-RECENT))))}</dd></div>
              <div><dt>Latest</dt><dd>{num(scores[scores.length - 1])}</dd></div>
            </dl>
          ) : (
            <dl className="sh-tiles">
              <div><dt>Days played</dt><dd>{days.length}</dd></div>
              <div><dt>First day avg</dt><dd>{num(first.average)}</dd></div>
              <div><dt>Latest day avg</dt><dd>{num(last.average)}</dd></div>
              <div>
                <dt>Change</dt>
                <dd>{change == null ? '—' : `${change > 0 ? '▲ +' : change < 0 ? '▼ ' : ''}${change}%`}</dd>
              </div>
            </dl>
          )}
          <ScoreChart
            key={view}
            points={points}
            description={view === 'games' ? 'Score of each game' : 'Average score per day'}
            firstAxisPrefix={view === 'games' ? 'Game ' : ''}
          />
          {view === 'games' && list.some((e) => e.result === 'lost') && (
            <p className="muted small sh-key"><span className="sh-key-dot" /> hollow dot = game lost</p>
          )}
          {view === 'days' && <p className="muted small sh-key">Each point is that day's average score. Days without games are skipped.</p>}
          <details className="sh-table">
            <summary className="small">Show as table</summary>
            <div className="sh-table-scroll">
              {view === 'games' ? (
                <table className="small">
                  <thead>
                    <tr><th>#</th><th>Date</th><th className="num">Score</th><th className="num">Time</th><th>Result</th></tr>
                  </thead>
                  <tbody>
                    {list.map((e, i) => (
                      <tr key={e.id} className={e.id === highlightId ? 'highlight' : undefined}>
                        <td className="mono">{i + 1}</td>
                        <td>{new Date(e.at).toLocaleString()}</td>
                        <td className="num mono">{num(e.score)}</td>
                        <td className="num mono">{formatDuration(e.durationMs)}</td>
                        <td>{e.result ?? '—'}</td>
                      </tr>
                    )).reverse()}
                  </tbody>
                </table>
              ) : (
                <table className="small">
                  <thead>
                    <tr><th>Day</th><th className="num">Games</th><th className="num">Average</th><th className="num">Best</th></tr>
                  </thead>
                  <tbody>
                    {days.map((d) => (
                      <tr key={d.day}>
                        <td>{new Date(d.at).toLocaleDateString()}</td>
                        <td className="num mono">{d.games}</td>
                        <td className="num mono">{num(d.average)}</td>
                        <td className="num mono">{num(d.best)}</td>
                      </tr>
                    )).reverse()}
                  </tbody>
                </table>
              )}
            </div>
          </details>
        </>
      )}
    </section>
  );
}

interface ChartPoint {
  id: string;
  value: number;
  /** Text for this point on the bottom axis. */
  axis: string;
  /** Tooltip lines under the value. */
  tip: string[];
  hollow?: boolean;
  isNew?: boolean;
}

/** 1, 2, 2.5, 5, 10 … × 10^n: a round step that gives about `count` ticks up to `max`. */
function niceStep(max: number, count: number): number {
  const raw = max / count;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const norm = raw / mag;
  return (norm <= 1 ? 1 : norm <= 2 ? 2 : norm <= 2.5 ? 2.5 : norm <= 5 ? 5 : 10) * mag;
}

const tickLabel = (v: number, top: number) => (top >= 10_000 ? `${Math.round(v / 1000)}K` : num(v));

const H = 200;
const PAD = { top: 22, right: 16, bottom: 24, left: 44 };
const DOTS_UP_TO = 60;

/** One-series line chart with a crosshair tooltip (pointer, touch and arrow keys). */
function ScoreChart({ points, description, firstAxisPrefix }: { points: ChartPoint[]; description: string; firstAxisPrefix: string }) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(600);
  const [hover, setHover] = useState<number | null>(null);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setWidth(Math.max(240, Math.round(e.contentRect.width))));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const n = points.length;
  const lastIdx = n - 1;
  const max = Math.max(...points.map((p) => p.value), 1);
  const step = niceStep(max, 4);
  const top = Math.ceil(max / step) * step;
  const ticks = Array.from({ length: Math.round(top / step) + 1 }, (_, i) => i * step);

  const plotW = width - PAD.left - PAD.right;
  const plotH = H - PAD.top - PAD.bottom;
  const x = (i: number) => PAD.left + (n === 1 ? plotW / 2 : (i / (n - 1)) * plotW);
  const y = (v: number) => PAD.top + plotH - (v / top) * plotH;

  const line = points.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(p.value).toFixed(1)}`).join('');
  const area = n > 1 ? `${line}L${x(lastIdx).toFixed(1)},${y(0)}L${x(0).toFixed(1)},${y(0)}Z` : '';

  let bestIdx = 0;
  points.forEach((p, i) => { if (p.value >= points[bestIdx].value) bestIdx = i; });

  // Bottom-axis labels: keep the first and last, then any in between that don't overlap a kept one.
  const anchor = (i: number) => (n === 1 ? 'middle' : i === 0 ? 'start' : i === lastIdx ? 'end' : 'middle');
  const axisText = (i: number) => (i === 0 && n > 1 ? firstAxisPrefix : '') + points[i].axis;
  const extent = (i: number): [number, number] => {
    const w = axisText(i).length * 6.5;
    const a = anchor(i);
    return a === 'start' ? [x(i), x(i) + w] : a === 'end' ? [x(i) - w, x(i)] : [x(i) - w / 2, x(i) + w / 2];
  };
  const GAP = 12;
  const xTicks: number[] = [0];
  const lastExtent = extent(lastIdx);
  for (let i = 1; i < lastIdx; i++) {
    const [l, r] = extent(i);
    if (l >= extent(xTicks[xTicks.length - 1])[1] + GAP && r <= lastExtent[0] - GAP) xTicks.push(i);
  }
  if (lastIdx > 0) xTicks.push(lastIdx);

  // A value label sits above its dot, or below it when the line comes in from above, so the
  // line never runs through the text.
  const labelY = (i: number) => (i > 0 && points[i - 1].value > points[i].value ? y(points[i].value) + 18 : y(points[i].value) - 10);

  const pick = (clientX: number) => {
    const rect = wrapRef.current!.getBoundingClientRect();
    const i = n === 1 ? 0 : Math.round(((clientX - rect.left - PAD.left) / plotW) * lastIdx);
    setHover(Math.min(lastIdx, Math.max(0, i)));
  };
  const onKey = (e: KeyboardEvent) => {
    const go = { ArrowLeft: (h: number) => h - 1, ArrowRight: (h: number) => h + 1, Home: () => 0, End: () => lastIdx }[e.key];
    if (!go) return;
    e.preventDefault();
    setHover((h) => Math.min(lastIdx, Math.max(0, go(h ?? lastIdx))));
  };

  const showDot = (i: number) => n <= DOTS_UP_TO || i === bestIdx || i === lastIdx || i === hover || points[i].isNew;
  const labelled = bestIdx === lastIdx ? [lastIdx] : [bestIdx, lastIdx];
  const h = hover != null ? points[hover] : null;

  return (
    <div className="sh-chart" ref={wrapRef}>
      <svg
        width={width}
        height={H}
        viewBox={`0 0 ${width} ${H}`}
        role="img"
        aria-label={`${description}, ${n} points: highest ${num(points[bestIdx].value)}, latest ${num(points[lastIdx].value)}. Use the left and right arrow keys to read each point.`}
        tabIndex={0}
        onKeyDown={onKey}
        onFocus={() => setHover((v) => v ?? lastIdx)}
        onBlur={() => setHover(null)}
        onPointerMove={(e: PointerEvent) => pick(e.clientX)}
        onPointerDown={(e: PointerEvent) => pick(e.clientX)}
        onPointerLeave={(e: PointerEvent) => e.pointerType === 'mouse' && setHover(null)}
      >
        {ticks.map((t) => (
          <g key={t}>
            <line className="sh-grid" x1={PAD.left} x2={width - PAD.right} y1={y(t)} y2={y(t)} />
            <text className="sh-axis" x={PAD.left - 8} y={y(t)} dy="0.32em" textAnchor="end">{tickLabel(t, top)}</text>
          </g>
        ))}
        {xTicks.map((i) => (
          <text key={i} className="sh-axis" x={x(i)} y={H - 6} textAnchor={anchor(i)}>
            {axisText(i)}
          </text>
        ))}
        {area && <path className="sh-area" d={area} />}
        {n > 1 && <path className="sh-line" d={line} />}
        {hover != null && <line className="sh-cross" x1={x(hover)} x2={x(hover)} y1={PAD.top} y2={PAD.top + plotH} />}
        {points.map((p, i) =>
          showDot(i) ? (
            <circle
              key={p.id}
              className={`sh-dot${p.hollow ? ' lost' : ''}${p.isNew ? ' new' : ''}`}
              cx={x(i)}
              cy={y(p.value)}
              r={i === hover ? 5.5 : 4}
            />
          ) : null,
        )}
        {labelled.map((i) => (
          <text key={i} className="sh-label" x={x(i)} y={labelY(i)} textAnchor={anchor(i)}>
            {i === bestIdx && i !== lastIdx ? `Best ${num(points[i].value)}` : num(points[i].value)}
          </text>
        ))}
      </svg>
      {h && hover != null && (
        <div className="sh-tip" style={{ left: Math.min(Math.max(x(hover), 80), width - 80), top: Math.max(y(h.value) - 12, 0) }} aria-hidden>
          <strong className="mono">{num(h.value)}</strong>
          {h.tip.map((t) => <span key={t} className="muted">{t}</span>)}
        </div>
      )}
    </div>
  );
}
