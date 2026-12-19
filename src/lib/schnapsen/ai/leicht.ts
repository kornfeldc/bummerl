/**
 * leicht: plays a random legal card. Never swaps the trump card or closes; it may announce a pair
 * by chance, because announcing leads are among the legal plays it picks from.
 */
import type { Action } from '../game';
import { randomInt, type Rng } from '../random';
import type { SeatView } from '../view';
import { assertTurn } from './helpers';

export function chooseAction(view: SeatView, rng: Rng): Action {
	assertTurn(view);
	const plays = view.legalActions.filter((action) => action.type === 'play');
	return plays[randomInt(rng, plays.length)];
}
