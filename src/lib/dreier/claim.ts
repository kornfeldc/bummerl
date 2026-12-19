/**
 * "Auflegen": the declarer lays his cards down and wins at once when the contract is certain,
 * whatever the defenders hold and however they play. See docs/dreierschnapsen.md ("Auflegen").
 *
 * Only what the declarer knows counts: his hand, his discards, every card played so far and what
 * the follow rules tell about the defenders' hands (not following: void, in a trump contract also
 * no trump unless trumping; following without beating: no higher card of the suit; trumping without
 * overtrumping: no higher trump), the turned-up card in Vorhand's hand and the other half of a
 * defender's announced pair. A face-down talon (ohne Talon) is unseen too.
 *
 * Certain means: the declarer has a way to play, choosing each card from what he has seen so far,
 * that wins against every layout of the unseen cards and every legal play of the defenders. The
 * search runs over the public play (an AND-OR search): at the declarer's turn one of his cards must
 * keep the win certain; at a defender's turn every card that defender could hold and legally play
 * must. A card is possible when some layout of the unseen cards still fits everything seen, checked
 * with Hall's condition for the two hands and the face-down talon. The declarer always announces a
 * pair he leads (it never hurts him); the defenders' points never matter for these goals.
 *
 * Not in the Normalspiel: its value depends on how the rest is played. A deterministic node limit
 * keeps the check fast; a search that reaches it counts as "not certain".
 */
import type { Card, Suit } from '$lib/schnapsen/cards';
import type { GameState } from './game';
import {
	CONTRACTS,
	contractTrump,
	SCHNAPSER_TRICK_LIMIT,
	SEATS,
	TARGET_POINTS,
	TRICKS_PER_GAME,
	type ContractId,
	type Goal,
	type PlayedCard,
	type Seat
} from './rules';
import type { SeatView } from './view';
import { playHistory } from './ai/history';
import {
	cardId,
	FULL_MASK,
	HIGHER,
	KING,
	maskOf,
	OBER,
	pairMask,
	POINTS,
	popcount,
	rankOf,
	seatIndex,
	STRENGTH,
	SUIT_MASKS,
	suitIndex,
	suitOf
} from './ai/model';

/** Search nodes after which the check gives up (and the declarer may not lay down). */
export const CLAIM_NODE_LIMIT = 200_000;

type ClaimGoal = Exclude<Goal, 'sixtySix'>;

/** Everything the declarer knows, as card masks and seat indexes (see `model.ts`). */
export interface ClaimPosition {
	goal: ClaimGoal;
	/** Suit index of the trump that counts, or -1. */
	trump: number;
	order: 'standard' | 'zehnerloch';
	announcements: boolean;
	declarer: number;
	declarerHand: number;
	/** Cards the declarer has not seen: the defenders' hands and a face-down talon. */
	unseen: number;
	/** Face-down talon cards among them (2 ohne Talon, else 0). */
	hidden: number;
	/** Cards in each seat's hand. */
	handSizes: [number, number, number];
	/** Per seat, cards it cannot hold. */
	excluded: [number, number, number];
	/** Per seat, cards it must hold. */
	required: [number, number, number];
	leader: number;
	/** Card ids on the table, in playing order. */
	trick: number[];
	tricksDone: number;
	declarerTricks: number;
	declarerPoints: number;
	/** The declarer's announced points, counted or still pending. */
	declarerAnnounced: number;
	declarer20: boolean;
	declarer40: boolean;
}

/** The facts a claim depends on, from the game itself or from the declarer's view. */
interface Knowledge {
	contract: ContractId;
	/** The named or turned-up trump. */
	trump: Suit | null;
	declarer: Seat;
	hand: readonly Card[];
	unseen: number;
	hidden: number;
	handCounts: Record<Seat, number>;
	/** Completed tricks in order, then the current trick, each in playing order. */
	history: readonly (readonly PlayedCard[])[];
	turnedUp: Card | null;
	vorhand: Seat;
	announcements: Record<Seat, readonly { suit: Suit; points: 20 | 40 }[]>;
	leader: Seat;
	trick: readonly PlayedCard[];
	tricksDone: number;
	declarerTricks: number;
	declarerPoints: number;
}

