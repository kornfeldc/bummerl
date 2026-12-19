import { describe, expect, it } from 'vitest';
import { cardKey } from '$lib/schnapsen/cards';
import { LEVELS, type Level } from '$lib/schnapsen/match';
import { deriveSeed, mulberry32 } from '$lib/schnapsen/random';
import {
	applyAction,
	cardsInGame,
	isLegalAction,
	newGame,
	type Action,
	type GameState,
	type Phase
} from '../game';
import {
	applyMatchAction,
	canStartNextGame,
	isMatchOver,
	newMatch,
	nextGame,
	type MatchMode
} from '../match';
import { CONTRACTS, hasFullSuit, SEATS, type Seat } from '../rules';
import { viewFor } from '../view';
import { longestFullSuitCandidate } from './evaluate';
import { chooseDreierAction } from './index';
import { maskOf, suitIndex } from './model';

/** The minimum number of layouts per decision: fast and fully determined by the seed. */
const FAST = { timeLimitMs: 0 };

const GAMES: Record<Level, number> = { leicht: 120, mittel: 40, schwer: 24 };

interface Stats {
	phases: Set<Phase>;
	actions: Record<string, number>;
	/** Farbenringerl/Herrenschnapser bids mit Talon without the full suit in hand. */
	ringerlGambles: number;
}

/** Checks a Farbenringerl/Herrenschnapser bid; returns true for a gamble on the talon. */
function checkRingerlBid(state: GameState, seat: Seat, action: Action): boolean {
	if (action.type !== 'bid') return false;
	const mode = CONTRACTS[action.contract].needsFullSuit;
	if (mode === null) return false;
	const hand = state.hands[seat];
	if (hasFullSuit(hand, mode, state.trump)) return false;
	// Ohne Talon needs the full suit; mit Talon only four of it give a real chance.
	expect(action.withoutTalon).toBe(false);
	expect(longestFullSuitCandidate(maskOf(hand), mode, suitIndex(state.trump))).toBe(4);
	return true;
}

/** Computer against computer; every action is checked against the rules before it is applied. */
function fuzz(level: Level, games: number): Stats {
	const stats: Stats = { phases: new Set(), actions: {}, ringerlGambles: 0 };
	for (let i = 0; i < games; i++) {
		const seed = deriveSeed(LEVELS.indexOf(level) + 101, i);
		const rng = mulberry32(seed);
		// Every other game the level plays all three seats, else one seat against the others.
		const levels: Record<Seat, Level> =
			i % 2 === 0
				? { player: level, franz: level, resi: level }
				: {
						player: LEVELS[i % 3],
						franz: LEVELS[(i + 1) % 3],
						resi: level
					};
		let state = newGame({ seed, dealer: SEATS[i % 3] });
		for (let guard = 0; state.result === null; guard++) {
			expect(guard).toBeLessThan(100);
			const seat = state.turn as Seat;
			const view = viewFor(state, seat);
			const action: Action = chooseDreierAction(view, levels[seat], rng, FAST);
			// "Auflegen" is not listed among the legal actions (its check is a search).
			if (action.type !== 'claim') expect(view.legalActions).toContainEqual(action);
			expect(isLegalAction(state, seat, action)).toBe(true);
			if (levels[seat] === level) {
				if (checkRingerlBid(state, seat, action)) stats.ringerlGambles++;
				stats.phases.add(state.phase);
				stats.actions[action.type] = (stats.actions[action.type] ?? 0) + 1;
			}
			state = applyAction(state, seat, action).state;
			expect(new Set(cardsInGame(state).map(cardKey)).size).toBe(20);
		}
		expect(state.result.value).toBeGreaterThan(0);
	}
	return stats;
}

