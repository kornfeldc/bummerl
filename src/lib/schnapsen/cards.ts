export type Suit = 'herz' | 'schelle' | 'gruen' | 'eichel';
export type Rank = 'A' | '10' | 'K' | 'O' | 'U';
export type DeckStyle = 'doppeldeutsch' | 'franzoesisch';

export interface Card {
	suit: Suit;
	rank: Rank;
}

export const SUITS: readonly Suit[] = ['herz', 'schelle', 'gruen', 'eichel'];
export const RANKS: readonly Rank[] = ['A', '10', 'K', 'O', 'U'];
export const DECK_STYLES: readonly DeckStyle[] = ['doppeldeutsch', 'franzoesisch'];

/** The 20 Schnapsen cards, grouped by suit, each suit from Ass down to Unter. */
export const ALL_CARDS: readonly Card[] = SUITS.flatMap((suit) =>
	RANKS.map((rank) => ({ suit, rank }))
);

export const CARD_POINTS: Readonly<Record<Rank, number>> = { A: 11, '10': 10, K: 4, O: 3, U: 2 };

const SUIT_NAMES: Record<DeckStyle, Record<Suit, string>> = {
	doppeldeutsch: { herz: 'Herz', schelle: 'Schelle', gruen: 'Grün', eichel: 'Eichel' },
	franzoesisch: { herz: 'Herz', schelle: 'Karo', gruen: 'Pik', eichel: 'Treff' }
};

const RANK_NAMES: Record<DeckStyle, Record<Rank, string>> = {
	doppeldeutsch: { A: 'Ass', '10': 'Zehner', K: 'König', O: 'Ober', U: 'Unter' },
	franzoesisch: { A: 'Ass', '10': 'Zehner', K: 'König', O: 'Dame', U: 'Bube' }
};

export function cardPoints(card: Card): number {
	return CARD_POINTS[card.rank];
}

export function suitName(deck: DeckStyle, suit: Suit): string {
	return SUIT_NAMES[deck][suit];
}

export function rankName(deck: DeckStyle, rank: Rank): string {
	return RANK_NAMES[deck][rank];
}

/** German card name, e.g. "Grün-Ober" or "Pik-Dame". */
export function cardName(deck: DeckStyle, card: Card): string {
	return `${suitName(deck, card.suit)}-${rankName(deck, card.rank)}`;
}

/** Stable key for lists, e.g. "gruen-O". */
export function cardKey(card: Card): string {
	return `${card.suit}-${card.rank}`;
}

/** True when both values describe the same card. */
export function sameCard(a: Card, b: Card): boolean {
	return a.suit === b.suit && a.rank === b.rank;
}

/** True when `value` is a well-formed card, e.g. after reading a saved game. */
export function isCard(value: unknown): value is Card {
	if (typeof value !== 'object' || value === null) return false;
	const { suit, rank } = value as Partial<Card>;
	return SUITS.includes(suit as Suit) && RANKS.includes(rank as Rank);
}
