/**
 * The sampling computer players (mittel and schwer). Every decision samples layouts of the unseen
 * cards that fit what the seat has seen (`sampling.ts`, `beliefs.ts`), solves each layout exactly
 * (`solver.ts`) and averages:
 *
 * - trump: Vorhand's Normalspiel result for each suit and for turning up;
 * - bidding: each legal bid (the talon picked up and discarded by heuristic in every layout, or
 *   left dead ohne Talon); a bid needs the level's win chance and a positive expected value;
 * - talon (everyone passed): Normalspiel with or without the talon;
 * - discard: the heuristically best discards for the contract and for possible raises, judged
 *   together over the same layouts; raise: keep or raise by the same numbers;
 * - Kontra: the declarer's win chance as the defender sees it, each layout weighed by how likely
 *   the declarer was to announce his contract with that hand; Re: the declarer's own win chance;
 * - play: Perfect Information Monte Carlo over the legal cards. Ties (common with the win/lose
 *   objective) go to human-looking cards: take a sure trick that wins the game, schmier on a
 *   partner's sure trick, throw cheap cards on lost tricks, win with the cheapest card.
 *
 * Sampling stops after the level's sample count or once its time budget is used up (after a
 * minimum), so a decision is fully determined by the seed unless the budget cuts it short.
 */
import { cardPoints, SUITS } from '$lib/schnapsen/cards';
import type { Rng } from '$lib/schnapsen/random';
import type { Action, PlayAction } from '../game';
import {
	BID_CONTRACTS,
	CONTRACTS,
	mayBid,
	TARGET_POINTS,
	trickWinner,
	type ContractId,
	type PlayedCard
} from '../rules';
import type { SeatView } from '../view';
import { evidenceAccept, type Evidence } from './beliefs';
import { bestKept, contractFit, rankDiscards, suitScores } from './evaluate';
import {
	actionsOf,
	assertTurn,
	Budget,
	canDo,
	playCandidates,
	resultPoints,
	suitOfIndex,
	type DecisionOptions
} from './helpers';
import { publicPosition } from './history';
import {
	ACE_MASK,
	cardId,
	FULL_MASK,
	fullSuitIndex,
	HIGHER,
	idCard,
	idsOf,
	isInstantWinMask,
	KING,
	maskOf,
	OBER,
	pairMask,
	rankOf,
	seatIndex,
	STRENGTH,
	SUIT_MASKS,
	suitIndex,
	suitOf
} from './model';
import { dealModel, sampleWorlds, type Accept, type DealModel, type World } from './sampling';
import { DoubleDummySolver, solverRules, type Objective, type PlayPosition } from './solver';

export interface SearchLevel {
	/** Card play objective: win/lose, or game points (Normalspiel 1/2/3, ohne Talon). */
	objective: Objective;
	/** Most layouts per card decision. */
	playSamples: number;
	/** Most layouts per bidding, talon, discard, raise or Kontra decision. */
	contractSamples: number;
	/** Most layouts for the trump choice. */
	trumpSamples: number;
	/** Layouts evaluated even when the time budget is used up. */
	minSamples: number;
	/** Time budget per decision in ms. */
	timeMs: number;
	/** Win chance needed to bid or raise. */
	bidThreshold: number;
	/** Defenders' win chance needed for Kontra. */
	kontraThreshold: number;
	/** Declarer's win chance needed for Re. */
	reThreshold: number;
	/** Which soft evidence weighs the layouts. */
	evidence: Evidence;
	/** List every layout instead of sampling when there are at most this many (card play). */
	enumerateUpTo: number;
	/** Discards per contract judged by sampling (the current contract / a possible raise). */
	discardCandidates: number;
	raiseDiscardCandidates: number;
	/** Kontra when the declarer would win the Partie anyway (needs the standing). */
	aufStand: boolean;
	/** Expected-value bidding: compare a bid with Vorhand's Normalspiel. */
	compareWithNormal: boolean;
}

