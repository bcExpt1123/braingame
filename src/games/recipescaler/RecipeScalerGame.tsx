import { useCallback, useEffect, useRef, useState } from 'react';
import type { GameProps } from '../../core/games/types';
import { usePausableClock } from '../../core/session/usePausableClock';
import { Board } from './Board';
import { checkRecipe, factorText, makeRecipes, summarize, type LineResult, type RecipeResult } from './engine';
import type { RecipeScalerSettings } from './settings';
import './recipescaler.css';

export function RecipeScalerGame({ settings, status, log, setStats, finish }: GameProps<RecipeScalerSettings>) {
  const now = usePausableClock(status);
  const [recipes] = useState(() => makeRecipes(settings));
  const [idx, setIdx] = useState(0);
  const [typed, setTyped] = useState<string[]>([]);
  const [checked, setChecked] = useState<LineResult[] | null>(null);
  const [results, setResults] = useState<RecipeResult[]>([]);
  const [done, setDone] = useState(false);
  const r = useRef({ started: false, shownAt: 0, results: [] as RecipeResult[] });
  const recipe = recipes[idx];

  useEffect(() => {
    if (status === 'running' && !r.current.started) {
      r.current.started = true;
      r.current.shownAt = now();
      log('recipe_shown', { n: 1, name: recipes[0].name, from: recipes[0].from, to: recipes[0].to, factor: factorText(recipes[0].factor) });
    }
  }, [status, now, log, recipes]);

  const onCheck = useCallback(() => {
    if (status !== 'running' || checked) return;
    const res = checkRecipe(recipe, typed, settings.format);
    const correct = res.filter((x) => x.correct).length;
    const rr: RecipeResult = { n: idx + 1, name: recipe.name, factor: factorText(recipe.factor), correct, wrong: res.length - correct, ms: Math.round(now() - r.current.shownAt) };
    r.current.results = [...r.current.results, rr];
    setResults(r.current.results);
    setChecked(res);
    log('recipe_checked', {
      n: rr.n,
      name: rr.name,
      factor: rr.factor,
      correct: rr.correct,
      wrong: rr.wrong,
      lines: res.map((x) => `${x.name} ${x.typed || '—'}${x.correct ? ' ✓' : ` ✗ (${x.expected})`}`).join('; '),
    });
  }, [status, checked, recipe, typed, settings.format, idx, now, log]);

  const onNext = useCallback(() => {
    if (status !== 'running' || !checked) return;
    if (idx + 1 >= recipes.length) {
      const s = summarize(r.current.results);
      setDone(true);
      log('game_over', { correct: s.correct, wrong: s.wrong, perfect: s.perfect });
      finish({ result: 'won', stats: { correct: s.correct, wrong: s.wrong, accuracy: `${s.accuracy}%`, perfect: s.perfect, medianSec: `${s.medianSec} s` } });
      return;
    }
    const next = recipes[idx + 1];
    setIdx(idx + 1);
    setTyped([]);
    setChecked(null);
    r.current.shownAt = now();
    log('recipe_shown', { n: idx + 2, name: next.name, from: next.from, to: next.to, factor: factorText(next.factor) });
  }, [status, checked, idx, recipes, now, log, finish]);

  useEffect(() => {
    const s = summarize(results);
    setStats([
      { key: 'recipe', label: 'Recipe', value: `${Math.min(idx + 1, recipes.length)} / ${recipes.length}` },
      { key: 'correct', label: 'Right', value: s.correct },
      { key: 'wrong', label: 'Wrong', value: s.wrong },
    ]);
  }, [results, idx, recipes.length, setStats]);

  return (
    <Board
      recipe={recipe}
      n={idx + 1}
      rounds={recipes.length}
      format={settings.format}
      playing={status === 'running' && !done}
      started={status !== 'idle'}
      typed={typed}
      checked={checked}
      results={results}
      summary={done ? summarize(results) : null}
      onType={(i, t) => setTyped((xs) => Object.assign([...xs], { [i]: t }))}
      onCheck={onCheck}
      onNext={onNext}
    />
  );
}
