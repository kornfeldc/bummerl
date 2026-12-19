/**
 * One game (Spiel) of Dreierschnapsen: deal, trump, auction, talon, Kontra, trick play, result.
 *
 * The state is plain JSON-serialisable data and is never mutated: `applyAction` returns a new state
 * plus the events the UI can animate. Arrays inside a state are replaced, never changed in place,
 * so states can share unchanged arrays. Illegal actions throw `IllegalActionError`.
 * See docs/dreierschnapsen.md ("Rules").
 */
import {
	ALL_CARDS,
	cardPoints,
	isCard,
	sameCard,
	SUITS,
	type Card,
	type Suit
} from '$lib/schnapsen/cards';
import { deriveSeed, mulberry32, shuffle } from '$lib/schnapsen/random';
import {
	announcementPoints,
	BID_CONTRACTS,
	bidBeats,
	canAnnounceWith,
	contractTrump,
	CONTRACTS,
	hasAss,
	hasFullSuit,
	isContractId,
	isInstantWinHand,
	isSeat,
	legalFollowCards,
	mayBid,
	nextSeat,
	roleOf,
	rolesFor,
	SCHNAPSER_TRICK_LIMIT,
	SCHNEIDER_LIMIT,
	seatsFrom,
	sumPoints,
	TARGET_POINTS,
	trickWinner,
	TRICKS_PER_GAME,
	type Bid,
	type ContractId,
	type PlayedCard,
	type Roles,
	type Seat
} from './rules';
import { canClaim } from './claim';

export type Phase =
	'trump' | 'bidding' | 'talon' | 'discard' | 'raise' | 'kontra' | 'play' | 'done';

export const PHASES: readonly Phase[] = [
	'trump',
	'bidding',
	'talon',
	'discard',
	'raise',
	'kontra',
	'play',
	'done'
];

/** Kontra doubles, Re doubles again. */
export type Multiplier = 1 | 2 | 4;

export type Side = 'declarer' | 'defenders';

/** A 20/40 announcement. It counts once its side has won a trick. */
export interface Announcement {
	suit: Suit;
	points: 20 | 40;
}

/** A completed trick, filed under the seat that won it. */
export interface Trick {
	/** 0-based position in the game (0 = first trick). */
	index: number;
	leader: Seat;
	winner: Seat;
	/** The three cards in playing order, starting with the leader. */
	cards: PlayedCard[];
}

/** One call in the auction: a contract, or `contract: null` for "Weiter". */
export interface AuctionEntry {
	seat: Seat;
	contract: ContractId | null;
	withoutTalon: boolean;
}

export interface GameState {
	/** Seed of the game; the deck of redeal `n` is shuffled from `deckSeed(seed, n)`. */
	seed: number;
	/** How many times the game was dealt again (three Unter). */
	redeals: number;
	dealer: Seat;
	roles: Roles;
	phase: Phase;
	/** The seat to act; null once the game is over. */
	turn: Seat | null;
	/** Cards in hand. In the trump phase only the first packets (3 cards each) are dealt. */
	hands: Record<Seat, Card[]>;
	/** Undealt cards in deal order (trump phase only): talon 2, then 3 each for Vorhand, Mittelhand, Hinterhand. */
	stock: Card[];
	/** The face-down talon on the table: 2 cards until taken; stays when nobody takes it. */
	talon: Card[];
	/** The talon cards the declarer took (only he knows them); empty otherwise. */
	takenTalon: Card[];
	/** The declarer's 2 face-down discards; they count for nobody. */
	discards: Card[];
	/** The named or turned-up trump; null during the trump phase. */
	trump: Suit | null;
	/** The turned-up card ("aufgeschlagen"), known to everyone, in Vorhand's hand; null when trump was named. */
	turnedUp: Card | null;
	auction: AuctionEntry[];
	/** Seats that passed in the auction, in order. */
	passed: Seat[];
	highestBid: Bid | null;
	declarer: Seat | null;
	contract: ContractId | null;
	withoutTalon: boolean;
	kontraBy: Seat | null;
	reBy: Seat | null;
	multiplier: Multiplier;
	/** The seat that leads (or led) the current trick; null before play. */
	leader: Seat | null;
	/** Cards of the current trick, in playing order. */
	trick: PlayedCard[];
	/** Won tricks per seat, in order. */
	tricks: Record<Seat, Trick[]>;
	/** Completed tricks so far. */
	trickCount: number;
	/** Announced pairs per seat, in order. */
	announcements: Record<Seat, Announcement[]>;
	/** Number of actions applied so far; handy for deriving per-move seeds. */
	moves: number;
	result: GameResult | null;
}

export type ChooseTrumpAction = { type: 'chooseTrump'; suit: Suit };
export type TurnUpAction = { type: 'turnUp' };
export type RedealAction = { type: 'redeal' };
export type BidAction = { type: 'bid'; contract: ContractId; withoutTalon: boolean };
export type PassAction = { type: 'pass' };
export type TakeTalonAction = { type: 'takeTalon' };
export type SkipTalonAction = { type: 'skipTalon' };
export type DiscardAction = { type: 'discard'; cards: [Card, Card] };
export type RaiseAction = { type: 'raise'; contract: ContractId };
export type KeepAction = { type: 'keep' };
export type KontraAction = { type: 'kontra' };
export type ReAction = { type: 're' };
export type NoDoubleAction = { type: 'noDouble' };
export type PlayAction = {
	type: 'play';
	card: Card;
	/** Announce 20/40 with this lead; only for the König or Ober of a pair in hand. */
	announce?: boolean;
};
/** "Auflegen": the declarer lays his cards down and wins; only when the contract is certain. */
export type ClaimAction = { type: 'claim' };

