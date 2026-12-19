import { describe, expect, it } from 'vitest';
import { mulberry32 } from '$lib/schnapsen/random';
import { IllegalActionError, type GameResult } from './game';
import {
	applyMatchAction,
	BUMMAL_POINTS,
	bummalName,
	canStartNextGame,
	computerSeed,
	dealerOfGame,
	describeMatchResult,
	describeResult,
	describeResultLine,
	deserializeMatch,
	firstDealer,
	gameSeed,
	isMatchOver,
	isValidResult,
	newMatch,
	nextGame,
	remainingAfter,
	resign,
	serializeMatch,
	standingAfter,
	type MatchSettings,
	type MatchState
} from './match';
import { nextSeat, SEATS, type ContractId, type Seat } from './rules';
import { play, playPosition, randomAction } from './test-utils';

const settings: MatchSettings = { mode: 'bummerl', level: 'mittel', deck: 'doppeldeutsch' };

/** Plays random legal actions until the current game (or the Partie) is over. */
function finishGame(match: MatchState, seed: number): MatchState {
	const rng = mulberry32(seed);
	let current = match;
	while (current.current.result === null && current.winners === null) {
		const { seat, action } = randomAction(current.current, rng);
		current = applyMatchAction(current, seat, action).match;
	}
	return current;
}

/** The first game of a match finished randomly, from the first seed where the Partie goes on. */
function firstGameDone(seed: number, base: MatchSettings = settings): MatchState {
	for (let s = seed; ; s++) {
		const match = finishGame(newMatch(base, s), s);
		if (!isMatchOver(match)) return match;
	}
}

/** Applies `count` random legal actions to the current game. */
function advance(match: MatchState, count: number, seed: number): MatchState {
	const rng = mulberry32(seed);
	let current = match;
	for (let i = 0; i < count && current.current.result === null; i++) {
		const { seat, action } = randomAction(current.current, rng);
		current = applyMatchAction(current, seat, action).match;
	}
	return current;
}

/** A recorded result: the declarer wins or loses `value` points. */
function result(
	declarer: Seat,
	won: boolean,
	value: number,
	contract: ContractId = 'herrenschnapser'
): GameResult {
	const first = nextSeat(declarer);
	const defenders: [Seat, Seat] = [first, nextSeat(first)];
	const winners = won ? [declarer] : defenders;
	const written = { player: 0, franz: 0, resi: 0 };
	for (const seat of winners) written[seat] = value;
	return {
		declarer,
		defenders,
		contract,
		withoutTalon: false,
		multiplier: 1,
		kontraBy: null,
		reBy: null,
		won,
		reason: won ? 'allTricks' : 'defenderTrick',
		trickBy: won ? null : first,
		byAnnouncement: false,
		baseValue: value,
		talonBonus: 0,
		value,
		written,
		winners,
		augen: { declarer: 0, defenders: 0 },
		tricks: { declarer: 0, defenders: 1 },
		instantHand: null
	};
}

describe('newMatch', () => {
	it('starts everyone at 24 with a seeded first dealer', () => {
		const match = newMatch(settings, 99);
		expect(match.version).toBe(1);
		expect(match.remaining).toEqual({ player: 24, franz: 24, resi: 24 });
		expect(BUMMAL_POINTS).toBe(24);
		expect(match.games).toEqual([]);
		expect(match.winners).toBeNull();
		expect(match.current.dealer).toBe(firstDealer(99));
		expect(match.current.seed).toBe(gameSeed(99, 0));
		expect(match.current.phase).toBe('trump');
		expect(newMatch(settings, 99)).toEqual(match);
	});

	it('draws every seat as first dealer across seeds', () => {
		const dealers = new Set(Array.from({ length: 30 }, (_, seed) => firstDealer(seed)));
		expect(dealers).toEqual(new Set(SEATS));
	});
});

