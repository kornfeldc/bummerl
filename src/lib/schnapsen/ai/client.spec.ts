import { describe, expect, it } from 'vitest';
import { newGame } from '../game';
import { LEVELS } from '../match';
import { mulberry32 } from '../random';
import { viewFor } from '../view';
import { requestComputerAction } from './client';
import { chooseComputerAction } from './index';

describe('requestComputerAction', () => {
	it('falls back to deciding inline without Web Workers, with the same seeded result', async () => {
		expect(typeof Worker).toBe('undefined');
		const view = viewFor(newGame({ seed: 21, dealer: 'player' }), 'computer');
		for (const level of LEVELS) {
			const action = await requestComputerAction(view, level, 99);
			expect(action).toEqual(chooseComputerAction(view, level, mulberry32(99)));
			expect(view.legalActions).toContainEqual(action);
		}
	});
});
