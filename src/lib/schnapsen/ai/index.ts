/**
 * Computer players. Each level is a pure function of the computer's own `SeatView` and a seeded
 * RNG, so decisions are fair (no peeking) and replayable. In the app, use `requestComputerAction`
 * from `./client`, which runs `schwer` in a Web Worker.
 */
import type { Action } from '../game';
import type { Level } from '../match';
import type { Rng } from '../random';
import type { SeatView } from '../view';
import { chooseAction as leicht } from './leicht';
import { chooseAction as mittel } from './mittel';
import { chooseAction as schwer } from './schwer';

const PLAYERS: Record<Level, (view: SeatView, rng: Rng) => Action> = { leicht, mittel, schwer };

/** The action the computer at `level` takes in `view`. Throws when the view has no legal action. */
export function chooseComputerAction(view: SeatView, level: Level, rng: Rng): Action {
	return PLAYERS[level](view, rng);
}