export type Action =
	| ChooseTrumpAction
	| TurnUpAction
	| RedealAction
	| BidAction
	| PassAction
	| TakeTalonAction
	| SkipTalonAction
	| DiscardAction
	| RaiseAction
	| KeepAction
	| KontraAction
	| ReAction
	| NoDoubleAction
	| PlayAction
	| ClaimAction;

export type ActionType = Action['type'];

/** The phase in which each action type is allowed. */
export const ACTION_PHASES: Readonly<Record<ActionType, Phase>> = {
	chooseTrump: 'trump',
	turnUp: 'trump',
	redeal: 'trump',
	bid: 'bidding',
	pass: 'bidding',
	takeTalon: 'talon',
	skipTalon: 'talon',
	discard: 'discard',
	raise: 'raise',
	keep: 'raise',
	kontra: 'kontra',
	re: 'kontra',
	noDouble: 'kontra',
	play: 'play',
	claim: 'play'
};

/** Cards dealt to one seat in one round. `null` marks a card hidden from the viewer (`eventsFor`). */
export interface DealPacket {
	seat: Seat;
	cards: (Card | null)[];
}

export type GameEvent =
	/** Round 1 (3 each, before trump) or round 2 (3 each, after the talon). `turnedUp` stays visible. */
	| { type: 'dealt'; round: 1 | 2; packets: DealPacket[]; turnedUp: Card | null }
	| { type: 'talonDealt'; count: number }
	| { type: 'trumpNamed'; seat: Seat; suit: Suit }
	| { type: 'trumpTurnedUp'; seat: Seat; card: Card; suit: Suit }
	/** Vorhand had three Unter; the same dealer deals again (a `dealt` round 1 follows). */
	| { type: 'redealt'; seat: Seat; dealer: Seat }
	| { type: 'bid'; seat: Seat; contract: ContractId; withoutTalon: boolean }
	| { type: 'passed'; seat: Seat }
	| { type: 'auctionWon'; seat: Seat; contract: ContractId; withoutTalon: boolean }
	/** Everyone passed: `seat` (Vorhand) plays the Normalspiel and chooses about the talon. */
	| { type: 'allPassed'; seat: Seat }
	| { type: 'talonTaken'; seat: Seat; cards: (Card | null)[] }
	| { type: 'talonSkipped'; seat: Seat }
	| { type: 'discarded'; seat: Seat; cards: (Card | null)[] }
	| { type: 'raised'; seat: Seat; from: ContractId; contract: ContractId }
	| { type: 'kept'; seat: Seat; contract: ContractId }
	/** The contract is final (before the Kontra round). */
	| { type: 'contractFixed'; declarer: Seat; contract: ContractId; withoutTalon: boolean }
	| { type: 'kontra'; seat: Seat; multiplier: Multiplier }
	| { type: 're'; seat: Seat; multiplier: Multiplier }
	| { type: 'noDouble'; seat: Seat }
	| { type: 'playStarted'; leader: Seat; contract: ContractId; multiplier: Multiplier }
	/** Farbenringerl/Herrenschnapser won before the first card; the hand is shown to everyone. */
	| { type: 'instantWin'; seat: Seat; hand: Card[] }
	/** Farbenringerl/Herrenschnapser without all five cards of a suit (of trump): lost before the first card; the hand is shown. */
	| { type: 'ringerlMissing'; seat: Seat; contract: ContractId; hand: Card[] }
	/** The declarer laid his cards down ("aufgelegt"): his contract was certain. */
	| { type: 'claimed'; seat: Seat; hand: Card[] }
	| { type: 'announced'; seat: Seat; suit: Suit; points: 20 | 40; card: Card; counted: boolean }
	| { type: 'cardPlayed'; seat: Seat; card: Card; lead: boolean }
	| { type: 'trickWon'; seat: Seat; trick: Trick; points: number }
	/** A side won its first trick, so its pending 20/40 now count. */
	| { type: 'announcementsCounted'; side: Side; points: number }
	| { type: 'gameOver'; result: GameResult };

/**
 * Why a game ended:
 * - `reached66`: Normalspiel, a side reached 66 Augen (after a trick or at an announcement);
 * - `lastTrick`: Normalspiel, all 6 tricks without 66; the last trick decides;
 * - `defenderTrick`: a defender won a trick in an all-tricks contract or a Schnapser;
 * - `declarerTrick`: the declarer won a trick in a Bettler;
 * - `allTricks` / `noTricks`: the declarer won all 6 / no tricks;
 * - `schnapser66` / `schnapser20` / `schnapser40`: the Schnapser's three ways to win;
 * - `schnapserFailed`: 4 tricks without reaching a Schnapser goal;
 * - `instant`: Farbenringerl/Herrenschnapser won with the hand;
 * - `ringerlMissing`: Farbenringerl/Herrenschnapser lost at once: the hand after the talon step
 *   lacks all five cards of a suit (of the trump suit for the Herrenschnapser);
 * - `claimed`: the declarer laid his cards down ("aufgelegt") because the contract was certain.
 */
export type ResultReason =
	| 'reached66'
	| 'lastTrick'
	| 'defenderTrick'
	| 'declarerTrick'
	| 'allTricks'
	| 'noTricks'
	| 'schnapser66'
	| 'schnapser20'
	| 'schnapser40'
	| 'schnapserFailed'
	| 'instant'
	| 'ringerlMissing'
	| 'claimed';

