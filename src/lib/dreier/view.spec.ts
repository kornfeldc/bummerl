import { describe, expect, it } from 'vitest';
import { sameCard, type Card } from '$lib/schnapsen/cards';
import { mulberry32, shuffle } from '$lib/schnapsen/random';
import {
	applyAction,
	legalActions,
	newGame,
	openingEvents,
	type GameEvent,
	type GameState
} from './game';
import { SEATS, type Seat } from './rules';
import {
	act,
	bid,
	biddingGame,
	card,
	cards,
	keys,
	pass,
	playPosition,
	randomAction,
	run,
	stackedGame
} from './test-utils';
import { eventsFor, viewFor } from './view';

/** Plays `moves` random legal actions from a fresh deal. */
function randomState(seed: number, moves: number): GameState {
	const rng = mulberry32(seed);
	let state = newGame({ seed, dealer: SEATS[seed % 3] });
	for (let i = 0; i < moves && !state.result; i++) {
		const { seat, action } = randomAction(state, rng);
		state = applyAction(state, seat, action).state;
	}
	return state;
}

/**
 * The same public situation with different hidden cards: the other hands (but the turned-up card),
 * the stock, the face-down talon and another declarer's discards are reshuffled among themselves.
 */
function rearrangeHidden(state: GameState, viewer: Seat, seed: number): GameState {
	const fixed = (c: Card) => state.turnedUp !== null && sameCard(c, state.turnedUp);
	const others = SEATS.filter((seat) => seat !== viewer);
	const hiddenDiscards = state.declarer === viewer ? [] : state.discards;
	const pool = shuffle(
		[
			...others.flatMap((seat) => state.hands[seat].filter((c) => !fixed(c))),
			...state.stock,
			...state.talon,
			...hiddenDiscards
		],
		mulberry32(seed)
	);
	let next = 0;
	const take = (n: number) => pool.slice(next, (next += n));
	const hands = { ...state.hands };
	for (const seat of others) {
		const kept = state.hands[seat].filter(fixed);
		hands[seat] = [...kept, ...take(state.hands[seat].length - kept.length)];
	}
	return {
		...state,
		hands,
		stock: take(state.stock.length),
		talon: take(state.talon.length),
		discards: state.declarer === viewer ? state.discards : take(state.discards.length)
	};
}

describe('viewFor', () => {
	it('never depends on other hands, the talon, the stock or others’ discards', () => {
		let compared = 0;
		let changed = 0;
		for (let seed = 1; seed <= 240; seed++) {
			const state = randomState(seed, seed % 40);
			for (const seat of SEATS) {
				const other = rearrangeHidden(state, seat, seed * 31 + 7);
				if (JSON.stringify(other) !== JSON.stringify(state)) changed++;
				expect(viewFor(other, seat)).toEqual(viewFor(state, seat));
				compared++;
			}
		}
		expect(compared).toBe(720);
		expect(changed).toBeGreaterThan(500);
	});

	it('keeps card counting consistent and legal actions identical to the engine', () => {
		for (let seed = 1; seed <= 200; seed++) {
			const state = randomState(seed, seed % 45);
			for (const seat of SEATS) {
				const view = viewFor(state, seat);
				expect(view.legalActions).toEqual(legalActions(state, seat));
				const hiddenSlots =
					SEATS.filter((s) => s !== seat).reduce((n, s) => n + state.hands[s].length, 0) +
					state.stock.length +
					state.talon.length +
					(state.declarer === seat ? 0 : state.discards.length);
				expect(view.unseen).toHaveLength(hiddenSlots);
				expect(view.unseen.some((c) => view.hand.some((h) => sameCard(c, h)))).toBe(false);
				expect(view.unseen.length + view.hand.length + view.played.length).toBe(
					20 - (state.declarer === seat ? state.discards.length : 0)
				);
				const json = JSON.stringify(view);
				expect(json).not.toContain('"seed"');
				expect(Object.keys(view)).not.toContain('hands');
				expect(Object.keys(view)).not.toContain('stock');
				expect(Object.keys(view)).not.toContain('talon');
			}
		}
	});

	it('shows only the first 3 cards in the trump phase', () => {
		const state = newGame({ seed: 9, dealer: 'franz' });
		const view = viewFor(state, 'resi');
		expect(view.role).toBe('vorhand');
		expect(view.hand).toHaveLength(3);
		expect(view.handCounts).toEqual({ player: 3, franz: 3, resi: 3 });
		expect(view.stockCount).toBe(11);
		expect(view.talonCount).toBe(0);
		expect(view.unseen).toHaveLength(17);
		expect(view.legalActions.length).toBeGreaterThanOrEqual(5);
		expect(viewFor(state, 'player').legalActions).toEqual([]);
	});

	it('shows the talon and the discards to the declarer only', () => {
		const deal = {
			dealer: 'resi' as const,
			hands: {
				player: 'hA h10 hK sA s10 sK',
				franz: 'gA g10 gK eA e10 eK',
				resi: 'hO hU sO sU gO gU'
			},
			talon: 'eO eU',
			trump: 'herz' as const
		};
		const taken = act(biddingGame(deal), ['player', pass], ['franz', bid('gang')], ['resi', pass]);
		expect(viewFor(taken, 'franz').takenTalon).toEqual(cards('eO eU'));
		expect(viewFor(taken, 'franz').hand).toHaveLength(8);
		expect(viewFor(taken, 'player').takenTalon).toBeNull();
		expect(viewFor(taken, 'player').talonTaken).toBe(true);
		expect(viewFor(taken, 'player').talonCount).toBe(0);
		expect(viewFor(taken, 'player').handCounts.franz).toBe(8);

		const discarded = act(taken, ['franz', { type: 'discard', cards: [card('gA'), card('eO')] }]);
		expect(viewFor(discarded, 'franz').discards).toEqual(cards('gA eO'));
		expect(keys(viewFor(discarded, 'franz').unseen)).not.toContain('gruen-A');
		expect(viewFor(discarded, 'resi').discards).toBeNull();
		expect(viewFor(discarded, 'resi').discardCount).toBe(2);
		expect(keys(viewFor(discarded, 'resi').unseen)).toContain('gruen-A');
	});

	it('combines the defenders’ tricks and Augen and shows both sides’ first tricks', () => {
		const state = playPosition({
			dealer: 'resi',
			declarer: 'player',
			contract: 'normal',
			tricks: [
				{ leader: 'player', cards: 'sK sA s10' },
				{ leader: 'franz', cards: 'gO gA gK' },
				{ leader: 'resi', cards: 'eK hA eO' }
			],
			hands: { player: 'h10 sO gU', franz: 'hU sU g10', resi: 'hK hO eU' },
			dead: 'e10 eA',
			announcements: { resi: [{ suit: 'herz', points: 40 }] }
		});
		const franz = viewFor(state, 'franz');
		expect(franz.side).toBe('defenders');
		expect(franz.partner).toBe('resi');
		expect(franz.sideTricks.map((t) => t.index)).toEqual([0, 1]);
		expect(franz.sideScore).toEqual({
			tricks: 2,
			trickPoints: 43,
			announced: 40,
			pending: 0,
			total: 83
		});
		expect(franz.firstTricks.declarer?.index).toBe(2);
		expect(franz.trickCounts).toEqual({ player: 1, franz: 1, resi: 1 });
		expect(franz.announcements.resi).toEqual([{ suit: 'herz', points: 40, counted: true }]);

		const player = viewFor(state, 'player');
		expect(player.side).toBe('declarer');
		expect(player.partner).toBeNull();
		expect(player.sideTricks.map((t) => t.index)).toEqual([2]);
		expect(player.sideScore?.total).toBe(18);
		expect(player.firstTricks.defenders?.index).toBe(0);
		expect(player.played).toHaveLength(9);
		expect(player.contractTrump).toBe('herz');
	});
});

