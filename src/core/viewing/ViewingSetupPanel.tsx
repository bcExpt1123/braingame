import { useState } from 'react';
import {
  CARD_HEIGHT_MM,
  CARD_WIDTH_MM,
  clearViewingSetup,
  DEFAULT_DISTANCE_CM,
  MAX_DISTANCE_CM,
  MIN_DISTANCE_CM,
  pxPerMmFromCard,
  saveViewingSetup,
} from './viewingSetup';
import { useViewingSetup } from './useViewingSetup';
import './viewing.css';

const MIN_CARD_PX = 120;
const MAX_CARD_PX = 640;

/**
 * One-time setup for viewing angles: match a box to a bank card, enter your distance, save. Used by
 * games that show distances in degrees; it applies to all of them.
 */
export function ViewingSetupPanel({ disabled }: { disabled?: boolean }) {
  const setup = useViewingSetup();
  const [open, setOpen] = useState(false);
  const [cardPx, setCardPx] = useState(() => Math.round((setup?.pxPerMm ?? 3.78) * CARD_WIDTH_MM));
  const [distance, setDistance] = useState(() => setup?.distanceCm ?? DEFAULT_DISTANCE_CM);

  const save = () => {
    saveViewingSetup({ pxPerMm: pxPerMmFromCard(cardPx), distanceCm: distance, dpr: window.devicePixelRatio || 1 });
    setOpen(false);
  };

  return (
    <div className="vs-panel">
      <div className="vs-head">
        <span className="small">
          {setup ? (
            <>
              Viewing setup saved: <strong>{setup.distanceCm} cm</strong> away. Distances show in degrees.
            </>
          ) : (
            <>No viewing setup yet, so distances show as a share of the screen width.</>
          )}
        </span>
        <button type="button" className="btn small" disabled={disabled} onClick={() => setOpen((o) => !o)} aria-expanded={open}>
          {open ? 'Close' : setup ? 'Redo setup' : 'Set up'}
        </button>
      </div>
      {open && (
        <div className="vs-body">
          <p className="muted small">
            1. Hold a bank card (or any card that size) against the screen and drag the slider until the box matches it.
          </p>
          <div className="vs-card-wrap">
            <div className="vs-card" style={{ width: cardPx, height: (cardPx * CARD_HEIGHT_MM) / CARD_WIDTH_MM }} aria-label="Card-sized box">
              <span className="vs-chip" aria-hidden />
            </div>
          </div>
          <label className="vs-row">
            <span className="small">Box width</span>
            <input type="range" min={MIN_CARD_PX} max={MAX_CARD_PX} step={1} value={cardPx} disabled={disabled} onChange={(e) => setCardPx(Number(e.target.value))} />
          </label>
          <label className="vs-row">
            <span className="small">2. How far are your eyes from the screen?</span>
            <span className="vs-distance">
              <input
                type="number"
                min={MIN_DISTANCE_CM}
                max={MAX_DISTANCE_CM}
                value={distance}
                disabled={disabled}
                onChange={(e) => setDistance(Math.min(MAX_DISTANCE_CM, Math.max(MIN_DISTANCE_CM, Number(e.target.value) || DEFAULT_DISTANCE_CM)))}
              />{' '}
              cm
            </span>
          </label>
          <p className="muted small">An arm’s length is about 50–60 cm on a computer, 30–40 cm on a phone. Redo this if you change screen or zoom a lot.</p>
          <div className="vs-actions">
            {setup && (
              <button
                type="button"
                className="btn small"
                disabled={disabled}
                onClick={() => {
                  clearViewingSetup();
                  setOpen(false);
                }}
              >
                Forget setup
              </button>
            )}
            <button type="button" className="btn primary small" disabled={disabled} onClick={save}>
              Save
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