export const RESULT_REASONS: readonly ResultReason[] = [
	'reached66',
	'lastTrick',
	'defenderTrick',
	'declarerTrick',
	'allTricks',
	'noTricks',
	'schnapser66',
	'schnapser20',
	'schnapser40',
	'schnapserFailed',
	'instant',
	'ringerlMissing',
	'claimed'
];

export interface SidePair<T> {
	declarer: T;
	defenders: T;
}

export interface GameResult {
	declarer: Seat;
	/** The two defenders, clockwise from the declarer. */
	defenders: [Seat, Seat];
	contract: ContractId;
	withoutTalon: boolean;
	multiplier: Multiplier;
	kontraBy: Seat | null;
	reBy: Seat | null;
	/** True when the declarer won. */
	won: boolean;
	reason: ResultReason;
	/** The seat whose trick decided (`defenderTrick`, `declarerTrick`, `lastTrick`), else null. */
	trickBy: Seat | null;
	/** True when the game ended at a 20/40 announcement rather than after a trick. */
	byAnnouncement: boolean;
	/** Contract value, or 1/2/3 in the Normalspiel. */
	baseValue: number;
	/** 1 for ohne Talon, else 0. */
	talonBonus: 0 | 1;
	/** `(baseValue + talonBonus) * multiplier`. */
	value: number;
	/** Points written by each seat: the declarer alone on a win, each defender on a loss. */
	written: Record<Seat, number>;
	/** Seats that write points. */
	winners: Seat[];
	/** Trick points plus counted 20/40 per side (defenders combined). */
	augen: SidePair<number>;
	tricks: SidePair<number>;
	/**
	 * The declarer's hand shown to everyone: an instant win or `ringerlMissing` before the first
	 * card, or the cards he laid down (`claimed`).
	 */
	instantHand: Card[] | null;
}

export interface ActionOutcome {
	state: GameState;
	events: GameEvent[];
}

/** A side's Augen. `total` is what counts towards 66 and for the Normalspiel's value. */
export interface Score {
	tricks: number;
	trickPoints: number;
	/** Announcement points that count (the side has a trick). */
	announced: number;
	/** Announcement points still waiting for the side's first trick. */
	pending: number;
	total: number;
}

export type IllegalActionCode =
	| 'gameOver'
	| 'notYourTurn'
	| 'wrongPhase'
	| 'unknownAction'
	| 'invalidSuit'
	| 'cannotRedeal'
	| 'cannotBid'
	| 'bidTooLow'
	| 'needsAss'
	| 'needsFullSuit'
	| 'invalidDiscard'
	| 'cannotRaise'
	| 'cannotDouble'
	| 'notInHand'
	| 'mustFollow'
	| 'cannotAnnounce'
	| 'cannotClaim';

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

const noSeats = <T>(make: () => T): Record<Seat, T> => ({
	player: make(),
	franz: make(),
	resi: make()
});

/** Seed of the shuffle for deal number `redeals` of a game. */
export function deckSeed(seed: number, redeals: number): number {
	return redeals === 0 ? seed >>> 0 : deriveSeed(seed, redeals);
}

/** Deals a game from a seeded shuffle; the state starts in the trump phase with 3 cards each. */
export function newGame({ seed, dealer }: NewGameOptions): GameState {
	return dealDeck(shuffle(ALL_CARDS, mulberry32(deckSeed(seed, 0))), dealer, seed, 0);
}

/**
 * Deals a given deck order (tests, replays): 3 cards each starting with Vorhand; the other 11
 * cards wait in `stock` (talon, then 3 each) until trump is fixed.
 */
export function dealDeck(deck: readonly Card[], dealer: Seat, seed = 0, redeals = 0): GameState {
	if (deck.length !== ALL_CARDS.length) throw new Error('A deck has 20 cards.');
	const roles = rolesFor(dealer);
	const hands = noSeats<Card[]>(() => []);
	seatsFrom(roles.vorhand).forEach((seat, i) => {
		hands[seat] = deck.slice(i * 3, i * 3 + 3);
	});
	return {
		seed: seed >>> 0,
		redeals,
		dealer,
		roles,
		phase: 'trump',
		turn: roles.vorhand,
		hands,
		stock: deck.slice(9),
		talon: [],
		takenTalon: [],
		discards: [],
		trump: null,
		turnedUp: null,
		auction: [],
		passed: [],
		highestBid: null,
		declarer: null,
		contract: null,
		withoutTalon: false,
		kontraBy: null,
		reBy: null,
		multiplier: 1,
		leader: null,
		trick: [],
		tricks: noSeats<Trick[]>(() => []),
		trickCount: 0,
		announcements: noSeats<Announcement[]>(() => []),
		moves: 0,
		result: null
	};
}

/** The first-round deal event of a freshly dealt game (empty once the trump phase is over). */
export function openingEvents(state: GameState): GameEvent[] {
	if (state.phase !== 'trump') return [];
	return [firstRoundEvent(state)];
}

function firstRoundEvent(state: GameState): GameEvent {
	const packets = seatsFrom(state.roles.vorhand).map((seat) => ({
		seat,
		cards: [...state.hands[seat]]
	}));
	return { type: 'dealt', round: 1, packets, turnedUp: null };
}

/** The declarer's side or the defenders' side; null before the declarer is known. */
export function sideOf(state: GameState, seat: Seat): Side | null {
	if (state.declarer === null) return null;
	return seat === state.declarer ? 'declarer' : 'defenders';
}

/** The two defenders, clockwise from the declarer; empty before the declarer is known. */
export function defendersOf(state: GameState): Seat[] {
	if (state.declarer === null) return [];
	const first = nextSeat(state.declarer);
	return [first, nextSeat(first)];
}

