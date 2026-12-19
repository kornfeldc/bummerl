/**
 * What one seat may know about a game. The UI renders the player's view only, and each computer
 * player decides from its own view only, so neither can see the other hand or the talon order.
 */
import { ALL_CARDS, sameCard, type Card, type Suit } from './cards';
import {
	firstTrickOf,
	isStrict,
	legalActions,
	scoreOf,
	type Action,
	type GameEvent,
	type GameState,
	type Score,
	type Trick
} from './game';
import type { GameResult } from './result';
import { otherSeat, type Seat } from './rules';

export interface AnnouncementView {
	suit: Suit;
	points: 20 | 40;
	/** False while the announcing seat has no trick yet. */
	counted: boolean;
}

export interface SeatView {
	seat: Seat;
	dealer: Seat;
	forehand: Seat;
	trump: Suit;
	/** The face-up trump card under the talon; null once drawn. Still shown after closing. */
	trumpCard: Card | null;
	/** Face-down talon cards left. */
	talonCount: number;
	talonClosed: boolean;
	closedBy: Seat | null;
	/** Farb- und Stichzwang applies (talon closed or used up). */
	strict: boolean;
	leader: Seat;
	/** The seat to act; null once the game is over. */
	turn: Seat | null;
	/** The card led to the current trick, if any. */
	lead: Card | null;
	hand: Card[];
	opponentHandCount: number;
	/** Own won tricks, in order. */
	tricks: Trick[];
	opponentTrickCount: number;
	/** The opponent's first trick, which may be looked at. */
	opponentFirstTrick: Trick | null;
	announcements: AnnouncementView[];
	/** The opponent's announced pairs (public). */
	opponentAnnouncements: AnnouncementView[];
	/** Own Augen, with announcements counted or pending. */
	score: Score;
	/**
	 * Card counting: every card this seat has not seen yet, i.e. all cards except its own hand, the
	 * cards played so far (both seats' tricks were seen on the table), the card on the table and the
	 * face-up trump card. These cards are in the opponent's hand or face down in the talon; once the
	 * talon is used up they are exactly the opponent's hand.
	 */
	unseen: Card[];
	/** Legal actions for this seat right now (empty when it is not its turn). */
	legalActions: Action[];
	result: GameResult | null;
}

function announcementViews(state: GameState, seat: Seat): AnnouncementView[] {
	const counted = state.tricks[seat].length > 0;
	return state.announcements[seat].map(({ suit, points }) => ({ suit, points, counted }));
}

/** Cards `seat` has not seen yet (opponent's hand plus face-down talon). */
export function unseenCards(state: GameState, seat: Seat): Card[] {
	const seen: Card[] = [
		...state.hands[seat],
		...[...state.tricks.player, ...state.tricks.computer].flatMap((t) => [t.lead, t.follow]),
		...(state.lead ? [state.lead] : []),
		...(state.trumpCard ? [state.trumpCard] : [])
	];
	return ALL_CARDS.filter((card) => !seen.some((s) => sameCard(s, card)));
}

/** Exactly what `seat` may know about the game. */
export function viewFor(state: GameState, seat: Seat): SeatView {
	const opponent = otherSeat(seat);
	return {
		seat,
		dealer: state.dealer,
		forehand: state.forehand,
		trump: state.trump,
		trumpCard: state.trumpCard,
		talonCount: state.talon.length,
		talonClosed: state.closed !== null,
		closedBy: state.closed?.by ?? null,
		strict: isStrict(state),
		leader: state.leader,
		turn: state.turn,
		lead: state.lead,
		hand: [...state.hands[seat]],
		opponentHandCount: state.hands[opponent].length,
		tricks: [...state.tricks[seat]],
		opponentTrickCount: state.tricks[opponent].length,
		opponentFirstTrick: firstTrickOf(state, opponent),
		announcements: announcementViews(state, seat),
		opponentAnnouncements: announcementViews(state, opponent),
		score: scoreOf(state, seat),
		unseen: unseenCards(state, seat),
		legalActions: legalActions(state, seat),
		result: state.result
	};
}

/**
 * Events as `seat` may see them: the opponent's face-down draws are hidden (`card: null`); the
 * face-up trump card stays visible when drawn. All other events are public.
 */
export function eventsFor(events: readonly GameEvent[], seat: Seat): GameEvent[] {
	return events.map((event) =>
		event.type === 'cardsDrawn'
			? {
					...event,
					draws: event.draws.map((draw) =>
						draw.seat === seat || draw.trumpCard ? draw : { ...draw, card: null }
					)
				}
			: event
	);
}