interface Context {
	view: SeatView;
	level: SearchLevel;
	rng: Rng;
	budget: Budget;
	options: DecisionOptions;
	me: number;
	trump: number;
}

export function chooseSearchAction(
	view: SeatView,
	level: SearchLevel,
	rng: Rng,
	options: DecisionOptions = {}
): Action {
	assertTurn(view);
	const ctx: Context = {
		view,
		level,
		rng,
		budget: new Budget(options.timeLimitMs ?? level.timeMs, options.now),
		options,
		me: seatIndex(view.seat),
		trump: suitIndex(view.trump)
	};
	switch (view.phase) {
		case 'trump':
			return chooseTrump(ctx);
		case 'bidding':
			return chooseBid(ctx);
		case 'talon':
			return chooseTalon(ctx);
		case 'discard':
			return chooseDiscard(ctx);
		case 'raise':
			return chooseRaise(ctx);
		case 'kontra':
			return chooseDouble(ctx);
		case 'play':
			return choosePlay(ctx);
		default:
			return view.legalActions[0];
	}
}

// Contract evaluation ------------------------------------------------------------------------------

interface Candidate {
	contract: ContractId;
	withoutTalon: boolean;
	declarer: number;
	/** All three hands for this candidate in a world (the declarer's after any talon step). */
	hands: (world: World) => [number, number, number];
	/** Never dropped early (the option that is played anyway). */
	keep: boolean;
	alive: boolean;
	samples: number;
	wins: number;
	points: number;
}

function candidate(
	ctx: Context,
	contract: ContractId,
	withoutTalon: boolean,
	declarerHand: (world: World) => number,
	keep = false,
	declarer = ctx.me
): Candidate {
	return {
		contract,
		withoutTalon,
		declarer,
		hands: (world) => {
			const hands: [number, number, number] = [world.hands[0], world.hands[1], world.hands[2]];
			hands[declarer] = declarerHand(world);
			return hands;
		},
		keep,
		alive: true,
		samples: 0,
		wins: 0,
		points: 0
	};
}

const winChance = (c: Candidate) => (c.samples > 0 ? c.wins / c.samples : 0);
const expected = (c: Candidate) => (c.samples > 0 ? c.points / c.samples : -Infinity);

function startPosition(hands: [number, number, number], leader: number): PlayPosition {
	return {
		hands,
		leader,
		trick: [],
		tricksDone: 0,
		declarerPoints: 0,
		defenderPoints: 0,
		declarerTricks: 0,
		defenderTricks: 0,
		declarerAnnounced: 0,
		defenderAnnounced: 0,
		declarer20: false,
		declarer40: false
	};
}

/**
 * Exact result (solver value) of a contract from the first lead. Farbenringerl and Herrenschnapser
 * are decided before any card as the engine does: -1 without the full suit, 1 for an instant win;
 * only a full suit with another sixth card is played out (and must take every trick).
 */
class ContractJudge {
	private readonly solvers = new Map<string, DoubleDummySolver>();
	private readonly vorhand: number;

	constructor(
		view: SeatView,
		private readonly objective: Objective
	) {
		this.vorhand = seatIndex(view.roles.vorhand);
	}

	value(contract: ContractId, trump: number, declarer: number, hands: [number, number, number]) {
		const spec = CONTRACTS[contract];
		if (spec.needsFullSuit !== null) {
			if (fullSuitIndex(hands[declarer], spec.needsFullSuit, trump) < 0) return -1;
			if (isInstantWinMask(hands[declarer], spec.needsFullSuit, trump)) return 1;
		}
		const key = `${contract}:${trump}:${declarer}`;
		let solver = this.solvers.get(key);
		if (!solver) {
			solver = new DoubleDummySolver(solverRules(contract, trump, declarer, this.objective));
			this.solvers.set(key, solver);
		}
		const leader = spec.lead === 'vorhand' ? this.vorhand : declarer;
		solver.setPosition(startPosition(hands, leader));
		return solver.value();
	}
}

