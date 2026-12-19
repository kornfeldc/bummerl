import { describe, expect, it } from 'vitest';
import { cardKey, type Card } from '$lib/schnapsen/cards';
import { deriveSeed, mulberry32, randomInt, type Rng } from '$lib/schnapsen/random';
import { applyAction, legalActions, newGame, sideScore, type GameState } from '../game';
import { CONTRACTS, rankStrength, SEATS, type Seat } from '../rules';
import { cards, playPosition } from '../test-utils';
import { viewFor } from '../view';
import { evidenceAccept } from './beliefs';
import { followCaps, playHistory, sideTally } from './history';
import { ACE_MASK, cardId, maskOf, seatIndex } from './model';
import { DealSampler, dealModel, sampleWorlds } from './sampling';

/** A random reachable state: random legal actions (passing and keeping more often). */
function randomState(seed: number): GameState {
	const rng: Rng = mulberry32(seed);
	let state = newGame({ seed, dealer: SEATS[seed % 3] });
	const stop = randomInt(rng, 40);
	for (let i = 0; i < stop && state.result === null; i++) {
		const seat = state.turn as Seat;
		const actions = legalActions(state, seat);
		const calm = actions.find((a) => a.type === 'pass' || a.type === 'keep');
		const action = calm && rng() < 0.7 ? calm : actions[randomInt(rng, actions.length)];
		state = applyAction(state, seat, action).state;
	}
	return state;
}

function states(count: number, base: number): GameState[] {
	const list: GameState[] = [];
	for (let i = 0; list.length < count; i++) {
		const state = randomState(deriveSeed(base, i));
		if (state.result === null) list.push(state);
	}
	return list;
}

/** Voids and "could not beat" limits recomputed directly from the engine's tricks. */
function shownLimits(state: GameState): Map<Seat, Map<string, number>> {
	const limits = new Map<Seat, Map<string, number>>(SEATS.map((s) => [s, new Map()]));
	if (state.contract === null) return limits;
	const order = CONTRACTS[state.contract].order;
	const trump = CONTRACTS[state.contract].trump ? state.trump : null;
	const tricks = [...SEATS.flatMap((s) => state.tricks[s])].sort((a, b) => a.index - b.index);
	const lists = [...tricks.map((t) => t.cards), state.trick];
	const cap = (seat: Seat, suit: string, value: number) => {
		const map = limits.get(seat) as Map<string, number>;
		map.set(suit, Math.min(map.get(suit) ?? 5, value));
	};
	for (const cards of lists) {
		if (cards.length === 0) continue;
		const led = cards[0].card.suit;
		let best = cards[0].card;
		for (const { seat, card } of cards.slice(1)) {
			const strength = (c: Card) => rankStrength(c.rank, order);
			if (card.suit !== led) {
				cap(seat, led, 0);
				if (trump && card.suit !== trump) cap(seat, trump, 0);
				if (
					trump &&
					card.suit === trump &&
					best.suit === trump &&
					strength(card) < strength(best)
				) {
					cap(seat, trump, strength(best));
				}
			} else if (best.suit === led && strength(card) < strength(best)) {
				cap(seat, led, strength(best));
			}
			const beats = card.suit === best.suit ? strength(card) > strength(best) : card.suit === trump;
			if (beats) best = card;
		}
	}
	return limits;
}

describe('trick history', () => {
	it('reconstructs every trick, its seats and winner from the public card list', () => {
		for (const state of states(120, 11)) {
			if (state.phase !== 'play') continue;
			for (const seat of SEATS) {
				const view = viewFor(state, seat);
				const history = playHistory(view);
				const tricks = SEATS.flatMap((s) => state.tricks[s]).sort((a, b) => a.index - b.index);
				expect(history.slice(0, tricks.length)).toEqual(
					tricks.map((t) => ({ leader: t.leader, winner: t.winner, cards: t.cards }))
				);
				const tally = sideTally(view, history);
				expect(tally.declarerPoints).toBe(sideScore(state, 'declarer').trickPoints);
				expect(tally.defenderPoints).toBe(sideScore(state, 'defenders').trickPoints);
			}
		}
	});

	it('the true hands always satisfy the inferred limits', () => {
		for (const state of states(200, 12)) {
			for (const seat of SEATS) {
				const view = viewFor(state, seat);
				const caps = followCaps(view, playHistory(view));
				const order = state.contract ? CONTRACTS[state.contract].order : 'standard';
				for (const other of SEATS) {
					for (const card of state.hands[other]) {
						const limit =
							caps[seatIndex(other)][['herz', 'schelle', 'gruen', 'eichel'].indexOf(card.suit)];
						expect(rankStrength(card.rank, order)).toBeLessThanOrEqual(limit);
					}
				}
			}
		}
	});
});

describe('DealSampler', () => {
	it('counts and enumerates layouts exactly', () => {
		// 4 cards, two hands of 2; card 0 may only go to location 0.
		const sampler = new DealSampler([0, 1, 2, 3], [1, 3, 3, 3], [2, 2]);
		expect(sampler.total).toBe(3);
		const all = sampler.enumerate();
		expect(all).toHaveLength(3);
		for (const [a, b] of all) {
			expect(a & 1).toBe(1);
			expect(a & b).toBe(0);
		}
	});

	it('draws every layout about equally often', () => {
		const sampler = new DealSampler([0, 1, 2, 3, 4], [7, 7, 7, 3, 6], [2, 2, 1]);
		const counts = new Map<string, number>();
		const rng = mulberry32(5);
		for (let i = 0; i < 6000; i++) {
			const key = sampler.sample(rng).join(',');
			counts.set(key, (counts.get(key) ?? 0) + 1);
		}
		expect(counts.size).toBe(sampler.total);
		const expected = 6000 / sampler.total;
		for (const count of counts.values()) {
			expect(Math.abs(count - expected)).toBeLessThan(expected * 0.2);
		}
	});

	it('reports no layout when the constraints cannot be met', () => {
		expect(new DealSampler([0, 1], [1, 1], [1, 1]).total).toBe(0);
	});
});

