/**
 * Exact endgame search for `schwer`. Once the talon is used up, the cards a seat has not seen are
 * exactly the opponent's hand, so the position is fully known and fair to search. Minimax with
 * alpha-beta pruning maximises the signed game points (+1/2/3 for a win, −1/2/3 for a loss).
 *
 * The rules mirror `game.ts` for a used-up talon: Farb- und Stichzwang, announcements on lead
 * (ending the game at once when they reach 66 with a trick in hand), 66 after a trick, and the
 * last trick winning 1 game point. Tests compare this solver with a brute force over `applyAction`.
 */
import { cardPoints, type Card, type Suit } from '../cards';
import type { PlayAction } from '../game';
import {
	announcementPoints,
	beats,
	canAnnounceWith,
	SCHNEIDER_LIMIT,
	strictFollowCards,
	TARGET_POINTS
} from '../rules';
import type { SeatView } from '../view';
import { isTalonUsedUp, opponentTrickPoints } from './helpers';

type Side = 0 | 1;
type Pair<T> = [T, T];

/** A used-up-talon position. Side 0 is the searching seat (maximiser), side 1 its opponent. */
export interface EndgamePosition {
	trump: Suit;
	hands: Pair<Card[]>;
	trickPoints: Pair<number>;
	hasTrick: Pair<boolean>;
	/** All announcement points, counted or still pending. */
	announced: Pair<number>;
	leader: Side;
	lead: Card | null;
}

export interface EndgameMove {
	card: Card;
	announce: boolean;
}

export interface EndgameSolution {
	move: EndgameMove;
	/** Signed game points for side 0 with best play from both sides. */
	value: number;
}

function moverOf(pos: EndgamePosition): Side {
	return pos.lead === null ? pos.leader : ((1 - pos.leader) as Side);
}

function movesFor(pos: EndgamePosition, mover: Side): EndgameMove[] {
	const hand = pos.hands[mover];
	if (pos.lead !== null) {
		return strictFollowCards(hand, pos.lead, pos.trump).map((card) => ({ card, announce: false }));
	}
	const moves: EndgameMove[] = [];
	for (const card of hand) {
		if (canAnnounceWith(hand, card)) moves.push({ card, announce: true });
		moves.push({ card, announce: false });
	}
	return moves;
}

function winValue(pos: EndgamePosition, winner: Side): number {
	const loser = (1 - winner) as Side;
	let points: number;
	if (!pos.hasTrick[loser]) points = 3;
	else points = pos.trickPoints[loser] + pos.announced[loser] < SCHNEIDER_LIMIT ? 2 : 1;
	return winner === 0 ? points : -points;
}

/** Plays a move: returns the final value for side 0, or the next position. */
function step(pos: EndgamePosition, mover: Side, move: EndgameMove): number | EndgamePosition {
	const hands: Pair<Card[]> = [pos.hands[0], pos.hands[1]];
	hands[mover] = hands[mover].filter((card) => card !== move.card);

	if (pos.lead === null) {
		const announced: Pair<number> = [pos.announced[0], pos.announced[1]];
		if (move.announce) {
			announced[mover] += announcementPoints(move.card.suit, pos.trump);
			if (pos.hasTrick[mover] && pos.trickPoints[mover] + announced[mover] >= TARGET_POINTS) {
				return winValue({ ...pos, announced }, mover);
			}
		}
		return { ...pos, hands, announced, lead: move.card };
	}

	const winner: Side = beats(move.card, pos.lead, pos.trump) ? mover : pos.leader;
	const trickPoints: Pair<number> = [pos.trickPoints[0], pos.trickPoints[1]];
	const hasTrick: Pair<boolean> = [pos.hasTrick[0], pos.hasTrick[1]];
	trickPoints[winner] += cardPoints(pos.lead) + cardPoints(move.card);
	hasTrick[winner] = true;
	const next: EndgamePosition = {
		...pos,
		hands,
		trickPoints,
		hasTrick,
		leader: winner,
		lead: null
	};
	if (trickPoints[winner] + pos.announced[winner] >= TARGET_POINTS) return winValue(next, winner);
	if (hands[0].length === 0 && hands[1].length === 0) return winner === 0 ? 1 : -1;
	return next;
}

function minimax(pos: EndgamePosition, alpha: number, beta: number): number {
	const mover = moverOf(pos);
	let best = mover === 0 ? -Infinity : Infinity;
	for (const move of movesFor(pos, mover)) {
		const outcome = step(pos, mover, move);
		const value = typeof outcome === 'number' ? outcome : minimax(outcome, alpha, beta);
		if (mover === 0) {
			best = Math.max(best, value);
			alpha = Math.max(alpha, best);
		} else {
			best = Math.min(best, value);
			beta = Math.min(beta, best);
		}
		if (alpha >= beta) break;
	}
	return best;
}

/** Best move for side 0, which must be to move. Ties keep the first move found (announcements first). */
export function solveEndgame(pos: EndgamePosition): EndgameSolution {
	if (moverOf(pos) !== 0) throw new Error('solveEndgame: side 0 must be to move.');
	let best: EndgameSolution | null = null;
	let alpha = -Infinity;
	for (const move of movesFor(pos, 0)) {
		const outcome = step(pos, 0, move);
		const value = typeof outcome === 'number' ? outcome : minimax(outcome, alpha, Infinity);
		if (best === null || value > best.value) {
			best = { move, value };
			alpha = value;
		}
	}
	if (best === null) throw new Error('solveEndgame: no move.');
	return best;
}

const sumAnnouncements = (list: readonly { points: number }[]) =>
	list.reduce((sum, a) => sum + a.points, 0);

/** The fully known position behind a view once the talon is used up; null before that. */
export function endgamePosition(view: SeatView): EndgamePosition | null {
	if (!isTalonUsedUp(view) || view.unseen.length !== view.opponentHandCount) return null;
	return {
		trump: view.trump,
		hands: [[...view.hand], [...view.unseen]],
		trickPoints: [view.score.trickPoints, opponentTrickPoints(view)],
		hasTrick: [view.score.tricks > 0, view.opponentTrickCount > 0],
		announced: [sumAnnouncements(view.announcements), sumAnnouncements(view.opponentAnnouncements)],
		leader: view.leader === view.seat ? 0 : 1,
		lead: view.lead
	};
}

/** The exact best play once the talon is used up, or null when the search does not apply. */
export function bestEndgameAction(view: SeatView): PlayAction | null {
	if (view.turn !== view.seat || view.result !== null) return null;
	const pos = endgamePosition(view);
	if (!pos) return null;
	const { move } = solveEndgame(pos);
	return move.announce
		? { type: 'play', card: move.card, announce: true }
		: { type: 'play', card: move.card };
}