const BATCH = 8;

/**
 * Samples layouts in batches and scores every live candidate on each. After each batch, candidates
 * that are clearly below `threshold` are dropped (unless kept). Stops after `limit` layouts, or
 * when the budget is used up after the minimum.
 */
function evaluate(
	ctx: Context,
	candidates: Candidate[],
	model: DealModel,
	accept: Accept | undefined,
	limit: number,
	threshold: number
): void {
	const judge = new ContractJudge(ctx.view, 'points');
	let done = 0;
	while (done < limit) {
		if (done >= ctx.level.minSamples && ctx.budget.expired()) break;
		if (!candidates.some((c) => c.alive)) break;
		const { worlds } = sampleWorlds(model, Math.min(BATCH, limit - done), ctx.rng, accept);
		if (worlds.length === 0) break;
		for (const world of worlds) {
			for (const c of candidates) {
				if (!c.alive) continue;
				const value = judge.value(c.contract, ctx.trump, c.declarer, c.hands(world));
				c.samples++;
				if (value > 0) c.wins++;
				c.points += resultPoints(c.contract, c.withoutTalon, value);
			}
		}
		done += worlds.length;
		for (const c of candidates) {
			if (
				!c.keep &&
				c.alive &&
				c.samples >= BATCH &&
				(c.wins + 1) / (c.samples + 2) < threshold - 0.3
			) {
				c.alive = false;
			}
		}
	}
}

function contractAccept(ctx: Context): Accept | undefined {
	return evidenceAccept(ctx.view, ctx.level.evidence);
}

// Trump -------------------------------------------------------------------------------------------

function chooseTrump(ctx: Context): Action {
	const { view, level, rng } = ctx;
	if (canDo(view, 'redeal')) return { type: 'redeal' };
	const hand = maskOf(view.hand);
	const model = dealModel(view);
	const judge = new ContractJudge(view, level.objective);
	const sums = [0, 0, 0, 0, 0];
	let done = 0;
	while (done < level.trumpSamples) {
		if (done >= level.minSamples && ctx.budget.expired()) break;
		const { worlds } = sampleWorlds(model, Math.min(BATCH, level.trumpSamples - done), rng);
		if (worlds.length === 0) break;
		for (const world of worlds) {
			const full = hand | world.extra;
			for (let option = 0; option < 5; option++) {
				const trump = option < 4 ? option : suitOf(world.turnUp);
				const hands: [number, number, number] = [world.hands[0], world.hands[1], world.hands[2]];
				hands[ctx.me] = bestKept(full | world.pile, 'normal', trump);
				const value = judge.value('normal', trump, ctx.me, hands);
				sums[option] += resultPoints('normal', false, value);
			}
		}
		done += worlds.length;
	}
	const scores = suitScores(hand);
	let best = 4;
	for (let option = 0; option < 4; option++) {
		const better =
			sums[option] > sums[best] + 1e-9 ||
			(Math.abs(sums[option] - sums[best]) <= 1e-9 &&
				(best === 4 || scores[option] > scores[best]));
		if (better) best = option;
	}
	if (best === 4) return { type: 'turnUp' };
	return { type: 'chooseTrump', suit: SUITS[best] };
}

// Bidding -----------------------------------------------------------------------------------------

