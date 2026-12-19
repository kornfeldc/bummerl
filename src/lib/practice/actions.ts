/**
 * What the player may do right now, read from the player's own `SeatView` only. The table shows
 * one "20/40 ansagen" button per pair, "Atout tauschen" and "Zudrehen" only while they are legal.
 */
import { cardKey, sameCard, type Card, type Suit } from '$lib/schnapsen/cards';
import type { Action } from '$lib/schnapsen/game';
import type { SeatView } from '$lib/schnapsen/view';
import { suitOrder } from './hand-order';

export interface AnnounceOption {
	suit: Suit;
	points: 20 | 40;
}

/** Pairs the player may announce now (on lead), the 40 first, then in hand-sort suit order. */
export function announceOptions(view: SeatView): AnnounceOption[] {
	const suits = new Set<Suit>();
	for (const action of view.legalActions) {
		if (action.type === 'play' && action.announce) suits.add(action.card.suit);
	}
	return suitOrder(suits, view.trump).map((suit) => ({
		suit,
		points: suit === view.trump ? 40 : 20
	}));
}

/** An empty, shared set of card keys (nothing playable). */
export const NO_CARDS: ReadonlySet<string> = new Set();

export function canExchangeTrump(view: SeatView): boolean {
	return view.legalActions.some((action) => action.type === 'exchangeTrump');
}

export function canCloseTalon(view: SeatView): boolean {
	return view.legalActions.some((action) => action.type === 'close');
}

/**
 * Keys of the cards a tap may play. While announcing a pair only its König and Ober count; a
 * plain tap on them plays without announcing.
 */
export function playableKeys(view: SeatView, announceSuit: Suit | null): Set<string> {
	const keys = new Set<string>();
	for (const action of view.legalActions) {
		if (action.type !== 'play') continue;
		const announcing = Boolean(action.announce);
		if (announceSuit === null ? !announcing : announcing && action.card.suit === announceSuit) {
			keys.add(cardKey(action.card));
		}
	}
	return keys;
}

/** The action for tapping `card`, or null when that card may not be played now. */
export function actionForCard(
	view: SeatView,
	card: Card,
	announceSuit: Suit | null
): Action | null {
	const announce = announceSuit !== null;
	if (announce && card.suit !== announceSuit) return null;
	const action = view.legalActions.find(
		(candidate) =>
			candidate.type === 'play' &&
			sameCard(candidate.card, card) &&
			Boolean(candidate.announce) === announce
	);
	return action ?? null;
}

/** Cards left to draw: the face-down talon plus the face-up trump card under it. */
export function cardsLeft(view: Pick<SeatView, 'talonCount' | 'trumpCard'>): number {
	return view.talonCount + (view.trumpCard ? 1 : 0);
}
