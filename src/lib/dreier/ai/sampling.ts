/**
 * Layouts of the cards a seat has not seen, consistent with everything it saw.
 *
 * Every unseen card goes to a location: one of the two other hands, the face-down pile (the talon
 * on the table, or another declarer's discards) and, in the trump phase, Vorhand's own second
 * packet. Hard constraints say which locations a card may take: hand sizes, voids and "could not
 * beat" caps from the trick history (`history.ts`), the turned-up card in Vorhand's hand (or his
 * discards when he took the talon) and the unplayed half of every announced pair in the
 * announcer's hand, and while a Farbenringerl or Herrenschnapser is played, its full suit in the
 * declarer's hand. `DealSampler` counts the consistent layouts exactly (cards with the same allowed
 * locations are interchangeable for counting) and draws them uniformly, so no layout is rejected
 * for breaking a hard constraint. If no layout fits (which the engine's rules rule out), the
 * weakest constraints are dropped: first the "could not beat" caps, then the voids, then the known
 * cards.
 *
 * Soft evidence (bids, passes, the contract, an Ass-Bettler's Ass) is applied on top by rejection:
 * a drawn layout is kept with probability `accept(world)`.
 */
import type { Rng } from '$lib/schnapsen/random';
import { CONTRACTS, SEATS } from '../rules';
import type { SeatView } from '../view';
import { announcedPairCards, followCaps, noCaps, playHistory, type SuitCaps } from './history';
import {
	cardId,
	maskOf,
	nextIndex,
	seatIndex,
	STRENGTH,
	SUIT_MASKS,
	suitIndex,
	suitOf
} from './model';

const FACTORIAL: number[] = [1];
for (let n = 1; n <= 20; n++) FACTORIAL[n] = FACTORIAL[n - 1] * n;

interface CardType {
	cards: number[];
	locations: number[];
}

/** Uniform sampling and enumeration of card layouts under per-card location constraints. */
export class DealSampler {
	/** Number of consistent layouts (0 when none fits). */
	readonly total: number;
	private readonly types: CardType[];
	private readonly capacity: number[];
	private readonly memo = new Map<number, number>();

	/**
	 * @param cards card ids to place
	 * @param allowed per card, a bit mask of the locations it may take
	 * @param capacity number of cards per location
	 */
	constructor(cards: readonly number[], allowed: readonly number[], capacity: readonly number[]) {
		if (capacity.length > 4 || capacity.some((cap) => cap > 7 || cap < 0)) {
			throw new Error('DealSampler: at most 4 locations of up to 7 cards.');
		}
		this.capacity = [...capacity];
		const byMask = new Map<number, number[]>();
		cards.forEach((card, i) => {
			const list = byMask.get(allowed[i]) ?? [];
			list.push(card);
			byMask.set(allowed[i], list);
		});
		this.types = [...byMask.entries()]
			.sort(([a], [b]) => a - b)
			.map(([mask, list]) => ({
				cards: list,
				locations: capacity.map((_, l) => l).filter((l) => (mask & (1 << l)) !== 0)
			}));
		const fits = capacity.reduce((sum, cap) => sum + cap, 0) === cards.length;
		this.total = fits ? this.count(0, this.capacity) : 0;
	}

	private memoKey(index: number, caps: readonly number[]): number {
		let key = index;
		for (const cap of caps) key = key * 8 + cap;
		return key;
	}

	/** Splits of `n` cards over `locations`, within `caps`. */
	private compositions(n: number, locations: readonly number[], caps: readonly number[]) {
		const result: number[][] = [];
		const parts = new Array<number>(locations.length).fill(0);
		const walk = (i: number, left: number) => {
			if (i === locations.length - 1) {
				if (left <= caps[locations[i]]) {
					parts[i] = left;
					result.push([...parts]);
				}
				return;
			}
			for (let k = Math.min(left, caps[locations[i]]); k >= 0; k--) {
				parts[i] = k;
				walk(i + 1, left - k);
			}
		};
		if (locations.length > 0) walk(0, n);
		else if (n === 0) result.push([]);
		return result;
	}

	private ways(n: number, parts: readonly number[]): number {
		let ways = FACTORIAL[n];
		for (const k of parts) ways /= FACTORIAL[k];
		return ways;
	}

