/**
 * What one seat may know about a game. The UI renders the player's view only, and each computer
 * player decides from its own view only: never another hand, the face-down talon or another seat's
 * discards. The seed is not part of a view.
 */
import { ALL_CARDS, sameCard, type Card, type Suit } from '$lib/schnapsen/cards';
import {
	firstTricks,
	legalActions,
	playedCards,
	sideOf,
	sideScore,
	sideTricks,
	type Action,
	type AuctionEntry,
	type GameEvent,
	type GameResult,
	type GameState,
	type Multiplier,
	type Phase,
	type Score,
	type Side,
	type SidePair,
	type Trick
} from './game';
import {
	contractTrump,
	roleOf,
	type Bid,
	type ContractId,
	type PlayedCard,
	type Role,
	type Roles,
	type Seat,
	SEATS
} from './rules';

export interface AnnouncementView {
	suit: Suit;
	points: 20 | 40;
	/** False while the announcing side has no trick yet. */
	counted: boolean;
}

export interface SeatView {
	seat: Seat;
	phase: Phase;
	dealer: Seat;
	roles: Roles;
	role: Role;
	/** The seat to act; null once the game is over. */
	turn: Seat | null;
	/** How many times the game was dealt again (three Unter). */
	redeals: number;
	/** The named or turned-up trump; null during the trump phase. */
	trump: Suit | null;
	/** The trump that counts in the contract: null in no-trump contracts and before the contract is known. */
	contractTrump: Suit | null;
	/** The turned-up card: public, and known to be in Vorhand's hand until played (or discarded by Vorhand as declarer). */
	turnedUp: Card | null;
	/** Own hand (only the first 3 cards during the trump phase). */
	hand: Card[];
	handCounts: Record<Seat, number>;
	/** Cards not yet dealt (trump phase only). */
	stockCount: number;
	/** Face-down talon cards on the table (2 until taken; they stay when nobody takes the talon). */
	talonCount: number;
	/** True once the declarer took the talon. */
	talonTaken: boolean;
	/** The talon cards, for the declarer who took them only. */
	takenTalon: Card[] | null;
	/** Number of face-down discards (2 once the declarer discarded). */
	discardCount: number;
	/** The discards, for the declarer who made them only. */
	discards: Card[] | null;
	/** Every call of the auction, in order. */
	auction: AuctionEntry[];
	passed: Seat[];
	highestBid: Bid | null;
	declarer: Seat | null;
	contract: ContractId | null;
	withoutTalon: boolean;
	kontraBy: Seat | null;
	reBy: Seat | null;
	multiplier: Multiplier;
	/** Own side once the declarer is known. */
	side: Side | null;
	/** The other defender when this seat defends. */
	partner: Seat | null;
	leader: Seat | null;
	/** Cards of the current trick, in playing order. */
	trick: PlayedCard[];
	/** Completed tricks so far. */
	trickCount: number;
	trickCounts: Record<Seat, number>;
	/** Own side's tricks (both defenders' combined), in order. */
	sideTricks: Trick[];
	/** Own side's Augen (combined for the defenders); null before the declarer is known. */
	sideScore: Score | null;
	/** The first trick of each side, visible to everyone. */
	firstTricks: SidePair<Trick | null>;
	/** All 20/40 announcements per seat (public). */
	announcements: Record<Seat, AnnouncementView[]>;
	/** Every card played so far: completed tricks in order, then the current trick. */
	played: Card[];
	/**
	 * Card counting: every card whose place this seat does not know, i.e. all cards except its own
	 * hand, the cards played and its own discards. They lie in the other hands, the face-down talon,
	 * the undealt stock or another declarer's discards. The turned-up card is included while another
	 * seat holds it (see `turnedUp`).
	 */
	unseen: Card[];
	/** Legal actions for this seat right now (empty when it is not its turn). */
	legalActions: Action[];
	result: GameResult | null;
}

