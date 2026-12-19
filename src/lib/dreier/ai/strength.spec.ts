import { describe, expect, it } from 'vitest';
import type { Level } from '$lib/schnapsen/match';
import { deriveSeed, mulberry32 } from '$lib/schnapsen/random';
import { applyAction, newGame, type GameState } from '../game';
import { SEATS, type Seat } from '../rules';
import { act, bid, biddingGame, pass, playPosition } from '../test-utils';
import { viewFor } from '../view';
import { chooseDreierAction } from './index';

/**
 * A small duplicate tournament: every deal is played three times so the tested level sits in each
 * seat once, against two `opponent` players. Returns the average points written per game by the
 * tested level minus the average of its opponents.
 */
function tournament(level: Level, opponent: Level, deals: number): number {
	let margin = 0;
	for (let deal = 0; deal < deals; deal++) {
		const seed = deriveSeed(2026, deal);
		for (const seat of SEATS) {
			const rng = mulberry32(deriveSeed(seed, SEATS.indexOf(seat)));
			let state = newGame({ seed, dealer: SEATS[deal % 3] });
			while (state.result === null) {
				const turn = state.turn as Seat;
				const who = turn === seat ? level : opponent;
				const view = viewFor(state, turn);
				// The minimum sample counts keep the test fast and fully seeded.
				const action = chooseDreierAction(view, who, rng, { timeLimitMs: 0 });
				state = applyAction(state, turn, action).state;
			}
			const written = state.result.written;
			const others = SEATS.filter((s) => s !== seat);
			margin += written[seat] - (written[others[0]] + written[others[1]]) / 2;
		}
	}
	return margin / (deals * 3);
}

describe('strength', () => {
	it('schwer clearly outscores leicht', () => {
		expect(tournament('schwer', 'leicht', 20)).toBeGreaterThan(1);
	}, 30000);

	it('mittel outscores leicht', () => {
		expect(tournament('mittel', 'leicht', 20)).toBeGreaterThan(0.5);
	}, 30000);
});

/** Heavy decisions: many bids alive, a discard with raises, Kontra against a bid, an early lead. */
function heavyViews() {
	const deal = {
		dealer: 'player' as Seat,
		trump: 'herz' as const,
		hands: {
			franz: 'hA h10 hK sA gA eO',
			resi: 'sK sO sU gO gU eU',
			player: 'eA e10 eK g10 gK hU'
		},
		talon: 'hO s10'
	};
	const bidding = biddingGame(deal);
	const discard = act(
		bidding,
		['franz', pass],
		['resi', pass],
		['player', pass],
		['franz', { type: 'takeTalon' }]
	);
	const kontra = act(
		biddingGame({
			...deal,
			hands: {
				franz: 'hU sU gU eU sO gO',
				resi: 'hA h10 sA s10 gA eA',
				player: 'hK hO sK gK g10 e10'
			},
			talon: 'eK eO'
		}),
		['franz', bid('bettler', true)],
		['resi', pass],
		['player', pass]
	);
	const play: GameState = playPosition({
		dealer: 'player',
		declarer: 'franz',
		contract: 'normal',
		trump: 'herz',
		hands: deal.hands,
		dead: deal.talon
	});
	return [
		{ state: bidding, seat: 'franz' as Seat },
		{ state: discard, seat: 'franz' as Seat },
		{ state: kontra, seat: 'resi' as Seat },
		{ state: play, seat: 'franz' as Seat }
	];
}

describe('speed', () => {
	it('decides within its time budget (generous bounds against noisy machines)', () => {
		const limits: Record<'mittel' | 'schwer', number> = { mittel: 1000, schwer: 2000 };
		for (const level of ['mittel', 'schwer'] as const) {
			let worst = 0;
			for (const { state, seat } of heavyViews()) {
				expect(state.turn).toBe(seat);
				const view = viewFor(state, seat);
				const start = performance.now();
				const action = chooseDreierAction(view, level, mulberry32(4));
				worst = Math.max(worst, performance.now() - start);
				expect(view.legalActions).toContainEqual(action);
			}
			expect(worst).toBeLessThan(limits[level]);
		}
	}, 30000);
});
