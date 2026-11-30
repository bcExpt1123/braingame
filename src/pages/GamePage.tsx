import { Link, useParams } from 'react-router-dom';
import { GameShell } from '../components/GameShell';
import { getGame } from '../core/games/registry';

export function GamePage() {
  const { id } = useParams();
  const game = getGame(id);
  if (!game) {
    return (
      <div className="panel">
        <p>Game “{id}” not found.</p>
        <Link to="/" className="link">← Back to all games</Link>
      </div>
    );
  }
  // key: switching games resets all game state.
  return <GameShell key={game.id} game={game} />;
}
