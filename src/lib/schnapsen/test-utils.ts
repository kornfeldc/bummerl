/** Helpers for the engine and AI tests: compact card notation and hand-built positions. */
import { ALL_CARDS, cardKey, type Card, type Rank, type Suit } from './cards';
import { applyAction, legalActions, type Action, type Announcement, type GameState } from './game';
import { mulberry32, type Rng } from './random';
import { otherSeat, type Seat } from './rules';

const SUIT_CODES: Record<string, Suit> = { h: 'herz', s: 'schelle', g: 'gruen', e: 'eichel' };

/** Parses "hA s10 gK eO hU" (h=herz, s=schelle, g=gruen, e=eichel) into cards. */
export function cards(notation: string): Card[] {
	return notation
		.trim()
		.split(/\s+/)
		.filter(Boolean)
		.map((code) => {
			const suit = SUIT_CODES[code[0]];
			const rank = code.slice(1) as Rank;
			if (!suit || !['A', '10', 'K', 'O', 'U'].includes(rank)) throw new Error(`Bad card ${code}`);
			return { suit, rank };
		});
}

export function card(code: string): Card {
	return cards(code)[0];
}

export interface PositionSpec {
	trump: Suit;
	hands: Record<Seat, string>;
	/** Cards won by the player, in trick pairs. */
	playerTricks?: string;
	/** Who won the cards not placed anywhere else (default: the computer). */
	rest?: Seat;
	/** Face-down talon, top first. */
	talon?: string;
	trumpCard?: string | null;
	leader: Seat;
	lead?: string;
	announcements?: Partial<Record<Seat, Announcement[]>>;
	closed?: GameState['closed'];
	dealer?: Seat;
}

function pairUp(list: Card[], leader: Seat) {
	const tricks = [];
	for (let i = 0; i < list.length; i += 2)
		tricks.push({ leader, lead: list[i], follow: list[i + 1] });
	return tricks;
}

/** Builds a consistent game state; the leftover cards become the computer's tricks. */
export function position(spec: PositionSpec): GameState {
	const hands = { player: cards(spec.hands.player), computer: cards(spec.hands.computer) };
	const talon = cards(spec.talon ?? '');
	const trumpCard = spec.trumpCard ? card(spec.trumpCard) : null;
	const lead = spec.lead ? card(spec.lead) : null;
	const playerTricksGiven = cards(spec.playerTricks ?? '');
	const placed = [
		...hands.player,
		...hands.computer,
		...talon,
		...(trumpCard ? [trumpCard] : []),
		...(lead ? [lead] : []),
		...playerTricksGiven
	];
	const keys = new Set(placed.map(cardKey));
	if (keys.size !== placed.length) throw new Error('Card placed twice');
	const restCards = ALL_CARDS.filter((c) => !keys.has(cardKey(c)));
	const playerTrickCards = [...playerTricksGiven, ...(spec.rest === 'player' ? restCards : [])];
	const computerTrickCards = spec.rest === 'player' ? [] : restCards;
	if (playerTrickCards.length % 2 || computerTrickCards.length % 2) throw new Error('Odd tricks');
	const dealer = spec.dealer ?? 'player';
	return {
		seed: 0,
		dealer,
		forehand: otherSeat(dealer),
		trump: spec.trump,
		trumpCard,
		talon,
		closed: spec.closed ?? null,
		hands,
		leader: spec.leader,
		turn: lead ? otherSeat(spec.leader) : spec.leader,
		lead,
		tricks: {
			player: pairUp(playerTrickCards, 'player'),
			computer: pairUp(computerTrickCards, 'computer')
		},
		announcements: {
			player: spec.announcements?.player ?? [],
			computer: spec.announcements?.computer ?? []
		},
		moves: 0,
		result: null
	};
}

export type Chooser = (state: GameState, seat: Seat, rng: Rng) => Action;

/** Plays a game to the end with one chooser per seat; returns the final state and every action. */
export function playOut(
	start: GameState,
	choosers: Record<Seat, Chooser>,
	seed: number
): { state: GameState; actions: { seat: Seat; action: Action }[] } {
	const rng = mulberry32(seed);
	let state = start;
	const actions: { seat: Seat; action: Action }[] = [];
	for (let guard = 0; state.result === null; guard++) {
		if (guard > 200) throw new Error('Game did not end');
		const seat = state.turn as Seat;
		const action = choosers[seat](state, seat, rng);
		actions.push({ seat, action });
		state = applyAction(state, seat, action).state;
	}
	return { state, actions };
}

/** Exact value of a position for `seat` (signed game points) by brute force over `applyAction`. */
export function referenceValue(state: GameState, seat: Seat): number {
	if (state.result) {
		return state.result.winner === seat ? state.result.gamePoints : -state.result.gamePoints;
	}
	const mover = state.turn as Seat;
	const values = legalActions(state, mover)
		.filter((action) => action.type === 'play')
		.map((action) => referenceValue(applyAction(state, mover, action).state, seat));
	return mover === seat ? Math.max(...values) : Math.min(...values);
}
