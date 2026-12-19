/**
 * Dreierschnapsen rules: seats, roles, contracts, bid ranking, card order, trick winner, follow
 * rules and 20/40 helpers. Pure functions without state; see docs/dreierschnapsen.md ("Rules").
 */
import { cardPoints, SUITS, type Card, type Rank, type Suit } from '$lib/schnapsen/cards';

/** The three seats. Play runs clockwise in this order: you, Franz (top left), Resi (top right). */
export type Seat = 'player' | 'franz' | 'resi';

export const SEATS: readonly Seat[] = ['player', 'franz', 'resi'];

/** German display names; "Du" for the player. */
export const SEAT_NAMES: Readonly<Record<Seat, string>> = {
	player: 'Du',
	franz: 'Franz',
	resi: 'Resi'
};

/** The seat after `seat`, clockwise. */
export function nextSeat(seat: Seat): Seat {
	if (seat === 'player') return 'franz';
	return seat === 'franz' ? 'resi' : 'player';
}

/** True when `value` is one of the three seats. */
export function isSeat(value: unknown): value is Seat {
	return value === 'player' || value === 'franz' || value === 'resi';
}

/** Vorhand sits after the dealer, Mittelhand after Vorhand, and the dealer is Hinterhand. */
export type Role = 'vorhand' | 'mittelhand' | 'hinterhand';

export const ROLES: readonly Role[] = ['vorhand', 'mittelhand', 'hinterhand'];

export const ROLE_NAMES: Readonly<Record<Role, string>> = {
	vorhand: 'Vorhand',
	mittelhand: 'Mittelhand',
	hinterhand: 'Hinterhand'
};

export type Roles = Readonly<Record<Role, Seat>>;

/** The seat of each role for a dealer. */
export function rolesFor(dealer: Seat): Roles {
	const vorhand = nextSeat(dealer);
	return { vorhand, mittelhand: nextSeat(vorhand), hinterhand: dealer };
}

/** The role of `seat` when `dealer` deals. */
export function roleOf(dealer: Seat, seat: Seat): Role {
	if (seat === dealer) return 'hinterhand';
	return seat === nextSeat(dealer) ? 'vorhand' : 'mittelhand';
}

/** The three seats clockwise, starting with `first`. */
export function seatsFrom(first: Seat): [Seat, Seat, Seat] {
	const second = nextSeat(first);
	return [first, second, nextSeat(second)];
}

/** Augen needed to win a Normalspiel (or a Schnapser by Augen). */
export const TARGET_POINTS = 66;
/** In a Normalspiel, a losing side below this many Augen costs 2 instead of 1. */
export const SCHNEIDER_LIMIT = 33;
export const TRICKS_PER_GAME = 6;
/** A Schnapser must be won within this many tricks. */
export const SCHNAPSER_TRICK_LIMIT = 4;

export type ContractId =
	| 'normal'
	| 'bettler'
	| 'assBettler'
	| 'schnapser'
	| 'gang'
	| 'zehnerloch'
	| 'bauernschnapser'
	| 'kontraschnapser'
	| 'farbenringerl'
	| 'kontrabauernschnapser'
	| 'herrenschnapser';

/** Who may announce a contract: `others` means Mittelhand or Hinterhand; `nobody` is the Normalspiel. */
export type Bidders = 'nobody' | 'anyone' | 'vorhand' | 'others';

/**
 * The declarer's goal: `sixtySix` (Normalspiel), `noTricks` (Bettler), `schnapser` (Schnapser and
 * Kontraschnapser: 66, 3 tricks + 20 or 2 tricks + 40 without losing a trick), `allTricks`.
 */
export type Goal = 'sixtySix' | 'noTricks' | 'schnapser' | 'allTricks';

/** Who leads the first trick: Vorhand (also against the declarer) or the declarer. */
export type FirstLead = 'vorhand' | 'declarer';

/** `standard`: Ass > Zehner > König > Ober > Unter; `zehnerloch`: Zehner > König > Ober > Unter > Ass. */
export type CardOrder = 'standard' | 'zehnerloch';

/** Instant win with all five cards of a suit plus another Ass: any suit, or the trump suit only. */
/**
 * Full-suit requirement (Farbenringerl, Herrenschnapser): the declarer's hand after the talon step
 * must hold all five cards of one suit (`anySuit`) or of the trump suit (`trump`).
 */
