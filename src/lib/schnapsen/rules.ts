import { cardPoints, type Card, type Suit } from './cards';

/** The two seats at the practice table. */
export type Seat = 'player' | 'computer';

export const SEATS: readonly Seat[] = ['player', 'computer'];

/** Augen needed to win a game (Abmelden happens automatically). */
export const TARGET_POINTS = 66;

/** A loser below this many Augen is Schneider (2 game points). */
export const SCHNEIDER_LIMIT = 33;

export function otherSeat(seat: Seat): Seat {
	return seat === 'player' ? 'computer' : 'player';
}

/** True when `card`, played to `led`, takes the trick: a higher card of the led suit, or a trump on a non-trump lead. */
export function beats(card: Card, led: Card, trump: Suit): boolean {
	if (card.suit === led.suit) return cardPoints(card) > cardPoints(led);
	return card.suit === trump;
}

/** Who takes a trick led by `leader`. Card values double as the rank order Ass > Zehner > König > Ober > Unter. */
export function trickWinner(leader: Seat, lead: Card, follow: Card, trump: Suit): Seat {
	return beats(follow, lead, trump) ? otherSeat(leader) : leader;
}

/**
 * Cards a follower may play under Farb- und Stichzwang (talon closed or used up):
 * a higher card of the led suit if possible, else any card of that suit, else a trump, else anything.
 */
export function strictFollowCards(hand: readonly Card[], led: Card, trump: Suit): Card[] {
	const sameSuit = hand.filter((card) => card.suit === led.suit);
	if (sameSuit.length > 0) {
		const higher = sameSuit.filter((card) => cardPoints(card) > cardPoints(led));
		return higher.length > 0 ? higher : sameSuit;
	}
	const trumps = hand.filter((card) => card.suit === trump);
	return trumps.length > 0 ? trumps : [...hand];
}

/** 40 for the trump pair (Vierziger), 20 otherwise (Zwanziger). */
export function announcementPoints(suit: Suit, trump: Suit): 20 | 40 {
	return suit === trump ? 40 : 20;
}

/** True when `hand` holds König and Ober of `suit`. */
export function hasPair(hand: readonly Card[], suit: Suit): boolean {
	return (
		hand.some((card) => card.suit === suit && card.rank === 'K') &&
		hand.some((card) => card.suit === suit && card.rank === 'O')
	);
}

/** True when leading `card` from `hand` may announce 20/40: it is the König or Ober of a pair in hand. */
export function canAnnounceWith(hand: readonly Card[], card: Card): boolean {
	return (card.rank === 'K' || card.rank === 'O') && hasPair(hand, card.suit);
}

export function sumPoints(cards: readonly Card[]): number {
	return cards.reduce((sum, card) => sum + cardPoints(card), 0);
}
