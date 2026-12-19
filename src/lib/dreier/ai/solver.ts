/**
 * Exact double-dummy search for the trick play of Dreierschnapsen: all hands open, the declarer
 * (maximiser) against both defenders as one side (minimiser). Alpha-beta with move ordering and a
 * transposition table at trick boundaries.
 *
 * The rules mirror `game.ts` exactly: follow suit and beat the trick's best card of the led suit,
 * else trump (overtrump a trumped trick) in trump contracts; trick winner by trump and card order
 * (Zehnerloch order included); 20/40 on lead in contracts with announcements, counting once the
 * side has a trick and ending the game at once when they reach the goal (the card is then not
 * played); 66 after a trick; the last trick in a Normalspiel; the Schnapser's 66 / 3 tricks + 20 /
 * 2 tricks + 40 within 4 tricks; all tricks and no tricks. A lead that may announce always
 * announces: more points for the leading side never hurt it, so this loses no value.
 *
 * Values are from the declarer's side: with the `win` objective +1 (declarer wins) or -1; with
 * `points` the Normalspiel's signed base value (±1, ±2, ±3; the last trick is ±1) and ±1 for every
 * other goal.
 */
import { CONTRACTS, type CardOrder, type ContractId, type Goal } from '../rules';
import { HIGHER, KING, OBER, POINTS, rankOf, STRENGTH, SUIT_MASKS, suitOf } from './model';

export type Objective = 'win' | 'points';

export interface SolverRules {
	goal: Goal;
	/** Suit index of the trump that counts, or -1. */
	trump: number;
	order: CardOrder;
	announcements: boolean;
	/** Seat index (0–2) of the declarer. */
	declarer: number;
	objective: Objective;
}

/** The rules of a contract for the solver. */
export function solverRules(
	contract: ContractId,
	namedTrump: number,
	declarer: number,
	objective: Objective
): SolverRules {
	const spec = CONTRACTS[contract];
	return {
		goal: spec.goal,
		trump: spec.trump ? namedTrump : -1,
		order: spec.order,
		announcements: spec.announcements,
		declarer,
		objective
	};
}

/** A position in the trick play with every hand known. */
export interface PlayPosition {
	/** Card masks per seat index. */
	hands: [number, number, number];
	/** Seat index that leads the current trick. */
	leader: number;
	/** Card ids already on the table in the current trick, in playing order. */
	trick: number[];
	tricksDone: number;
	declarerPoints: number;
	defenderPoints: number;
	declarerTricks: number;
	defenderTricks: number;
	/** All announced points of a side, counted or still pending. */
	declarerAnnounced: number;
	defenderAnnounced: number;
	/** The declarer announced a 20 / a 40 (Schnapser goals). */
	declarer20: boolean;
	declarer40: boolean;
}

export const TARGET = 66;
const SCHNEIDER = 33;
const MAX_TRICKS = 6;
const SCHNAPSER_TRICKS = 4;
const INF = 100;

/** Bit 0 means "no TT entry"; bounds are stored as `lo + 8` and `hi + 8` in 4 bits each. */
function packBounds(lo: number, hi: number): number {
	return (lo + 8) | ((hi + 8) << 4);
}

export class DoubleDummySolver {
	/** Search nodes visited since construction; a deterministic measure of work. */
	nodes = 0;

	private readonly rules: SolverRules;
	private readonly strength: readonly number[];
	private readonly higher: readonly number[];
	private readonly tt = new Map<number, number>();

	private hands: [number, number, number] = [0, 0, 0];
	private leader = 0;
	private readonly trickCards = [0, 0, 0];
	private trickLen = 0;
	private winPos = 0;
	private tricksDone = 0;
	private decPts = 0;
	private defPts = 0;
	private decTricks = 0;
	private defTricks = 0;
	private decAnn = 0;
	private defAnn = 0;
	private dec20 = false;
	private dec40 = false;
	private readonly moveBuffers: Int8Array[] = Array.from({ length: 20 }, () => new Int8Array(6));
	private readonly keyBuffers: Int16Array[] = Array.from({ length: 20 }, () => new Int16Array(6));
	private depth = 0;