function chooseBid(ctx: Context): Action {
	const { view, level } = ctx;
	const bids = actionsOf(view, 'bid');
	const pass: Action = { type: 'pass' };
	if (bids.length === 0) return pass;
	const hand = maskOf(view.hand);
	const candidates = bids.map((bid) =>
		candidate(ctx, bid.contract, bid.withoutTalon, (world) =>
			bid.withoutTalon ? hand : bestKept(hand | world.pile, bid.contract, ctx.trump)
		)
	);
	const baseline =
		level.compareWithNormal && view.role === 'vorhand' && view.highestBid === null
			? candidate(
					ctx,
					'normal',
					false,
					(world) => bestKept(hand | world.pile, 'normal', ctx.trump),
					true
				)
			: null;
	const all = baseline ? [...candidates, baseline] : candidates;
	evaluate(
		ctx,
		all,
		dealModel(view),
		contractAccept(ctx),
		level.contractSamples,
		level.bidThreshold
	);

	const passValue = baseline ? Math.max(0, expected(baseline)) : 0;
	let best: number | null = null;
	candidates.forEach((c, i) => {
		if (!c.alive || winChance(c) < level.bidThreshold || expected(c) <= passValue) return;
		if (best === null || expected(c) > expected(candidates[best])) best = i;
	});
	return best === null ? pass : bids[best];
}

// Talon (everyone passed) -------------------------------------------------------------------------

function chooseTalon(ctx: Context): Action {
	const { view, level } = ctx;
	const hand = maskOf(view.hand);
	const take = candidate(
		ctx,
		'normal',
		false,
		(w) => bestKept(hand | w.pile, 'normal', ctx.trump),
		true
	);
	const skip = candidate(ctx, 'normal', true, () => hand, true);
	evaluate(ctx, [take, skip], dealModel(view), contractAccept(ctx), level.contractSamples, 0);
	const skipIt =
		expected(skip) > expected(take) &&
		(level.objective === 'points' || winChance(skip) >= level.bidThreshold);
	return skipIt ? { type: 'skipTalon' } : { type: 'takeTalon' };
}

// Discard and raise -------------------------------------------------------------------------------

/** Contracts the declarer could raise to after discarding (`kept` decides the Ass-Bettler). */
function raiseContracts(view: SeatView): ContractId[] {
	if (view.contract === null) return [];
	const value = CONTRACTS[view.contract].value;
	return BID_CONTRACTS.filter((id) => CONTRACTS[id].value > value && mayBid(id, view.role));
}

/**
 * A raise needs the level's win chance, unless the contract in hand is expected to lose anyway
 * (e.g. a Farbenringerl whose talon did not complete the suit): then any better value will do.
 */
function raiseAllowed(level: SearchLevel, raise: Candidate, keepValue: number): boolean {
	return winChance(raise) >= level.bidThreshold || keepValue < 0;
}

function chooseDiscard(ctx: Context): Action {
	const { view, level } = ctx;
	const legal = actionsOf(view, 'discard');
	if (legal.length === 1 || view.contract === null) return legal[0];
	const eight = maskOf(view.hand);
	const pairs = legal.map((a): [number, number] => [cardId(a.cards[0]), cardId(a.cards[1])]);
	const current = view.contract;
	const kept = (pair: [number, number]) => eight & ~(1 << pair[0]) & ~(1 << pair[1]);
	const entries: { pair: [number, number]; c: Candidate }[] = [];
	for (const pair of rankDiscards(eight, current, ctx.trump, level.discardCandidates, pairs)) {
		entries.push({ pair, c: candidate(ctx, current, false, () => kept(pair), true) });
	}
	for (const raise of raiseContracts(view)) {
		const spec = CONTRACTS[raise];
		const options = pairs.filter(
			(pair) =>
				(!spec.needsAss || (kept(pair) & ACE_MASK) !== 0) &&
				(spec.needsFullSuit === null ||
					fullSuitIndex(kept(pair), spec.needsFullSuit, ctx.trump) >= 0)
		);
		for (const pair of rankDiscards(
			eight,
			raise,
			ctx.trump,
			level.raiseDiscardCandidates,
			options
		)) {
			if (contractFit(kept(pair), raise, ctx.trump, FULL_MASK & ~eight) < 0.02) continue;
			entries.push({ pair, c: candidate(ctx, raise, false, () => kept(pair)) });
		}
	}
	evaluate(
		ctx,
		entries.map((e) => e.c),
		dealModel(view),
		contractAccept(ctx),
		level.contractSamples,
		level.bidThreshold
	);
	let best = entries[0];
	for (const entry of entries) {
		if (entry.c.contract === current && expected(entry.c) > expected(best.c)) best = entry;
	}
	const keepValue = expected(best.c);
	for (const entry of entries) {
		if (entry.c.contract === current || !entry.c.alive) continue;
		if (raiseAllowed(level, entry.c, keepValue) && expected(entry.c) > expected(best.c)) {
			best = entry;
		}
	}
	return legal[pairs.findIndex((p) => p[0] === best.pair[0] && p[1] === best.pair[1])];
}