/** The seats of a side. */
export function seatsOfSide(state: GameState, side: Side): Seat[] {
	if (state.declarer === null) return [];
	return side === 'declarer' ? [state.declarer] : defendersOf(state);
}

/** A side's tricks, Augen and 20/40 (the defenders' are combined). */
export function sideScore(state: GameState, side: Side): Score {
	let tricks = 0;
	let trickPoints = 0;
	let announcementTotal = 0;
	for (const seat of seatsOfSide(state, side)) {
		for (const trick of state.tricks[seat]) {
			tricks += 1;
			for (const played of trick.cards) trickPoints += cardPoints(played.card);
		}
		for (const announcement of state.announcements[seat]) announcementTotal += announcement.points;
	}
	const counts = tricks > 0;
	return {
		tricks,
		trickPoints,
		announced: counts ? announcementTotal : 0,
		pending: counts ? 0 : announcementTotal,
		total: trickPoints + (counts ? announcementTotal : 0)
	};
}

/** The tricks of a side, in the order they were played. */
export function sideTricks(state: GameState, side: Side): Trick[] {
	return seatsOfSide(state, side)
		.flatMap((seat) => state.tricks[seat])
		.sort((a, b) => a.index - b.index);
}

/** The first trick of each side; both stay visible to everyone for the rest of the game. */
export function firstTricks(state: GameState): SidePair<Trick | null> {
	return {
		declarer: sideTricks(state, 'declarer')[0] ?? null,
		defenders: sideTricks(state, 'defenders')[0] ?? null
	};
}

/** True when Vorhand's first three cards are three Unter (a redeal may be asked for). */
export function canRedeal(state: GameState): boolean {
	if (state.phase !== 'trump') return false;
	const hand = state.hands[state.roles.vorhand];
	return hand.length === 3 && hand.every((card) => card.rank === 'U');
}

/** Contracts (with the ohne-Talon flag) that `seat` may announce now; empty when it may not bid. */
export function bidOptions(state: GameState, seat: Seat): BidAction[] {
	if (state.phase !== 'bidding' || state.turn !== seat) return [];
	const role = roleOf(state.dealer, seat);
	const hand = state.hands[seat];
	const ass = hasAss(hand);
	const options: BidAction[] = [];
	for (const contract of BID_CONTRACTS) {
		if (!mayBid(contract, role) || (CONTRACTS[contract].needsAss && !ass)) continue;
		const fullSuit = hasFullSuit(hand, CONTRACTS[contract].needsFullSuit, state.trump);
		for (const withoutTalon of [false, true]) {
			if (withoutTalon && !fullSuit) continue;
			if (bidBeats({ seat, contract, withoutTalon }, state.highestBid, state.dealer)) {
				options.push({ type: 'bid', contract, withoutTalon });
			}
		}
	}
	return options;
}

/**
 * Contracts the declarer may raise to after discarding: higher base value, allowed for his seat,
 * an Ass in hand for Ass-Bettler, all five cards of a suit (of trump) for Farbenringerl
 * (Herrenschnapser). With `ignoreFullSuit`, the last condition is skipped (for error messages).
 */
export function raiseOptions(state: GameState, ignoreFullSuit = false): ContractId[] {
	if (state.phase !== 'raise' || state.declarer === null || state.contract === null) return [];
	const role = roleOf(state.dealer, state.declarer);
	const value = CONTRACTS[state.contract].value;
	const hand = state.hands[state.declarer];
	const ass = hasAss(hand);
	return BID_CONTRACTS.filter(
		(id) =>
			CONTRACTS[id].value > value &&
			mayBid(id, role) &&
			(!CONTRACTS[id].needsAss || ass) &&
			(ignoreFullSuit || hasFullSuit(hand, CONTRACTS[id].needsFullSuit, state.trump))
	);
}

function fullSuitIllegal(contract: ContractId): Illegal {
	return [
		'needsFullSuit',
		CONTRACTS[contract].needsFullSuit === 'trump'
			? 'Dafür brauchst du alle fünf Atout.'
			: 'Dafür brauchst du alle fünf Karten einer Farbe.'
	];
}

/** True when discarding `cards` from the declarer's hand is allowed (two distinct held cards; Ass-Bettler keeps an Ass). */
function isValidDiscard(state: GameState, seat: Seat, cards: unknown): cards is [Card, Card] {
	if (!Array.isArray(cards) || cards.length !== 2 || !cards.every(isCard)) return false;
	const [a, b] = cards;
	const hand = state.hands[seat];
	if (sameCard(a, b) || !hand.some((c) => sameCard(c, a)) || !hand.some((c) => sameCard(c, b))) {
		return false;
	}
	if (state.contract !== null && CONTRACTS[state.contract].needsAss) {
		return hasAss(hand.filter((c) => !sameCard(c, a) && !sameCard(c, b)));
	}
	return true;
}

/** Every allowed discard: each pair of cards in hand order. */
function discardOptions(state: GameState, seat: Seat): DiscardAction[] {
	const hand = state.hands[seat];
	const options: DiscardAction[] = [];
	for (let i = 0; i < hand.length; i++) {
		for (let j = i + 1; j < hand.length; j++) {
			const cards: [Card, Card] = [hand[i], hand[j]];
			if (isValidDiscard(state, seat, cards)) options.push({ type: 'discard', cards });
		}
	}
	return options;
}

