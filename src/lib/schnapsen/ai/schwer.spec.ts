import { describe, expect, it } from 'vitest';
import { applyAction, legalActions, newGame, type GameState } from '../game';
import { deriveSeed, mulberry32 } from '../random';
import type { Seat } from '../rules';
import { card, position, referenceValue } from '../test-utils';
import { viewFor } from '../view';
import { chooseComputerAction } from './index';
import { chooseAction as mittel } from './mittel';
import { chooseAction as schwer, shouldClose } from './schwer';

type Chooser = typeof schwer;

/** The computer's worst result (signed game points) when it plays `chooser` against every possible reply. */
function worstCase(state: GameState, chooser: Chooser): number {
	if (state.result) {
		return state.result.winner === 'computer' ? state.result.gamePoints : -state.result.gamePoints;
	}
	if (state.turn === 'computer') {
		const action = chooser(viewFor(state, 'computer'));
		return worstCase(applyAction(state, 'computer', action).state, chooser);
	}
	return Math.min(
		...legalActions(state, 'player').map((action) =>
			worstCase(applyAction(state, 'player', action).state, chooser)
		)
	);
}

describe('schwer: closing', () => {
	const strong = (rest: Seat) =>
		position({
			trump: 'herz',
			trumpCard: 'hU',
			talon: 'gU gO eU',
			leader: 'computer',
			hands: { computer: 'hA h10 hK hO sA', player: 's10 sK sO gK eK' },
			rest
		});

	it('closes with points and enough unbeatable cards, then announces', () => {
		const state = strong('computer');
		expect(shouldClose(viewFor(state, 'computer'))).toBe(true);
		expect(schwer(viewFor(state, 'computer'))).toEqual({ type: 'close' });
		const closed = applyAction(state, 'computer', { type: 'close' }).state;
		expect(schwer(viewFor(closed, 'computer'))).toEqual({
			type: 'play',
			card: card('hO'),
			announce: true
		});
	});

	it('does not close without points', () => {
		const state = strong('player');
		expect(shouldClose(viewFor(state, 'computer'))).toBe(false);
		expect(schwer(viewFor(state, 'computer'))).toEqual({
			type: 'play',
			card: card('hO'),
			announce: true
		});
	});
});

describe('schwer: leads only unbeatable cards', () => {
	const closedLead = (talon: string, player: string) =>
		position({
			trump: 'herz',
			trumpCard: 'hK',
			talon,
			leader: 'computer',
			closed: { by: 'computer', opponentHadTrick: true },
			hands: { computer: 'sA g10 eK sU gO', player }
		});

	it('leads an Ass only when no unseen trump can beat it', () => {
		// hU is unseen (talon), so the Schelle-Ass could be trumped: lead the cheapest card instead.
		const risky = closedLead('hU eU sO', 'eA e10 gK gU sK');
		expect(mittel(viewFor(risky, 'computer'))).toEqual({ type: 'play', card: card('sA') });
		expect(schwer(viewFor(risky, 'computer'))).toEqual({ type: 'play', card: card('sU') });
	});

	it('leads its most valuable unbeatable card', () => {
		// No trump is unseen any more: the Schelle-Ass is safe.
		const safe = position({
			trump: 'herz',
			trumpCard: 'hK',
			talon: 'gU eU sO',
			leader: 'computer',
			closed: { by: 'computer', opponentHadTrick: true },
			hands: { computer: 'g10 sA hA eK sU', player: 'eA e10 gK gO sK' }
		});
		expect(schwer(viewFor(safe, 'computer'))).toEqual({ type: 'play', card: card('sA') });
	});
});

describe('schwer: exact endgame once the talon is used up', () => {
	it('announces the 40 when that wins at once', () => {
		const state = position({
			trump: 'herz',
			leader: 'computer',
			hands: { computer: 'hK hO sU gU eU', player: 'hA h10 sA gA eA' },
			playerTricks: 's10 sK gK gO'
		});
		expect(worstCase(state, schwer)).toBe(2);
		expect(schwer(viewFor(state, 'computer'))).toMatchObject({ announce: true });
	});

	it('leads the König to force out the Ober and win Schwarz', () => {
		const state = position({
			trump: 'eichel',
			leader: 'computer',
			hands: { computer: 'hK gO sU eO sK', player: 'eA hO s10 sA e10' }
		});
		expect(referenceValue(state, 'computer')).toBe(3);
		expect(worstCase(state, schwer)).toBe(3);
		expect(schwer(viewFor(state, 'computer'))).toEqual({ type: 'play', card: card('hK') });
		expect(worstCase(state, mittel)).toBeLessThan(3);
	});

	it('finds the only winning line where leading the trump Ass loses', () => {
		const state = position({
			trump: 'schelle',
			leader: 'computer',
			hands: { computer: 'sA eU hO eK hA', player: 'hK sK e10 gA sU' },
			playerTricks: 's10 eA'
		});
		expect(referenceValue(state, 'computer')).toBe(1);
		expect(worstCase(state, schwer)).toBe(1);
		expect(worstCase(state, mittel)).toBeLessThan(0);
	});

	it('plays for Schneider instead of a single point', () => {
		const state = position({
			trump: 'eichel',
			leader: 'computer',
			hands: { computer: 'gK e10 eO hK gA', player: 'hU sU sO h10 eU' },
			playerTricks: 'hO s10 gO eK'
		});
		expect(referenceValue(state, 'computer')).toBe(2);
		expect(worstCase(state, schwer)).toBe(2);
		expect(worstCase(state, mittel)).toBeLessThan(2);
	});
});

describe('schwer: strength', () => {
	it('clearly beats leicht over 200 seeded games', () => {
		let wins = 0;
		for (let i = 0; i < 200; i++) {
			const seed = deriveSeed(777, i);
			const rng = mulberry32(seed);
			let state = newGame({ seed, dealer: i % 2 ? 'player' : 'computer' });
			while (state.result === null) {
				const seat = state.turn as Seat;
				const level = seat === 'computer' ? 'schwer' : 'leicht';
				state = applyAction(
					state,
					seat,
					chooseComputerAction(viewFor(state, seat), level, rng)
				).state;
			}
			if (state.result.winner === 'computer') wins++;
		}
		expect(wins / 200).toBeGreaterThanOrEqual(0.7);
	});
});
