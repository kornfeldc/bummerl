import { describe, expect, it } from 'vitest';
import type { GameResult } from '$lib/schnapsen/result';
import type { Seat } from '$lib/schnapsen/rules';
import { bummerlLedger, lastGameNote, pointsLabel, tricksLabel } from './ledger';

function won(winner: Seat, gamePoints: 1 | 2 | 3): GameResult {
	return {
		winner,
		gamePoints,
		reason: 'reached66',
		byAnnouncement: false,
		closedBy: null,
		points: { player: 66, computer: 40 },
		tricks: { player: 4, computer: 3 }
	};
}

describe('bummerlLedger', () => {
	it('starts both columns at 7', () => {
		expect(bummerlLedger([])).toEqual({ player: [7], computer: [7] });
	});

	it('counts the winner down by the game points of each game', () => {
		expect(bummerlLedger([won('player', 2), won('computer', 3), won('player', 1)])).toEqual({
			player: [7, 5, 4],
			computer: [7, 4]
		});
	});

	it('never goes below 0', () => {
		expect(
			bummerlLedger([won('computer', 3), won('computer', 3), won('computer', 3)]).computer
		).toEqual([7, 4, 1, 0]);
	});
});

describe('labels', () => {
	it('uses singular and plural', () => {
		expect(pointsLabel(1)).toBe('1 Punkt');
		expect(pointsLabel(3)).toBe('3 Punkte');
		expect(tricksLabel(1)).toBe('1 Stich');
		expect(tricksLabel(0)).toBe('0 Stiche');
	});

	it('describes the last game', () => {
		expect(lastGameNote([])).toBeNull();
		expect(lastGameNote([won('computer', 1), won('player', 2)])).toBe('Spiel 2 an dich · 2 Punkte');
		expect(lastGameNote([won('computer', 1)])).toBe('Spiel 1 an den Computer · 1 Punkt');
	});
});
