import { describe, expect, it } from 'vitest';
import { newMatch, type GameResult, type MatchState, type Seat } from '$lib/dreier';
import { bummalMark, dreierLedger, lastDreierGameNote } from './dreier-ledger';

/** A finished game: `winners` write `value` each. */
function game(declarer: Seat, won: boolean, value: number): GameResult {
	const order: Seat[] = ['player', 'franz', 'resi'];
	const i = order.indexOf(declarer);
	const defenders: [Seat, Seat] = [order[(i + 1) % 3], order[(i + 2) % 3]];
	const winners = won ? [declarer] : [...defenders];
	const written = { player: 0, franz: 0, resi: 0 };
	for (const seat of winners) written[seat] = value;
	return {
		declarer,
		defenders,
		contract: 'gang',
		withoutTalon: false,
		multiplier: 1,
		kontraBy: null,
		reBy: null,
		won,
		reason: won ? 'allTricks' : 'defenderTrick',
		trickBy: won ? null : defenders[0],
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

describe('dreierLedger', () => {
	it('starts every column at 24', () => {
		expect(dreierLedger([])).toEqual({ player: [24], franz: [24], resi: [24] });
	});

	it('counts down the seats that write, both defenders when the declarer loses', () => {
		expect(dreierLedger([game('resi', true, 9), game('franz', false, 4)])).toEqual({
			player: [24, 20],
			franz: [24],
			resi: [24, 15, 11]
		});
	});

	it('never goes below 0', () => {
		expect(dreierLedger([game('player', true, 18), game('player', true, 18)]).player).toEqual([
			24, 6, 0
		]);
	});
});

describe('lastDreierGameNote', () => {
	it('names the last game and who wrote', () => {
		expect(lastDreierGameNote([])).toBeNull();
		expect(lastDreierGameNote([game('resi', true, 9), game('franz', false, 4)])).toBe(
			'Spiel 2 · Du und Resi schreibt je 4 Punkte'
		);
	});
});

describe('bummalMark', () => {
	const settings = { level: 'mittel', mode: 'bummerl', deck: 'doppeldeutsch' } as const;

	it('shows nothing while the Partie runs', () => {
		expect(bummalMark(newMatch(settings, 1), 'player')).toBeNull();
	});

	it('shows dots and the name for each non-winner', () => {
		const over: MatchState = {
			...newMatch(settings, 1),
			winners: ['resi'],
			bummal: { player: 1, franz: 2, resi: 0 }
		};
		expect(bummalMark(over, 'player')).toEqual({ dots: '•', name: 'Bummal' });
		expect(bummalMark(over, 'franz')).toEqual({ dots: '• •', name: 'Schneider' });
		expect(bummalMark(over, 'resi')).toBeNull();
		expect(bummalMark({ ...over, bummal: { player: 4, franz: 4, resi: 0 } }, 'franz')).toEqual({
			dots: '• • • •',
			name: 'Retourschneider'
		});
	});
});
