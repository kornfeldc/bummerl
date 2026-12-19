/**
 * mittel: always swaps in the trump Unter, always announces (40 first, leading the Ober), never
 * closes. With an open talon it wins with the cheapest higher card of the led suit, trumps only an
 * Ass or Zehner and otherwise throws its cheapest card. It takes any trick that reaches 66. Once
 * the talon is closed or used up it leads its Asses first.
 */
import { cardPoints, type Card } from '../cards';
import type { Action } from '../game';
import type { Rng } from '../random';
import type { SeatView } from '../view';
import {
	announcingLead,
	assertTurn,
	basicCost,
	canDo,
	cardsReaching66,
	cheapest,
	play,
	playableCards,
	winningCards
} from './helpers';

type CardCost = (card: Card) => number;

/** Picks the card to lead under Farb- und Stichzwang, or null to lead the cheapest card. */
export type StrictLeadChoice = (view: SeatView, cards: Card[]) => Card | null;

/** mittel's strict lead: an Ass, the trump Ass first. */
export function aceFirst(view: SeatView, cards: Card[]): Card | null {
	const aces = cards.filter((card) => card.rank === 'A');
	return aces.find((card) => card.suit === view.trump) ?? aces[0] ?? null;
}

/** Leading: announce if possible, then the strict-mode preference, else the cheapest card. */
export function leadAction(view: SeatView, cost: CardCost, strictLead: StrictLeadChoice): Action {
	const announcing = announcingLead(view);
	if (announcing) return announcing;
	const cards = playableCards(view);
	if (view.strict) {
		const strong = strictLead(view, cards);
		if (strong) return play(strong);
	}
	return play(cheapest(cards, cost));
}

/** Following the card on the table. */
export function followAction(view: SeatView, cost: CardCost): Action {
	const cards = playableCards(view);
	const reaching66 = cardsReaching66(view, cards);
	if (reaching66.length > 0) return play(cheapest(reaching66, cost));

	const winners = winningCards(view, cards);
	if (view.strict) return play(cheapest(winners.length > 0 ? winners : cards, cost));

	const lead = view.lead as Card;
	const higherOfSuit = winners.filter((card) => card.suit === lead.suit);
	if (higherOfSuit.length > 0) return play(cheapest(higherOfSuit, cardPoints));

	if (lead.suit !== view.trump && (lead.rank === 'A' || lead.rank === '10')) {
		const trumps = winners.filter((card) => card.suit === view.trump);
		if (trumps.length > 0) return play(cheapest(trumps, cardPoints));
	}
	return play(cheapest(cards, cost));
}

export function chooseAction(view: SeatView, rng?: Rng): Action {
	void rng;
	assertTurn(view);
	if (canDo(view, 'exchangeTrump')) return { type: 'exchangeTrump' };
	const cost = basicCost(view);
	return view.lead === null ? leadAction(view, cost, aceFirst) : followAction(view, cost);
}
