/**
 * One game (Spiel) of Schnapsen: deal, legal actions and state transitions.
 *
 * The state is a plain JSON-serialisable object and is never mutated: `applyAction` returns a new
 * state plus the events the UI can animate or narrate. Illegal actions throw `IllegalActionError`.
 * The rules follow the practice mode on schnapsen.at; see docs/practice-mode.md ("Rules" and
 * "Rule decisions").
 */
import { ALL_CARDS, cardPoints, isCard, sameCard, type Card, type Suit } from './cards';
import { mulberry32, shuffle } from './random';
import {
	closingPenalty,
	gamePointsAgainst,
	type GamePoints,
	type GameResult,
	type ResultReason
} from './result';
import {
	announcementPoints,
	canAnnounceWith,
	otherSeat,
	strictFollowCards,
	sumPoints,
	TARGET_POINTS,
	trickWinner,
	type Seat
} from './rules';

/** A 20/40 announcement. It counts once its owner has won a trick (see `scoreOf`). */
export interface Announcement {
	suit: Suit;
	points: 20 | 40;
}

/** A completed trick, filed under the seat that won it. */
export interface Trick {
	leader: Seat;
	lead: Card;
	follow: Card;
}

/** Set when a player closes the talon (Zudrehen). */
export interface ClosedTalon {
	by: Seat;
	/** Whether the closer's opponent had already won a trick at the moment of closing (2 vs 3 points). */
	opponentHadTrick: boolean;
}

export interface GameState {
	/** Seed of the shuffle; the same seed and dealer give the same deal. */
	seed: number;
	dealer: Seat;
	/** Vorhand: the non-dealer, who leads the first trick. */
	forehand: Seat;
	trump: Suit;
	/** The face-up trump card at the bottom of the talon; null once it has been drawn. Stays visible after closing. */
	trumpCard: Card | null;
	/** Face-down talon cards, index 0 is the top card (drawn next). */
	talon: Card[];
	closed: ClosedTalon | null;
	hands: Record<Seat, Card[]>;
	/** The seat that leads (or led) the current trick. */
	leader: Seat;
	/** The seat to act; null once the game is over. */
	turn: Seat | null;
	/** The card led to the current trick, waiting for the follow. Tricks resolve as soon as the second card is played. */
	lead: Card | null;
	/** Won tricks per seat, in order. */
	tricks: Record<Seat, Trick[]>;
	/** Announced pairs per seat, in order. Pending until the seat has a trick. */
	announcements: Record<Seat, Announcement[]>;
	/** Number of actions applied so far; handy for deriving per-move seeds. */
	moves: number;
	result: GameResult | null;
}

export type PlayAction = {
	type: 'play';
	card: Card;
	/** Announce 20/40 with this lead; only for the König or Ober of a pair in hand. */
	announce?: boolean;
};
export type ExchangeTrumpAction = { type: 'exchangeTrump' };
export type CloseAction = { type: 'close' };
export type Action = PlayAction | ExchangeTrumpAction | CloseAction;

/** A card drawn after a trick. `card` is null only in redacted events (`eventsFor`) for the opponent's face-down draw. */
export interface Draw {
	seat: Seat;
	card: Card | null;
	/** True when this is the face-up trump card (always public). */
	trumpCard: boolean;
}

export type GameEvent =
	| { type: 'trumpExchanged'; seat: Seat; unter: Card; took: Card }
	| { type: 'talonClosed'; seat: Seat; opponentHadTrick: boolean }
	| { type: 'announced'; seat: Seat; suit: Suit; points: 20 | 40; card: Card; counted: boolean }
	| { type: 'cardPlayed'; seat: Seat; card: Card; lead: boolean }
	| { type: 'trickWon'; seat: Seat; trick: Trick; points: number }
	| { type: 'announcementsCounted'; seat: Seat; points: number }
	| { type: 'cardsDrawn'; draws: Draw[] }
	| { type: 'gameOver'; result: GameResult };

export interface ActionOutcome {
	state: GameState;
	events: GameEvent[];
}

/** A seat's Augen. `total` is what counts towards 66 and for Schneider. */
export interface Score {
	tricks: number;
	trickPoints: number;
	/** Announcement points that count (the seat has a trick). */
	announced: number;
	/** Announcement points still waiting for the seat's first trick. */
	pending: number;
	total: number;
}

