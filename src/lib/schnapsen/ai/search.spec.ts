import { describe, expect, it } from 'vitest';
import { applyAction, isTalonExhausted, legalActions, newGame, type GameState } from '../game';
import { deriveSeed, mulberry32, randomInt } from '../random';
import type { Seat } from '../rules';
import { referenceValue } from '../test-utils';
import { viewFor } from '../view';
import { bestEndgameAction, endgamePosition, solveEndgame } from './search';

/** Random positions after the talon is used up, from random play. */
function endgames(count: number): GameState[] {
	const found: GameState[] = [];
	for (let i = 0; found.length < count && i < count * 10; i++) {
		const seed = deriveSeed(31337, i);
		const rng = mulberry32(seed);
		let state = newGame({ seed, dealer: i % 2 ? 'player' : 'computer' });
		const stopAfter = randomInt(rng, 6);
		let pliesInEndgame = 0;
		while (state.result === null) {
			if (isTalonExhausted(state) && pliesInEndgame++ === stopAfter) {
				found.push(state);
				break;
			}
			const seat = state.turn as Seat;
			const actions = legalActions(state, seat);
			state = applyAction(state, seat, actions[randomInt(rng, actions.length)]).state;
		}
	}
	return found;
}

describe('endgame search', () => {
	it('agrees with a brute force over the real rules engine', () => {
		const positions = endgames(150);
		expect(positions.length).toBe(150);
		for (const state of positions) {
			const seat = state.turn as Seat;
			const view = viewFor(state, seat);
			const pos = endgamePosition(view);
			expect(pos).not.toBeNull();
			const best = referenceValue(state, seat);
			expect(solveEndgame(pos!).value).toBe(best);
			const action = bestEndgameAction(view);
			expect(view.legalActions).toContainEqual(action);
			expect(referenceValue(applyAction(state, seat, action!).state, seat)).toBe(best);
		}
	});

	it('does not apply before the talon is used up', () => {
		const state = newGame({ seed: 1, dealer: 'player' });
		expect(endgamePosition(viewFor(state, 'computer'))).toBeNull();
		expect(bestEndgameAction(viewFor(state, 'computer'))).toBeNull();
	});
});