/** Cards `seat` may play right now (announcements aside). Empty unless it is the seat's turn in play. */
export function playableCards(state: GameState, seat: Seat): Card[] {
	if (state.phase !== 'play' || state.turn !== seat || state.contract === null) return [];
	const contract = CONTRACTS[state.contract];
	return legalFollowCards(
		state.hands[seat],
		state.trick.map((played) => played.card),
		contractTrump(state.contract, state.trump),
		contract.order
	);
}

function canAnnounce(state: GameState, seat: Seat, card: Card): boolean {
	return (
		state.contract !== null &&
		CONTRACTS[state.contract].announcements &&
		state.trick.length === 0 &&
		canAnnounceWith(state.hands[seat], card)
	);
}

function playActions(state: GameState, seat: Seat): PlayAction[] {
	const actions: PlayAction[] = [];
	for (const card of playableCards(state, seat)) {
		actions.push({ type: 'play', card });
		if (canAnnounce(state, seat, card)) actions.push({ type: 'play', card, announce: true });
	}
	return actions;
}

/**
 * Every legal action for `seat` right now; empty when it is not the seat's turn. "Auflegen"
 * (`claim`) is not listed: it needs a search, see `canClaim` and `canClaimView` in `claim.ts`.
 */
export function legalActions(state: GameState, seat: Seat): Action[] {
	if (state.phase === 'done' || state.turn !== seat) return [];
	switch (state.phase) {
		case 'trump': {
			const actions: Action[] = SUITS.map((suit) => ({ type: 'chooseTrump', suit }));
			actions.push({ type: 'turnUp' });
			if (canRedeal(state)) actions.push({ type: 'redeal' });
			return actions;
		}
		case 'bidding':
			return [...bidOptions(state, seat), { type: 'pass' }];
		case 'talon':
			return [{ type: 'takeTalon' }, { type: 'skipTalon' }];
		case 'discard':
			return discardOptions(state, seat);
		case 'raise':
			return [
				{ type: 'keep' },
				...raiseOptions(state).map((contract): Action => ({ type: 'raise', contract }))
			];
		case 'kontra':
			return state.kontraBy === null
				? [{ type: 'kontra' }, { type: 'noDouble' }]
				: [{ type: 're' }, { type: 'noDouble' }];
		case 'play':
			return playActions(state, seat);
	}
}

type Illegal = [IllegalActionCode, string];

function bidReason(state: GameState, seat: Seat, action: BidAction): Illegal | null {
	const { contract, withoutTalon } = action;
	if (!isContractId(contract) || typeof withoutTalon !== 'boolean') {
		return ['unknownAction', 'Unbekanntes Spiel.'];
	}
	if (!mayBid(contract, roleOf(state.dealer, seat))) {
		return ['cannotBid', 'Dieses Spiel darfst du nicht ansagen.'];
	}
	if (CONTRACTS[contract].needsAss && !hasAss(state.hands[seat])) {
		return ['needsAss', 'Ass-Bettler geht nur mit einem Ass.'];
	}
	if (
		withoutTalon &&
		!hasFullSuit(state.hands[seat], CONTRACTS[contract].needsFullSuit, state.trump)
	) {
		return fullSuitIllegal(contract);
	}
	if (!bidBeats({ seat, contract, withoutTalon }, state.highestBid, state.dealer)) {
		return ['bidTooLow', 'Das Spiel muss das höchste Gebot schlagen.'];
	}
	return null;
}

function raiseReason(state: GameState, action: RaiseAction): Illegal | null {
	if (raiseOptions(state).includes(action.contract)) return null;
	if (raiseOptions(state, true).includes(action.contract)) {
		return fullSuitIllegal(action.contract);
	}
	return ['cannotRaise', 'Auf dieses Spiel kannst du nicht erhöhen.'];
}

function playReason(state: GameState, seat: Seat, action: PlayAction): Illegal | null {
	const hand = state.hands[seat];
	if (!isCard(action.card) || !hand.some((card) => sameCard(card, action.card))) {
		return ['notInHand', 'Diese Karte ist nicht in der Hand.'];
	}
	if (action.announce && !canAnnounce(state, seat, action.card)) {
		return ['cannotAnnounce', 'Ansagen geht nur beim Ausspielen mit König und Ober einer Farbe.'];
	}
	if (!playableCards(state, seat).some((card) => sameCard(card, action.card))) {
		return ['mustFollow', 'Farbe bekennen, stechen und übertrumpfen, wenn möglich.'];
	}
	return null;
}

function illegalReason(state: GameState, seat: Seat, action: Action): Illegal | null {
	if (state.phase === 'done') return ['gameOver', 'Das Spiel ist schon vorbei.'];
	if (!isSeat(seat) || state.turn !== seat) return ['notYourTurn', 'Du bist nicht am Zug.'];
	if (
		typeof action !== 'object' ||
		action === null ||
		!Object.prototype.hasOwnProperty.call(ACTION_PHASES, action.type)
	) {
		return ['unknownAction', 'Unbekannte Aktion.'];
	}
	if (ACTION_PHASES[action.type] !== state.phase) {
		return ['wrongPhase', 'Das geht gerade nicht.'];
	}
	switch (action.type) {
		case 'chooseTrump':
			return SUITS.includes(action.suit) ? null : ['invalidSuit', 'Unbekannte Farbe.'];
		case 'redeal':
			return canRedeal(state) ? null : ['cannotRedeal', 'Neu geben geht nur mit drei Untern.'];
		case 'bid':
			return bidReason(state, seat, action);
		case 'discard':
			return isValidDiscard(state, seat, action.cards)
				? null
				: ['invalidDiscard', 'Lege zwei Karten aus deiner Hand weg.'];
		case 'raise':
			return raiseReason(state, action);
		case 'kontra':
			return state.kontraBy === null ? null : ['cannotDouble', 'Kontra wurde schon gegeben.'];
		case 're':
			return state.kontraBy !== null ? null : ['cannotDouble', 'Re geht nur nach einem Kontra.'];
		case 'play':
			return playReason(state, seat, action);
		case 'claim':
			return seat === state.declarer && canClaim(state)
				? null
				: ['cannotClaim', 'Auflegen geht nur, wenn dir das Spiel sicher ist.'];
		default:
			return null;
	}
}

