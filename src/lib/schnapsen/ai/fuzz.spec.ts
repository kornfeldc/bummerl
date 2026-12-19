import { describe, expect, it } from 'vitest';
import { cardKey } from '../cards';
import { applyAction, cardsInGame, isLegalAction, newGame } from '../game';
import { LEVELS, type Level } from '../match';
import { deriveSeed, mulberry32 } from '../random';
import type { Seat } from '../rules';
import { viewFor } from '../view';
import { chooseComputerAction } from './index';

interface Stats {
	games: number;
	actions: number;
	exchangeChances: Record<Level, number>;
	exchanges: Record<Level, number>;
	closes: Record<Level, number>;
}

/** Computer vs computer; every action is checked against the rules before it is applied. */
function fuzz(level: Level, games: number): Stats {
	const stats: Stats = {
		games: 0,
		actions: 0,
		exchangeChances: { leicht: 0, mittel: 0, schwer: 0 },
		exchanges: { leicht: 0, mittel: 0, schwer: 0 },
		closes: { leicht: 0, mittel: 0, schwer: 0 }
	};
	for (let i = 0; i < games; i++) {
		const seed = deriveSeed(LEVELS.indexOf(level) + 1, i);
		const levels: Record<Seat, Level> =
			i % 2 === 0
				? { player: level, computer: LEVELS[i % 3] }
				: { player: LEVELS[i % 3], computer: level };
		const rng = mulberry32(seed);
		let state = newGame({ seed, dealer: i % 4 < 2 ? 'player' : 'computer' });
		for (let guard = 0; state.result === null; guard++) {
			expect(guard).toBeLessThan(60);
			const seat = state.turn as Seat;
			const view = viewFor(state, seat);
			const action = chooseComputerAction(view, levels[seat], rng);
			expect(view.legalActions).toContainEqual(action);
			expect(isLegalAction(state, seat, action)).toBe(true);
			if (view.legalActions.some((a) => a.type === 'exchangeTrump')) {
				stats.exchangeChances[levels[seat]]++;
			}
			if (action.type === 'exchangeTrump') stats.exchanges[levels[seat]]++;
			if (action.type === 'close') stats.closes[levels[seat]]++;
			state = applyAction(state, seat, action).state;
			stats.actions++;
			expect(new Set(cardsInGame(state).map(cardKey)).size).toBe(20);
		}
		expect([1, 2, 3]).toContain(state.result.gamePoints);
		stats.games++;
	}
	return stats;
}

describe('computer players only play legal actions', () => {
	for (const level of LEVELS) {
		it(`${level}: 300 full games against all levels`, () => {
			const stats = fuzz(level, 300);
			expect(stats.games).toBe(300);
			expect(stats.actions).toBeGreaterThan(300 * 10);
			expect(stats.exchanges.leicht).toBe(0);
			expect(stats.closes.leicht).toBe(0);
			expect(stats.closes.mittel).toBe(0);
			expect(stats.exchangeChances.mittel).toBeGreaterThan(0);
			expect(stats.exchanges.mittel).toBe(stats.exchangeChances.mittel);
			expect(stats.exchanges.schwer).toBe(stats.exchangeChances.schwer);
		});
	}
});

describe('determinism', () => {
	it('the same view and seed give the same action', () => {
		const state = newGame({ seed: 12, dealer: 'player' });
		const view = viewFor(state, 'computer');
		for (const level of LEVELS) {
			expect(chooseComputerAction(view, level, mulberry32(3))).toEqual(
				chooseComputerAction(view, level, mulberry32(3))
			);
		}
	});
});