	private count(index: number, caps: readonly number[]): number {
		if (index === this.types.length) return caps.every((cap) => cap === 0) ? 1 : 0;
		const key = this.memoKey(index, caps);
		const cached = this.memo.get(key);
		if (cached !== undefined) return cached;
		const type = this.types[index];
		let total = 0;
		for (const parts of this.compositions(type.cards.length, type.locations, caps)) {
			const rest = [...caps];
			parts.forEach((k, i) => (rest[type.locations[i]] -= k));
			const after = this.count(index + 1, rest);
			if (after > 0) total += this.ways(type.cards.length, parts) * after;
		}
		this.memo.set(key, total);
		return total;
	}

	/** One layout drawn uniformly: a card mask per location. */
	sample(rng: Rng): number[] {
		if (this.total === 0) throw new Error('DealSampler: no consistent layout.');
		const masks = this.capacity.map(() => 0);
		let caps = [...this.capacity];
		this.types.forEach((type, index) => {
			const options = this.compositions(type.cards.length, type.locations, caps).map((parts) => {
				const rest = [...caps];
				parts.forEach((k, i) => (rest[type.locations[i]] -= k));
				return {
					parts,
					rest,
					weight: this.ways(type.cards.length, parts) * this.count(index + 1, rest)
				};
			});
			const sum = options.reduce((acc, option) => acc + option.weight, 0);
			let pick = rng() * sum;
			let chosen = options.find((option) => option.weight > 0) as (typeof options)[number];
			for (const option of options) {
				if (option.weight <= 0) continue;
				chosen = option;
				pick -= option.weight;
				if (pick < 0) break;
			}
			const cards = [...type.cards];
			for (let i = cards.length - 1; i > 0; i--) {
				const j = Math.min(i, Math.floor(rng() * (i + 1)));
				[cards[i], cards[j]] = [cards[j], cards[i]];
			}
			let next = 0;
			chosen.parts.forEach((k, i) => {
				for (let c = 0; c < k; c++) masks[type.locations[i]] |= 1 << cards[next++];
			});
			caps = chosen.rest;
		});
		return masks;
	}

	/** Every consistent layout (use only when `total` is small). */
	enumerate(): number[][] {
		const result: number[][] = [];
		const masks = this.capacity.map(() => 0);
		const walkType = (index: number, caps: number[]) => {
			if (index === this.types.length) {
				result.push([...masks]);
				return;
			}
			const type = this.types[index];
			for (const parts of this.compositions(type.cards.length, type.locations, caps)) {
				const rest = [...caps];
				parts.forEach((k, i) => (rest[type.locations[i]] -= k));
				if (this.count(index + 1, rest) === 0) continue;
				splitCards(type.cards, parts, (groups) => {
					groups.forEach((group, i) => (masks[type.locations[i]] |= group));
					walkType(index + 1, rest);
					groups.forEach((group, i) => (masks[type.locations[i]] &= ~group));
				});
			}
		};
		if (this.total > 0) walkType(0, [...this.capacity]);
		return result;
	}
}

/** Counts, draws and lists layouts. */
export interface LayoutSource {
	readonly total: number;
	sample(rng: Rng): number[];
	enumerate(): number[][];
}

/**
 * A disjoint union of samplers, e.g. one per suit a Farbenringerl declarer may hold in full (six
 * cards never hold two full suits). Draws each part by its number of layouts, so the union stays
 * uniform.
 */
export class DealMixture implements LayoutSource {
	readonly total: number;

	constructor(private readonly parts: readonly DealSampler[]) {
		this.total = parts.reduce((sum, part) => sum + part.total, 0);
	}

	sample(rng: Rng): number[] {
		if (this.total === 0) throw new Error('DealMixture: no consistent layout.');
		const live = this.parts.filter((part) => part.total > 0);
		let pick = rng() * this.total;
		for (const part of live) {
			pick -= part.total;
			if (pick < 0) return part.sample(rng);
		}
		return live[live.length - 1].sample(rng);
	}

	enumerate(): number[][] {
		return this.parts.flatMap((part) => part.enumerate());
	}
}

