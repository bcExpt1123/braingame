import { useEffect, useRef, type CSSProperties, type FormEvent } from 'react';
import { factorText, formatAmount, type LineResult, type Recipe, type RecipeResult, type RecipeSummary } from './engine';
import type { AmountFormat } from './settings';

interface Props {
  recipe: Recipe;
  n: number;
  rounds: number;
  format: AmountFormat;
  playing: boolean;
  started: boolean;
  typed: readonly string[];
  checked: LineResult[] | null;
  results: readonly RecipeResult[];
  summary: RecipeSummary | null;
  onType: (i: number, t: string) => void;
  onCheck: () => void;
  onNext: () => void;
}

export function Board({ recipe, n, rounds, format, playing, started, typed, checked, results, summary, onType, onCheck, onNext }: Props) {
  const first = useRef<HTMLInputElement>(null);
  const next = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (playing && !checked) first.current?.focus();
    if (playing && checked) next.current?.focus();
  }, [playing, checked, n]);
  const won = summary != null;
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (checked) onNext();
    else onCheck();
  };
  return (
    <div className={`sc-board${won ? ' is-won' : ''}`}>
      <div className="sc-top">
        <span className="sc-chip">Recipe {Math.min(n, rounds)} / {rounds}</span>
        <span className="sc-chip">{results.reduce((s, r) => s + r.correct, 0)} right</span>
      </div>
      <form className="sc-card" onSubmit={submit}>
        <header className="sc-head">
          <span className="sc-icon" aria-hidden>{started ? recipe.icon : '📋'}</span>
          <div>
            <h3>{started ? recipe.name : 'Recipe Scaler'}</h3>
            {started ? (
              <p>
                Serves <strong>{recipe.from}</strong> → make it serve <strong className="sc-to">{recipe.to}</strong>
                {checked && <span className="sc-factor"> ({factorText(recipe.factor)})</span>}
              </p>
            ) : (
              <p>Press Start. Work out each amount for the new number of servings.</p>
            )}
          </div>
        </header>
        {started && (
          <table className="sc-table">
            <thead>
              <tr>
                <th>Ingredient</th>
                <th>For {recipe.from}</th>
                <th>For {recipe.to}</th>
              </tr>
            </thead>
            <tbody>
              {recipe.lines.map((l, i) => {
                const c = checked?.[i];
                return (
                  <tr key={i} className={c ? (c.correct ? 'is-right' : 'is-wrong') : ''}>
                    <td>{l.name}</td>
                    <td className="sc-amt">
                      {formatAmount(l.base, format)} {l.unit}
                    </td>
                    <td>
                      <span className="sc-answer">
                        <input
                          ref={i === 0 ? first : undefined}
                          value={typed[i] ?? ''}
                          disabled={!playing || checked != null}
                          onChange={(e) => onType(i, e.target.value)}
                          inputMode={format === 'decimals' ? 'decimal' : 'text'}
                          autoComplete="off"
                          aria-label={`${l.name} for ${recipe.to}${l.unit ? `, ${l.unit}` : ''}`}
                        />
                        <span className="sc-unit">{l.unit}</span>
                        {c && !c.correct && <span className="sc-expected">{c.expected}</span>}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
        {started && !won && (
          <div className="sc-actions">
            {checked ? (
              <button ref={next} type="submit" className="btn primary" disabled={!playing}>
                {n >= rounds ? 'Finish' : 'Next recipe'}
              </button>
            ) : (
              <button type="submit" className="btn primary" disabled={!playing}>
                Check
              </button>
            )}
            <span className="muted small">{format === 'fractions' ? 'Type 1 1/2, 3/4 or 2.' : 'Type 1.5, 0.75 or 2.'} Enter to check.</span>
          </div>
        )}
        {won && summary && (
          <p className="sc-done">
            <strong>All cooked!</strong> {summary.correct} of {summary.correct + summary.wrong} amounts right · {summary.perfect} perfect recipes
          </p>
        )}
      </form>
      <div className="sc-strip" aria-hidden>
        {results.map((r, i) => (
          <span key={i} className={r.wrong === 0 ? 'is-perfect' : r.correct > 0 ? 'is-some' : 'is-none'} style={{ '--i': i } as CSSProperties}>
            {r.factor}
          </span>
        ))}
      </div>
    </div>
  );
}