export type FullSuit = 'anySuit' | 'trump' | null;

/** Instant-win mode; the same suit rule as `FullSuit` plus an Ass of another suit. */
export type InstantWin = FullSuit;

export interface Contract {
	id: ContractId;
	/** German name, e.g. "Ass-Bettler". */
	name: string;
	/** German name with the accusative article, e.g. "den Gang", "das Zehnerloch". */
	accusative: string;
	/** Base value. The Normalspiel is worth 1–3 by the result; 1 is used for comparisons. */
	value: number;
	bidders: Bidders;
	/** Whether the named trump counts. */
	trump: boolean;
	goal: Goal;
	lead: FirstLead;
	/** Whether 20/40 may be announced. */
	announcements: boolean;
	/** Whether the Kontra round takes place. */
	kontra: boolean;
	order: CardOrder;
	/** All five cards of one suit (or of trump) needed after the talon step; else the declarer loses. */
	needsFullSuit: FullSuit;
	/** Instant win with that full suit plus an Ass of another suit; always equal to `needsFullSuit`. */
	instantWin: InstantWin;
	/** Ass-Bettler: an Ass must be (and stay) in the hand. */
	needsAss: boolean;
}

type ContractSpec = Omit<Contract, 'id' | 'order' | 'needsFullSuit' | 'instantWin' | 'needsAss'> &
	Partial<Pick<Contract, 'order' | 'needsFullSuit' | 'needsAss'>>;

function contract(id: ContractId, spec: ContractSpec): Contract {
	const needsFullSuit = spec.needsFullSuit ?? null;
	return {
		id,
		order: 'standard',
		needsAss: false,
		...spec,
		needsFullSuit,
		instantWin: needsFullSuit
	};
}

/** The contract table of the spec. */
export const CONTRACTS: Readonly<Record<ContractId, Contract>> = {
	normal: contract('normal', {
		name: 'Normalspiel',
		accusative: 'das Normalspiel',
		value: 1,
		bidders: 'nobody',
		trump: true,
		goal: 'sixtySix',
		lead: 'vorhand',
		announcements: true,
		kontra: true
	}),
	bettler: contract('bettler', {
		name: 'Bettler',
		accusative: 'den Bettler',
		value: 4,
		bidders: 'anyone',
		trump: false,
		goal: 'noTricks',
		lead: 'declarer',
		announcements: false,
		kontra: true
	}),
	assBettler: contract('assBettler', {
		name: 'Ass-Bettler',
		accusative: 'den Ass-Bettler',
		value: 5,
		bidders: 'anyone',
		trump: false,
		goal: 'noTricks',
		lead: 'declarer',
		announcements: false,
		kontra: true,
		needsAss: true
	}),
	schnapser: contract('schnapser', {
		name: 'Schnapser',
		accusative: 'den Schnapser',
		value: 6,
		bidders: 'vorhand',
		trump: true,
		goal: 'schnapser',
		lead: 'vorhand',
		announcements: true,
		kontra: true
	}),
	gang: contract('gang', {
		name: 'Gang',
		accusative: 'den Gang',
		value: 9,
		bidders: 'anyone',
		trump: false,
		goal: 'allTricks',
		lead: 'declarer',
		announcements: false,
		kontra: true
	}),
	zehnerloch: contract('zehnerloch', {
		name: 'Zehnerloch',
		accusative: 'das Zehnerloch',
		value: 10,
		bidders: 'anyone',
		trump: false,
		goal: 'allTricks',
		lead: 'declarer',
		announcements: false,
		kontra: true,
		order: 'zehnerloch'
	}),
	bauernschnapser: contract('bauernschnapser', {
		name: 'Bauernschnapser',
		accusative: 'den Bauernschnapser',
		value: 12,
		bidders: 'vorhand',
		trump: true,
		goal: 'allTricks',
		lead: 'vorhand',
		announcements: false,
		kontra: true
	}),
	kontraschnapser: contract('kontraschnapser', {
		name: 'Kontraschnapser',
		accusative: 'den Kontraschnapser',
		value: 12,
		bidders: 'others',
		trump: true,
		goal: 'schnapser',
		lead: 'vorhand',
		announcements: true,
		kontra: true
	}),
	farbenringerl: contract('farbenringerl', {
		name: 'Farbenringerl',
		accusative: 'das Farbenringerl',
		value: 18,
		bidders: 'anyone',
		trump: false,
		goal: 'allTricks',
		lead: 'declarer',
		announcements: false,
		kontra: false,
		needsFullSuit: 'anySuit'
	}),
	kontrabauernschnapser: contract('kontrabauernschnapser', {
		name: 'Kontrabauernschnapser',
		accusative: 'den Kontrabauernschnapser',
		value: 24,
		bidders: 'others',
		trump: true,
		goal: 'allTricks',
		lead: 'vorhand',
		announcements: false,
		kontra: false
	}),
	herrenschnapser: contract('herrenschnapser', {
		name: 'Herrenschnapser',
		accusative: 'den Herrenschnapser',
		value: 24,
		bidders: 'vorhand',
		trump: true,
		goal: 'allTricks',
		lead: 'vorhand',
		announcements: false,
		kontra: false,
		needsFullSuit: 'trump'
	})
};