describe('computer players only play legal actions', () => {
	for (const level of LEVELS) {
		it(`${level}: ${GAMES[level]} seeded games, every phase`, () => {
			const stats = fuzz(level, GAMES[level]);
			for (const phase of ['trump', 'bidding', 'discard', 'raise', 'kontra', 'play'] as Phase[]) {
				expect(stats.phases.has(phase), phase).toBe(true);
			}
			expect(stats.ringerlGambles).toBeLessThanOrEqual(Math.ceil(GAMES[level] / 50));
			if (level === 'leicht') {
				expect(stats.ringerlGambles).toBe(0);
				expect(stats.actions.kontra ?? 0).toBe(0);
				expect(stats.actions.re ?? 0).toBe(0);
				expect(stats.actions.raise ?? 0).toBe(0);
				expect(stats.actions.skipTalon ?? 0).toBe(0);
			} else {
				expect(stats.actions.bid ?? 0).toBeGreaterThan(0);
			}
		}, 30000);
	}
});

describe('Farbenringerl and Herrenschnapser', () => {
	it('a mit-Talon gamble with four of a suit is rare', () => {
		let chances = 0;
		let gambles = 0;
		for (let i = 0; chances < 24 && i < 4000; i++) {
			const seed = deriveSeed(606, i);
			let state = newGame({ seed, dealer: SEATS[i % 3] });
			state = applyAction(state, state.roles.vorhand, { type: 'turnUp' }).state;
			const seat = state.turn as Seat;
			const longest = Math.max(
				...(['herz', 'schelle', 'gruen', 'eichel'] as const).map(
					(suit) => state.hands[seat].filter((c) => c.suit === suit).length
				)
			);
			if (longest !== 4) continue;
			chances++;
			for (const level of ['mittel', 'schwer'] as const) {
				const action = chooseDreierAction(viewFor(state, seat), level, mulberry32(i), FAST);
				if (checkRingerlBid(state, seat, action)) gambles++;
			}
		}
		expect(chances).toBe(24);
		expect(gambles).toBeLessThanOrEqual(2);
	}, 30000);
});

describe('computer players finish a whole Partie', () => {
	for (const level of LEVELS) {
		for (const mode of ['bummerl', 'single'] as MatchMode[]) {
			it(`${level}, ${mode}`, () => {
				const seed = deriveSeed(LEVELS.indexOf(level) + 7, mode === 'single' ? 1 : 2);
				const rng = mulberry32(seed);
				let match = newMatch({ level, mode, deck: 'doppeldeutsch' }, seed);
				for (let guard = 0; !isMatchOver(match); guard++) {
					expect(guard).toBeLessThan(3000);
					if (canStartNextGame(match)) {
						match = nextGame(match);
						continue;
					}
					const seat = match.current.turn as Seat;
					const view = viewFor(match.current, seat);
					const standing = { remaining: match.remaining, mode: match.mode };
					const action = chooseDreierAction(view, level, rng, { ...FAST, standing });
					match = applyMatchAction(match, seat, action).match;
				}
				expect(match.winners?.length).toBeGreaterThan(0);
				if (mode === 'single') expect(match.games).toHaveLength(1);
				else expect(SEATS.some((seat) => match.remaining[seat] === 0)).toBe(true);
			}, 30000);
		}
	}
});

describe('determinism', () => {
	it('the same view and seed give the same action', () => {
		let state = newGame({ seed: 5, dealer: 'resi' });
		for (let step = 0; step < 4 && state.result === null; step++) {
			const seat = state.turn as Seat;
			const view = viewFor(state, seat);
			for (const level of LEVELS) {
				const options = { timeLimitMs: Infinity };
				expect(chooseDreierAction(view, level, mulberry32(3), options)).toEqual(
					chooseDreierAction(view, level, mulberry32(3), options)
				);
			}
			state = applyAction(
				state,
				seat,
				chooseDreierAction(view, 'mittel', mulberry32(9), FAST)
			).state;
		}
		expect(state.phase).not.toBe('trump');
	});

	it('throws when the view offers no action', () => {
		const state = newGame({ seed: 5, dealer: 'resi' });
		const idle = viewFor(state, state.roles.mittelhand);
		for (const level of LEVELS) {
			expect(() => chooseDreierAction(idle, level, mulberry32(1))).toThrow();
		}
	});
});