export type IllegalActionCode =
	| 'gameOver'
	| 'notYourTurn'
	| 'notInHand'
	| 'notOnLead'
	| 'mustFollow'
	| 'noPair'
	| 'cannotExchange'
	| 'cannotClose'
	| 'unknownAction';

export class IllegalActionError extends Error {
	readonly code: IllegalActionCode;

	constructor(code: IllegalActionCode, message: string) {
		super(message);
		this.name = 'IllegalActionError';
		this.code = code;
	}
}

export interface NewGameOptions {
	seed: number;
	dealer: Seat;
}

/**
 * Deals a game: 3 cards to forehand, 3 to the dealer, the next card face up as trump,
 * then 2 + 2. The 9 remaining cards form the face-down talon above the trump card. Forehand leads.
 */
export function newGame({ seed, dealer }: NewGameOptions): GameState {
	const deck = shuffle(ALL_CARDS, mulberry32(seed));
	const forehand = otherSeat(dealer);
	const hands: Record<Seat, Card[]> = { player: [], computer: [] };
	hands[forehand].push(...deck.slice(0, 3));
	hands[dealer].push(...deck.slice(3, 6));
	const trumpCard = deck[6];
	hands[forehand].push(...deck.slice(7, 9));
	hands[dealer].push(...deck.slice(9, 11));
	return {
		seed: seed >>> 0,
		dealer,
		forehand,
		trump: trumpCard.suit,
		trumpCard,
		talon: deck.slice(11),
		closed: null,
		hands,
		leader: forehand,
		turn: forehand,
		lead: null,
		tricks: { player: [], computer: [] },
		announcements: { player: [], computer: [] },
		moves: 0,
		result: null
	};
}

/** Farb- und Stichzwang applies once the talon is closed or used up. */
export function isStrict(state: GameState): boolean {
	return state.closed !== null || isTalonExhausted(state);
}

/** True once every talon card including the trump card has been drawn. */
export function isTalonExhausted(state: GameState): boolean {
	return state.talon.length === 0 && state.trumpCard === null;
}

export function scoreOf(state: GameState, seat: Seat): Score {
	const tricks = state.tricks[seat];
	const points = trickPoints(tricks);
	const announcementTotal = state.announcements[seat].reduce((sum, a) => sum + a.points, 0);
	const counts = tricks.length > 0;
	return {
		tricks: tricks.length,
		trickPoints: points,
		announced: counts ? announcementTotal : 0,
		pending: counts ? 0 : announcementTotal,
		total: points + (counts ? announcementTotal : 0)
	};
}

/** The first trick a seat won (the one the opponent may look at), if any. */
export function firstTrickOf(state: GameState, seat: Seat): Trick | null {
	return state.tricks[seat][0] ?? null;
}

/** On lead: the seat's turn with no card on the table. */
function isOnLead(state: GameState, seat: Seat): boolean {
	return state.result === null && state.turn === seat && state.lead === null;
}

/** Atout tauschen: on lead, with the trump Unter, while the trump card lies under an open talon. */
export function canExchangeTrump(state: GameState, seat: Seat): boolean {
	return (
		isOnLead(state, seat) &&
		state.closed === null &&
		state.trumpCard !== null &&
		state.talon.length >= 1 &&
		state.hands[seat].some((card) => card.suit === state.trump && card.rank === 'U')
	);
}

/** Zudrehen: on lead, talon not yet closed, at least 2 face-down cards above the trump card. */
export function canClose(state: GameState, seat: Seat): boolean {
	return isOnLead(state, seat) && state.closed === null && state.talon.length >= 2;
}

/** Cards `seat` may play right now (announcements aside). Empty when it is not the seat's turn. */
export function playableCards(state: GameState, seat: Seat): Card[] {
	if (state.result !== null || state.turn !== seat) return [];
	const hand = state.hands[seat];
	if (state.lead === null || !isStrict(state)) return [...hand];
	return strictFollowCards(hand, state.lead, state.trump);
}

export function isLegalPlay(state: GameState, seat: Seat, card: Card): boolean {
	return playableCards(state, seat).some((playable) => sameCard(playable, card));
}

/**
 * Every legal action for `seat`: one play per playable card, an extra announcing play for the
 * König and Ober of each pair when on lead, plus `exchangeTrump` and `close` when allowed.
 */
