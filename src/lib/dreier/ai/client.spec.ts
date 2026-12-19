import { describe, expect, it } from 'vitest';
import { LEVELS } from '$lib/schnapsen/match';
import { mulberry32 } from '$lib/schnapsen/random';
import { newGame } from '../game';
import { viewFor } from '../view';
import { playPosition } from '../test-utils';
import {
	checkDreierClaim,
	COMPUTER_MOVE_DELAY_MS,
	disposeDreierWorker,
	requestDreierAction
} from './client';
import { chooseDreierAction } from './index';

describe('requestDreierAction', () => {
	it('decides inline without Web Workers, with the same seeded result', async () => {
		expect(typeof Worker).toBe('undefined');
		const state = newGame({ seed: 21, dealer: 'player' });
		const view = viewFor(state, state.roles.vorhand);
		for (const level of LEVELS) {
			const action = await requestDreierAction(view, level, 99);
			expect(action).toEqual(chooseDreierAction(view, level, mulberry32(99)));
			expect(view.legalActions).toContainEqual(action);
		}
	});

	it('checks "Auflegen" inline without Web Workers', async () => {
		const gang = (player: string, resi: string) =>
			playPosition({
				dealer: 'resi',
				declarer: 'player',
				contract: 'gang',
				trump: 'herz',
				hands: { player, franz: 'hK hO hU sK sO sU', resi },
				dead: 'eO eU'
			});
		const sure = gang('hA h10 sA s10 gA g10', 'gK gO gU eA e10 eK');
		const unsure = gang('hA h10 sA s10 gA gK', 'g10 gO gU eA e10 eK');
		expect(await checkDreierClaim(viewFor(sure, 'player'))).toBe(true);
		expect(await checkDreierClaim(viewFor(unsure, 'player'))).toBe(false);
		expect(await checkDreierClaim(viewFor(sure, 'franz'))).toBe(false);
	});

	it('rejects a view without a legal action', async () => {
		const state = newGame({ seed: 21, dealer: 'player' });
		await expect(requestDreierAction(viewFor(state, 'player'), 'mittel', 1)).rejects.toThrow();
	});

	it('keeps the UI pause and can stop a worker that never started', () => {
		expect(COMPUTER_MOVE_DELAY_MS).toBe(600);
		expect(() => disposeDreierWorker()).not.toThrow();
	});
});