interface Turn {
	phase: string;
	result: unknown;
	contract: ContractId | null;
	declarer: Seat | null;
	turn: Seat | null;
}

/** The declarer is on turn in the play phase of an announced contract (not the Normalspiel). */
function declarerOnTurn(game: Turn): boolean {
	return (
		game.phase === 'play' &&
		game.result === null &&
		game.contract !== null &&
		game.declarer !== null &&
		game.turn === game.declarer &&
		CONTRACTS[game.contract].goal !== 'sixtySix'
	);
}

const stateCache = new WeakMap<GameState, boolean>();
const viewCache = new WeakMap<SeatView, boolean>();

/**
 * True when the declarer, on turn in the play phase, may lay down: his contract (not the
 * Normalspiel) is certain. Used by the engine to check a `claim`; cached per state.
 */
export function canClaim(state: GameState): boolean {
	if (!declarerOnTurn(state)) return false;
	let known = stateCache.get(state);
	if (known === undefined) {
		known = isCertain(claimPosition(state));
		stateCache.set(state, known);
	}
	return known;
}

/** Cheap first test: `view` is the declarer's, on turn in the play phase of an announced contract. */
export function mayClaim(view: SeatView): boolean {
	return view.seat === view.declarer && declarerOnTurn(view);
}

/**
 * `canClaim` from the declarer's own view, for the computer players and the "Auflegen" button.
 * Gives the same answer as `canClaim` on the game the view was made from. Cached per view.
 */
export function canClaimView(view: SeatView): boolean {
	if (!mayClaim(view)) return false;
	let known = viewCache.get(view);
	if (known === undefined) {
		known = isCertain(claimPositionFromView(view));
		viewCache.set(view, known);
	}
	return known;
}

/** The declarer's knowledge from the game state (only what the declarer may know is used). */
export function claimPosition(state: GameState): ClaimPosition {
	const declarer = state.declarer as Seat;
	const completed = [...state.tricks.player, ...state.tricks.franz, ...state.tricks.resi].sort(
		(a, b) => a.index - b.index
	);
	const history = [...completed.map((trick) => trick.cards), state.trick];
	const played = maskOf(history.flatMap((cards) => cards.map((entry) => entry.card)));
	const won = state.tricks[declarer];
	return positionOf({
		contract: state.contract as ContractId,
		trump: state.trump,
		declarer,
		hand: state.hands[declarer],
		unseen: FULL_MASK & ~maskOf(state.hands[declarer]) & ~played & ~maskOf(state.discards),
		hidden: state.talon.length,
		handCounts: {
			player: state.hands.player.length,
			franz: state.hands.franz.length,
			resi: state.hands.resi.length
		},
		history,
		turnedUp: state.turnedUp,
		vorhand: state.roles.vorhand,
		announcements: state.announcements,
		leader: state.leader as Seat,
		trick: state.trick,
		tricksDone: state.trickCount,
		declarerTricks: won.length,
		declarerPoints: won.reduce(
			(sum, trick) =>
				sum + trick.cards.reduce((points, entry) => points + POINTS[cardId(entry.card)], 0),
			0
		)
	});
}

/** The same knowledge from the declarer's view. */
export function claimPositionFromView(view: SeatView): ClaimPosition {
	const declarer = view.declarer as Seat;
	return positionOf({
		contract: view.contract as ContractId,
		trump: view.trump,
		declarer,
		hand: view.hand,
		unseen: maskOf(view.unseen),
		hidden: view.talonCount,
		handCounts: view.handCounts,
		history: playHistory(view).map((trick) => trick.cards),
		turnedUp: view.turnedUp,
		vorhand: view.roles.vorhand,
		announcements: view.announcements,
		leader: view.leader as Seat,
		trick: view.trick,
		tricksDone: view.trickCount,
		declarerTricks: view.trickCounts[declarer],
		declarerPoints: view.sideScore?.trickPoints ?? 0
	});
}

