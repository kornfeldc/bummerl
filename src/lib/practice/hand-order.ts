/**
 * Order of the player's hand on screen. The engine keeps cards in deal order; the table shows them
 * sorted (trump first, then alternating colours, Ass down to Unter) or in the player's own order.
 * Orders are lists of card keys (`cardKey`), so they can be saved and survive draws and plays.
 */
import { CARD_POINTS, cardKey, type Card, type Suit } from '$lib/schnapsen/cards';

/** Herz and Schelle (Karo) are red; Grün (Pik) and Eichel (Treff) are dark. */
export function isRedSuit(suit: Suit): boolean {
	return suit === 'herz' || suit === 'schelle';
}

/** A cycle that alternates colours, so any rotation of it alternates too. */
const COLOUR_CYCLE: readonly Suit[] = ['herz', 'gruen', 'schelle', 'eichel'];

/**
 * Suit order for the suits in a hand: the trump suit first (Herz when no trump is known yet, as in
 * Dreierschnapsen before trump is named), then alternating red and dark suits wherever the hand
 * allows it. Missing suits are left out.
 */
export function suitOrder(present: Iterable<Suit>, trump: Suit | null): Suit[] {
	const wanted = new Set(present);
	const start = trump === null ? 0 : COLOUR_CYCLE.indexOf(trump);
	const remaining = COLOUR_CYCLE.map((_, i) => COLOUR_CYCLE[(start + i) % 4]).filter((suit) =>
		wanted.has(suit)
	);
	const order: Suit[] = [];
	while (remaining.length > 0) {
		const last = order.at(-1);
		const alternate = last ? remaining.findIndex((s) => isRedSuit(s) !== isRedSuit(last)) : 0;
		order.push(remaining.splice(Math.max(0, alternate), 1)[0]);
	}
	return order;
}

/** The hand sorted for display: trump suit first, alternating colours, Ass to Unter in a suit. */
export function sortHand(hand: readonly Card[], trump: Suit | null): Card[] {
	const suits = suitOrder(
		hand.map((card) => card.suit),
		trump
	);
	return [...hand].sort(
		(a, b) =>
			suits.indexOf(a.suit) - suits.indexOf(b.suit) || CARD_POINTS[b.rank] - CARD_POINTS[a.rank]
	);
}

/** The hand's cards in the given order; cards missing from the order go to the end. */
export function orderedHand(order: readonly string[], hand: readonly Card[]): Card[] {
	const byKey = new Map(hand.map((card) => [cardKey(card), card]));
	const result: Card[] = [];
	for (const key of order) {
		const card = byKey.get(key);
		if (card) {
			result.push(card);
			byKey.delete(key);
		}
	}
	return [...result, ...byKey.values()];
}

export interface ArrangeOptions {
	/** Null while no trump is known (Dreierschnapsen trump phase, contracts without trump). */
	trump: Suit | null;
	autoSort: boolean;
	/** A card that took the place of another (Atout tauschen): `[oldKey, newKey]`. */
	replaced?: readonly [string, string];
}

/**
 * Updates an order after the hand changed (cards played, drawn or exchanged). Cards that stay keep
 * the player's arrangement. New cards go to their sorted place when sorting automatically, else
 * to the right end; an exchanged card takes the place of the card it replaced.
 */
export function arrangeHand(
	order: readonly string[],
	hand: readonly Card[],
	{ trump, autoSort, replaced }: ArrangeOptions
): string[] {
	const keys = new Set(hand.map(cardKey));
	let kept = order.filter((key) => keys.has(key) || key === replaced?.[0]);
	if (replaced) {
		const [oldKey, newKey] = replaced;
		kept = autoSort
			? kept.filter((key) => key !== oldKey)
			: kept.map((key) => (key === oldKey ? newKey : key));
	}
	kept = kept.filter((key, i) => keys.has(key) && kept.indexOf(key) === i);
	const fresh = hand.filter((card) => !kept.includes(cardKey(card)));
	if (!autoSort) return [...kept, ...fresh.map(cardKey)];

	const rank = new Map(sortHand(hand, trump).map((card, i) => [cardKey(card), i]));
	const suitOf = new Map(hand.map((card) => [cardKey(card), card.suit]));
	const result = [...kept];
	for (const card of fresh) {
		const key = cardKey(card);
		const own = rank.get(key) ?? 0;
		const after = (other: string) => (rank.get(other) ?? 0) > own;
		// Next to its own suit if the hand has it, else before the first card that sorts after it.
		const sameSuit = result.filter((other) => suitOf.get(other) === card.suit);
		let position: number;
		if (sameSuit.length > 0) {
			const next = sameSuit.find(after);
			position = next ? result.indexOf(next) : result.indexOf(sameSuit.at(-1) as string) + 1;
		} else {
			position = result.findIndex(after);
			if (position === -1) position = result.length;
		}
		result.splice(position, 0, key);
	}
	return result;
}

/** Moves the card at index `from` to index `to` (drag to reorder). */
export function moveInOrder(order: readonly string[], from: number, to: number): string[] {
	const result = [...order];
	if (from < 0 || from >= result.length) return result;
	const [key] = result.splice(from, 1);
	result.splice(Math.max(0, Math.min(to, result.length)), 0, key);
	return result;
}