/** Calls `visit` with every split of `cards` into groups (as masks) of the given sizes. */
function splitCards(
	cards: readonly number[],
	sizes: readonly number[],
	visit: (groups: number[]) => void
) {
	const groups = sizes.map(() => 0);
	const fill = sizes.map(() => 0);
	const walk = (i: number) => {
		if (i === cards.length) {
			visit(groups);
			return;
		}
		for (let g = 0; g < sizes.length; g++) {
			if (fill[g] === sizes[g]) continue;
			groups[g] |= 1 << cards[i];
			fill[g]++;
			walk(i + 1);
			fill[g]--;
			groups[g] &= ~(1 << cards[i]);
		}
	};
	walk(0);
}

/** A full layout as one seat imagines it. */
export interface World {
	/** Card masks per seat index (the own hand included). */
	hands: [number, number, number];
	/** Face-down pile: the talon on the table, or another declarer's discards. */
	pile: number;
	/** Trump phase only: Vorhand's own second packet and the card he would turn up from it. */
	extra: number;
	turnUp: number;
}

/** How strictly the history constraints were applied (higher = more relaxed). */
export type Relaxation = 0 | 1 | 2 | 3;

export interface DealModel {
	/** Own seat index. */
	me: number;
	/** Seat indices of locations 0 and 1 (the other seats, clockwise from the own seat). */
	others: [number, number];
	hand: number;
	sampler: LayoutSource;
	relaxation: Relaxation;
	trumpPhase: boolean;
}

/** Builds the location problem for the unseen cards of a view. */
export function dealModel(view: SeatView): DealModel {
	const me = seatIndex(view.seat);
	const others: [number, number] = [nextIndex(me), nextIndex(nextIndex(me))];
	const hand = maskOf(view.hand);
	const unseen = view.unseen.map(cardId);
	const trumpPhase = view.phase === 'trump';

	let capacity: number[];
	if (trumpPhase) capacity = [6, 6, unseen.length - 15, 3];
	else {
		const a = view.handCounts[SEATS[others[0]]];
		const b = view.handCounts[SEATS[others[1]]];
		capacity = [a, b, Math.max(0, unseen.length - a - b)];
	}
	const all = (1 << capacity.length) - 1;
	const history = playHistory(view);
	const order = view.contract === null ? 'standard' : CONTRACTS[view.contract].order;
	const strength = STRENGTH[order];
	const pairs = announcedPairCards(view);
	const vorhand = seatIndex(view.roles.vorhand);
	const turnedUp = view.turnedUp ? cardId(view.turnedUp) : -1;
	const fullSuit = fullSuitCandidates(view, history);

	const build = (relaxation: Relaxation) => {
		const caps: SuitCaps =
			relaxation === 0
				? followCaps(view, history, true)
				: relaxation === 1
					? followCaps(view, history, false)
					: noCaps();
		const allowed = unseen.map((card) => {
			let mask = all;
			others.forEach((seat, location) => {
				if (strength[card] > caps[seat][suitOf(card)]) mask &= ~(1 << location);
			});
			if (relaxation < 3) {
				const holder = pairs.get(card);
				if (holder !== undefined) {
					const location = others.indexOf(seatIndex(holder));
					if (location >= 0) mask &= 1 << location;
				}
				if (card === turnedUp && vorhand !== me) {
					const location = others.indexOf(vorhand);
					const mayDiscard = view.declarer === view.roles.vorhand && view.talonTaken;
					mask &= (1 << location) | (mayDiscard ? 1 << 2 : 0);
				}
			}
			return mask;
		});
		if (fullSuit === null || relaxation === 3) return new DealSampler(unseen, allowed, capacity);
		// The declarer's unplayed cards of his full suit are in his hand.
		const location = 1 << fullSuit.location;
		const parts = fullSuit.suits.map(
			(suit) =>
				new DealSampler(
					unseen,
					allowed.map((mask, i) => (suitOf(unseen[i]) === suit ? mask & location : mask)),
					capacity
				)
		);
		return parts.length === 1 ? parts[0] : new DealMixture(parts);
	};

	for (const relaxation of [0, 1, 2, 3] as Relaxation[]) {
		const sampler = build(relaxation);
		if (sampler.total > 0 || relaxation === 3) {
			return { me, others, hand, sampler, relaxation, trumpPhase };
		}
	}
	throw new Error('unreachable');
}

/**
 * While another seat plays a Farbenringerl or Herrenschnapser, he holds all five cards of one suit
 * (play only starts with the full suit). The suits that can still be his: every card of the suit
 * is unseen or was played by him. Null when the rule does not apply.
 */