export function legalActions(state: GameState, seat: Seat): Action[] {
	const actions: Action[] = [];
	const onLead = isOnLead(state, seat);
	const hand = state.hands[seat];
	for (const card of playableCards(state, seat)) {
		actions.push({ type: 'play', card });
		if (onLead && canAnnounceWith(hand, card)) actions.push({ type: 'play', card, announce: true });
	}
	if (canExchangeTrump(state, seat)) actions.push({ type: 'exchangeTrump' });
	if (canClose(state, seat)) actions.push({ type: 'close' });
	return actions;
}

function illegalReason(
	state: GameState,
	seat: Seat,
	action: Action
): [IllegalActionCode, string] | null {
	if (state.result !== null) return ['gameOver', 'Das Spiel ist schon vorbei.'];
	if (state.turn !== seat) return ['notYourTurn', 'Du bist nicht am Zug.'];
	switch (action?.type) {
		case 'exchangeTrump':
			return canExchangeTrump(state, seat)
				? null
				: ['cannotExchange', 'Atout tauschen ist jetzt nicht erlaubt.'];
		case 'close':
			return canClose(state, seat) ? null : ['cannotClose', 'Zudrehen ist jetzt nicht erlaubt.'];
		case 'play': {
			const hand = state.hands[seat];
			if (!isCard(action.card) || !hand.some((card) => sameCard(card, action.card))) {
				return ['notInHand', 'Diese Karte ist nicht in der Hand.'];
			}
			if (action.announce) {
				if (state.lead !== null) return ['notOnLead', 'Ansagen geht nur beim Ausspielen.'];
				if (!canAnnounceWith(hand, action.card)) {
					return ['noPair', 'Ansagen geht nur mit König und Ober derselben Farbe.'];
				}
				return null;
			}
			return isLegalPlay(state, seat, action.card)
				? null
				: ['mustFollow', 'Farbe bekennen und stechen, wenn möglich.'];
		}
		default:
			return ['unknownAction', 'Unbekannte Aktion.'];
	}
}

export function isLegalAction(state: GameState, seat: Seat, action: Action): boolean {
	return illegalReason(state, seat, action) === null;
}

function cloneState(state: GameState): GameState {
	return {
		...state,
		talon: [...state.talon],
		hands: { player: [...state.hands.player], computer: [...state.hands.computer] },
		tricks: { player: [...state.tricks.player], computer: [...state.tricks.computer] },
		announcements: {
			player: [...state.announcements.player],
			computer: [...state.announcements.computer]
		}
	};
}

function removeCard(hand: readonly Card[], card: Card): Card[] {
	return hand.filter((held) => !sameCard(held, card));
}

/** Applies a legal action and returns the new state and the events it caused. Throws `IllegalActionError`. */
export function applyAction(state: GameState, seat: Seat, action: Action): ActionOutcome {
	const reason = illegalReason(state, seat, action);
	if (reason) throw new IllegalActionError(reason[0], reason[1]);

	const next = cloneState(state);
	next.moves += 1;
	const events: GameEvent[] = [];

	switch (action.type) {
		case 'exchangeTrump': {
			const took = next.trumpCard as Card;
			const unter: Card = { suit: next.trump, rank: 'U' };
			next.hands[seat] = next.hands[seat].map((card) => (sameCard(card, unter) ? took : card));
			next.trumpCard = unter;
			events.push({ type: 'trumpExchanged', seat, unter, took });
			break;
		}
		case 'close': {
			const opponentHadTrick = next.tricks[otherSeat(seat)].length > 0;
			next.closed = { by: seat, opponentHadTrick };
			events.push({ type: 'talonClosed', seat, opponentHadTrick });
			break;
		}
		case 'play':
			if (next.lead === null) leadCard(next, seat, action, events);
			else followCard(next, seat, action.card, events);
			break;
	}
	return { state: next, events };
}

function leadCard(state: GameState, seat: Seat, action: PlayAction, events: GameEvent[]): void {
	const { card } = action;
	if (action.announce) {
		const announcement: Announcement = {
			suit: card.suit,
			points: announcementPoints(card.suit, state.trump)
		};
		state.announcements[seat] = [...state.announcements[seat], announcement];
		const score = scoreOf(state, seat);
		events.push({ type: 'announced', seat, ...announcement, card, counted: score.tricks > 0 });
		// Abmelden right at the announcement; the announcing card is not played (as on schnapsen.at).
		if (score.tricks > 0 && score.total >= TARGET_POINTS) {
			finish(state, seat, 'reached66', true, events);
			return;
		}
	}
	state.hands[seat] = removeCard(state.hands[seat], card);
	state.lead = card;
	state.turn = otherSeat(seat);
	events.push({ type: 'cardPlayed', seat, card, lead: true });
}