function positionOf(known: Knowledge): ClaimPosition {
	const contract = CONTRACTS[known.contract];
	const trump = suitIndex(contractTrump(contract.id, known.trump));
	const strength = STRENGTH[contract.order];
	const higher = HIGHER[contract.order];
	const declarer = seatIndex(known.declarer);

	const excluded: [number, number, number] = [0, 0, 0];
	let played = 0;
	for (const cards of known.history) {
		if (cards.length === 0) continue;
		const ids = cards.map((entry) => cardId(entry.card));
		let best = ids[0];
		played |= 1 << ids[0];
		for (let i = 1; i < ids.length; i++) {
			const seat = seatIndex(cards[i].seat);
			if (seat !== declarer) {
				excluded[seat] |= followExclusion(ids[i], suitOf(ids[0]), best, trump, strength, higher);
			}
			if (beats(ids[i], best, trump, strength)) best = ids[i];
			played |= 1 << ids[i];
		}
	}

	const required: [number, number, number] = [0, 0, 0];
	const vorhand = seatIndex(known.vorhand);
	if (known.turnedUp && vorhand !== declarer) {
		required[vorhand] |= (1 << cardId(known.turnedUp)) & ~played;
	}
	for (const seat of SEATS) {
		const index = seatIndex(seat);
		if (index === declarer) continue;
		for (const announcement of known.announcements[seat]) {
			required[index] |= pairMask(suitIndex(announcement.suit)) & ~played;
		}
	}

	let declarerAnnounced = 0;
	let declarer20 = false;
	let declarer40 = false;
	for (const announcement of known.announcements[known.declarer]) {
		declarerAnnounced += announcement.points;
		if (announcement.points === 40) declarer40 = true;
		else declarer20 = true;
	}
	return {
		goal: contract.goal as ClaimGoal,
		trump,
		order: contract.order,
		announcements: contract.announcements,
		declarer,
		declarerHand: maskOf(known.hand),
		unseen: known.unseen,
		hidden: known.hidden,
		handSizes: [known.handCounts.player, known.handCounts.franz, known.handCounts.resi],
		excluded,
		required,
		leader: seatIndex(known.leader),
		trick: known.trick.map((entry) => cardId(entry.card)),
		tricksDone: known.tricksDone,
		declarerTricks: known.declarerTricks,
		declarerPoints: known.declarerPoints,
		declarerAnnounced,
		declarer20,
		declarer40
	};
}

/** True when the contract is certain for the declarer from `position`. */
export function isCertain(position: ClaimPosition): boolean {
	return searchClaim(position).certain;
}

/** Node limit of the quick pass, which forgets what earlier tricks showed (see `searchClaim`). */
export const QUICK_NODE_LIMIT = 60_000;

export interface ClaimSearchResult {
	certain: boolean;
	/** Search nodes visited. */
	nodes: number;
	/** The node limit cut the search short (`certain` is then false). */
	limited: boolean;
}

/**
 * The claim search with its statistics, in two passes. The quick pass lets the defenders forget
 * what earlier tricks showed about their hands (only the current trick binds them), which makes
 * them stronger but leaves far fewer positions to tell apart; when it proves the win, that holds.
 * Otherwise the exact pass decides.
 */
export function searchClaim(position: ClaimPosition): ClaimSearchResult {
	const quick = new ClaimSearch(position, true, QUICK_NODE_LIMIT);
	if (quick.certain()) return { certain: true, nodes: quick.nodes, limited: false };
	const exact = new ClaimSearch(position, false, CLAIM_NODE_LIMIT);
	const certain = exact.certain();
	return { certain, nodes: quick.nodes + exact.nodes, limited: exact.limited };
}