function chooseRaise(ctx: Context): Action {
	const { view, level } = ctx;
	const raises = actionsOf(view, 'raise');
	const keep: Action = { type: 'keep' };
	if (raises.length === 0 || view.contract === null) return keep;
	const hand = maskOf(view.hand);
	const current = candidate(ctx, view.contract, view.withoutTalon, () => hand, true);
	const options = raises
		.filter((r) => contractFit(hand, r.contract, ctx.trump) >= 0.02)
		.map((r) => ({ action: r, c: candidate(ctx, r.contract, false, () => hand) }));
	if (options.length === 0) return keep;
	evaluate(
		ctx,
		[current, ...options.map((o) => o.c)],
		dealModel(view),
		contractAccept(ctx),
		level.contractSamples,
		level.bidThreshold
	);
	let best: Action = keep;
	let bestValue = expected(current);
	for (const option of options) {
		const c = option.c;
		if (c.alive && raiseAllowed(level, c, expected(current)) && expected(c) > bestValue) {
			best = option.action;
			bestValue = expected(c);
		}
	}
	return best;
}

// Kontra and Re -----------------------------------------------------------------------------------

/** True when the declarer's least possible win already ends the Partie for him. */
function declarerWinsPartieAnyway(view: SeatView, options: DecisionOptions): boolean {
	const standing = options.standing;
	if (!standing || standing.mode === 'single' || view.declarer === null || view.contract === null) {
		return false;
	}
	const spec = CONTRACTS[view.contract];
	const least = (spec.goal === 'sixtySix' ? 1 : spec.value) + (view.withoutTalon ? 1 : 0);
	return standing.remaining[view.declarer] <= least * view.multiplier;
}

/** Inner deals per layout for the declarer's own estimate of the hand a layout gives him. */
const INNER_DEALS = 6;

/**
 * Self-play calibration of the defenders' Normalspiel estimate: the sampled declarer hands are
 * still a little weaker than the ones Vorhand really keeps, so his win chance is shifted up by
 * this much on the logit scale (about 0.6 becomes 0.75).
 */
const NORMAL_SHIFT = 0.75;

const logit = (p: number) => Math.log(p / (1 - p));
const clampP = (p: number) => Math.min(0.99, Math.max(0.01, p));

/**
 * The declarer's win chance as a defender sees it before the first card. Against an announced
 * contract each layout is weighed by how likely the declarer was to announce it with that hand:
 * his own win chance with it (the defenders' 12 cards dealt at random `INNER_DEALS` times and
 * solved), cubed. Without this, random declarer hands make every announced contract look weak.
 */
