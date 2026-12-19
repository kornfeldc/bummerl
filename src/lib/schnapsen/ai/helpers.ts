/** Shared building blocks for the computer players. Everything works on a `SeatView` only. */
import { cardPoints, sameCard, type Card } from '../cards';
import type { Action, PlayAction } from '../game';
import { beats, sumPoints, TARGET_POINTS } from '../rules';
import type { SeatView } from '../view';

export function play(card: Card): PlayAction {
	return { type: 'play', card };
}

/** Distinct legal cards (announcing variants folded in). */
export function playableCards(view: SeatView): Card[] {
	const cards: Card[] = [];
	for (const action of view.legalActions) {
		if (action.type === 'play' && !cards.some((card) => sameCard(card, action.card))) {
			cards.push(action.card);
		}
	}
	return cards;
}

export function canDo(view: SeatView, type: Action['type']): boolean {
	return view.legalActions.some((action) => action.type === type);
}

/** Picks the card with the lowest cost; ties keep hand order, so the choice is deterministic. */
export function cheapest(cards: readonly Card[], cost: (card: Card) => number): Card {
	return cards.reduce((best, card) => (cost(card) < cost(best) ? card : best));
}

/** Simple cost for throwing a card: its Augen, trumps much dearer. */
export function basicCost(view: SeatView): (card: Card) => number {
	return (card) => cardPoints(card) + (card.suit === view.trump ? 15 : 0);
}

/**
 * Card-counting cost: like `basicCost`, but a König or Ober whose partner has not been seen yet is
 * kept a little longer, since the pair may still come together.
 */
export function countingCost(view: SeatView): (card: Card) => number {
	const base = basicCost(view);
	return (card) => {
		let cost = base(card);
		if (card.rank === 'K' || card.rank === 'O') {
			const partner: Card = { suit: card.suit, rank: card.rank === 'K' ? 'O' : 'K' };
			if (view.unseen.some((unseen) => sameCard(unseen, partner))) cost += 6;
		}
		return cost;
	};
}

/** Cards that take the trick currently on the table. */
export function winningCards(view: SeatView, cards: readonly Card[]): Card[] {
	const lead = view.lead;
	if (!lead) return [];
	return cards.filter((card) => beats(card, lead, view.trump));
}

/** Own Augen after taking the current trick with `card` (pending announcements start to count). */
export function totalAfterWinning(view: SeatView, card: Card): number {
	const { trickPoints, announced, pending } = view.score;
	const lead = view.lead ? cardPoints(view.lead) : 0;
	return trickPoints + announced + pending + lead + cardPoints(card);
}

/** Cards that win the trick and reach 66. */
export function cardsReaching66(view: SeatView, cards: readonly Card[]): Card[] {
	return winningCards(view, cards).filter((card) => totalAfterWinning(view, card) >= TARGET_POINTS);
}

/**
 * The announcing lead for the best pair in hand, preferring the 40, leading the Ober.
 * Null when no pair can be announced.
 */
export function announcingLead(view: SeatView): PlayAction | null {
	const announcing = view.legalActions.filter(
		(action): action is PlayAction => action.type === 'play' && action.announce === true
	);
	if (announcing.length === 0) return null;
	const suit = (announcing.find((a) => a.card.suit === view.trump) ?? announcing[0]).card.suit;
	return (
		announcing.find((a) => a.card.suit === suit && a.card.rank === 'O') ??
		(announcing.find((a) => a.card.suit === suit) as PlayAction)
	);
}

/**
 * True when `card`, led now, cannot be beaten by any card this seat has not seen: no unseen higher
 * card of its suit, and it is a trump or no unseen trump is left.
 */
export function isUnbeatable(view: SeatView, card: Card): boolean {
	const higher = view.unseen.some(
		(unseen) => unseen.suit === card.suit && cardPoints(unseen) > cardPoints(card)
	);
	if (higher) return false;
	return card.suit === view.trump || !view.unseen.some((unseen) => unseen.suit === view.trump);
}

/**
 * The opponent's trick points, by counting: 120 minus everything else this seat can account for
 * (own tricks, own hand, unseen cards, the card on the table and the face-up trump card).
 */
export function opponentTrickPoints(view: SeatView): number {
	return (
		120 -
		view.score.trickPoints -
		sumPoints(view.hand) -
		sumPoints(view.unseen) -
		(view.lead ? cardPoints(view.lead) : 0) -
		(view.trumpCard ? cardPoints(view.trumpCard) : 0)
	);
}

/** True once the talon, including the trump card, has been drawn completely (not closed). */
export function isTalonUsedUp(view: SeatView): boolean {
	return view.talonCount === 0 && view.trumpCard === null;
}

/** Throws when the view offers no legal action (not this seat's turn, or the game is over). */
export function assertTurn(view: SeatView): void {
	if (view.legalActions.length === 0) {
		throw new Error(`No legal action for ${view.seat}: not its turn or the game is over.`);
	}
}
