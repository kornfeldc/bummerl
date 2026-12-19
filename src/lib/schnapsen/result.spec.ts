import { describe, expect, it } from 'vitest';
import { closingPenalty, describeResult, gamePointsAgainst, type GameResult } from './result';

const result = (overrides: Partial<GameResult>): GameResult => ({
	winner: 'player',
	gamePoints: 1,
	reason: 'reached66',
	byAnnouncement: false,
	closedBy: null,
	points: { player: 70, computer: 40 },
	tricks: { player: 4, computer: 2 },
	...overrides
});

describe('game points', () => {
	it('1 from 33 Augen, 2 below (Schneider), 3 without a trick (Schwarz)', () => {
		expect(gamePointsAgainst(3, 33)).toBe(1);
		expect(gamePointsAgainst(3, 32)).toBe(2);
		expect(gamePointsAgainst(0, 0)).toBe(3);
	});

	it('closing penalty is 2, or 3 if the opponent had no trick at closing', () => {
		expect(closingPenalty(true)).toBe(2);
		expect(closingPenalty(false)).toBe(3);
	});
});

describe('describeResult', () => {
	it('phrases the result line in German from the player’s view', () => {
		expect(describeResult(result({ gamePoints: 2 }))).toBe(
			'Du gewinnst dieses Spiel: 2 Punkte (66 erreicht)'
		);
		expect(describeResult(result({ winner: 'computer', reason: 'lastTrick' }))).toBe(
			'Der Computer gewinnt dieses Spiel: 1 Punkt (letzter Stich)'
		);
		expect(describeResult(result({ gamePoints: 3, closedBy: 'player' }))).toBe(
			'Du gewinnst dieses Spiel: 3 Punkte (zugedreht und 66 erreicht)'
		);
	});

	it('explains closing failures for both sides', () => {
		expect(
			describeResult(result({ reason: 'closerFailed', gamePoints: 2, closedBy: 'computer' }))
		).toBe('Du gewinnst dieses Spiel: 2 Punkte (der Computer hat zugedreht und keine 66 erreicht)');
		expect(
			describeResult(
				result({ winner: 'computer', reason: 'closerFailed', gamePoints: 3, closedBy: 'player' })
			)
		).toBe('Der Computer gewinnt dieses Spiel: 3 Punkte (du hast zugedreht und keine 66 erreicht)');
		expect(
			describeResult(
				result({
					winner: 'computer',
					reason: 'defenderReached66',
					gamePoints: 2,
					closedBy: 'player'
				})
			)
		).toBe('Der Computer gewinnt dieses Spiel: 2 Punkte (66 erreicht, nachdem du zugedreht hast)');
	});
});