describe('sampled layouts fit what the seat has seen', () => {
	it('hand sizes, unseen cards only, voids, limits, the turned-up card and announced pairs', () => {
		let checked = 0;
		for (const state of states(150, 13)) {
			const seat = state.turn as Seat;
			const view = viewFor(state, seat);
			const model = dealModel(view);
			expect(model.relaxation).toBe(0);
			const unseen = new Set(view.unseen.map(cardKey));
			const limits = shownLimits(state);
			const accept = evidenceAccept(view, 'auction');
			const { worlds } = sampleWorlds(model, 12, mulberry32(checked + 1), accept);
			expect(worlds.length).toBe(12);
			for (const world of worlds) {
				expect(world.hands[seatIndex(seat)]).toBe(maskOf(view.hand));
				let placed = 0;
				for (const other of SEATS.filter((s) => s !== seat)) {
					const mask = world.hands[seatIndex(other)];
					const size = view.phase === 'trump' ? 6 : view.handCounts[other];
					expect(countBits(mask)).toBe(size);
					placed |= mask;
					for (const card of ALL.filter((c) => (mask & (1 << cardId(c))) !== 0)) {
						expect(unseen.has(cardKey(card))).toBe(true);
						const limit = limits.get(other)?.get(card.suit) ?? 5;
						const order = state.contract ? CONTRACTS[state.contract].order : 'standard';
						expect(rankStrength(card.rank, order)).toBeLessThanOrEqual(limit);
					}
				}
				expect(placed & world.pile).toBe(0);
				expect(countBits(placed | world.pile | world.extra)).toBe(view.unseen.length);
				const turned = view.turnedUp;
				if (turned && seat !== state.roles.vorhand && unseen.has(cardKey(turned))) {
					const inVorhand =
						(world.hands[seatIndex(state.roles.vorhand)] & (1 << cardId(turned))) !== 0;
					const discarded = (world.pile & (1 << cardId(turned))) !== 0;
					expect(inVorhand || (discarded && state.declarer === state.roles.vorhand)).toBe(true);
				}
				for (const other of SEATS.filter((s) => s !== seat)) {
					for (const a of state.announcements[other]) {
						for (const rank of ['K', 'O'] as const) {
							const card = { suit: a.suit, rank };
							if (!unseen.has(cardKey(card))) continue;
							expect(world.hands[seatIndex(other)] & (1 << cardId(card))).not.toBe(0);
						}
					}
				}
			}
			checked++;
		}
		expect(checked).toBe(150);
	});

	it('gives the declarer of a Farbenringerl being played his full suit, never an instant win', () => {
		// franz led the Schelle-Ass and still holds four Schelle and the Grün-König.
		const state = playPosition({
			dealer: 'player',
			declarer: 'franz',
			contract: 'farbenringerl',
			hands: {
				franz: 's10 sK sO sU gK',
				resi: 'hA h10 hK gA g10',
				player: 'hO gO eK eO e10'
			},
			tricks: [{ leader: 'franz', cards: 'sA hU gU' }],
			dead: 'eA eU'
		});
		for (const seat of ['resi', 'player'] as Seat[]) {
			const view = viewFor(state, seat);
			const model = dealModel(view);
			expect(model.relaxation).toBe(0);
			const accept = evidenceAccept(view, 'contract');
			const { worlds } = sampleWorlds(model, 30, mulberry32(3), accept);
			expect(worlds).toHaveLength(30);
			const schelle = maskOf(cards('s10 sK sO sU'));
			for (const world of worlds) {
				expect(world.hands[seatIndex('franz')] & schelle).toBe(schelle);
			}
		}
	});

	it('weighs layouts by the contract: an Ass-Bettler declarer always holds an Ass', () => {
		const state = playPosition({
			dealer: 'player',
			declarer: 'franz',
			contract: 'assBettler',
			hands: {
				franz: 'gA sU sO hU gU eU',
				resi: 'hA h10 hK sA s10 sK',
				player: 'eA e10 eK g10 gK hO'
			},
			dead: 'gO eO'
		});
		for (const seat of ['resi', 'player'] as Seat[]) {
			const view = viewFor(state, seat);
			for (const evidence of ['contract', 'auction'] as const) {
				const accept = evidenceAccept(view, evidence);
				const { worlds } = sampleWorlds(dealModel(view), 40, mulberry32(7), accept);
				expect(worlds).toHaveLength(40);
				for (const world of worlds) {
					expect(world.hands[seatIndex('franz')] & ACE_MASK).not.toBe(0);
				}
			}
		}
	});
});

const ALL: Card[] = (['herz', 'schelle', 'gruen', 'eichel'] as const).flatMap((suit) =>
	(['A', '10', 'K', 'O', 'U'] as const).map((rank) => ({ suit, rank }))
);

function countBits(mask: number): number {
	let count = 0;
	for (let m = mask; m !== 0; m &= m - 1) count++;
	return count;
}