function followCard(state: GameState, seat: Seat, card: Card, events: GameEvent[]): void {
	const lead = state.lead as Card;
	const leader = state.leader;
	state.hands[seat] = removeCard(state.hands[seat], card);
	events.push({ type: 'cardPlayed', seat, card, lead: false });

	const winner = trickWinner(leader, lead, card, state.trump);
	const trick: Trick = { leader, lead, follow: card };
	const firstTrick = state.tricks[winner].length === 0;
	state.tricks[winner] = [...state.tricks[winner], trick];
	state.lead = null;
	state.leader = winner;
	state.turn = winner;
	events.push({
		type: 'trickWon',
		seat: winner,
		trick,
		points: cardPoints(lead) + cardPoints(card)
	});

	const score = scoreOf(state, winner);
	if (firstTrick && score.announced > 0) {
		events.push({ type: 'announcementsCounted', seat: winner, points: score.announced });
	}
	if (score.total >= TARGET_POINTS) {
		finish(state, winner, 'reached66', false, events);
		return;
	}
	if (state.closed === null && (state.talon.length > 0 || state.trumpCard !== null)) {
		drawCards(state, winner, events);
	}
	if (state.hands[winner].length === 0) {
		// All cards played without anybody reaching 66.
		if (state.closed) finish(state, otherSeat(state.closed.by), 'allPlayed', false, events);
		else finish(state, winner, 'allPlayed', false, events);
	}
}

/** The trick winner draws first; the face-up trump card is drawn last. */
function drawCards(state: GameState, winner: Seat, events: GameEvent[]): void {
	const draws: Draw[] = [];
	for (const seat of [winner, otherSeat(winner)]) {
		if (state.talon.length > 0) {
			const [card, ...rest] = state.talon;
			state.talon = rest;
			state.hands[seat] = [...state.hands[seat], card];
			draws.push({ seat, card, trumpCard: false });
		} else if (state.trumpCard !== null) {
			const card = state.trumpCard;
			state.trumpCard = null;
			state.hands[seat] = [...state.hands[seat], card];
			draws.push({ seat, card, trumpCard: true });
		}
	}
	events.push({ type: 'cardsDrawn', draws });
}

function finish(
	state: GameState,
	winner: Seat,
	how: 'reached66' | 'allPlayed',
	byAnnouncement: boolean,
	events: GameEvent[]
): void {
	const closed = state.closed;
	const loser = otherSeat(winner);
	const loserScore = scoreOf(state, loser);
	let reason: ResultReason;
	let gamePoints: GamePoints;
	if (how === 'reached66') {
		if (closed && closed.by !== winner) {
			// Rule decision 1: the defender reaching 66 first scores the closing penalty.
			reason = 'defenderReached66';
			gamePoints = closingPenalty(closed.opponentHadTrick);
		} else {
			reason = 'reached66';
			gamePoints = gamePointsAgainst(loserScore.tricks, loserScore.total);
		}
	} else if (closed) {
		// The last trick does not save the closer.
		reason = 'closerFailed';
		gamePoints = closingPenalty(closed.opponentHadTrick);
	} else {
		// Rule decision 4: the last trick wins 1 game point.
		reason = 'lastTrick';
		gamePoints = 1;
	}
	const winnerScore = scoreOf(state, winner);
	const result: GameResult = {
		winner,
		gamePoints,
		reason,
		byAnnouncement,
		closedBy: closed?.by ?? null,
		points: { [winner]: winnerScore.total, [loser]: loserScore.total } as Record<Seat, number>,
		tricks: { [winner]: winnerScore.tricks, [loser]: loserScore.tricks } as Record<Seat, number>
	};
	state.result = result;
	state.turn = null;
	events.push({ type: 'gameOver', result });
}

/** All 20 cards, wherever they are; used to validate saved states. */
export function cardsInGame(state: GameState): Card[] {
	return [
		...state.hands.player,
		...state.hands.computer,
		...state.talon,
		...(state.trumpCard ? [state.trumpCard] : []),
		...(state.lead ? [state.lead] : []),
		...[...state.tricks.player, ...state.tricks.computer].flatMap((t) => [t.lead, t.follow])
	];
}

/** Sum of card points in a list of tricks. */
export function trickPoints(tricks: readonly Trick[]): number {
	return sumPoints(tricks.flatMap((trick) => [trick.lead, trick.follow]));
}