function defenderEstimate(ctx: Context, contract: ContractId, declarer: number): number {
	const { view, level, rng } = ctx;
	const model = dealModel(view);
	const accept = contractAccept(ctx);
	const judge = new ContractJudge(view, 'win');
	const first = (declarer + 1) % 3;
	const second = (declarer + 2) % 3;
	let weights = 0;
	let wins = 0;
	let done = 0;
	while (done < level.contractSamples) {
		if (done >= level.minSamples && ctx.budget.expired()) break;
		const { worlds } = sampleWorlds(
			model,
			Math.min(BATCH, level.contractSamples - done),
			rng,
			accept
		);
		if (worlds.length === 0) break;
		for (const world of worlds) {
			const won = judge.value(contract, ctx.trump, declarer, world.hands) > 0;
			let weight = 1;
			if (contract !== 'normal') {
				const cards = idsOf(world.hands[first] | world.hands[second]);
				let own = 0;
				for (let k = 0; k < INNER_DEALS; k++) {
					for (let i = cards.length - 1; i > 0; i--) {
						const j = Math.min(i, Math.floor(rng() * (i + 1)));
						[cards[i], cards[j]] = [cards[j], cards[i]];
					}
					const hands: [number, number, number] = [0, 0, 0];
					hands[declarer] = world.hands[declarer];
					cards.forEach((card, i) => (hands[i < 6 ? first : second] |= 1 << card));
					if (judge.value(contract, ctx.trump, declarer, hands) > 0) own++;
				}
				weight = 0.01 + (own / INNER_DEALS) ** 3;
			}
			weights += weight;
			if (won) wins += weight;
		}
		done += worlds.length;
	}
	if (weights === 0) return 0.5;
	const p = wins / weights;
	if (contract !== 'normal') return p;
	return 1 / (1 + Math.exp(-(logit(clampP(p)) + NORMAL_SHIFT)));
}

function chooseDouble(ctx: Context): Action {
	const { view, level } = ctx;
	const contract = view.contract as ContractId;
	const declarer = seatIndex(view.declarer as NonNullable<SeatView['declarer']>);
	const kontra = view.kontraBy === null;
	const noDouble: Action = { type: 'noDouble' };
	if (kontra) {
		if (level.aufStand && declarerWinsPartieAnyway(view, ctx.options)) return { type: 'kontra' };
		const p = defenderEstimate(ctx, contract, declarer);
		return 1 - p >= level.kontraThreshold ? { type: 'kontra' } : noDouble;
	}
	const hand = maskOf(view.hand);
	const c = candidate(ctx, contract, view.withoutTalon, () => hand, true, declarer);
	evaluate(ctx, [c], dealModel(view), contractAccept(ctx), level.contractSamples, 0);
	return winChance(c) >= level.reThreshold && expected(c) > 0 ? { type: 're' } : noDouble;
}

// Card play ---------------------------------------------------------------------------------------

interface PlayInfo {
	view: SeatView;
	declarer: number;
	trump: number;
	order: 'standard' | 'zehnerloch';
	mySide: boolean;
}

function choosePlay(ctx: Context): Action {
	const { view, level, rng } = ctx;
	const candidates = playCandidates(view);
	if (candidates.length === 1) return candidates[0];
	const contract = view.contract as ContractId;
	const declarer = seatIndex(view.declarer as SeatView['seat']);
	const model = dealModel(view);
	const accept = contractAccept(ctx);
	const sample = sampleWorlds(model, level.playSamples, rng, accept, level.enumerateUpTo);
	const solver = new DoubleDummySolver(solverRules(contract, ctx.trump, declarer, level.objective));
	const ids = candidates.map((a) => cardId(a.card));
	const sums = ids.map(() => 0);
	let total = 0;
	const used: World[] = [];
	const base = publicPosition(view);
	const position = (world: World): PlayPosition => ({
		...base,
		hands: [world.hands[0], world.hands[1], world.hands[2]]
	});
	for (let i = 0; i < sample.worlds.length; i++) {
		if (i >= level.minSamples && ctx.budget.expired()) break;
		const weight = sample.weights[i];
		if (weight <= 0) continue;
		const world = sample.worlds[i];
		used.push(world);
		solver.setPosition(position(world));
		const values = solver.valuesAfter(ids);
		values.forEach((value, j) => {
			const points =
				level.objective === 'points' ? resultPoints(contract, view.withoutTalon, value) : value;
			sums[j] += weight * points;
		});
		total += weight;
	}
	if (total === 0) return candidates[0];
	const sign = view.side === 'declarer' ? 1 : -1;
	const scores = sums.map((s) => (sign * s) / total);
	const top = Math.max(...scores);
	const tied = candidates.filter((_, j) => scores[j] >= top - 1e-9);
	if (tied.length === 1) return tied[0];
	const info: PlayInfo = {
		view,
		declarer,
		trump: suitIndex(view.contractTrump),
		order: CONTRACTS[contract].order,
		mySide: view.side === 'declarer'
	};
	return tieBreak(info, tied, used);
}