function beats(card: number, best: number, trump: number, strength: readonly number[]): boolean {
	if (suitOf(card) === suitOf(best)) return strength[card] > strength[best];
	return suitOf(card) === trump;
}

/**
 * The cards a seat shows it cannot hold by playing `card` to a trick led in suit `led` whose best
 * card so far is `best` (see `legalFollowCards`).
 */
function followExclusion(
	card: number,
	led: number,
	best: number,
	trump: number,
	strength: readonly number[],
	higher: readonly number[]
): number {
	const suit = suitOf(card);
	if (suit === led) {
		return suitOf(best) === led && strength[card] < strength[best] ? higher[best] : 0;
	}
	let excluded = SUIT_MASKS[led];
	if (trump >= 0 && led !== trump) {
		if (suit !== trump) excluded |= SUIT_MASKS[trump];
		else if (suitOf(best) === trump && strength[card] < strength[best]) excluded |= higher[best];
	}
	return excluded;
}

const LIMIT = Symbol('claim node limit');

/** Cards of one suit, strongest first, per card order. */
const BY_STRENGTH: Readonly<Record<ClaimPosition['order'], readonly (readonly number[])[]>> = {
	standard: suitOrder('standard'),
	zehnerloch: suitOrder('zehnerloch')
};

function suitOrder(order: ClaimPosition['order']): number[][] {
	return [0, 1, 2, 3].map((suit) =>
		[0, 1, 2, 3, 4]
			.map((rank) => suit * 5 + rank)
			.sort((a, b) => STRENGTH[order][b] - STRENGTH[order][a])
	);
}

class ClaimSearch {
	private readonly goal: ClaimGoal;
	private readonly trump: number;
	private readonly strength: readonly number[];
	private readonly higher: readonly number[];
	private readonly bySuit: readonly (readonly number[])[];
	private readonly announcements: boolean;
	private readonly declarer: number;
	private readonly defenders: [number, number];
	/** The declarer's neighbouring cards may stand for each other only when points do not matter. */
	private readonly merge: boolean;
	private readonly hidden: number;
	/** Quick pass: at each new trick the defenders forget what they showed before. */
	private readonly forget: boolean;
	private readonly limit: number;
	private readonly memo = new Map<string, boolean>();
	nodes = 0;
	limited = false;

	private hand: number;
	private unseen: number;
	private readonly sizes: number[];
	private readonly excluded: number[];
	private readonly required: number[];
	private leader: number;
	private readonly trickCards = [0, 0, 0];
	private trickLen = 0;
	private winPos = 0;
	private tricksDone: number;
	private decTricks: number;
	private decPts: number;
	private decAnn: number;
	private dec20: boolean;
	private dec40: boolean;

	constructor(position: ClaimPosition, forget: boolean, limit: number) {
		this.forget = forget;
		this.limit = limit;
		this.goal = position.goal;
		this.trump = position.trump;
		this.strength = STRENGTH[position.order];
		this.higher = HIGHER[position.order];
		this.bySuit = BY_STRENGTH[position.order];
		this.announcements = position.announcements;
		this.declarer = position.declarer;
		this.defenders = [0, 1, 2].filter((seat) => seat !== position.declarer) as [number, number];
		this.merge = position.goal !== 'schnapser';
		this.hidden = position.hidden;
		this.hand = position.declarerHand;
		this.unseen = position.unseen;
		this.sizes = [...position.handSizes];
		this.excluded = forget ? [0, 0, 0] : [...position.excluded];
		this.required = [...position.required];
		this.leader = position.leader;
		for (const card of position.trick) {
			this.trickCards[this.trickLen] = card;
			if (this.trickLen > 0 && this.beats(card, this.trickCards[this.winPos])) {
				this.winPos = this.trickLen;
			}
			this.trickLen++;
		}
		this.tricksDone = position.tricksDone;
		this.decTricks = position.declarerTricks;
		this.decPts = position.declarerPoints;
		this.decAnn = position.declarerAnnounced;
		this.dec20 = position.declarer20;
		this.dec40 = position.declarer40;
	}