/** All contracts, ordered by value (the order of the spec's table). */
export const CONTRACT_IDS: readonly ContractId[] = [
	'normal',
	'bettler',
	'assBettler',
	'schnapser',
	'gang',
	'zehnerloch',
	'bauernschnapser',
	'kontraschnapser',
	'farbenringerl',
	'kontrabauernschnapser',
	'herrenschnapser'
];

/** Contracts that can be announced in the auction (all but the Normalspiel), by value. */
export const BID_CONTRACTS: readonly ContractId[] = CONTRACT_IDS.filter(
	(id) => CONTRACTS[id].bidders !== 'nobody'
);

export function isContractId(value: unknown): value is ContractId {
	return typeof value === 'string' && (CONTRACT_IDS as readonly string[]).includes(value);
}

/** True when a seat with `role` may announce (or raise to) `contract`. */
export function mayBid(contract: ContractId, role: Role): boolean {
	switch (CONTRACTS[contract].bidders) {
		case 'anyone':
			return true;
		case 'vorhand':
			return role === 'vorhand';
		case 'others':
			return role !== 'vorhand';
		case 'nobody':
			return false;
	}
}

/** An announced contract in the auction. */
export interface Bid {
	seat: Seat;
	contract: ContractId;
	withoutTalon: boolean;
}

/** Seat priority for equal bids: Vorhand beats Mittelhand beats Hinterhand. */
export const SEAT_PRIORITY: Readonly<Record<Role, number>> = {
	vorhand: 3,
	mittelhand: 2,
	hinterhand: 1
};

/** Ranking key `(base value, ohne Talon, seat priority)`; compared lexicographically. */
export function bidKey(bid: Bid, dealer: Seat): [number, number, number] {
	return [
		CONTRACTS[bid.contract].value,
		bid.withoutTalon ? 1 : 0,
		SEAT_PRIORITY[roleOf(dealer, bid.seat)]
	];
}

/** Negative when `a` ranks below `b`, positive when above, 0 when equal. */
export function compareBids(a: Bid, b: Bid, dealer: Seat): number {
	const ka = bidKey(a, dealer);
	const kb = bidKey(b, dealer);
	for (let i = 0; i < ka.length; i++) if (ka[i] !== kb[i]) return ka[i] - kb[i];
	return 0;
}

/** True when `bid` beats the current highest bid (any bid beats none). */
export function bidBeats(bid: Bid, current: Bid | null, dealer: Seat): boolean {
	return current === null || compareBids(bid, current, dealer) > 0;
}

const STANDARD_STRENGTH: Readonly<Record<Rank, number>> = { A: 5, '10': 4, K: 3, O: 2, U: 1 };
const ZEHNERLOCH_STRENGTH: Readonly<Record<Rank, number>> = { '10': 5, K: 4, O: 3, U: 2, A: 1 };

/** Strength of a rank within its suit (higher wins) in a card order. */
export function rankStrength(rank: Rank, order: CardOrder): number {
	return (order === 'zehnerloch' ? ZEHNERLOCH_STRENGTH : STANDARD_STRENGTH)[rank];
}

/** The trump that counts in a contract: the named trump, or none in no-trump contracts. */
export function contractTrump(contract: ContractId, trump: Suit | null): Suit | null {
	return CONTRACTS[contract].trump ? trump : null;
}

/** A card on the table, with the seat that played it. */
export interface PlayedCard {
	seat: Seat;
	card: Card;
}