	constructor(rules: SolverRules) {
		this.rules = rules;
		this.strength = STRENGTH[rules.order];
		this.higher = HIGHER[rules.order];
	}

	/** Sets the position to search; clears the transposition table. */
	setPosition(pos: PlayPosition): void {
		this.tt.clear();
		this.hands = [pos.hands[0], pos.hands[1], pos.hands[2]];
		this.leader = pos.leader;
		this.trickLen = 0;
		this.winPos = 0;
		for (const card of pos.trick) {
			this.trickCards[this.trickLen] = card;
			if (this.trickLen > 0 && this.beats(card, this.trickCards[this.winPos])) {
				this.winPos = this.trickLen;
			}
			this.trickLen++;
		}
		this.tricksDone = pos.tricksDone;
		this.decPts = pos.declarerPoints;
		this.defPts = pos.defenderPoints;
		this.decTricks = pos.declarerTricks;
		this.defTricks = pos.defenderTricks;
		this.decAnn = pos.declarerAnnounced;
		this.defAnn = pos.defenderAnnounced;
		this.dec20 = pos.declarer20;
		this.dec40 = pos.declarer40;
		this.depth = 0;
	}

	/** The seat index to play now. */
	mover(): number {
		return (this.leader + this.trickLen) % 3;
	}

	/** Legal card ids for the seat to move. */
	legalMoves(): number[] {
		const ids: number[] = [];
		for (let m = this.legalMask(this.mover()); m !== 0; m &= m - 1) {
			ids.push(31 - Math.clz32(m & -m));
		}
		return ids;
	}

	/** Exact value of the position (declarer's side). */
	value(): number {
		return this.search(-INF, INF);
	}

	/** Exact value after the seat to move plays `card` (announcing when it may). */
	valueAfter(card: number): number {
		return this.play(this.mover(), card, -INF, INF);
	}

	/** Values after each of `cards`; the transposition table is shared between them. */
	valuesAfter(cards: readonly number[]): number[] {
		return cards.map((card) => this.valueAfter(card));
	}

	private beats(card: number, best: number): boolean {
		const suit = suitOf(card);
		if (suit === suitOf(best)) return this.strength[card] > this.strength[best];
		return suit === this.rules.trump;
	}

	private legalMask(seat: number): number {
		const hand = this.hands[seat];
		if (this.trickLen === 0) return hand;
		const led = suitOf(this.trickCards[0]);
		const best = this.trickCards[this.winPos];
		const bestSuit = suitOf(best);
		const same = hand & SUIT_MASKS[led];
		if (same !== 0) {
			if (bestSuit !== led) return same;
			const higher = same & this.higher[best];
			return higher !== 0 ? higher : same;
		}
		const trump = this.rules.trump;
		if (trump >= 0) {
			const trumps = hand & SUIT_MASKS[trump];
			if (trumps !== 0) {
				if (bestSuit !== trump) return trumps;
				const over = trumps & this.higher[best];
				return over !== 0 ? over : trumps;
			}
		}
		return hand;
	}

	private key(): number {
		const remaining = this.hands[0] | this.hands[1] | this.hands[2];
		const flags =
			(this.decTricks > 0 ? 1 : 0) |
			(this.defTricks > 0 ? 2 : 0) |
			(this.dec20 ? 4 : 0) |
			(this.dec40 ? 8 : 0);
		const announced = this.decAnn / 20 + 8 * (this.defAnn / 20);
		return remaining + 1048576 * (this.leader + 4 * (this.decPts + 128 * (flags + 16 * announced)));
	}