	certain(): boolean {
		if (!this.feasible()) return false;
		try {
			return this.search();
		} catch (error) {
			if (error !== LIMIT) throw error;
			this.limited = true;
			return false;
		}
	}

	private beats(card: number, best: number): boolean {
		return beats(card, best, this.trump, this.strength);
	}

	private other(defender: number): number {
		return defender === this.defenders[0] ? this.defenders[1] : this.defenders[0];
	}

	/** Some layout of the unseen cards fits the hand sizes, exclusions and required cards. */
	private feasible(): boolean {
		const [a, b] = this.defenders;
		const unseen = this.unseen;
		const inA = unseen & ~this.excluded[a] & ~this.required[b];
		const inB = unseen & ~this.excluded[b] & ~this.required[a];
		const inT = this.hidden > 0 ? unseen & ~this.required[a] & ~this.required[b] : 0;
		const na = this.sizes[a];
		const nb = this.sizes[b];
		const nt = this.hidden;
		return (
			popcount(unseen) === na + nb + nt &&
			(unseen & ~(inA | inB | inT)) === 0 &&
			popcount(unseen & ~(inB | inT)) <= na &&
			popcount(unseen & ~(inA | inT)) <= nb &&
			popcount(unseen & ~(inA | inB)) <= nt &&
			popcount(unseen & ~inT) <= na + nb &&
			popcount(unseen & ~inB) <= na + nt &&
			popcount(unseen & ~inA) <= nb + nt
		);
	}

	private search(): boolean {
		if (++this.nodes > this.limit) throw LIMIT;
		let key: string | null = null;
		if (this.trickLen === 0) {
			if (this.settled()) return true;
			key = this.key();
			const known = this.memo.get(key);
			if (known !== undefined) return known;
		}
		const seat = (this.leader + this.trickLen) % 3;
		const result = seat === this.declarer ? this.declarerTurn() : this.defenderTurn(seat);
		if (key !== null) this.memo.set(key, result);
		return result;
	}

	/**
	 * At the start of a trick, a simple argument settles the rest:
	 * - all tricks, the declarer leads, each of his cards beats every unseen card of its suit and
	 *   no defender can hold a trump to ruff with: he wins every trick from here;
	 * - a Bettler, each of his cards is lower than every unseen card of its suit: he never wins a
	 *   trick a defender leads, and when he leads, a suit some defender must hold loses this trick.
	 */
	private settled(): boolean {
		if (this.goal === 'allTricks') return this.leader === this.declarer && this.allTop();
		if (this.goal === 'noTricks' && this.trump < 0 && this.allBottom()) {
			return this.leader !== this.declarer || this.canForceFollow();
		}
		return false;
	}

	private allTop(): boolean {
		let nonTrump = false;
		for (let m = this.hand; m !== 0; m &= m - 1) {
			const card = 31 - Math.clz32(m & -m);
			if ((this.unseen & this.higher[card]) !== 0) return false;
			if (suitOf(card) !== this.trump) nonTrump = true;
		}
		if (this.trump < 0 || !nonTrump) return true;
		const [a, b] = this.defenders;
		const trumps = this.unseen & SUIT_MASKS[this.trump];
		const holdable =
			(trumps & ~this.excluded[a] & ~this.required[b]) |
			(trumps & ~this.excluded[b] & ~this.required[a]);
		return holdable === 0;
	}

	private allBottom(): boolean {
		for (let m = this.hand; m !== 0; m &= m - 1) {
			const card = 31 - Math.clz32(m & -m);
			const lower = SUIT_MASKS[suitOf(card)] & ~this.higher[card] & ~(1 << card);
			if ((this.unseen & lower) !== 0) return false;
		}
		return true;
	}

