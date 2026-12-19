import { describe, expect, it } from 'vitest';
import { chooseComputerAction } from './ai/index';
import { IllegalActionError } from './game';
import {
	applyMatchAction,
	canStartNextGame,
	computerSeed,
	describeMatchResult,
	deserializeMatch,
	firstDealer,
	gameSeed,
	isMatchOver,
	newMatch,
	nextGame,
	resign,
	serializeMatch,
	type MatchSettings,
	type MatchState
} from './match';
import { mulberry32 } from './random';
import { otherSeat, type Seat } from './rules';
import { viewFor } from './view';

const settings: MatchSettings = { mode: 'bummerl', level: 'mittel', deck: 'doppeldeutsch' };

/** Plays the current game to its end with mittel on both seats. */
function finishGame(match: MatchState): MatchState {
	const rng = mulberry32(match.current.seed);
	let current = match;
	while (current.current.result === null && current.winner === null) {
		const seat = current.current.turn as Seat;
		const action = chooseComputerAction(viewFor(current.current, seat), 'mittel', rng);
		current = applyMatchAction(current, seat, action).match;
	}
	return current;
}

describe('newMatch', () => {
	it('starts both sides at 7 with a seeded first dealer', () => {
		const match = newMatch(settings, 99);
		expect(match.version).toBe(1);
		expect(match.remaining).toEqual({ player: 7, computer: 7 });
		expect(match.games).toEqual([]);
		expect(match.current.dealer).toBe(firstDealer(99));
		expect(match.nextDealer).toBe(otherSeat(match.current.dealer));
		expect(match.current.seed).toBe(gameSeed(99, 0));
		expect(newMatch(settings, 99)).toEqual(match);
	});

	it('draws both possible first dealers across seeds', () => {
		const dealers = new Set(Array.from({ length: 20 }, (_, seed) => firstDealer(seed)));
		expect(dealers).toEqual(new Set(['player', 'computer']));
	});
});

describe('Bummal', () => {
	it('counts the winner down, alternates dealers and ends at 0', () => {
		let match = newMatch(settings, 2026);
		let dealer = match.current.dealer;
		let games = 0;
		while (!isMatchOver(match)) {
			const before = match.remaining;
			match = finishGame(match);
			games++;
			const result = match.games.at(-1);
			if (!result) throw new Error('no result');
			expect(match.remaining[result.winner]).toBe(
				Math.max(0, before[result.winner] - result.gamePoints)
			);
			expect(match.remaining[otherSeat(result.winner)]).toBe(before[otherSeat(result.winner)]);
			if (isMatchOver(match)) break;
			expect(canStartNextGame(match)).toBe(true);
			match = nextGame(match);
			expect(match.current.dealer).toBe(otherSeat(dealer));
			expect(match.current.seed).toBe(gameSeed(2026, games));
			dealer = match.current.dealer;
		}
		expect(match.games).toHaveLength(games);
		expect(games).toBeGreaterThanOrEqual(3);
		const winner = match.winner as Seat;
		expect(match.remaining[winner]).toBe(0);
		expect(match.remaining[otherSeat(winner)]).toBeGreaterThan(0);
		const won = match.games
			.filter((g) => g.winner === winner)
			.reduce((s, g) => s + g.gamePoints, 0);
		expect(won).toBeGreaterThanOrEqual(7);
		expect(canStartNextGame(match)).toBe(false);
		expect(() => nextGame(match)).toThrow(IllegalActionError);
	});

	it('ends a single game after one game', () => {
		const match = finishGame(newMatch({ ...settings, mode: 'single' }, 5));
		expect(match.games).toHaveLength(1);
		expect(match.winner).toBe(match.games[0].winner);
		expect(isMatchOver(match)).toBe(true);
		expect(describeMatchResult(match)).toBe(
			match.winner === 'player' ? 'Du gewinnst die Partie.' : 'Der Computer gewinnt die Partie.'
		);
	});

	it('does not start the next game before the current one is over', () => {
		expect(() => nextGame(newMatch(settings, 1))).toThrow(IllegalActionError);
	});
});

describe('resign', () => {
	it('lets the computer win the match', () => {
		const match = resign(newMatch(settings, 3));
		expect(match.winner).toBe('computer');
		expect(match.resigned).toBe(true);
		expect(describeMatchResult(match)).toBe('Du hast aufgegeben. Der Computer gewinnt die Partie.');
		const action = match.current.turn
			? viewFor(match.current, match.current.turn).legalActions[0]
			: { type: 'close' as const };
		expect(() => applyMatchAction(match, match.current.turn as Seat, action)).toThrow(
			IllegalActionError
		);
		expect(resign(match)).toBe(match);
	});
});

describe('serialisation', () => {
	it('round-trips a match in progress and continues identically', () => {
		let match = newMatch({ mode: 'bummerl', level: 'schwer', deck: 'franzoesisch' }, 4711);
		const rng = mulberry32(1);
		for (let i = 0; i < 7; i++) {
			const seat = match.current.turn as Seat;
			match = applyMatchAction(
				match,
				seat,
				chooseComputerAction(viewFor(match.current, seat), 'leicht', rng)
			).match;
		}
		const restored = deserializeMatch(serializeMatch(match));
		expect(restored).toEqual(match);
		expect(finishGame(restored as MatchState)).toEqual(finishGame(match));
		expect(computerSeed(restored as MatchState)).toBe(computerSeed(match));
	});

	it('rejects broken or foreign data', () => {
		const match = newMatch(settings, 8);
		expect(deserializeMatch(null)).toBeNull();
		expect(deserializeMatch('not json')).toBeNull();
		expect(deserializeMatch('{"version":2}')).toBeNull();
		expect(deserializeMatch(JSON.stringify({ ...match, version: 2 }))).toBeNull();
		expect(deserializeMatch(JSON.stringify({ ...match, level: 'profi' }))).toBeNull();
		const duplicated = structuredClone(match);
		duplicated.current.talon[0] = duplicated.current.hands.player[0];
		expect(deserializeMatch(JSON.stringify(duplicated))).toBeNull();
	});
});
