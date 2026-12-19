/**
 * Computer players for Dreierschnapsen (Franz and Resi). Each level is a function of the computer's
 * own `SeatView` and a seeded RNG, so it never peeks at hidden cards and a decision can be
 * replayed (unless the time budget cuts sampling short). In the app, use `requestDreierAction` from
 * `./client`, which runs mittel and schwer in a Web Worker.
 *
 * - `leicht.ts`: rules of thumb; `mittel.ts`/`schwer.ts`: sampling plus exact search
 *   (`search-player.ts`);
 * - `solver.ts`: double-dummy search; `sampling.ts`/`beliefs.ts`/`history.ts`: layouts consistent
 *   with what a seat has seen; `evaluate.ts`: hand heuristics per contract.
 */
import type { Level } from '$lib/schnapsen/match';
import type { Rng } from '$lib/schnapsen/random';
import { canClaimView } from '../claim';
import type { Action } from '../game';
import type { SeatView } from '../view';
import type { DecisionOptions } from './helpers';
import { chooseAction as leicht } from './leicht';
import { chooseAction as mittel } from './mittel';
import { chooseAction as schwer } from './schwer';

export type { AiStanding, DecisionOptions } from './helpers';

/**
 * The action Franz or Resi takes at `level` in `view`: "Auflegen" whenever it is allowed, else the
 * level's choice. `options.standing` (the Partie's remaining points) lets schwer double "auf
 * Stand". Throws when the view has no legal action.
 */
export function chooseDreierAction(
	view: SeatView,
	level: Level,
	rng: Rng,
	options?: DecisionOptions
): Action {
	// A certain contract is laid down at every level: it ends the game with the win at once.
	if (canClaimView(view)) return { type: 'claim' };
	switch (level) {
		case 'leicht':
			return leicht(view, rng);
		case 'mittel':
			return mittel(view, rng, options);
		case 'schwer':
			return schwer(view, rng, options);
	}
}
