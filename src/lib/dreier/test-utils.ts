/** Helpers for the Dreierschnapsen tests: compact card notation, stacked decks and hand-built positions. */
import { ALL_CARDS, cardKey, type Card, type Rank, type Suit } from '$lib/schnapsen/cards';
import { mulberry32, randomInt, type Rng } from '$lib/schnapsen/random';
import {
	applyAction,
	dealDeck,
	legalActions,
	type Action,
	type Announcement,
	type GameEvent,
	type GameState,
	type Multiplier,
	type Trick
} from './game';
import {
	contractTrump,
	CONTRACTS,
	nextSeat,
	rolesFor,
	seatsFrom,
	trickWinner,
	type ContractId,
	type PlayedCard,
	type Seat
} from './rules';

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

/** Sorted card keys, for order-independent comparisons. */
export const keys = (list: readonly (Card | null)[]) =>
	list.map((c) => (c ? cardKey(c) : 'null')).sort();

function assertUnique(list: readonly Card[], total?: number): void {
	if (new Set(list.map(cardKey)).size !== list.length) throw new Error('Card placed twice');
	if (total !== undefined && list.length !== total) throw new Error(`Expected ${total} cards`);
}

export interface StackSpec {
	dealer: Seat;
	/** 6 cards per seat in deal order: the first 3 are the first packet. */
	hands: Record<Seat, string>;
	talon: string;
}

/** A deck that `dealDeck` deals exactly into the given hands and talon. */
export function stackedDeck({ dealer, hands, talon }: StackSpec): Card[] {
	const order = seatsFrom(nextSeat(dealer));
	const parsed = order.map((seat) => cards(hands[seat]));
	if (parsed.some((hand) => hand.length !== 6)) throw new Error('Each hand needs 6 cards');
	const deck = [
		...parsed.flatMap((hand) => hand.slice(0, 3)),
		...cards(talon),
		...parsed.flatMap((hand) => hand.slice(3))
	];
	assertUnique(deck, 20);
	return deck;
}

/** A freshly dealt game (trump phase) with the given hands and talon. */
export function stackedGame(spec: StackSpec): GameState {
	return dealDeck(stackedDeck(spec), spec.dealer, 1);
}

export type Step = [Seat, Action];

/** Applies the steps in order and returns the final state and all events. */
export function run(state: GameState, ...steps: Step[]): { state: GameState; events: GameEvent[] } {
	let current = state;
	const events: GameEvent[] = [];
	for (const [seat, action] of steps) {
		const outcome = applyAction(current, seat, action);
		current = outcome.state;
		events.push(...outcome.events);
	}
	return { state: current, events };
}

/** Applies the steps in order and returns the final state. */
export function act(state: GameState, ...steps: Step[]): GameState {
	return run(state, ...steps).state;
}

/** A stacked game after Vorhand named `trump`: the auction starts with Vorhand. */
export function biddingGame(spec: StackSpec & { trump: Suit }): GameState {
	const state = stackedGame(spec);
	return act(state, [state.roles.vorhand, { type: 'chooseTrump', suit: spec.trump }]);
}

export const play = (code: string, announce = false): Action =>
	announce
		? { type: 'play', card: card(code), announce: true }
		: { type: 'play', card: card(code) };

export const bid = (contract: ContractId, withoutTalon = false): Action => ({
	type: 'bid',
	contract,
	withoutTalon
});

export const pass: Action = { type: 'pass' };

export interface PlaySpec {
	dealer: Seat;
	declarer: Seat;
	contract: ContractId;
	/** Named trump; default herz. */
	trump?: Suit;
	withoutTalon?: boolean;
	multiplier?: Multiplier;
	hands: Record<Seat, string>;
	/** Completed tricks in order; cards in playing order from `leader`. The winner follows the rules. */
	tricks?: { leader: Seat; cards: string }[];
	/** Cards already on the table, in order from `leader`. */
	trick?: string;
	/** Leader of the current trick; default: the last trick's winner, else the contract's first lead. */
	leader?: Seat;
	/**
	 * The 2 cards that count for nobody (talon when ohne Talon, else discards). Default: the last
	 * two unplaced cards. Any further unplaced cards become earlier tricks won by `rest`.
	 */
	dead?: string;
	rest?: Seat;
	announcements?: Partial<Record<Seat, Announcement[]>>;
	turnedUp?: string;
}

