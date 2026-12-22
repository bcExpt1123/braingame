import { useCallback, useEffect, useRef, useState } from 'react';
import type { GameProps } from '../../core/games/types';
import { audioSupported, playSound, stopAll } from './audio';
import { Board } from './Board';
import { createGame, flip, hide, isDone, pairsFound, parFlips, summarize, type SoundPairsState } from './engine';
import type { SoundPairsSettings } from './settings';
import { soundLabel, SYLLABLE_SOUNDS, TONE_SOUNDS } from './sounds';
import './soundpairs.css';

/** How long two unmatched cards stay up: long enough to hear the second one. */
const MISS_MS = 1100;

export function SoundPairsGame({ settings, status, log, setStats, finish }: GameProps<SoundPairsSettings>) {
  const [state, setState] = useState(() => createGame(settings));
  const [playing, setPlaying] = useState<{ card: number; key: number } | null>(null);
  const [missKey, setMissKey] = useState(0);
  const stateRef = useRef<SoundPairsState>(state);
  const hideTimer = useRef<number | null>(null);
  const logged = useRef(false);

  const commit = (s: SoundPairsState) => {
    stateRef.current = s;
    setState(s);
  };

  useEffect(() => {
    if (status === 'running' && !logged.current) {
      logged.current = true;
      log('board_dealt', { grid: settings.grid, sounds: settings.sounds, pairs: stateRef.current.sounds.length, par: parFlips(stateRef.current.sounds.length) });
    }
    if (status === 'paused') stopAll();
  }, [status, log, settings.grid, settings.sounds]);

  useEffect(
    () => () => {
      stopAll();
      if (hideTimer.current) window.clearTimeout(hideTimer.current);
    },
    [],
  );

  const onFlip = useCallback(
    (i: number) => {
      if (status !== 'running') return;
      const prev = stateRef.current;
      const r = flip(prev, i);
      if (r.result === 'ignored') return;
      playSound(prev.sounds[prev.cards[i]]);
      setPlaying({ card: i, key: performance.now() });
      if (r.result === 'replay') return;
      commit(r.state);
      if (r.result === 'match') {
        log('pair', { pairs: pairsFound(r.state), of: r.state.sounds.length, sound: soundLabel(prev.sounds[prev.cards[i]]), flips: r.state.flips });
        if (isDone(r.state)) {
          const s = summarize(r.state);
          log('finished', { flips: s.flips, par: s.par, misses: s.misses });
          finish({ result: 'won', stats: { pairs: s.pairs, flips: s.flips, par: s.par, misses: s.misses, forgotten: s.forgotten } });
        }
      } else if (r.result === 'miss') {
        log('miss', { flips: r.state.flips, forgotten: r.state.forgotten > prev.forgotten });
        setMissKey((k) => k + 1);
        hideTimer.current = window.setTimeout(() => {
          hideTimer.current = null;
          commit(hide(stateRef.current));
        }, MISS_MS);
      }
    },
    [status, log, finish],
  );

  useEffect(() => {
    setStats([
      { key: 'pairs', label: 'Pairs', value: `${pairsFound(state)}/${state.sounds.length}` },
      { key: 'flips', label: 'Flips', value: state.flips },
      { key: 'par', label: 'Par', value: parFlips(state.sounds.length) },
    ]);
  }, [state, setStats]);

  const onTest = useCallback(() => {
    playSound(settings.sounds === 'tones' ? TONE_SOUNDS[1] : SYLLABLE_SOUNDS[2]);
  }, [settings.sounds]);

  return <Board state={state} grid={settings.grid} started={status !== 'idle'} won={status === 'finished'} playing={playing} missKey={missKey} soundOk={audioSupported()} onFlip={onFlip} onTest={onTest} />;
}