describe('a Bummal from 24', () => {
	it('passes the deal clockwise and counts the written points down', () => {
		let match = newMatch(settings, 2026);
		let games = 0;
		while (!isMatchOver(match)) {
			const before = match.remaining;
			match = finishGame(match, games + 1);
			games++;
			const last = match.games.at(-1) as GameResult;
			for (const seat of SEATS) {
				expect(match.remaining[seat]).toBe(Math.max(0, before[seat] - last.written[seat]));
			}
			if (isMatchOver(match)) break;
			expect(canStartNextGame(match)).toBe(true);
			const dealer = match.current.dealer;
			match = nextGame(match);
			expect(match.current.dealer).toBe(nextSeat(dealer));
			expect(match.current.dealer).toBe(dealerOfGame(2026, games));
			expect(match.current.seed).toBe(gameSeed(2026, games));
			expect(match.log).toEqual([]);
		}
		expect(match.games).toHaveLength(games);
		expect(match.winners?.length).toBeGreaterThan(0);
		for (const seat of match.winners ?? []) expect(match.remaining[seat]).toBe(0);
		expect(canStartNextGame(match)).toBe(false);
		expect(() => nextGame(match)).toThrow(IllegalActionError);
		expect(() => nextGame(newMatch(settings, 1))).toThrow(IllegalActionError);
	});

	it('only the declarer writes when he wins; each defender writes the full value when he loses', () => {
		const won = playPosition({
			dealer: 'resi',
			declarer: 'resi',
			contract: 'gang',
			multiplier: 2,
			hands: { resi: 'eA', player: 'eK', franz: 'eO' },
			dead: 'hU sU',
			rest: 'resi'
		});
		const base = newMatch(settings, 5);
		let match = { ...base, current: won };
		for (const [seat, code] of [
			['resi', 'eA'],
			['player', 'eK'],
			['franz', 'eO']
		] as const) {
			match = applyMatchAction(match, seat, play(code)).match;
		}
		expect(match.games[0].written).toEqual({ player: 0, franz: 0, resi: 18 });
		expect(match.remaining).toEqual({ player: 24, franz: 24, resi: 6 });

		const lost = playPosition({
			dealer: 'resi',
			declarer: 'resi',
			contract: 'gang',
			hands: { resi: 'eK', player: 'eA', franz: 'eO' },
			dead: 'hU sU',
			rest: 'resi'
		});
		match = { ...base, current: lost };
		for (const [seat, code] of [
			['resi', 'eK'],
			['player', 'eA'],
			['franz', 'eO']
		] as const) {
			match = applyMatchAction(match, seat, play(code)).match;
		}
		expect(match.remaining).toEqual({ player: 15, franz: 15, resi: 24 });
		expect(match.winners).toBeNull();
	});

	it('ends after the game in which someone reaches 0; two winners are possible', () => {
		const games = [result('player', false, 12), result('player', false, 12)];
		expect(standingAfter('bummerl', games.slice(0, 1)).winners).toBeNull();
		const end = standingAfter('bummerl', games);
		expect(end.remaining).toEqual({ player: 24, franz: 0, resi: 0 });
		expect(end.winners).toEqual(['franz', 'resi']);
		expect(end.bummal).toEqual({ player: 2, franz: 0, resi: 0 });
	});

	it('never counts below 0', () => {
		expect(remainingAfter([result('franz', true, 18), result('franz', true, 18)]).franz).toBe(0);
	});

	it('gives 1 Bummal normally and 2 (Schneider) to a player who wrote nothing', () => {
		const games = [result('player', true, 10), result('franz', true, 24)];
		const end = standingAfter('bummerl', games);
		expect(end.winners).toEqual(['franz']);
		expect(end.bummal).toEqual({ player: 1, franz: 0, resi: 2 });
	});

	it('gives 4 (Retourschneider) when the winner stood at 24 and both others at 1', () => {
		// Franz loses 23: the player and Resi stand at 1, Franz at 24; then Franz wins 24 at once.
		const games = [result('franz', false, 23), result('franz', true, 24)];
		expect(remainingAfter(games.slice(0, 1))).toEqual({ player: 1, franz: 24, resi: 1 });
		const end = standingAfter('bummerl', games);
		expect(end.winners).toEqual(['franz']);
		expect(end.bummal).toEqual({ player: 4, franz: 0, resi: 4 });

		const notRetour = standingAfter('bummerl', [
			result('franz', false, 22),
			result('franz', true, 24)
		]);
		expect(notRetour.bummal).toEqual({ player: 1, franz: 0, resi: 1 });
	});

	it('a single game ends after one game; the seats that write win, without Bummal', () => {
		const end = standingAfter('single', [result('resi', false, 4, 'bettler')]);
		expect(end.winners).toEqual(['player', 'franz']);
		expect(end.bummal).toEqual({ player: 0, franz: 0, resi: 0 });
		const match = finishGame(newMatch({ ...settings, mode: 'single' }, 77), 3);
		expect(isMatchOver(match)).toBe(true);
		expect(match.games).toHaveLength(1);
		expect(match.winners).toEqual(match.games[0].winners);
	});
});