	/** A suit of the declarer's that no layout keeps out of both defenders' hands. */
	private canForceFollow(): boolean {
		const [a, b] = this.defenders;
		const savedA = this.excluded[a];
		const savedB = this.excluded[b];
		let forced = false;
		for (let suit = 0; suit < 4 && !forced; suit++) {
			if ((this.hand & SUIT_MASKS[suit]) === 0) continue;
			this.excluded[a] = savedA | SUIT_MASKS[suit];
			this.excluded[b] = savedB | SUIT_MASKS[suit];
			forced = !this.feasible();
		}
		this.excluded[a] = savedA;
		this.excluded[b] = savedB;
		return forced;
	}

	private key(): string {
		const [a, b] = this.defenders;
		const unseen = this.unseen;
		const known = this.forget ? '' : `.${this.excluded[a] & unseen}.${this.excluded[b] & unseen}`;
		const base = `${this.hand}.${unseen}${known}.${this.required[a]}.${this.required[b]}.${this.leader}`;
		if (this.goal !== 'schnapser') return base;
		return `${base}.${this.decPts}.${this.decAnn}.${this.dec20 ? 1 : 0}${this.dec40 ? 1 : 0}`;
	}

	/** Cards the declarer may play now (follow rules), as one mask. */
	private declarerLegal(): number {
		const hand = this.hand;
		if (this.trickLen === 0) return hand;
		const led = suitOf(this.trickCards[0]);
		const best = this.trickCards[this.winPos];
		const same = hand & SUIT_MASKS[led];
		if (same !== 0) {
			if (suitOf(best) !== led) return same;
			const over = same & this.higher[best];
			return over !== 0 ? over : same;
		}
		if (this.trump >= 0) {
			const trumps = hand & SUIT_MASKS[this.trump];
			if (trumps !== 0) {
				if (suitOf(best) !== this.trump) return trumps;
				const over = trumps & this.higher[best];
				return over !== 0 ? over : trumps;
			}
		}
		return hand;
	}

	/**
	 * The cards of `mask` to try, strongest first or weakest first. With `merge` (the declarer's own
	 * cards where points do not matter), one card per run of neighbours in the suit's order with no
	 * other live card between them: such cards in one hand play alike. Not for the defenders: the
	 * unseen cards may lie in either hand, and then neighbours do not play alike.
	 */
	private candidates(mask: number, weakFirst: boolean, merge: boolean): number[] {
		const result: number[] = [];
		const live = this.hand | this.unseen | this.tableMask();
		for (const cards of this.bySuit) {
			let run = false;
			for (const card of cards) {
				const bit = 1 << card;
				if ((live & bit) === 0) continue;
				if ((mask & bit) === 0) {
					run = false;
					continue;
				}
				if (merge && run) continue;
				result.push(card);
				run = true;
			}
		}
		if (weakFirst) result.sort((x, y) => this.strength[x] - this.strength[y]);
		else result.sort((x, y) => this.strength[y] - this.strength[x]);
		return result;
	}

	private tableMask(): number {
		let mask = 0;
		for (let i = 0; i < this.trickLen; i++) mask |= 1 << this.trickCards[i];
		return mask;
	}

	private declarerTurn(): boolean {
		const cards = this.candidates(this.declarerLegal(), this.goal === 'noTricks', this.merge);
		for (const card of cards) {
			if (this.declarerPlays(card)) return true;
		}
		return false;
	}

	private declarerPlays(card: number): boolean {
		const saved = [this.decAnn, this.dec20, this.dec40] as const;
		if (this.trickLen === 0 && this.announcements) {
			const rank = rankOf(card);
			const pair = pairMask(suitOf(card));
			if ((rank === KING || rank === OBER) && (this.hand & pair) === pair) {
				const points = suitOf(card) === this.trump ? 40 : 20;
				this.decAnn += points;
				if (points === 40) this.dec40 = true;
				else this.dec20 = true;
				if (this.goal === 'schnapser' && this.decTricks > 0 && this.schnapserWon()) {
					[this.decAnn, this.dec20, this.dec40] = saved;
					return true;
				}
			}
		}
		const bit = 1 << card;
		this.hand &= ~bit;
		const result = this.place(card);
		this.hand |= bit;
		[this.decAnn, this.dec20, this.dec40] = saved;
		return result;
	}

