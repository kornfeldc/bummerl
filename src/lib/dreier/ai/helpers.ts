/** Small shared pieces of the computer players. Everything works on a `SeatView` only. */
import { SUITS, type Suit } from '$lib/schnapsen/cards';
import type { MatchMode } from '$lib/schnapsen/match';
import type { Action, PlayAction } from '../game';
import { CONTRACTS, type ContractId, type Seat } from '../rules';
import type { SeatView } from '../view';
import { cardId } from './model';

/**
 * The Partie standing, which a `SeatView` does not carry. Optional: without it, schwer never doubles
 * "auf Stand".
 */
export interface AiStanding {
	/** Points each seat still has in the Bummal (counting down from 24). */
	remaining: Record<Seat, number>;
	/** Default `bummerl`; in a single game the standing does not matter. */
	mode?: MatchMode;
}

export interface DecisionOptions {
	standing?: AiStanding;
	/** Overrides the level's time budget in ms (tests use `Infinity` for fully seeded results). */
	timeLimitMs?: number;
	/** Clock in ms; default `performance.now`. */
	now?: () => number;
}

const defaultNow = (): number =>
	typeof performance !== 'undefined' ? performance.now() : Date.now();

/** Wall-clock budget for one decision: sampling stops once it is used up. */
export class Budget {
	private readonly deadline: number;
	private readonly now: () => number;

	constructor(ms: number, now: () => number = defaultNow) {
		this.now = now;
		this.deadline = now() + ms;
	}

	expired(): boolean {
		return this.now() >= this.deadline;
	}
}

/** Throws when the view offers no legal action (not this seat's turn, or the game is over). */
export function assertTurn(view: SeatView): void {
	if (view.legalActions.length === 0) {
		throw new Error(`No legal action for ${view.seat}: not its turn or the game is over.`);
	}
}

export function actionsOf<T extends Action['type']>(
	view: SeatView,
	type: T
): Extract<Action, { type: T }>[] {
	return view.legalActions.filter(
		(action): action is Extract<Action, { type: T }> => action.type === type
	);
}

export function canDo(view: SeatView, type: Action['type']): boolean {
	return view.legalActions.some((action) => action.type === type);
}

/**
 * One play action per legal card: the announcing variant when the card may announce (announcing
 * never costs anything), else the plain play.
 */
export function playCandidates(view: SeatView): PlayAction[] {
	const byCard = new Map<number, PlayAction>();
	for (const action of actionsOf(view, 'play')) {
		const id = cardId(action.card);
		const known = byCard.get(id);
		if (!known || action.announce) byCard.set(id, action);
	}
	return [...byCard.values()];
}

/** The game value of a contract result from the declarer's side, without the Kontra multiplier. */
export function resultPoints(
	contract: ContractId,
	withoutTalon: boolean,
	solverValue: number
): number {
	const bonus = withoutTalon ? 1 : 0;
	const base =
		CONTRACTS[contract].goal === 'sixtySix' ? Math.abs(solverValue) : CONTRACTS[contract].value;
	return solverValue > 0 ? base + bonus : -(base + bonus);
}

export function suitOfIndex(index: number): Suit | null {
	return index >= 0 ? SUITS[index] : null;
}