describe('resign', () => {
	it('the player loses; the computer with the fewest remaining points wins', () => {
		const match = { ...newMatch(settings, 3), games: [result('franz', true, 6)] };
		const over = resign({ ...match, remaining: remainingAfter(match.games) });
		expect(over.resigned).toBe(true);
		expect(over.winners).toEqual(['franz']);
		expect(over.bummal).toEqual({ player: 2, franz: 0, resi: 2 });
		expect(describeMatchResult(over)).toBe('Du hast aufgegeben. Franz gewinnt die Partie.');
		expect(resign(over)).toBe(over);
		const action = { type: 'turnUp' as const };
		expect(() => applyMatchAction(over, over.current.turn as Seat, action)).toThrow(
			IllegalActionError
		);
	});

	it('both computers win on a tie', () => {
		const over = resign(newMatch(settings, 4));
		expect(over.winners).toEqual(['franz', 'resi']);
		expect(over.bummal).toEqual({ player: 2, franz: 0, resi: 0 });
		expect(describeMatchResult(over)).toBe(
			'Du hast aufgegeben. Franz und Resi gewinnen die Partie.'
		);
		expect(resign(newMatch({ ...settings, mode: 'single' }, 4)).bummal).toEqual({
			player: 0,
			franz: 0,
			resi: 0
		});
	});
});