function toTrick(index: number, leader: Seat, list: Card[], spec: PlaySpec, winner?: Seat): Trick {
	let seat = leader;
	const played: PlayedCard[] = list.map((c) => {
		const entry = { seat, card: c };
		seat = nextSeat(seat);
		return entry;
	});
	const trump = contractTrump(spec.contract, spec.trump ?? 'herz');
	return {
		index,
		leader,
		winner: winner ?? trickWinner(played, trump, CONTRACTS[spec.contract].order),
		cards: played
	};
}

/** A game in the play phase built from hands, tricks and the current trick. */
export function playPosition(spec: PlaySpec): GameState {
	const trump = spec.trump ?? 'herz';
	const roles = rolesFor(spec.dealer);
	const hands: Record<Seat, Card[]> = {
		player: cards(spec.hands.player),
		franz: cards(spec.hands.franz),
		resi: cards(spec.hands.resi)
	};
	const given = (spec.tricks ?? []).map((t) => ({ leader: t.leader, cards: cards(t.cards) }));
	const current = cards(spec.trick ?? '');
	const placed = [
		...hands.player,
		...hands.franz,
		...hands.resi,
		...given.flatMap((t) => t.cards),
		...current
	];
	assertUnique(placed);
	const free = ALL_CARDS.filter((c) => !placed.some((p) => cardKey(p) === cardKey(c)));
	const dead = spec.dead ? cards(spec.dead) : free.slice(-2);
	const rest = free.filter((c) => !dead.some((d) => cardKey(d) === cardKey(c)));
	if (dead.length !== 2 || rest.length % 3 !== 0 || (rest.length > 0 && !spec.rest)) {
		throw new Error(`Unplaced cards: ${rest.map(cardKey).join(' ')}`);
	}

	const tricks: Record<Seat, Trick[]> = { player: [], franz: [], resi: [] };
	const all: Trick[] = [];
	for (let i = 0; i < rest.length; i += 3) {
		all.push(toTrick(all.length, spec.rest as Seat, rest.slice(i, i + 3), spec, spec.rest));
	}
	for (const t of given) all.push(toTrick(all.length, t.leader, t.cards, spec));
	for (const t of all) tricks[t.winner].push(t);

	const firstLead =
		CONTRACTS[spec.contract].lead === 'vorhand' ? roles.vorhand : (spec.declarer as Seat);
	const leader = spec.leader ?? all.at(-1)?.winner ?? firstLead;
	let seat = leader;
	const trick: PlayedCard[] = current.map((c) => {
		const entry = { seat, card: c };
		seat = nextSeat(seat);
		return entry;
	});
	const withoutTalon = spec.withoutTalon ?? false;
	const multiplier = spec.multiplier ?? 1;
	const defenders = [nextSeat(spec.declarer), nextSeat(nextSeat(spec.declarer))];
	return {
		seed: 0,
		redeals: 0,
		dealer: spec.dealer,
		roles,
		phase: 'play',
		turn: seat,
		hands,
		stock: [],
		talon: withoutTalon ? dead : [],
		takenTalon: [],
		discards: withoutTalon ? [] : dead,
		trump,
		turnedUp: spec.turnedUp ? card(spec.turnedUp) : null,
		auction: [],
		passed: [],
		highestBid:
			spec.contract === 'normal'
				? null
				: { seat: spec.declarer, contract: spec.contract, withoutTalon },
		declarer: spec.declarer,
		contract: spec.contract,
		withoutTalon,
		kontraBy: multiplier > 1 ? defenders[0] : null,
		reBy: multiplier > 2 ? spec.declarer : null,
		multiplier,
		leader,
		trick,
		tricks,
		trickCount: all.length,
		announcements: {
			player: spec.announcements?.player ?? [],
			franz: spec.announcements?.franz ?? [],
			resi: spec.announcements?.resi ?? []
		},
		moves: 0,
		result: null
	};
}

/** Picks a uniformly random legal action. */
export function randomAction(state: GameState, rng: Rng): { seat: Seat; action: Action } {
	const seat = state.turn as Seat;
	const actions = legalActions(state, seat);
	return { seat, action: actions[randomInt(rng, actions.length)] };
}

/** Plays random legal actions until the game is over (or `maxMoves` actions were applied). */
export function randomPlayout(state: GameState, seed: number, maxMoves = Infinity): GameState {
	const rng = mulberry32(seed);
	let current = state;
	for (let i = 0; i < maxMoves && current.result === null; i++) {
		const { seat, action } = randomAction(current, rng);
		current = applyAction(current, seat, action).state;
	}
	return current;
}
