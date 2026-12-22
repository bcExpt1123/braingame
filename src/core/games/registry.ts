import { anagram } from '../../games/anagram';
import { balltrack } from '../../games/balltrack';
import { bigger } from '../../games/bigger';
import { cardback } from '../../games/cardback';
import { cardshift } from '../../games/cardshift';
import { catchpoint } from '../../games/catchpoint';
import { concentration } from '../../games/concentration';
import { convquiz } from '../../games/convquiz';
import { directions } from '../../games/directions';
import { driftdots } from '../../games/driftdots';
import { drivespot } from '../../games/drivespot';
import { facerecall } from '../../games/facerecall';
import { faintfind } from '../../games/faintfind';
import { falling } from '../../games/falling';
import { feelingmatch } from '../../games/feelingmatch';
import { fishfeed } from '../../games/fishfeed';
import { flashgrid } from '../../games/flashgrid';
import { flipgrid } from '../../games/flipgrid';
import { flock } from '../../games/flock';
import { gonogo } from '../../games/gonogo';
import { hiddenrule } from '../../games/hiddenrule';
import { juggle } from '../../games/juggle';
import { lanedodger } from '../../games/lanedodger';
import { leftright } from '../../games/leftright';
import { lettergrab } from '../../games/lettergrab';
import { lineup } from '../../games/lineup';
import { listenback } from '../../games/listenback';
import { lookaway } from '../../games/lookaway';
import { matchback } from '../../games/matchback';
import { meaningink } from '../../games/meaningink';
import { minesweeper } from '../../games/minesweeper';
import { nback } from '../../games/nback';
import { numseq } from '../../games/numseq';
import { oddone } from '../../games/oddone';
import { quickmath } from '../../games/quickmath';
import { reaction } from '../../games/reaction';
import { rotation } from '../../games/rotation';
import { samelast } from '../../games/samelast';
import { sameplace } from '../../games/sameplace';
import { schulte } from '../../games/schulte';
import { sequence } from '../../games/sequence';
import { shadespot } from '../../games/shadespot';
import { shapeseq } from '../../games/shapeseq';
import { soundalike } from '../../games/soundalike';
import { steadytrace } from '../../games/steadytrace';
import { stepping } from '../../games/stepping';
import { stroop } from '../../games/stroop';
import { targettap } from '../../games/targettap';
import { turnedmap } from '../../games/turnedmap';
import { tworules } from '../../games/tworules';
import { typing } from '../../games/typing';
import type { AnyGameDefinition } from './types';

/** Add new games here. Order = order on the home page. */
export const GAMES: AnyGameDefinition[] = [concentration, minesweeper, schulte, stroop, quickmath, rotation, anagram, nback, sequence, gonogo, flipgrid, oddone, numseq, flashgrid, flock, falling, samelast, bigger, tworules, hiddenrule, balltrack, meaningink, matchback, lettergrab, stepping, fishfeed, shapeseq, reaction, targettap, typing, steadytrace, catchpoint, lookaway, driftdots, lineup, faintfind, shadespot, leftright, turnedmap, juggle, directions, drivespot, cardshift, listenback, cardback, facerecall, convquiz, lanedodger, sameplace, soundalike, feelingmatch];

export function getGame(id: string | undefined): AnyGameDefinition | undefined {
  return GAMES.find((g) => g.id === id);
}