/** Cards `seat` cannot locate: all cards minus own hand, played cards and own discards. */
export function unseenCards(state: GameState, seat: Seat): Card[] {
	const known: Card[] = [...state.hands[seat], ...playedCards(state)];
	if (state.declarer === seat) known.push(...state.discards);
	return ALL_CARDS.filter((card) => !known.some((seen) => sameCard(seen, card)));
}

function announcementViews(state: GameState): Record<Seat, AnnouncementView[]> {
	const view = (seat: Seat): AnnouncementView[] => {
		const side = sideOf(state, seat);
		const counted = side !== null && sideScore(state, side).tricks > 0;
		return state.announcements[seat].map(({ suit, points }) => ({ suit, points, counted }));
	};
	return { player: view('player'), franz: view('franz'), resi: view('resi') };
}

function partnerOf(state: GameState, seat: Seat): Seat | null {
	if (state.declarer === null || state.declarer === seat) return null;
	return SEATS.find((other) => other !== seat && other !== state.declarer) as Seat;
}

/** Exactly what `seat` may know about the game. */
export function viewFor(state: GameState, seat: Seat): SeatView {
	const side = sideOf(state, seat);
	const isDeclarer = state.declarer === seat;
	const count = <T>(pick: (s: Seat) => T[]): Record<Seat, number> => ({
		player: pick('player').length,
		franz: pick('franz').length,
		resi: pick('resi').length
	});
	return {
		seat,
		phase: state.phase,
		dealer: state.dealer,
		roles: { ...state.roles },
		role: roleOf(state.dealer, seat),
		turn: state.turn,
		redeals: state.redeals,
		trump: state.trump,
		contractTrump: state.contract === null ? null : contractTrump(state.contract, state.trump),
		turnedUp: state.turnedUp,
		hand: [...state.hands[seat]],
		handCounts: count((s) => state.hands[s]),
		stockCount: state.stock.length,
		talonCount: state.talon.length,
		talonTaken: state.takenTalon.length > 0,
		takenTalon: isDeclarer && state.takenTalon.length > 0 ? [...state.takenTalon] : null,
		discardCount: state.discards.length,
		discards: isDeclarer && state.discards.length > 0 ? [...state.discards] : null,
		auction: [...state.auction],
		passed: [...state.passed],
		highestBid: state.highestBid,
		declarer: state.declarer,
		contract: state.contract,
		withoutTalon: state.withoutTalon,
		kontraBy: state.kontraBy,
		reBy: state.reBy,
		multiplier: state.multiplier,
		side,
		partner: partnerOf(state, seat),
		leader: state.leader,
		trick: [...state.trick],
		trickCount: state.trickCount,
		trickCounts: count((s) => state.tricks[s]),
		sideTricks: side === null ? [] : sideTricks(state, side),
		sideScore: side === null ? null : sideScore(state, side),
		firstTricks: firstTricks(state),
		announcements: announcementViews(state),
		played: playedCards(state),
		unseen: unseenCards(state, seat),
		legalActions: legalActions(state, seat),
		result: state.result
	};
}

const hide = (cards: readonly (Card | null)[]): (Card | null)[] => cards.map(() => null);

/**
 * Events as `seat` may see them: other seats' dealt cards (except the turned-up card), the talon
 * another seat takes and another seat's discards become `null`. All other events are public.
 */
export function eventsFor(events: readonly GameEvent[], seat: Seat): GameEvent[] {
	return events.map((event): GameEvent => {
		switch (event.type) {
			case 'dealt': {
				const open = event.turnedUp;
				return {
					...event,
					packets: event.packets.map((packet) =>
						packet.seat === seat
							? packet
							: {
									...packet,
									cards: packet.cards.map((card) =>
										card && open && sameCard(card, open) ? card : null
									)
								}
					)
				};
			}
			case 'talonTaken':
			case 'discarded':
				return event.seat === seat ? event : { ...event, cards: hide(event.cards) };
			default:
				return event;
		}
	});
}