	/** Moves of `seat` in search order, written to this depth's buffer; returns the count. */
	private orderMoves(seat: number): number {
		const moves = this.moveBuffers[this.depth];
		const keys = this.keyBuffers[this.depth];
		let count = 0;
		const mask = this.legalMask(seat);
		const declarerSide = seat === this.rules.declarer;
		let ownSideWinning = false;
		let best = 0;
		if (this.trickLen > 0) {
			best = this.trickCards[this.winPos];
			const bestSeat = (this.leader + this.winPos) % 3;
			ownSideWinning = (bestSeat === this.rules.declarer) === declarerSide;
		}
		for (let m = mask; m !== 0; m &= m - 1) {
			const card = 31 - Math.clz32(m & -m);
			let key: number;
			if (this.trickLen === 0) {
				key = 100 - this.strength[card] * 10 - (suitOf(card) === this.rules.trump ? 5 : 0);
			} else if (this.beats(card, best)) {
				key = ownSideWinning ? 40 + this.strength[card] : this.strength[card];
			} else {
				key = ownSideWinning ? 20 - POINTS[card] : 20 + POINTS[card];
			}
			let i = count++;
			while (i > 0 && keys[i - 1] > key) {
				keys[i] = keys[i - 1];
				moves[i] = moves[i - 1];
				i--;
			}
			keys[i] = key;
			moves[i] = card;
		}
		return count;
	}

	private search(alpha: number, beta: number): number {
		this.nodes++;
		let key = -1;
		let stored = 0;
		if (this.trickLen === 0) {
			key = this.key();
			stored = this.tt.get(key) ?? 0;
			if (stored !== 0) {
				const lo = (stored & 15) - 8;
				const hi = (stored >> 4) - 8;
				if (lo === hi || lo >= beta) return lo;
				if (hi <= alpha) return hi;
				if (lo > alpha) alpha = lo;
				if (hi < beta) beta = hi;
			}
		}
		const seat = this.mover();
		const maximising = seat === this.rules.declarer;
		const count = this.orderMoves(seat);
		const moves = this.moveBuffers[this.depth];
		const a0 = alpha;
		const b0 = beta;
		let best = maximising ? -INF : INF;
		this.depth++;
		for (let i = 0; i < count; i++) {
			const value = this.play(seat, moves[i], alpha, beta);
			if (maximising) {
				if (value > best) best = value;
				if (best > alpha) alpha = best;
			} else {
				if (value < best) best = value;
				if (best < beta) beta = best;
			}
			if (alpha >= beta) break;
		}
		this.depth--;
		if (key >= 0) {
			let lo = stored !== 0 ? (stored & 15) - 8 : -8;
			let hi = stored !== 0 ? (stored >> 4) - 8 : 7;
			if (best <= a0) hi = Math.min(hi, best);
			else if (best >= b0) lo = Math.max(lo, best);
			else lo = hi = best;
			this.tt.set(key, packBounds(lo, hi));
		}
		return best;
	}

	/** Plays `card` for `seat` and returns the value of the result. Restores the state. */
	private play(seat: number, card: number, alpha: number, beta: number): number {
		const isDeclarer = seat === this.rules.declarer;
		const saved20 = this.dec20;
		const saved40 = this.dec40;
		let announced = 0;
		if (this.trickLen === 0 && this.rules.announcements) {
			const rank = rankOf(card);
			if (rank === KING || rank === OBER) {
				const suit = suitOf(card);
				const pair = (1 << (suit * 5 + KING)) | (1 << (suit * 5 + OBER));
				if ((this.hands[seat] & pair) === pair) {
					announced = suit === this.rules.trump ? 40 : 20;
					const ended = this.announce(isDeclarer, announced);
					if (ended !== 0) {
						this.unannounce(isDeclarer, announced, saved20, saved40);
						return ended;
					}
				}
			}
		}

		const bit = 1 << card;
		this.hands[seat] &= ~bit;
		const savedWinPos = this.winPos;
		this.trickCards[this.trickLen] = card;
		if (this.trickLen > 0 && this.beats(card, this.trickCards[this.winPos])) {
			this.winPos = this.trickLen;
		}
		this.trickLen++;
		const value = this.trickLen < 3 ? this.search(alpha, beta) : this.completeTrick(alpha, beta);
		this.trickLen--;
		this.winPos = savedWinPos;
		this.hands[seat] |= bit;
		if (announced !== 0) this.unannounce(isDeclarer, announced, saved20, saved40);
		return value;
	}

