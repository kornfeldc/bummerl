import { describe, expect, it } from 'vitest';
import { ALL_CARDS, cardKey, type Card } from '$lib/schnapsen/cards';
import { mulberry32, shuffle } from '$lib/schnapsen/random';
import {
	applyAction,
	bidOptions,
	cardsInGame,
	deckSeed,
	IllegalActionError,
	isLegalAction,
	legalActions,
	newGame,
	openingEvents,
	raiseOptions,
	type Action,
	type GameState
} from './game';
import type { Seat } from './rules';
import {
	act,
	bid,
	biddingGame,
	card,
	cards,
	keys,
	pass,
	run,
	stackedGame,
	type StackSpec
} from './test-utils';

function expectIllegal(state: GameState, seat: Seat, action: Action, code: string) {
	let error: unknown = null;
	try {
		applyAction(state, seat, action);
	} catch (caught) {
		error = caught;
	}
	expect(error).toBeInstanceOf(IllegalActionError);
	expect((error as IllegalActionError).code).toBe(code);
	expect(isLegalAction(state, seat, action)).toBe(false);
}

const unique = (state: GameState) => new Set(cardsInGame(state).map(cardKey)).size;

/** Dealer Resi: Vorhand is the player, Mittelhand Franz, Hinterhand Resi. */
const BASE: StackSpec = {
	dealer: 'resi',
	hands: {
		player: 'hA h10 hK sA s10 sK',
		franz: 'gA g10 gK eA e10 eK',
		resi: 'hO hU sO sU gO gU'
	},
	talon: 'eO eU'
};

const bidding = () => biddingGame({ ...BASE, trump: 'herz' });
const contractsOf = (actions: Action[]) =>
	actions.flatMap((a) => (a.type === 'bid' ? [`${a.contract}${a.withoutTalon ? '+' : ''}`] : []));

describe('deal', () => {
	it('deals 3 each from Vorhand, then after trump the talon and 3 more each', () => {
		const seed = 2024;
		const deck = shuffle(ALL_CARDS, mulberry32(seed));
		const game = newGame({ seed, dealer: 'player' });
		expect(game.roles).toEqual({ vorhand: 'franz', mittelhand: 'resi', hinterhand: 'player' });
		expect(game.phase).toBe('trump');
		expect(game.turn).toBe('franz');
		expect(game.hands.franz).toEqual(deck.slice(0, 3));
		expect(game.hands.resi).toEqual(deck.slice(3, 6));
		expect(game.hands.player).toEqual(deck.slice(6, 9));
		expect(game.stock).toEqual(deck.slice(9));
		expect(unique(game)).toBe(20);

		const { state, events } = run(game, ['franz', { type: 'chooseTrump', suit: 'gruen' }]);
		expect(state.trump).toBe('gruen');
		expect(state.turnedUp).toBeNull();
		expect(state.talon).toEqual(deck.slice(9, 11));
		expect(state.hands.franz).toEqual([...deck.slice(0, 3), ...deck.slice(11, 14)]);
		expect(state.hands.resi).toEqual([...deck.slice(3, 6), ...deck.slice(14, 17)]);
		expect(state.hands.player).toEqual([...deck.slice(6, 9), ...deck.slice(17, 20)]);
		expect(state.stock).toEqual([]);
		expect(state.phase).toBe('bidding');
		expect(state.turn).toBe('franz');
		expect(events.map((e) => e.type)).toEqual(['trumpNamed', 'talonDealt', 'dealt']);
		expect(events[2]).toMatchObject({ type: 'dealt', round: 2, turnedUp: null });
		expect(unique(state)).toBe(20);
	});

	it('is deterministic per seed and dealer', () => {
		expect(newGame({ seed: 5, dealer: 'resi' })).toEqual(newGame({ seed: 5, dealer: 'resi' }));
		expect(newGame({ seed: 5, dealer: 'resi' }).hands).not.toEqual(
			newGame({ seed: 6, dealer: 'resi' }).hands
		);
	});

	it('announces the first packets as opening events', () => {
		const game = stackedGame(BASE);
		const [event] = openingEvents(game);
		expect(event).toEqual({
			type: 'dealt',
			round: 1,
			turnedUp: null,
			packets: [
				{ seat: 'player', cards: cards('hA h10 hK') },
				{ seat: 'franz', cards: cards('gA g10 gK') },
				{ seat: 'resi', cards: cards('hO hU sO') }
			]
		});
		expect(openingEvents(bidding())).toEqual([]);
	});
});

