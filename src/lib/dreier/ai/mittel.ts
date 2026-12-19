/**
 * mittel: Perfect Information Monte Carlo with about 24 layouts per card, solved exactly for
 * win or lose. Layouts respect everything the seat has seen (voids, "could not beat", known cards)
 * and fit the declarer's contract. Bidding, talon, discard and raise judge the candidates by
 * sampling with heuristic discards; it bids or raises at a 70% win chance, says Kontra at a 70%
 * win chance of the defenders and Re at 70% of its own. Trump: the best Normalspiel by sampling.
 */
import type { Rng } from '$lib/schnapsen/random';
import type { Action } from '../game';
import type { SeatView } from '../view';
import type { DecisionOptions } from './helpers';
import { chooseSearchAction, type SearchLevel } from './search-player';

export const MITTEL: SearchLevel = {
	objective: 'win',
	playSamples: 24,
	contractSamples: 40,
	trumpSamples: 24,
	minSamples: 8,
	timeMs: 250,
	bidThreshold: 0.7,
	kontraThreshold: 0.7,
	reThreshold: 0.7,
	evidence: 'contract',
	enumerateUpTo: 0,
	discardCandidates: 3,
	raiseDiscardCandidates: 2,
	aufStand: false,
	compareWithNormal: false
};

export function chooseAction(view: SeatView, rng: Rng, options?: DecisionOptions): Action {
	return chooseSearchAction(view, MITTEL, rng, options);
}