/**
 * True when `card` beats `best`, the card currently winning a trick (always of the led suit or a
 * trump): a higher card of the same suit, or a trump on a non-trump.
 */
export function beatsCard(card: Card, best: Card, trump: Suit | null, order: CardOrder): boolean {
	if (card.suit === best.suit)
		return rankStrength(card.rank, order) > rankStrength(best.rank, order);
	return trump !== null && card.suit === trump;
}

/** Index of the card that wins (or currently wins) a trick, given the cards in playing order. */
export function winningIndex(cards: readonly Card[], trump: Suit | null, order: CardOrder): number {
	let best = 0;
	for (let i = 1; i < cards.length; i++) {
		if (beatsCard(cards[i], cards[best], trump, order)) best = i;
	}
	return best;
}

/** The seat that wins (or currently wins) a trick: the highest trump, else the highest card of the led suit. */
export function trickWinner(
	trick: readonly PlayedCard[],
	trump: Suit | null,
	order: CardOrder
): Seat {
	return trick[
		winningIndex(
			trick.map((played) => played.card),
			trump,
			order
		)
	].seat;
}

/**
 * Cards a player may add to a trick (`trick` = cards already played, in order; empty on lead):
 * 1. Follow suit. Beat the card currently winning if it is of the led suit and you can; if the
 *    trick is already trumped (led suit not trump), any card of the led suit.
 * 2. Otherwise, in a trump contract, trump: overtrump a trumped trick if you can, else any trump.
 * 3. Otherwise any card.
 */
export function legalFollowCards(
	hand: readonly Card[],
	trick: readonly Card[],
	trump: Suit | null,
	order: CardOrder
): Card[] {
	if (trick.length === 0) return [...hand];
	const led = trick[0].suit;
	const winning = trick[winningIndex(trick, trump, order)];
	const higher = (cards: Card[]) =>
		cards.filter((card) => rankStrength(card.rank, order) > rankStrength(winning.rank, order));

	const sameSuit = hand.filter((card) => card.suit === led);
	if (sameSuit.length > 0) {
		if (winning.suit !== led) return sameSuit;
		const beating = higher(sameSuit);
		return beating.length > 0 ? beating : sameSuit;
	}
	if (trump !== null) {
		const trumps = hand.filter((card) => card.suit === trump);
		if (trumps.length > 0) {
			if (winning.suit !== trump) return trumps;
			const over = higher(trumps);
			return over.length > 0 ? over : trumps;
		}
	}
	return [...hand];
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

/** 40 for the trump pair, 20 otherwise. */
export function announcementPoints(suit: Suit, trump: Suit | null): 20 | 40 {
	return suit === trump ? 40 : 20;
}

export function sumPoints(cards: readonly Card[]): number {
	return cards.reduce((sum, card) => sum + cardPoints(card), 0);
}

export function hasAss(hand: readonly Card[]): boolean {
	return hand.some((card) => card.rank === 'A');
}

/**
 * The suit of which `hand` holds all five cards: any suit for `anySuit`, only the trump suit for
 * `trump`. Null when there is none (or `mode` is null).
 */
export function fullSuitOf(hand: readonly Card[], mode: FullSuit, trump: Suit | null): Suit | null {
	if (mode === null) return null;
	const suits = mode === 'trump' ? (trump ? [trump] : []) : SUITS;
	return suits.find((suit) => hand.filter((card) => card.suit === suit).length === 5) ?? null;
}

/**
 * True when `hand` meets the full-suit requirement `mode` (e.g. `CONTRACTS[id].needsFullSuit`):
 * all five cards of one suit, or of the trump suit. Always true for `null` (no requirement).
 */
export function hasFullSuit(hand: readonly Card[], mode: FullSuit, trump: Suit | null): boolean {
	return mode === null || fullSuitOf(hand, mode, trump) !== null;
}

/**
 * Instant win (Farbenringerl, Herrenschnapser): a 6-card hand with all five cards of one suit
 * (the trump suit for `trump` mode) and an Ass of another suit as the sixth card.
 */
export function isInstantWinHand(
	hand: readonly Card[],
	mode: InstantWin,
	trump: Suit | null
): boolean {
	const suit = fullSuitOf(hand, mode, trump);
	if (suit === null || hand.length !== 6) return false;
	const rest = hand.filter((card) => card.suit !== suit);
	return rest.length === 1 && rest[0].rank === 'A';
}