describe('trump', () => {
	it('Vorhand names any of the four suits', () => {
		const game = stackedGame(BASE);
		const trumpActions = legalActions(game, 'player');
		expect(trumpActions).toEqual([
			{ type: 'chooseTrump', suit: 'herz' },
			{ type: 'chooseTrump', suit: 'schelle' },
			{ type: 'chooseTrump', suit: 'gruen' },
			{ type: 'chooseTrump', suit: 'eichel' },
			{ type: 'turnUp' }
		]);
		expect(legalActions(game, 'franz')).toEqual([]);
		expect(act(game, ['player', { type: 'chooseTrump', suit: 'eichel' }]).trump).toBe('eichel');
		expectIllegal(game, 'franz', { type: 'chooseTrump', suit: 'herz' }, 'notYourTurn');
		expectIllegal(game, 'player', pass, 'wrongPhase');
	});

	it('turning up shows the first card of Vorhand’s second packet; it stays in his hand', () => {
		const { state, events } = run(stackedGame(BASE), ['player', { type: 'turnUp' }]);
		expect(state.turnedUp).toEqual(card('sA'));
		expect(state.trump).toBe('schelle');
		expect(state.hands.player).toContainEqual(card('sA'));
		expect(events[0]).toEqual({
			type: 'trumpTurnedUp',
			seat: 'player',
			card: card('sA'),
			suit: 'schelle'
		});
		expect(events[2]).toMatchObject({ type: 'dealt', round: 2, turnedUp: card('sA') });
	});

	it('allows a redeal only with three Unter in the first packet', () => {
		const unter: StackSpec = {
			dealer: 'resi',
			hands: {
				player: 'hU sU gU hA h10 hK',
				franz: 'sA s10 sK gA g10 gK',
				resi: 'eA e10 eK eO hO sO'
			},
			talon: 'gO eU'
		};
		const game = stackedGame(unter);
		expect(legalActions(game, 'player')).toContainEqual({ type: 'redeal' });
		const { state, events } = run(game, ['player', { type: 'redeal' }]);
		const deck = shuffle(ALL_CARDS, mulberry32(deckSeed(game.seed, 1)));
		expect(state.redeals).toBe(1);
		expect(state.dealer).toBe('resi');
		expect(state.phase).toBe('trump');
		expect(state.turn).toBe('player');
		expect(state.hands.player).toEqual(deck.slice(0, 3));
		expect(state.stock).toEqual(deck.slice(9));
		expect(state.moves).toBe(1);
		expect(events.map((e) => e.type)).toEqual(['redealt', 'dealt']);
		expect(unique(state)).toBe(20);

		expect(legalActions(stackedGame(BASE), 'player')).not.toContainEqual({ type: 'redeal' });
		expectIllegal(stackedGame(BASE), 'player', { type: 'redeal' }, 'cannotRedeal');
		// Three Unter, but the third arrives in the second packet: no redeal.
		const late = stackedGame({
			...unter,
			hands: { ...unter.hands, player: 'hU sU hA gU h10 hK' }
		});
		expectIllegal(late, 'player', { type: 'redeal' }, 'cannotRedeal');
	});
});