/** True when `seat` may apply `action` now. */
export function isLegalAction(state: GameState, seat: Seat, action: Action): boolean {
	return illegalReason(state, seat, action) === null;
}

/** Shallow copy; arrays are replaced (never mutated) by the handlers below. */
function cloneState(state: GameState): GameState {
	return {
		...state,
		hands: { ...state.hands },
		tricks: { ...state.tricks },
		announcements: { ...state.announcements }
	};
}

function removeCards(hand: readonly Card[], cards: readonly Card[]): Card[] {
	return hand.filter((held) => !cards.some((card) => sameCard(held, card)));
}

/** Applies a legal action and returns the new state and its events. Throws `IllegalActionError`. */
export function applyAction(state: GameState, seat: Seat, action: Action): ActionOutcome {
	const reason = illegalReason(state, seat, action);
	if (reason) throw new IllegalActionError(reason[0], reason[1]);

	const next = cloneState(state);
	next.moves += 1;
	const events: GameEvent[] = [];
	switch (action.type) {
		case 'chooseTrump':
			next.trump = action.suit;
			events.push({ type: 'trumpNamed', seat, suit: action.suit });
			dealSecondRound(next, events);
			break;
		case 'turnUp':
			turnUp(next, seat, events);
			break;
		case 'redeal':
			redeal(next, seat, events);
			break;
		case 'bid':
			bid(next, seat, action, events);
			break;
		case 'pass':
			next.auction = [...next.auction, { seat, contract: null, withoutTalon: false }];
			next.passed = [...next.passed, seat];
			events.push({ type: 'passed', seat });
			advanceAuction(next, seat, events);
			break;
		case 'takeTalon':
			takeTalon(next, seat, events);
			break;
		case 'skipTalon':
			next.withoutTalon = true;
			events.push({ type: 'talonSkipped', seat });
			fixContract(next, events);
			break;
		case 'discard':
			next.hands[seat] = removeCards(next.hands[seat], action.cards);
			next.discards = [...action.cards];
			events.push({ type: 'discarded', seat, cards: [...action.cards] });
			next.phase = 'raise';
			break;
		case 'raise':
			events.push({
				type: 'raised',
				seat,
				from: next.contract as ContractId,
				contract: action.contract
			});
			next.contract = action.contract;
			fixContract(next, events);
			break;
		case 'keep':
			events.push({ type: 'kept', seat, contract: next.contract as ContractId });
			fixContract(next, events);
			break;
		case 'kontra':
		case 're':
		case 'noDouble':
			double(next, seat, action.type, events);
			break;
		case 'play':
			play(next, seat, action, events);
			break;
		case 'claim': {
			const hand = [...next.hands[seat]];
			events.push({ type: 'claimed', seat, hand });
			finish(next, true, 'claimed', events, { instantHand: hand });
			break;
		}
	}
	return { state: next, events };
}

function turnUp(state: GameState, seat: Seat, events: GameEvent[]): void {
	// The first card of Vorhand's second packet: stock = [talon, talon, Vorhand ×3, …].
	const card = state.stock[2];
	state.trump = card.suit;
	state.turnedUp = card;
	events.push({ type: 'trumpTurnedUp', seat, card, suit: card.suit });
	dealSecondRound(state, events);
}

/** Deals the face-down talon and 3 more cards each, starting with Vorhand; the auction begins. */
function dealSecondRound(state: GameState, events: GameEvent[]): void {
	const stock = state.stock;
	state.talon = stock.slice(0, 2);
	events.push({ type: 'talonDealt', count: 2 });
	const packets: DealPacket[] = seatsFrom(state.roles.vorhand).map((seat, i) => {
		const packet = stock.slice(2 + i * 3, 5 + i * 3);
		state.hands[seat] = [...state.hands[seat], ...packet];
		return { seat, cards: packet };
	});
	state.stock = [];
	events.push({ type: 'dealt', round: 2, packets, turnedUp: state.turnedUp });
	state.phase = 'bidding';
	state.turn = state.roles.vorhand;
}

function redeal(state: GameState, seat: Seat, events: GameEvent[]): void {
	const redeals = state.redeals + 1;
	const deck = shuffle(ALL_CARDS, mulberry32(deckSeed(state.seed, redeals)));
	const fresh = dealDeck(deck, state.dealer, state.seed, redeals);
	Object.assign(state, fresh, { moves: state.moves });
	events.push({ type: 'redealt', seat, dealer: state.dealer });
	events.push(firstRoundEvent(state));
}

function bid(state: GameState, seat: Seat, action: BidAction, events: GameEvent[]): void {
	const { contract, withoutTalon } = action;
	state.auction = [...state.auction, { seat, contract, withoutTalon }];
	state.highestBid = { seat, contract, withoutTalon };
	events.push({ type: 'bid', seat, contract, withoutTalon });
	advanceAuction(state, seat, events);
}