describe('German texts', () => {
	it('describes wins and losses with their reason and value', () => {
		const gang = { ...result('resi', true, 9, 'gang') };
		expect(describeResult(gang)).toEqual({
			headline: 'Resi gewinnt den Gang: 9 Punkte',
			reason: 'Resi hat alle Stiche gemacht',
			value: 'Gang 9 = 9 Punkte',
			written: 'Resi schreibt 9 Punkte'
		});
		const bettler: GameResult = {
			...result('player', false, 4, 'bettler'),
			reason: 'declarerTrick',
			trickBy: 'player'
		};
		expect(describeResultLine(bettler)).toBe(
			'Du verlierst den Bettler – du hast einen Stich gemacht'
		);
		expect(describeResult(bettler).written).toBe('Franz und Resi schreiben je 4 Punkte');
		const kontra: GameResult = {
			...result('franz', false, 20, 'gang'),
			baseValue: 9,
			withoutTalon: true,
			talonBonus: 1,
			multiplier: 2,
			kontraBy: 'resi',
			trickBy: 'player'
		};
		expect(describeResult(kontra)).toMatchObject({
			headline: 'Franz verliert den Gang: 20 Punkte',
			reason: 'Du hast einen Stich gemacht',
			value: 'Gang 9 · ohne Talon +1 · Kontra ×2 = 20 Punkte',
			written: 'Du und Resi schreibt je 20 Punkte'
		});
		const re: GameResult = { ...kontra, multiplier: 4, reBy: 'franz', value: 40 };
		expect(describeResult(re).value).toBe('Gang 9 · ohne Talon +1 · Kontra und Re ×4 = 40 Punkte');
	});

	it('names the Normalspiel value and the Schnapser goals', () => {
		const normal: GameResult = {
			...result('player', true, 2, 'normal'),
			reason: 'reached66'
		};
		expect(describeResult(normal).headline).toBe('Du gewinnst das Normalspiel: 2 Punkte');
		expect(describeResult(normal).value).toBe('Normalspiel 2 (unter 33 Augen) = 2 Punkte');
		expect(describeResult(normal).reason).toBe('Du hast 66 Augen erreicht');
		const lastTrick: GameResult = {
			...result('player', false, 1, 'normal'),
			reason: 'lastTrick',
			trickBy: 'resi'
		};
		expect(describeResult(lastTrick).reason).toBe('Resi hat den letzten Stich gemacht');
		expect(describeResult(lastTrick).value).toBe('Normalspiel 1 (letzter Stich) = 1 Punkt');
		const schnapser: GameResult = {
			...result('franz', true, 6, 'schnapser'),
			reason: 'schnapser40'
		};
		expect(describeResult(schnapser).reason).toBe('Franz hat zwei Stiche und einen Vierziger');
		const instant: GameResult = {
			...result('player', true, 24, 'herrenschnapser'),
			reason: 'instant'
		};
		expect(describeResultLine(instant)).toBe(
			'Du gewinnst den Herrenschnapser – du hast alle fünf Atout und ein Ass'
		);
	});

	it('explains a Farbenringerl or Herrenschnapser lost for the missing suit', () => {
		const ringerl: GameResult = {
			...result('franz', false, 18, 'farbenringerl'),
			reason: 'ringerlMissing',
			trickBy: null,
			tricks: { declarer: 0, defenders: 0 }
		};
		expect(describeResultLine(ringerl)).toBe(
			'Franz verliert das Farbenringerl – keine fünf Karten einer Farbe'
		);
		expect(describeResult(ringerl)).toMatchObject({
			headline: 'Franz verliert das Farbenringerl: 18 Punkte',
			reason: 'Keine fünf Karten einer Farbe',
			written: 'Du und Resi schreibt je 18 Punkte'
		});
		expect(isValidResult(ringerl)).toBe(true);
		const herren: GameResult = {
			...result('player', false, 24, 'herrenschnapser'),
			reason: 'ringerlMissing'
		};
		expect(describeResult(herren).reason).toBe('Keine fünf Atout');
	});

	it('explains a game laid down ("aufgelegt")', () => {
		const claimed: GameResult = {
			...result('resi', true, 9, 'gang'),
			reason: 'claimed',
			trickBy: null,
			tricks: { declarer: 2, defenders: 0 }
		};
		expect(describeResult(claimed)).toMatchObject({
			headline: 'Resi gewinnt den Gang: 9 Punkte',
			reason: 'Resi hat aufgelegt'
		});
		expect(describeResultLine(claimed)).toBe('Resi gewinnt den Gang – Resi hat aufgelegt');
		expect(isValidResult(claimed)).toBe(true);
	});

	it('names the Bummal and the Partie result', () => {
		expect(bummalName(1)).toBe('Bummal');
		expect(bummalName(2)).toBe('Schneider');
		expect(bummalName(4)).toBe('Retourschneider');
		expect(describeMatchResult(newMatch(settings, 1))).toBeNull();
		const won = { ...newMatch(settings, 1), winners: ['player', 'resi'] as Seat[] };
		expect(describeMatchResult(won)).toBe('Du und Resi gewinnt die Partie.');
		expect(describeMatchResult({ ...won, winners: ['player'] })).toBe('Du gewinnst die Partie.');
	});
});

describe('computerSeed', () => {
	it('is deterministic and differs per seat and move', () => {
		const match = newMatch(settings, 11);
		expect(computerSeed(match, 'franz')).toBe(computerSeed(match, 'franz'));
		expect(computerSeed(match, 'franz')).not.toBe(computerSeed(match, 'resi'));
		const later = advance(match, 1, 1);
		expect(computerSeed(later, 'franz')).not.toBe(computerSeed(match, 'franz'));
	});
});