	/** Records a 20/40; returns the final value if it ends the game, else 0. */
	private announce(isDeclarer: boolean, points: number): number {
		if (isDeclarer) {
			this.decAnn += points;
			if (points === 40) this.dec40 = true;
			else this.dec20 = true;
			if (this.decTricks === 0) return 0;
			if (this.rules.goal === 'sixtySix' && this.decPts + this.decAnn >= TARGET) {
				return this.reached66(true);
			}
			if (this.rules.goal === 'schnapser' && this.schnapserWon()) return 1;
			return 0;
		}
		this.defAnn += points;
		if (this.defTricks === 0) return 0;
		if (this.rules.goal === 'sixtySix' && this.defPts + this.defAnn >= TARGET) {
			return this.reached66(false);
		}
		return 0;
	}

	private unannounce(isDeclarer: boolean, points: number, saved20: boolean, saved40: boolean) {
		if (isDeclarer) this.decAnn -= points;
		else this.defAnn -= points;
		this.dec20 = saved20;
		this.dec40 = saved40;
	}

	private schnapserWon(): boolean {
		if (this.decTricks === 0) return false;
		if (this.decPts + this.decAnn >= TARGET) return true;
		if (this.decTricks >= 2 && this.dec40) return true;
		return this.decTricks >= 3 && this.dec20;
	}

	/** Normalspiel end by 66: the winner's value by the loser's score. */
	private reached66(declarerWins: boolean): number {
		if (this.rules.objective === 'win') return declarerWins ? 1 : -1;
		const tricks = declarerWins ? this.defTricks : this.decTricks;
		let base: number;
		if (tricks === 0) base = 3;
		else {
			const total = declarerWins ? this.defPts + this.defAnn : this.decPts + this.decAnn;
			base = total < SCHNEIDER ? 2 : 1;
		}
		return declarerWins ? base : -base;
	}

	private completeTrick(alpha: number, beta: number): number {
		const winner = (this.leader + this.winPos) % 3;
		const points =
			POINTS[this.trickCards[0]] + POINTS[this.trickCards[1]] + POINTS[this.trickCards[2]];
		const declarerWon = winner === this.rules.declarer;
		const savedLeader = this.leader;
		const savedWinPos = this.winPos;
		if (declarerWon) {
			this.decPts += points;
			this.decTricks++;
		} else {
			this.defPts += points;
			this.defTricks++;
		}
		this.tricksDone++;
		this.leader = winner;
		this.trickLen = 0;
		this.winPos = 0;

		let value = 0;
		let ended = true;
		switch (this.rules.goal) {
			case 'sixtySix': {
				const total = declarerWon ? this.decPts + this.decAnn : this.defPts + this.defAnn;
				if (total >= TARGET) value = this.reached66(declarerWon);
				else if (this.tricksDone === MAX_TRICKS) value = declarerWon ? 1 : -1;
				else ended = false;
				break;
			}
			case 'noTricks':
				if (declarerWon) value = -1;
				else if (this.tricksDone === MAX_TRICKS) value = 1;
				else ended = false;
				break;
			case 'allTricks':
				if (!declarerWon) value = -1;
				else if (this.tricksDone === MAX_TRICKS) value = 1;
				else ended = false;
				break;
			case 'schnapser':
				if (!declarerWon) value = -1;
				else if (this.schnapserWon()) value = 1;
				else if (this.tricksDone >= SCHNAPSER_TRICKS) value = -1;
				else ended = false;
				break;
		}
		if (!ended) {
			// The next tricks reuse the trick slots; restore this trick's cards afterwards.
			const [first, second, third] = this.trickCards;
			value = this.search(alpha, beta);
			this.trickCards[0] = first;
			this.trickCards[1] = second;
			this.trickCards[2] = third;
		}

		this.trickLen = 3;
		this.winPos = savedWinPos;
		this.leader = savedLeader;
		this.tricksDone--;
		if (declarerWon) {
			this.decPts -= points;
			this.decTricks--;
		} else {
			this.defPts -= points;
			this.defTricks--;
		}
		return value;
	}
}
