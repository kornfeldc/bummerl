/**
 * schwer: everything mittel does, plus card counting. Under Farb- und Stichzwang it leads only
 * cards that cannot be beaten (before falling back to its cheapest card); it closes the talon when
 * it already has points and points + Σ(value + 3) over its unbeatable cards reach 70; and once the
 * talon is used up it searches every line of play exactly for the most game points. It never runs
 * that search after closing while cards remain in the talon.
 */
import { cardPoints, type Card } from '../cards';
import type { Action } from '../game';
import type { Rng } from '../random';
import type { SeatView } from '../view';
import { assertTurn, canDo, countingCost, isTalonUsedUp, isUnbeatable } from './helpers';
import { followAction, leadAction } from './mittel';
import { bestEndgameAction } from './search';

/** Closing threshold from the spec. */
export const CLOSE_THRESHOLD = 70;

/** Strict lead: the most valuable card that cannot be beaten. */
export function unbeatableFirst(view: SeatView, cards: Card[]): Card | null {
	const safe = cards.filter((card) => isUnbeatable(view, card));
	if (safe.length === 0) return null;
	return safe.reduce((best, card) => (cardPoints(card) > cardPoints(best) ? card : best));
}

/** Closing heuristic: has points, and points + Σ(value + 3) of unbeatable cards in hand ≥ 70. */
export function shouldClose(view: SeatView): boolean {
	const points = view.score.total;
	if (points === 0) return false;
	const safeValue = view.hand
		.filter((card) => isUnbeatable(view, card))
		.reduce((sum, card) => sum + cardPoints(card) + 3, 0);
	return points + safeValue >= CLOSE_THRESHOLD;
}

export function chooseAction(view: SeatView, rng?: Rng): Action {
	void rng;
	assertTurn(view);
	if (canDo(view, 'exchangeTrump')) return { type: 'exchangeTrump' };
	if (isTalonUsedUp(view)) {
		const best = bestEndgameAction(view);
		if (best) return best;
	}
	const cost = countingCost(view);
	if (view.lead !== null) return followAction(view, cost);
	if (canDo(view, 'close') && shouldClose(view)) return { type: 'close' };
	return leadAction(view, cost, unbeatableFirst);
}