describe('bidding', () => {
	it('starts with Vorhand; Vorhand-only contracts are offered to Vorhand only', () => {
		const state = bidding();
		expect(state.turn).toBe('player');
		const vorhand = contractsOf(legalActions(state, 'player'));
		expect(vorhand).toContain('schnapser');
		expect(vorhand).toContain('bauernschnapser');
		expect(vorhand).toContain('herrenschnapser');
		// Ohne Talon needs all five trumps.
		expect(vorhand).not.toContain('herrenschnapser+');
		expect(vorhand).not.toContain('kontraschnapser');
		expect(vorhand).not.toContain('kontrabauernschnapser');
		expect(vorhand).not.toContain('normal');
		expect(legalActions(state, 'player').at(-1)).toEqual(pass);

		const afterPass = act(state, ['player', pass]);
		expect(afterPass.turn).toBe('franz');
		const mittelhand = contractsOf(legalActions(afterPass, 'franz'));
		expect(mittelhand).toContain('kontraschnapser');
		expect(mittelhand).toContain('kontrabauernschnapser+');
		expect(mittelhand).not.toContain('schnapser');
		expect(mittelhand).not.toContain('herrenschnapser');
		expectIllegal(afterPass, 'franz', bid('schnapser'), 'cannotBid');
		expectIllegal(afterPass, 'franz', bid('normal'), 'cannotBid');
	});

	it('offers Ass-Bettler only to a hand with an Ass', () => {
		const state = act(bidding(), ['player', pass], ['franz', pass]);
		expect(contractsOf(legalActions(state, 'resi'))).not.toContain('assBettler');
		expect(contractsOf(legalActions(state, 'resi'))).toContain('bettler');
		expectIllegal(state, 'resi', bid('assBettler'), 'needsAss');
		expect(contractsOf(legalActions(bidding(), 'player'))).toContain('assBettler');
	});

	it('only lets bids through that beat the highest bid', () => {
		const state = act(bidding(), ['player', bid('gang')]);
		const options = contractsOf(bidOptions(state, 'franz'));
		expect(options).not.toContain('bettler+');
		expect(options).not.toContain('gang');
		expect(options).toContain('gang+');
		expect(options).toContain('zehnerloch');
		expectIllegal(state, 'franz', bid('gang'), 'bidTooLow');
		expectIllegal(state, 'franz', bid('bettler', true), 'bidTooLow');
	});

	it('lets a higher-priority seat take over an equal bid, and ohne Talon beat mit Talon', () => {
		let state = act(bidding(), ['player', bid('bettler')], ['franz', bid('gang')], ['resi', pass]);
		expect(state.turn).toBe('player');
		state = act(state, ['player', bid('gang')]);
		expect(state.highestBid).toEqual({ seat: 'player', contract: 'gang', withoutTalon: false });
		expect(state.turn).toBe('franz');
		state = act(state, ['franz', bid('gang', true)]);
		state = act(state, ['player', bid('gang', true)]);
		const { state: end, events } = run(state, ['franz', pass]);
		expect(end.declarer).toBe('player');
		expect(end.contract).toBe('gang');
		expect(end.withoutTalon).toBe(true);
		expect(end.auction.map((e) => [e.seat, e.contract, e.withoutTalon])).toEqual([
			['player', 'bettler', false],
			['franz', 'gang', false],
			['resi', null, false],
			['player', 'gang', false],
			['franz', 'gang', true],
			['player', 'gang', true],
			['franz', null, false]
		]);
		expect(events.map((e) => e.type)).toEqual(['passed', 'auctionWon', 'contractFixed']);
		// Ohne Talon: the talon stays on the table and nothing can be raised.
		expect(end.talon).toHaveLength(2);
		expect(end.phase).toBe('kontra');
		expect(end.turn).toBe('franz');
	});

	it('skips players who passed; they are out for this game', () => {
		let state = act(bidding(), ['player', pass], ['franz', bid('bettler')], ['resi', bid('gang')]);
		expect(state.turn).toBe('franz');
		expect(legalActions(state, 'player')).toEqual([]);
		state = act(state, ['franz', pass]);
		expect(state.declarer).toBe('resi');
		expect(state.contract).toBe('gang');
	});

	it('ends as soon as everyone but the highest bidder passed', () => {
		const state = act(bidding(), ['player', pass], ['franz', pass], ['resi', bid('gang')]);
		expect(state.declarer).toBe('resi');
		expect(state.phase).toBe('discard');
		const other = act(bidding(), ['player', bid('bettler')], ['franz', pass], ['resi', pass]);
		expect(other.declarer).toBe('player');
		expect(other.phase).toBe('discard');
	});

	it('makes Vorhand the declarer of the Normalspiel when all three pass', () => {
		const { state, events } = run(bidding(), ['player', pass], ['franz', pass], ['resi', pass]);
		expect(state.declarer).toBe('player');
		expect(state.contract).toBe('normal');
		expect(state.phase).toBe('talon');
		expect(state.turn).toBe('player');
		expect(legalActions(state, 'player')).toEqual([{ type: 'takeTalon' }, { type: 'skipTalon' }]);
		expect(events.at(-1)).toEqual({ type: 'allPassed', seat: 'player' });
	});
});

