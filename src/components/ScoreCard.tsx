import type { CSSProperties } from 'react';
import type { ScoreBreakdown } from '../core/scoring/types';
import { useCountUp } from '../core/utils/useCountUp';

export function ScoreCard({ score, compact = false }: { score: ScoreBreakdown; compact?: boolean }) {
  const shown = useCountUp(score.total, compact ? 0 : 1000);
  return (
    <div className={`score-card${compact ? ' compact' : ''}`}>
      <div className="score-total">
        <span className="stat-label">Score</span>
        <strong className="mono">{shown.toLocaleString()}</strong>
      </div>
      <table className="score-parts">
        <tbody>
          {score.parts.map((p, i) => (
            <tr key={i} style={{ '--i': i } as CSSProperties}>
              <td>{p.label}</td>
              <td className="muted small">{p.detail}</td>
              <td className={`mono num ${p.points < 0 ? 'neg' : ''}`}>
                {p.points >= 0 ? '+' : ''}
                {p.points}
              </td>
            </tr>
          ))}
          {score.multiplier && (
            <tr>
              <td>{score.multiplier.label}</td>
              <td />
              <td className="mono num">×{score.multiplier.value}</td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