// Human-looking tie-breaks ------------------------------------------------------------------------

/** Legal cards of a hand mask for the trick so far (mirrors `legalFollowCards`). */
function legalMask(
	hand: number,
	trick: readonly number[],
	trump: number,
	order: PlayInfo['order']
) {
	if (trick.length === 0) return hand;
	const led = suitOf(trick[0]);
	let best = trick[0];
	for (const card of trick.slice(1)) if (beats(card, best, trump, order)) best = card;
	const same = hand & SUIT_MASKS[led];
	if (same !== 0) {
		if (suitOf(best) !== led) return same;
		const higher = same & HIGHER[order][best];
		return higher !== 0 ? higher : same;
	}
	if (trump >= 0) {
		const trumps = hand & SUIT_MASKS[trump];
		if (trumps !== 0) {
			if (suitOf(best) !== trump) return trumps;
			const over = trumps & HIGHER[order][best];
			return over !== 0 ? over : trumps;
		}
	}
	return hand;
}

function beats(card: number, best: number, trump: number, order: PlayInfo['order']): boolean {
	if (suitOf(card) === suitOf(best)) return (HIGHER[order][best] & (1 << card)) !== 0;
	return suitOf(card) === trump;
}

/** Index in `cards` of the card that wins (so far). */
function winnerIndex(cards: readonly number[], trump: number, order: PlayInfo['order']): number {
	let best = 0;
	for (let i = 1; i < cards.length; i++) if (beats(cards[i], cards[best], trump, order)) best = i;
	return best;
}

/**
 * Whether the trick goes to the own side after playing `card`, in every world and against every
 * legal reply: true (surely ours), false (surely theirs) or null (open).
 */
function trickOutcome(info: PlayInfo, card: number, worlds: readonly World[]): boolean | null {
	const { view, trump, order } = info;
	const trick = [...view.trick.map((p) => cardId(p.card)), card];
	const seats = [...view.trick.map((p) => seatIndex(p.seat)), seatIndex(view.seat)];
	const ours = (seat: number) => (seat === info.declarer) === info.mySide;
	if (trick.length === 3) return ours(seats[winnerIndex(trick, trump, order)]);
	let always = true;
	let never = true;
	const visit = (cards: number[], seatList: number[], world: World) => {
		if (cards.length === 3) {
			if (ours(seatList[winnerIndex(cards, trump, order)])) never = false;
			else always = false;
			return;
		}
		const seat = (seatList[seatList.length - 1] + 1) % 3;
		for (let m = legalMask(world.hands[seat], cards, trump, order); m !== 0; m &= m - 1) {
			const next = 31 - Math.clz32(m & -m);
			visit([...cards, next], [...seatList, seat], world);
			if (!always && !never) return;
		}
	};
	for (const world of worlds) {
		visit(trick, seats, world);
		if (!always && !never) return null;
	}
	return always ? true : never ? false : null;
}

/** True when leading `card` cannot be beaten by the other side in any world. */
function sureLead(info: PlayInfo, card: number, worlds: readonly World[]): boolean {
	const suit = suitOf(card);
	const me = seatIndex(info.view.seat);
	for (const world of worlds) {
		for (let seat = 0; seat < 3; seat++) {
			if (seat === me || (seat === info.declarer) === info.mySide) continue;
			const hand = world.hands[seat];
			if ((hand & SUIT_MASKS[suit] & HIGHER[info.order][card]) !== 0) return false;
			if (
				info.trump >= 0 &&
				suit !== info.trump &&
				(hand & SUIT_MASKS[suit]) === 0 &&
				(hand & SUIT_MASKS[info.trump]) !== 0
			) {
				return false;
			}
		}
	}
	return true;
}