function fullSuitCandidates(
	view: SeatView,
	history: ReturnType<typeof playHistory>
): { suits: number[]; location: number } | null {
	if (view.phase !== 'play' || view.contract === null || view.declarer === null) return null;
	const mode = CONTRACTS[view.contract].needsFullSuit;
	if (mode === null || view.declarer === view.seat) return null;
	let open = maskOf(view.unseen);
	for (const trick of history) {
		for (const { seat, card } of trick.cards) if (seat === view.declarer) open |= 1 << cardId(card);
	}
	const trump = suitIndex(view.trump);
	const suits = (mode === 'trump' ? [trump] : [0, 1, 2, 3]).filter(
		(suit) => suit >= 0 && (SUIT_MASKS[suit] & ~open) === 0
	);
	const me = seatIndex(view.seat);
	const declarer = seatIndex(view.declarer);
	return { suits, location: declarer === nextIndex(me) ? 0 : 1 };
}

function toWorld(model: DealModel, masks: readonly number[], turnUpPick: number): World {
	const hands: [number, number, number] = [0, 0, 0];
	hands[model.me] = model.hand;
	hands[model.others[0]] = masks[0];
	hands[model.others[1]] = masks[1];
	let turnUp = -1;
	const extra = masks[3] ?? 0;
	if (extra !== 0) {
		const ids: number[] = [];
		for (let m = extra; m !== 0; m &= m - 1) ids.push(31 - Math.clz32(m & -m));
		turnUp = ids[Math.min(ids.length - 1, Math.floor(turnUpPick * ids.length))];
	}
	return { hands, pile: masks[2] ?? 0, extra, turnUp };
}

/**
 * Acceptance probability (0–1) of a drawn world, from soft evidence. It may return 0 as soon as
 * the probability is known to be at most `floor` (a rejection that saves work).
 */
export type Accept = (world: World, floor?: number) => number;

export interface WorldSample {
	worlds: World[];
	/** Importance weights (1 when drawn by rejection). */
	weights: number[];
	/** True when every consistent layout is listed exactly once. */
	exhaustive: boolean;
}

/**
 * Draws up to `count` worlds. With `accept`, a drawn world is kept with that probability; after
 * `count * maxTries` draws the best-weighted rejected worlds fill the rest (never a world with
 * weight 0, which contradicts hard evidence). With `enumerateUpTo`, all layouts are listed
 * (weighted by `accept`) when there are at most that many.
 */
export function sampleWorlds(
	model: DealModel,
	count: number,
	rng: Rng,
	accept?: Accept,
	enumerateUpTo = 0,
	maxTries = 60
): WorldSample {
	const { sampler } = model;
	if (sampler.total === 0) return { worlds: [], weights: [], exhaustive: false };
	if (!model.trumpPhase && sampler.total <= enumerateUpTo) {
		const worlds = sampler.enumerate().map((masks) => toWorld(model, masks, 0));
		const weights = worlds.map((world) => (accept ? accept(world) : 1));
		if (weights.some((w) => w > 0)) return { worlds, weights, exhaustive: true };
	}
	const worlds: World[] = [];
	const rejected: { world: World; weight: number }[] = [];
	const limit = count * maxTries;
	for (let tries = 0; worlds.length < count && tries < limit; tries++) {
		const world = toWorld(model, sampler.sample(rng), rng());
		if (!accept) {
			worlds.push(world);
			continue;
		}
		const keepRejected = rejected.length < count * 2;
		const floor = rng();
		const weight = accept(world, keepRejected ? 0 : floor);
		if (weight > floor) worlds.push(world);
		else if (keepRejected) rejected.push({ world, weight });
	}
	if (worlds.length < count && accept) {
		// Too little fits the soft evidence: take the likeliest rejected layouts, then any layout
		// that is merely possible (weight above 0), so a hard contradiction is never used.
		rejected.sort((a, b) => b.weight - a.weight);
		for (const entry of rejected) {
			if (worlds.length >= count || entry.weight <= 0) break;
			worlds.push(entry.world);
		}
		for (let tries = 0; worlds.length < count && tries < limit; tries++) {
			const world = toWorld(model, sampler.sample(rng), rng());
			if (accept(world) > 0) worlds.push(world);
		}
	}
	return { worlds, weights: worlds.map(() => 1), exhaustive: false };
}