describe('serialisation', () => {
	it('round-trips matches in every stage and continues identically', () => {
		const schwer: MatchSettings = { mode: 'bummerl', level: 'schwer', deck: 'franzoesisch' };
		const running = advance(newMatch(schwer, 4711), 9, 2);
		const finished = firstGameDone(4711, schwer);
		const next = nextGame(finished);
		const resigned = resign(advance(next, 4, 5));
		const single = finishGame(newMatch({ ...settings, mode: 'single' }, 8), 6);
		for (const match of [newMatch(settings, 1), running, finished, next, resigned, single]) {
			const restored = deserializeMatch(serializeMatch(match));
			expect(restored).toEqual(match);
		}
		const restored = deserializeMatch(serializeMatch(running)) as MatchState;
		expect(finishGame(restored, 9)).toEqual(finishGame(running, 9));
	});

	it('round-trips a whole Bummal', () => {
		let match = newMatch(settings, 31337);
		for (let game = 0; !isMatchOver(match); game++) {
			match = finishGame(match, game + 100);
			expect(deserializeMatch(serializeMatch(match))).toEqual(match);
			if (!isMatchOver(match)) match = nextGame(match);
		}
		expect(deserializeMatch(serializeMatch(match))).toEqual(match);
	});

	it('rejects broken, foreign or tampered data', () => {
		const running = advance(nextGame(firstGameDone(8)), 12, 4);
		expect(running.log.length).toBeGreaterThan(5);
		const tamper = (change: (copy: MatchState) => void) => {
			const copy = structuredClone(running);
			change(copy);
			return deserializeMatch(JSON.stringify(copy));
		};
		expect(deserializeMatch(serializeMatch(running))).toEqual(running);
		expect(deserializeMatch(null)).toBeNull();
		expect(deserializeMatch('')).toBeNull();
		expect(deserializeMatch('not json')).toBeNull();
		expect(deserializeMatch('42')).toBeNull();
		expect(deserializeMatch('{"version":1}')).toBeNull();
		expect(tamper((m) => Object.assign(m, { version: 2 }))).toBeNull();
		expect(tamper((m) => Object.assign(m, { level: 'profi' }))).toBeNull();
		expect(tamper((m) => Object.assign(m, { mode: 'turnier' }))).toBeNull();
		expect(tamper((m) => Object.assign(m, { deck: 'tarock' }))).toBeNull();
		expect(tamper((m) => Object.assign(m, { seed: 'x' }))).toBeNull();
		expect(tamper((m) => Object.assign(m, { seed: m.seed + 1 }))).toBeNull();
		expect(tamper((m) => (m.current.hands.player[0] = m.current.hands.franz[0]))).toBeNull();
		expect(
			tamper((m) => {
				const [a, b] = [m.current.hands.player[0], m.current.hands.franz[0]];
				m.current.hands.player[0] = b;
				m.current.hands.franz[0] = a;
			})
		).toBeNull();
		expect(tamper((m) => (m.current.multiplier = 4))).toBeNull();
		expect(tamper((m) => m.log.pop())).toBeNull();
		expect(tamper((m) => (m.log[0] = { seat: 'resi', action: { type: 'pass' } }))).toBeNull();
		expect(tamper((m) => (m.remaining.player = 3))).toBeNull();
		expect(tamper((m) => (m.games[0].value += 1))).toBeNull();
		expect(tamper((m) => (m.games[0].written.player += 1))).toBeNull();
		expect(tamper((m) => (m.winners = ['player']))).toBeNull();
		expect(tamper((m) => (m.bummal.resi = 2))).toBeNull();
		expect(tamper((m) => (m.resigned = true))).toBeNull();
		expect(tamper((m) => Object.assign(m, { current: null }))).toBeNull();
		expect(tamper((m) => Object.assign(m, { log: 'x' }))).toBeNull();
		expect(tamper((m) => m.games.push(m.games[0]))).toBeNull();
	});

	it('validates recorded results', () => {
		expect(isValidResult(result('player', true, 24))).toBe(true);
		expect(isValidResult({ ...result('player', true, 24), value: 25 })).toBe(false);
		expect(isValidResult({ ...result('player', true, 24), baseValue: 23, value: 23 })).toBe(false);
		expect(isValidResult({ ...result('player', true, 24), defenders: ['resi', 'franz'] })).toBe(
			false
		);
		expect(isValidResult({ ...result('player', true, 24), multiplier: 2, value: 48 })).toBe(false);
		expect(isValidResult(null)).toBe(false);
	});
});