/** Ends the auction when all but the highest bidder (or all three) passed, else moves on clockwise. */
function advanceAuction(state: GameState, seat: Seat, events: GameEvent[]): void {
	const high = state.highestBid;
	if (high === null && state.passed.length === 3) {
		const vorhand = state.roles.vorhand;
		state.declarer = vorhand;
		state.contract = 'normal';
		events.push({ type: 'allPassed', seat: vorhand });
		state.phase = 'talon';
		state.turn = vorhand;
		return;
	}
	if (high !== null && state.passed.length === 2) {
		state.declarer = high.seat;
		state.contract = high.contract;
		state.withoutTalon = high.withoutTalon;
		events.push({ type: 'auctionWon', ...high });
		if (high.withoutTalon) fixContract(state, events);
		else takeTalon(state, high.seat, events);
		return;
	}
	let next = nextSeat(seat);
	while (state.passed.includes(next)) next = nextSeat(next);
	state.turn = next;
}

function takeTalon(state: GameState, seat: Seat, events: GameEvent[]): void {
	const cards = state.talon;
	state.hands[seat] = [...state.hands[seat], ...cards];
	state.takenTalon = cards;
	state.talon = [];
	events.push({ type: 'talonTaken', seat, cards: [...cards] });
	state.phase = 'discard';
	state.turn = seat;
}

/** The contract is final: the Kontra round follows, or play starts for undoublable contracts. */
function fixContract(state: GameState, events: GameEvent[]): void {
	const declarer = state.declarer as Seat;
	const contract = state.contract as ContractId;
	events.push({ type: 'contractFixed', declarer, contract, withoutTalon: state.withoutTalon });
	if (CONTRACTS[contract].kontra) {
		state.phase = 'kontra';
		state.turn = nextSeat(declarer);
	} else {
		startPlay(state, events);
	}
}

/** Kontra round: each defender clockwise from the declarer until the first Kontra; then the declarer may Re. */
function double(
	state: GameState,
	seat: Seat,
	call: 'kontra' | 're' | 'noDouble',
	events: GameEvent[]
): void {
	const declarer = state.declarer as Seat;
	if (call === 'kontra') {
		state.kontraBy = seat;
		state.multiplier = 2;
		events.push({ type: 'kontra', seat, multiplier: 2 });
		state.turn = declarer;
		return;
	}
	if (call === 're') {
		state.reBy = seat;
		state.multiplier = 4;
		events.push({ type: 're', seat, multiplier: 4 });
		startPlay(state, events);
		return;
	}
	events.push({ type: 'noDouble', seat });
	if (seat === nextSeat(declarer)) state.turn = nextSeat(seat);
	else startPlay(state, events);
}

function startPlay(state: GameState, events: GameEvent[]): void {
	const declarer = state.declarer as Seat;
	const contract = CONTRACTS[state.contract as ContractId];
	const hand = state.hands[declarer];
	state.phase = 'play';
	if (!hasFullSuit(hand, contract.needsFullSuit, state.trump)) {
		events.push({ type: 'ringerlMissing', seat: declarer, contract: contract.id, hand: [...hand] });
		finish(state, false, 'ringerlMissing', events, { instantHand: [...hand] });
		return;
	}
	if (isInstantWinHand(hand, contract.instantWin, state.trump)) {
		events.push({ type: 'instantWin', seat: declarer, hand: [...hand] });
		finish(state, true, 'instant', events, { instantHand: [...hand] });
		return;
	}
	const leader = contract.lead === 'vorhand' ? state.roles.vorhand : declarer;
	state.leader = leader;
	state.turn = leader;
	events.push({
		type: 'playStarted',
		leader,
		contract: contract.id,
		multiplier: state.multiplier
	});
}

function play(state: GameState, seat: Seat, action: PlayAction, events: GameEvent[]): void {
	if (action.announce && announce(state, seat, action.card, events)) return;
	state.hands[seat] = removeCards(state.hands[seat], [action.card]);
	state.trick = [...state.trick, { seat, card: action.card }];
	events.push({ type: 'cardPlayed', seat, card: action.card, lead: state.trick.length === 1 });
	if (state.trick.length < 3) state.turn = nextSeat(seat);
	else completeTrick(state, events);
}

/**
 * Records a 20/40. Returns true when it ends the game right away (the announcing card is then not
 * played): 66 in a Normalspiel, or a Schnapser goal, once the announcing side has a trick.
 */
function announce(state: GameState, seat: Seat, card: Card, events: GameEvent[]): boolean {
	const points = announcementPoints(card.suit, state.trump);
	state.announcements[seat] = [...state.announcements[seat], { suit: card.suit, points }];
	const side = sideOf(state, seat) as Side;
	const score = sideScore(state, side);
	const counted = score.tricks > 0;
	events.push({ type: 'announced', seat, suit: card.suit, points, card, counted });
	if (!counted) return false;
	const goal = CONTRACTS[state.contract as ContractId].goal;
	if (goal === 'sixtySix' && score.total >= TARGET_POINTS) {
		finish(state, side === 'declarer', 'reached66', events, { byAnnouncement: true });
		return true;
	}
	if (goal === 'schnapser' && side === 'declarer') {
		const reason = schnapserWin(state);
		if (reason) {
			finish(state, true, reason, events, { byAnnouncement: true });
			return true;
		}
	}
	return false;
}

/** The Schnapser goal the declarer has reached, if any: 66, 2 tricks + 40, or 3 tricks + 20. */
function schnapserWin(state: GameState): ResultReason | null {
	const score = sideScore(state, 'declarer');
	if (score.tricks === 0) return null;
	if (score.total >= TARGET_POINTS) return 'schnapser66';
	const announced = state.announcements[state.declarer as Seat];
	if (score.tricks >= 2 && announced.some((a) => a.points === 40)) return 'schnapser40';
	if (score.tricks >= 3 && announced.some((a) => a.points === 20)) return 'schnapser20';
	return null;
}