/** The own side's Augen counting towards 66 after winning the trick with `card` on it. */
function sideTotalAfter(info: PlayInfo, card: number): number {
	const { view } = info;
	const score = view.sideScore;
	if (!score) return 0;
	const trickPoints =
		view.trick.reduce((sum: number, p: PlayedCard) => sum + cardPoints(p.card), 0) +
		cardPoints(idCard(card));
	return score.trickPoints + score.announced + score.pending + trickPoints;
}

/** Extra cost of giving a card away besides its Augen: a trump, or half of a pair in hand. */
function keepPenalty(info: PlayInfo, card: number, hand: number): number {
	let penalty = suitOf(card) === info.trump ? 6 : 0;
	const rank = rankOf(card);
	const pair = pairMask(suitOf(card));
	if ((rank === KING || rank === OBER) && (hand & pair) === pair) penalty += 8;
	return penalty;
}

function cardCost(info: PlayInfo, card: number, hand: number): number {
	return cardPoints(idCard(card)) + keepPenalty(info, card, hand);
}

/** True when the own side has surely won the game once it takes this trick with `card`. */
function winsGameNow(info: PlayInfo, card: number): boolean {
	const { view } = info;
	const goal = CONTRACTS[view.contract as ContractId].goal;
	const total = sideTotalAfter(info, card);
	if (goal === 'sixtySix') return total >= TARGET_POINTS;
	if (goal !== 'schnapser' || !info.mySide) return false;
	const tricks = (view.sideScore?.tricks ?? 0) + 1;
	const announced = view.announcements[view.seat];
	return (
		total >= TARGET_POINTS ||
		(tricks >= 2 && announced.some((a) => a.points === 40)) ||
		(tricks >= 3 && announced.some((a) => a.points === 20))
	);
}

function tieBreak(info: PlayInfo, tied: readonly PlayAction[], worlds: readonly World[]): Action {
	const { view } = info;
	const hand = maskOf(view.hand);
	const bettler = info.mySide && CONTRACTS[view.contract as ContractId].goal === 'noTricks';
	const score = (action: PlayAction): number => {
		const card = cardId(action.card);
		const points = cardPoints(action.card);
		if (bettler) {
			// The Bettler declarer leads low and throws his most dangerous cards on lost tricks.
			const strength = STRENGTH[info.order][card];
			if (view.trick.length === 0) return -strength;
			return trickOutcome(info, card, worlds) === false ? strength : -strength;
		}
		if (view.trick.length === 0) {
			let s = action.announce ? 10 : 0;
			if (sureLead(info, card, worlds)) s += 4 + points / 4;
			return s - cardCost(info, card, hand) / 5;
		}
		const outcome = trickOutcome(info, card, worlds);
		if (outcome === true) {
			const trick: PlayedCard[] = [...view.trick, { seat: view.seat, card: action.card }];
			const mine = trickWinner(trick, suitOfIndex(info.trump), info.order) === view.seat;
			const won = winsGameNow(info, card) ? 1000 : 0;
			// Schmieren on a partner's sure trick; the cheapest card when taking it oneself.
			if (mine) return 50 + won - cardCost(info, card, hand);
			return 50 + won + 2 * points - keepPenalty(info, card, hand);
		}
		if (outcome === false) return -cardCost(info, card, hand);
		const best = winnerIndex(
			[...view.trick.map((p) => cardId(p.card)), card],
			info.trump,
			info.order
		);
		return best === view.trick.length
			? 10 - cardCost(info, card, hand)
			: -cardCost(info, card, hand);
	};
	let best = tied[0];
	let bestScore = score(best);
	for (const action of tied.slice(1)) {
		const s = score(action);
		if (s > bestScore) {
			best = action;
			bestScore = s;
		}
	}
	return best;
}