describe('talon, discarding and raising', () => {
	const allPassed = () => act(bidding(), ['player', pass], ['franz', pass], ['resi', pass]);

	it('ohne Talon after all passed: Normalspiel +1, no raise, the talon stays', () => {
		const { state, events } = run(allPassed(), ['player', { type: 'skipTalon' }]);
		expect(state.withoutTalon).toBe(true);
		expect(state.contract).toBe('normal');
		expect(state.talon).toEqual(cards('eO eU'));
		expect(state.hands.player).toHaveLength(6);
		expect(state.phase).toBe('kontra');
		expect(events.map((e) => e.type)).toEqual(['talonSkipped', 'contractFixed']);
	});

	it('taking the talon gives 8 cards, then exactly 2 are discarded face down', () => {
		const { state, events } = run(allPassed(), ['player', { type: 'takeTalon' }]);
		expect(state.hands.player).toHaveLength(8);
		expect(state.takenTalon).toEqual(cards('eO eU'));
		expect(state.talon).toEqual([]);
		expect(state.phase).toBe('discard');
		expect(events).toEqual([{ type: 'talonTaken', seat: 'player', cards: cards('eO eU') }]);
		const discards = legalActions(state, 'player');
		expect(discards).toHaveLength(28);
		expect(discards.every((a) => a.type === 'discard')).toBe(true);

		const discard: Action = { type: 'discard', cards: [card('hA'), card('eO')] };
		const after = act(state, ['player', discard]);
		expect(after.discards).toEqual(cards('hA eO'));
		expect(keys(after.hands.player)).toEqual(keys(cards('h10 hK sA s10 sK eU')));
		expect(after.phase).toBe('raise');
		expect(unique(after)).toBe(20);

		expectIllegal(
			state,
			'player',
			{ type: 'discard', cards: [card('hA'), card('hA')] },
			'invalidDiscard'
		);
		expectIllegal(
			state,
			'player',
			{ type: 'discard', cards: [card('hA'), card('gA')] },
			'invalidDiscard'
		);
	});

	it('Vorhand may raise the Normalspiel to any contract his seat may bid', () => {
		let state = act(allPassed(), ['player', { type: 'takeTalon' }]);
		state = act(state, ['player', { type: 'discard', cards: [card('eO'), card('eU')] }]);
		expect(raiseOptions(state)).toEqual([
			'bettler',
			'assBettler',
			'schnapser',
			'gang',
			'zehnerloch',
			'bauernschnapser'
		]);
		const { state: raised, events } = run(state, [
			'player',
			{ type: 'raise', contract: 'schnapser' }
		]);
		expect(raised.contract).toBe('schnapser');
		expect(raised.withoutTalon).toBe(false);
		expect(events.map((e) => e.type)).toEqual(['raised', 'contractFixed']);
		expect(events[0]).toEqual({
			type: 'raised',
			seat: 'player',
			from: 'normal',
			contract: 'schnapser'
		});
		expectIllegal(state, 'player', { type: 'raise', contract: 'kontraschnapser' }, 'cannotRaise');
		expectIllegal(state, 'player', { type: 'raise', contract: 'herrenschnapser' }, 'needsFullSuit');
	});

	it('a declarer mit Talon takes it, discards, then raises only to a higher base value', () => {
		const declared = act(bidding(), ['player', pass], ['franz', bid('bettler')], ['resi', pass]);
		expect(declared.declarer).toBe('franz');
		expect(declared.hands.franz).toHaveLength(8);
		expect(declared.turn).toBe('franz');
		const state = act(declared, ['franz', { type: 'discard', cards: [card('eO'), card('eU')] }]);
		expect(raiseOptions(state)).toEqual([
			'assBettler',
			'gang',
			'zehnerloch',
			'kontraschnapser',
			'kontrabauernschnapser'
		]);
		expectIllegal(state, 'franz', { type: 'raise', contract: 'farbenringerl' }, 'needsFullSuit');
		expect(legalActions(state, 'franz')[0]).toEqual({ type: 'keep' });
		const kept = run(state, ['franz', { type: 'keep' }]);
		expect(kept.state.contract).toBe('bettler');
		expect(kept.events.map((e) => e.type)).toEqual(['kept', 'contractFixed']);
		expect(kept.state.phase).toBe('kontra');

		const gang = act(state, ['franz', { type: 'raise', contract: 'gang' }]);
		expect(gang.contract).toBe('gang');
		expect(gang.phase).toBe('kontra');
	});

	it('raising to Ass-Bettler needs an Ass in the hand', () => {
		const declared = act(bidding(), ['player', pass], ['franz', bid('bettler')], ['resi', pass]);
		const state = act(declared, ['franz', { type: 'discard', cards: [card('gA'), card('eA')] }]);
		expect(raiseOptions(state)).not.toContain('assBettler');
		expectIllegal(state, 'franz', { type: 'raise', contract: 'assBettler' }, 'cannotRaise');
	});

	it('in Ass-Bettler at least one Ass must stay in the hand', () => {
		const state = act(bidding(), ['player', pass], ['franz', bid('assBettler')], ['resi', pass]);
		const both: Action = { type: 'discard', cards: [card('gA'), card('eA')] };
		expect(legalActions(state, 'franz')).toHaveLength(27);
		expect(legalActions(state, 'franz')).not.toContainEqual(both);
		expectIllegal(state, 'franz', both, 'invalidDiscard');
		expect(
			isLegalAction(state, 'franz', { type: 'discard', cards: [card('gA'), card('g10')] })
		).toBe(true);
	});

	it('a bid ohne Talon never touches the talon', () => {
		const state = act(bidding(), ['player', pass], ['franz', bid('gang', true)], ['resi', pass]);
		expect(state.talon).toEqual(cards('eO eU'));
		expect(state.takenTalon).toEqual([]);
		expect(state.hands.franz).toHaveLength(6);
		expect(state.phase).toBe('kontra');
	});
});

