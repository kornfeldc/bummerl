/**
 * Compact card model for the computer players: a card is an id 0–19 (`suit * 5 + rank`, in the
 * order of `ALL_CARDS`: Ass, Zehner, König, Ober, Unter per suit), a set of cards is a 20-bit mask
 * and a seat is its index in `SEATS` (clockwise: player, franz, resi).
 */
import { ALL_CARDS, cardPoints, RANKS, SUITS, type Card, type Suit } from '$lib/schnapsen/cards';
import { rankStrength, SEATS, type CardOrder, type FullSuit, type Seat } from '../rules';

export const CARD_COUNT = 20;

/** All 20 cards. */
export const FULL_MASK = (1 << CARD_COUNT) - 1;

/** The five cards of each suit. */
export const SUIT_MASKS: readonly number[] = [0x1f, 0x1f << 5, 0x1f << 10, 0x1f << 15];

/** Augen per card id. */
export const POINTS: readonly number[] = ALL_CARDS.map(cardPoints);

export const ACE_MASK = SUIT_MASKS.reduce((mask, _, suit) => mask | (1 << (suit * 5)), 0);

export const suitOf = (id: number): number => (id / 5) | 0;

/** 0 = Ass, 1 = Zehner, 2 = König, 3 = Ober, 4 = Unter. */
export const rankOf = (id: number): number => id % 5;

export const KING = 2;
export const OBER = 3;

export function cardId(card: Card): number {
	return SUITS.indexOf(card.suit) * 5 + RANKS.indexOf(card.rank);
}

export function idCard(id: number): Card {
	return ALL_CARDS[id];
}

export function maskOf(cards: readonly Card[]): number {
	let mask = 0;
	for (const card of cards) mask |= 1 << cardId(card);
	return mask;
}

/** The ids in a mask, ascending (so strongest first within a suit in the standard order). */
export function idsOf(mask: number): number[] {
	const ids: number[] = [];
	for (let m = mask; m !== 0; m &= m - 1) ids.push(31 - Math.clz32(m & -m));
	return ids;
}

export function cardsOf(mask: number): Card[] {
	return idsOf(mask).map(idCard);
}

export function popcount(mask: number): number {
	let m = mask - ((mask >>> 1) & 0x55555555);
	m = (m & 0x33333333) + ((m >>> 2) & 0x33333333);
	return (((m + (m >>> 4)) & 0x0f0f0f0f) * 0x01010101) >>> 24;
}

/** Suit index 0–3, or -1 for no trump. */
export function suitIndex(suit: Suit | null): number {
	return suit === null ? -1 : SUITS.indexOf(suit);
}

export function seatIndex(seat: Seat): number {
	return SEATS.indexOf(seat);
}

export const nextIndex = (seat: number): number => (seat + 1) % 3;

export const pairMask = (suit: number): number =>
	(1 << (suit * 5 + KING)) | (1 << (suit * 5 + OBER));

/** Strength of each card id within its suit for a card order (higher wins, 1–5). */
export const STRENGTH: Readonly<Record<CardOrder, readonly number[]>> = {
	standard: ALL_CARDS.map((card) => rankStrength(card.rank, 'standard')),
	zehnerloch: ALL_CARDS.map((card) => rankStrength(card.rank, 'zehnerloch'))
};

function higherMasks(order: CardOrder): number[] {
	const strength = STRENGTH[order];
	return ALL_CARDS.map((_, id) => {
		let mask = 0;
		for (let other = suitOf(id) * 5; other < suitOf(id) * 5 + 5; other++) {
			if (strength[other] > strength[id]) mask |= 1 << other;
		}
		return mask;
	});
}

/** For each card id, the cards of its suit that beat it in a card order. */
export const HIGHER: Readonly<Record<CardOrder, readonly number[]>> = {
	standard: higherMasks('standard'),
	zehnerloch: higherMasks('zehnerloch')
};

/**
 * The suit index of which `hand` holds all five cards (any suit for `anySuit`, only `trump` for
 * `trump`), or -1. Mirrors `fullSuitOf` in `rules.ts`.
 */
export function fullSuitIndex(hand: number, mode: FullSuit, trump: number): number {
	if (mode === null) return -1;
	if (mode === 'trump') {
		return trump >= 0 && (hand & SUIT_MASKS[trump]) === SUIT_MASKS[trump] ? trump : -1;
	}
	for (let suit = 0; suit < 4; suit++) {
		if ((hand & SUIT_MASKS[suit]) === SUIT_MASKS[suit]) return suit;
	}
	return -1;
}

/** A 6-card instant win: the full suit plus an Ass of another suit. Mirrors `isInstantWinHand`. */
export function isInstantWinMask(hand: number, mode: FullSuit, trump: number): boolean {
	const suit = fullSuitIndex(hand, mode, trump);
	if (suit < 0) return false;
	const rest = hand & ~SUIT_MASKS[suit];
	return popcount(rest) === 1 && (rest & ACE_MASK) !== 0;
}