	private defenderTurn(seat: number): boolean {
		const holdable = this.unseen & ~this.excluded[seat] & ~this.required[this.other(seat)];
		const led = this.trickLen > 0 ? suitOf(this.trickCards[0]) : -1;
		const best = this.trickCards[this.winPos];
		let possible = false;
		// Like the declarer: in a Bettler low cards first (they may leave him the trick), else high.
		for (const card of this.candidates(holdable, this.goal === 'noTricks', false)) {
			const bit = 1 << card;
			const added =
				led < 0 ? 0 : followExclusion(card, led, best, this.trump, this.strength, this.higher);
			const savedExcluded = this.excluded[seat];
			const savedRequired = this.required[seat];
			this.unseen &= ~bit;
			this.sizes[seat]--;
			this.excluded[seat] |= added;
			this.required[seat] &= ~bit;
			let result = true;
			if (this.feasible()) {
				possible = true;
				result = this.place(card);
			}
			this.unseen |= bit;
			this.sizes[seat]++;
			this.excluded[seat] = savedExcluded;
			this.required[seat] = savedRequired;
			if (!result) return false;
		}
		// No possible card: the position cannot arise. Never claim on it.
		return possible;
	}

	/** Puts `card` on the table and searches on. */
	private place(card: number): boolean {
		const savedWinPos = this.winPos;
		this.trickCards[this.trickLen] = card;
		if (this.trickLen > 0 && this.beats(card, this.trickCards[this.winPos])) {
			this.winPos = this.trickLen;
		}
		this.trickLen++;
		const result = this.trickLen < 3 ? this.search() : this.completeTrick();
		this.trickLen--;
		this.winPos = savedWinPos;
		return result;
	}

	private schnapserWon(): boolean {
		if (this.decTricks === 0) return false;
		if (this.decPts + this.decAnn >= TARGET_POINTS) return true;
		if (this.decTricks >= 2 && this.dec40) return true;
		return this.decTricks >= 3 && this.dec20;
	}

	private completeTrick(): boolean {
		const winner = (this.leader + this.winPos) % 3;
		const declarerWon = winner === this.declarer;
		const points =
			POINTS[this.trickCards[0]] + POINTS[this.trickCards[1]] + POINTS[this.trickCards[2]];
		const [first, second, third] = this.trickCards;
		const savedLeader = this.leader;
		const savedWinPos = this.winPos;
		const savedExcluded = this.forget ? [...this.excluded] : null;
		if (savedExcluded) this.excluded.fill(0);
		if (declarerWon) {
			this.decTricks++;
			this.decPts += points;
		}
		this.tricksDone++;
		this.leader = winner;
		this.trickLen = 0;
		this.winPos = 0;

		let result: boolean;
		switch (this.goal) {
			case 'allTricks':
				result = declarerWon && (this.tricksDone === TRICKS_PER_GAME || this.search());
				break;
			case 'noTricks':
				result = !declarerWon && (this.tricksDone === TRICKS_PER_GAME || this.search());
				break;
			case 'schnapser':
				result =
					declarerWon &&
					(this.schnapserWon() || (this.tricksDone < SCHNAPSER_TRICK_LIMIT && this.search()));
				break;
		}

		this.trickCards[0] = first;
		this.trickCards[1] = second;
		this.trickCards[2] = third;
		if (savedExcluded) for (let i = 0; i < 3; i++) this.excluded[i] = savedExcluded[i];
		this.trickLen = 3;
		this.winPos = savedWinPos;
		this.leader = savedLeader;
		this.tricksDone--;
		if (declarerWon) {
			this.decTricks--;
			this.decPts -= points;
		}
		return result;
	}
}