/** Franz declares a Bettler mit Talon, discards eO eU and keeps it: the Kontra round starts. */
function kontraRound(contract: 'bettler' | 'gang' = 'bettler'): GameState {
	return act(
		bidding(),
		['player', pass],
		['franz', bid(contract)],
		['resi', pass],
		['franz', { type: 'discard', cards: [card('eO'), card('eU')] }],
		['franz', { type: 'keep' }]
	);
}

describe('Kontra and Re', () => {
	it('asks the defenders clockwise from the declarer, then the declarer may Re', () => {
		let state = kontraRound();
		expect(state.turn).toBe('resi');
		expect(legalActions(state, 'resi')).toEqual([{ type: 'kontra' }, { type: 'noDouble' }]);
		state = act(state, ['resi', { type: 'noDouble' }]);
		expect(state.turn).toBe('player');
		const { state: doubled, events } = run(state, ['player', { type: 'kontra' }]);
		expect(doubled.multiplier).toBe(2);
		expect(doubled.kontraBy).toBe('player');
		expect(doubled.turn).toBe('franz');
		expect(events).toEqual([{ type: 'kontra', seat: 'player', multiplier: 2 }]);
		expect(legalActions(doubled, 'franz')).toEqual([{ type: 're' }, { type: 'noDouble' }]);
		const re = run(doubled, ['franz', { type: 're' }]);
		expect(re.state.multiplier).toBe(4);
		expect(re.state.reBy).toBe('franz');
		expect(re.state.phase).toBe('play');
		expect(re.state.turn).toBe('franz');
		expect(re.events.map((e) => e.type)).toEqual(['re', 'playStarted']);
	});

	it('the first Kontra ends the defenders’ round', () => {
		let state = act(kontraRound(), ['resi', { type: 'kontra' }]);
		expect(state.turn).toBe('franz');
		expect(state.multiplier).toBe(2);
		state = act(state, ['franz', { type: 'noDouble' }]);
		expect(state.phase).toBe('play');
		expect(state.multiplier).toBe(2);
		expect(state.reBy).toBeNull();
	});

	it('plays undoubled when both defenders say Weiter', () => {
		const state = act(
			kontraRound(),
			['resi', { type: 'noDouble' }],
			['player', { type: 'noDouble' }]
		);
		expect(state.phase).toBe('play');
		expect(state.multiplier).toBe(1);
		expect(state.kontraBy).toBeNull();
	});

	it('Re only after a Kontra', () => {
		expectIllegal(kontraRound(), 'resi', { type: 're' }, 'cannotDouble');
	});

	it('is skipped for Farbenringerl, Kontrabauernschnapser and Herrenschnapser', () => {
		const discardTalon: Action = { type: 'discard', cards: [card('eO'), card('eU')] };
		// Without the full suit, the declarer loses as play would start; no Kontra round comes first.
		const ringerl = run(
			act(
				bidding(),
				['player', pass],
				['franz', bid('farbenringerl')],
				['resi', pass],
				['franz', discardTalon]
			),
			['franz', { type: 'keep' }]
		);
		expect(ringerl.events.map((e) => e.type)).toEqual([
			'kept',
			'contractFixed',
			'ringerlMissing',
			'gameOver'
		]);
		const kbs = act(
			bidding(),
			['player', pass],
			['franz', bid('kontrabauernschnapser', true)],
			['resi', pass]
		);
		expect(kbs.phase).toBe('play');
		expect(kbs.leader).toBe('player');
		const herren = run(
			act(
				bidding(),
				['player', bid('herrenschnapser')],
				['franz', pass],
				['resi', pass],
				['player', discardTalon]
			),
			['player', { type: 'keep' }]
		);
		expect(herren.events.some((e) => e.type === 'kontra' || e.type === 'noDouble')).toBe(false);
		expect(herren.state.multiplier).toBe(1);
		expect(herren.state.result?.reason).toBe('ringerlMissing');
	});
});

