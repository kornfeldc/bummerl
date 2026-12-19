/**
 * schwer: like mittel, with up to 200 layouts per decision (fewer when the time budget runs out),
 * scored by expected game points (the Normalspiel's 1/2/3 and ohne Talon included). Layouts are
 * weighed by every bid and pass it has seen, and every layout is listed exactly once few cards are
 * hidden. It bids and raises at a 55% win chance when the expected value beats passing (Vorhand
 * compares with its Normalspiel), says Kontra at 55% for the defenders (Re at 60%), and Kontra
 * "auf Stand" whenever the declarer's win would end the Partie for him anyway.
 */
import type { Rng } from '$lib/schnapsen/random';
import type { Action } from '../game';
import type { SeatView } from '../view';
import type { DecisionOptions } from './helpers';
import { chooseSearchAction, type SearchLevel } from './search-player';

export const SCHWER: SearchLevel = {
	objective: 'points',
	playSamples: 200,
	contractSamples: 160,
	trumpSamples: 60,
	minSamples: 16,
	timeMs: 700,
	bidThreshold: 0.55,
	kontraThreshold: 0.55,
	reThreshold: 0.6,
	evidence: 'auction',
	enumerateUpTo: 200,
	discardCandidates: 5,
	raiseDiscardCandidates: 3,
	aufStand: true,
	compareWithNormal: true
};

export function chooseAction(view: SeatView, rng: Rng, options?: DecisionOptions): Action {
	return chooseSearchAction(view, SCHWER, rng, options);
}