function completeTrick(state: GameState, events: GameEvent[]): void {
	const contract = CONTRACTS[state.contract as ContractId];
	const winner = trickWinner(state.trick, contractTrump(contract.id, state.trump), contract.order);
	const side = sideOf(state, winner) as Side;
	const sideHadTrick = sideScore(state, side).tricks > 0;
	const trick: Trick = {
		index: state.trickCount,
		leader: state.leader as Seat,
		winner,
		cards: state.trick
	};
	state.tricks[winner] = [...state.tricks[winner], trick];
	state.trickCount += 1;
	state.trick = [];
	state.leader = winner;
	state.turn = winner;
	const points = sumPoints(trick.cards.map((played) => played.card));
	events.push({ type: 'trickWon', seat: winner, trick, points });

	const score = sideScore(state, side);
	if (!sideHadTrick && score.announced > 0) {
		events.push({ type: 'announcementsCounted', side, points: score.announced });
	}
	checkGoal(state, winner, side, events);
}

/** Ends the game after a trick when the contract's goal is decided. */
function checkGoal(state: GameState, winner: Seat, side: Side, events: GameEvent[]): void {
	const last = state.trickCount === TRICKS_PER_GAME;
	const declarerWon = side === 'declarer';
	switch (CONTRACTS[state.contract as ContractId].goal) {
		case 'sixtySix':
			if (sideScore(state, side).total >= TARGET_POINTS) {
				finish(state, declarerWon, 'reached66', events, {});
			} else if (last) {
				finish(state, declarerWon, 'lastTrick', events, { trickBy: winner });
			}
			return;
		case 'noTricks':
			if (declarerWon) finish(state, false, 'declarerTrick', events, { trickBy: winner });
			else if (last) finish(state, true, 'noTricks', events, {});
			return;
		case 'allTricks':
			if (!declarerWon) finish(state, false, 'defenderTrick', events, { trickBy: winner });
			else if (last) finish(state, true, 'allTricks', events, {});
			return;
		case 'schnapser': {
			if (!declarerWon) {
				finish(state, false, 'defenderTrick', events, { trickBy: winner });
				return;
			}
			const reason = schnapserWin(state);
			if (reason) finish(state, true, reason, events, {});
			else if (state.trickCount >= SCHNAPSER_TRICK_LIMIT) {
				finish(state, false, 'schnapserFailed', events, {});
			}
			return;
		}
	}
}

/** Normalspiel value from the losing side's score: 3 without a trick, 2 below 33 Augen, else 1. */
export function normalValue(loser: Score): 1 | 2 | 3 {
	if (loser.tricks === 0) return 3;
	return loser.total < SCHNEIDER_LIMIT ? 2 : 1;
}

interface FinishDetails {
	byAnnouncement?: boolean;
	trickBy?: Seat;
	instantHand?: Card[];
}

function finish(
	state: GameState,
	won: boolean,
	reason: ResultReason,
	events: GameEvent[],
	details: FinishDetails
): void {
	const declarer = state.declarer as Seat;
	const contract = state.contract as ContractId;
	const defenders = defendersOf(state) as [Seat, Seat];
	const declarerScore = sideScore(state, 'declarer');
	const defenderScore = sideScore(state, 'defenders');
	let baseValue = CONTRACTS[contract].value;
	if (CONTRACTS[contract].goal === 'sixtySix') {
		baseValue = reason === 'lastTrick' ? 1 : normalValue(won ? defenderScore : declarerScore);
	}
	const talonBonus = state.withoutTalon ? 1 : 0;
	const value = (baseValue + talonBonus) * state.multiplier;
	const winners = won ? [declarer] : [...defenders];
	const written = noSeats(() => 0);
	for (const seat of winners) written[seat] = value;
	const result: GameResult = {
		declarer,
		defenders,
		contract,
		withoutTalon: state.withoutTalon,
		multiplier: state.multiplier,
		kontraBy: state.kontraBy,
		reBy: state.reBy,
		won,
		reason,
		trickBy: details.trickBy ?? null,
		byAnnouncement: details.byAnnouncement ?? false,
		baseValue,
		talonBonus,
		value,
		written,
		winners,
		augen: { declarer: declarerScore.total, defenders: defenderScore.total },
		tricks: { declarer: declarerScore.tricks, defenders: defenderScore.tricks },
		instantHand: details.instantHand ?? null
	};
	state.result = result;
	state.phase = 'done';
	state.turn = null;
	events.push({ type: 'gameOver', result });
}

/** Every card of the game, wherever it is (hands, stock, talon, discards, trick, won tricks). */
export function cardsInGame(state: GameState): Card[] {
	return [
		...state.hands.player,
		...state.hands.franz,
		...state.hands.resi,
		...state.stock,
		...state.talon,
		...state.discards,
		...state.trick.map((played) => played.card),
		...[...state.tricks.player, ...state.tricks.franz, ...state.tricks.resi].flatMap((trick) =>
			trick.cards.map((played) => played.card)
		)
	];
}

/** Every card played to the table so far: completed tricks in order, then the current trick. */
export function playedCards(state: GameState): Card[] {
	const completed = [...state.tricks.player, ...state.tricks.franz, ...state.tricks.resi]
		.sort((a, b) => a.index - b.index)
		.flatMap((trick) => trick.cards.map((played) => played.card));
	return [...completed, ...state.trick.map((played) => played.card)];
}