describe('first lead', () => {
	it('the declarer leads Bettler, Gang and the like', () => {
		const state = act(
			kontraRound('gang'),
			['resi', { type: 'noDouble' }],
			['player', { type: 'noDouble' }]
		);
		expect(state.leader).toBe('franz');
		expect(state.turn).toBe('franz');
	});

	it('Vorhand leads against the Kontraschnapser declarer', () => {
		const state = act(
			bidding(),
			['player', pass],
			['franz', bid('kontraschnapser')],
			['resi', pass],
			['franz', { type: 'discard', cards: [card('eO'), card('eU')] }],
			['franz', { type: 'keep' }],
			['resi', { type: 'noDouble' }],
			['player', { type: 'noDouble' }]
		);
		expect(state.declarer).toBe('franz');
		expect(state.leader).toBe('player');
		expect(state.turn).toBe('player');
	});

	it('Vorhand leads the Normalspiel', () => {
		const state = act(
			bidding(),
			['player', pass],
			['franz', pass],
			['resi', pass],
			['player', { type: 'skipTalon' }],
			['franz', { type: 'noDouble' }],
			['resi', { type: 'noDouble' }]
		);
		expect(state.phase).toBe('play');
		expect(state.turn).toBe('player');
	});
});

describe('illegal actions', () => {
	it('rejects unknown actions and actions out of turn or after the game', () => {
		const state = bidding();
		expectIllegal(state, 'player', { type: 'shuffle' } as unknown as Action, 'unknownAction');
		expectIllegal(state, 'player', { type: 'toString' } as unknown as Action, 'unknownAction');
		expectIllegal(state, 'resi', pass, 'notYourTurn');
		expectIllegal(state, 'player', { type: 'takeTalon' }, 'wrongPhase');
		const done = { ...state, phase: 'done' as const, turn: null };
		expectIllegal(done, 'player', pass, 'gameOver');
	});

	it('never changes the input state', () => {
		const state = bidding();
		const copy = structuredClone(state);
		act(state, ['player', bid('gang')], ['franz', pass], ['resi', pass]);
		expect(state).toEqual(copy);
		const hand: Card[] = state.hands.player;
		expect(hand).toHaveLength(6);
	});
});