describe('eventsFor', () => {
	const deal = {
		dealer: 'resi' as const,
		hands: {
			player: 'hA h10 hK sA s10 sK',
			franz: 'gA g10 gK eA e10 eK',
			resi: 'hO hU sO sU gO gU'
		},
		talon: 'eO eU'
	};

	it('hides the other packets of the deal; the turned-up card stays visible', () => {
		const game = stackedGame(deal);
		const [opening] = eventsFor(openingEvents(game), 'franz');
		expect(opening).toEqual({
			type: 'dealt',
			round: 1,
			turnedUp: null,
			packets: [
				{ seat: 'player', cards: [null, null, null] },
				{ seat: 'franz', cards: cards('gA g10 gK') },
				{ seat: 'resi', cards: [null, null, null] }
			]
		});
		const { events } = run(game, ['player', { type: 'turnUp' }]);
		const seen = eventsFor(events, 'franz');
		expect(seen[0]).toEqual(events[0]);
		const dealt = seen.find((e) => e.type === 'dealt');
		expect(dealt).toMatchObject({
			packets: [
				{ seat: 'player', cards: [card('sA'), null, null] },
				{ seat: 'franz', cards: cards('eA e10 eK') },
				{ seat: 'resi', cards: [null, null, null] }
			]
		});
	});

	it('hides the talon and the discards from everyone but the declarer', () => {
		const start = biddingGame({ ...deal, trump: 'herz' });
		const { events } = run(
			start,
			['player', pass],
			['franz', bid('gang')],
			['resi', pass],
			['franz', { type: 'discard', cards: [card('gA'), card('eO')] }]
		);
		const forFranz = eventsFor(events, 'franz');
		const forResi = eventsFor(events, 'resi');
		const find = (list: GameEvent[], type: GameEvent['type']) => list.find((e) => e.type === type);
		expect(find(forFranz, 'talonTaken')).toEqual({
			type: 'talonTaken',
			seat: 'franz',
			cards: cards('eO eU')
		});
		expect(find(forResi, 'talonTaken')).toEqual({
			type: 'talonTaken',
			seat: 'franz',
			cards: [null, null]
		});
		expect(find(forFranz, 'discarded')).toMatchObject({ cards: cards('gA eO') });
		expect(find(forResi, 'discarded')).toMatchObject({ cards: [null, null] });
		expect(find(forResi, 'bid')).toEqual(find(events, 'bid'));
	});

	it('never shows a seat a card it may not know, in hundreds of random games', () => {
		for (let seed = 1; seed <= 150; seed++) {
			const rng = mulberry32(seed);
			let state = newGame({ seed, dealer: SEATS[seed % 3] });
			const events: GameEvent[] = [...openingEvents(state)];
			while (state.result === null) {
				const { seat, action } = randomAction(state, rng);
				const outcome = applyAction(state, seat, action);
				events.push(...outcome.events);
				state = outcome.state;
			}
			for (const seat of SEATS) {
				for (const event of eventsFor(events, seat)) {
					if (event.type === 'dealt') {
						for (const packet of event.packets) {
							const visible = packet.cards.filter((c) => c !== null);
							if (packet.seat === seat) continue;
							const allowed = visible.every((c) => event.turnedUp && sameCard(c, event.turnedUp));
							expect(allowed).toBe(true);
						}
					}
					if ((event.type === 'talonTaken' || event.type === 'discarded') && event.seat !== seat) {
						expect(event.cards).toEqual([null, null]);
					}
				}
			}
		}
	});
});
