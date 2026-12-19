import { describe, expect, it } from 'vitest';
import { cardKey } from '$lib/schnapsen/cards';
import { viewFor, type GameState } from '$lib/dreier';
import {
	act,
	bid,
	biddingGame,
	card,
	pass,
	playPosition,
	stackedGame
} from '$lib/dreier/test-utils';
import {
	actionForCard,
	announceOptions,
	bidAction,
	bidChoices,
	bidValue,
	canChooseTalon,
	canRedeal,
	canTurnUp,
	contractLabel,
	discardAction,
	offersWithoutTalon,
	pickableDiscards,
	playableKeys,
	playerDecision,
	raiseChoices,
	talonNeed,
	togglePick,
	trumpSuits
} from './dreier-actions';

/** Resi deals, so you are Vorhand, Franz Mittelhand and Resi Hinterhand. */
const deal = {
	dealer: 'resi',
	hands: {
		player: 'hA hK hO s10 sK gU',
		franz: 'h10 hU sA sO gA gK',
		resi: 'g10 gO eA e10 eK eO'
	},
	talon: 'sU eU'
} as const;

const playerView = (state: GameState) => viewFor(state, 'player');

describe('trump choice', () => {
	it('offers the four suits in sort order, Aufschlagen, and no redeal without three Unter', () => {
		const view = playerView(stackedGame(deal));
		expect(playerDecision(view)).toBe('trump');
		expect(trumpSuits(view)).toEqual(['herz', 'gruen', 'schelle', 'eichel']);
		expect(canTurnUp(view)).toBe(true);
		expect(canRedeal(view)).toBe(false);
	});

	it('offers a new deal with three Unter', () => {
		const state = stackedGame({
			...deal,
			hands: {
				player: 'hU sU gU s10 sK hA',
				franz: 'h10 hK sA sO gA gK',
				resi: 'g10 gO eA e10 eK eO'
			},
			talon: 'hO eU'
		});
		expect(canRedeal(playerView(state))).toBe(true);
	});

	it('is nothing for the player while a computer is Vorhand', () => {
		const state = stackedGame({ ...deal, dealer: 'player' });
		expect(playerDecision(playerView(state))).toBeNull();
		expect(trumpSuits(playerView(state))).toEqual([]);
	});
});

describe('bidding panel', () => {
	it('lists every contract Vorhand may announce, by value, with and without the talon', () => {
		const view = playerView(biddingGame({ ...deal, trump: 'herz' }));
		expect(playerDecision(view)).toBe('bid');
		const choices = bidChoices(view);
		expect(choices.map((choice) => choice.contract)).toEqual([
			'bettler',
			'assBettler',
			'schnapser',
			'gang',
			'zehnerloch',
			'bauernschnapser',
			'farbenringerl',
			'herrenschnapser'
		]);
		// Without the full suit, Farbenringerl and Herrenschnapser are only a gamble on the talon.
		const ringerl = ['farbenringerl', 'herrenschnapser'];
		for (const choice of choices) {
			expect(choice.withTalon).toBe(true);
			expect(choice.withoutTalon).toBe(!ringerl.includes(choice.contract));
		}
		expect(choices.map((choice) => choice.value)).toEqual([4, 5, 6, 9, 10, 12, 18, 24]);
		expect(offersWithoutTalon(choices)).toBe(true);
	});

	it('leaves out Vorhand-only contracts for the others, and Ass-Bettler without an Ass', () => {
		const noAss = {
			...deal,
			hands: { ...deal.hands, resi: 'g10 gO eU e10 eK eO' },
			talon: 'sU eA'
		};
		const state = act(biddingGame({ ...noAss, trump: 'herz' }), ['player', pass], ['franz', pass]);
		const resi = viewFor(state, 'resi');
		expect(bidChoices(resi).map((choice) => choice.contract)).toEqual([
			'bettler',
			'gang',
			'zehnerloch',
			'kontraschnapser',
			'farbenringerl',
			'kontrabauernschnapser'
		]);
		// Your own view lists nothing while it is not your turn.
		expect(bidChoices(playerView(state))).toEqual([]);
	});

	it('offers the same contract ohne Talon only when that is what beats the highest bid', () => {
		const state = act(biddingGame({ ...deal, trump: 'herz' }), ['player', bid('gang')]);
		const choices = bidChoices(viewFor(state, 'franz'));
		expect(choices.map((choice) => choice.contract)).toEqual([
			'gang',
			'zehnerloch',
			'kontraschnapser',
			'farbenringerl',
			'kontrabauernschnapser'
		]);
		const gang = choices[0];
		expect(gang).toMatchObject({ withTalon: false, withoutTalon: true });
		expect(talonNeed(gang)).toBe('on');
		expect(talonNeed(choices[1])).toBe('either');
		expect(bidValue(gang, true)).toBe(10);
		expect(bidAction(choices, 'gang', false)).toBeNull();
		expect(bidAction(choices, 'gang', true)).toEqual({
			type: 'bid',
			contract: 'gang',
			withoutTalon: true
		});
		expect(bidAction(choices, 'bettler', false)).toBeNull();
	});

	it('labels contracts with the talon variant', () => {
		expect(contractLabel('gang', false)).toBe('Gang');
		expect(contractLabel('assBettler', true)).toBe('Ass-Bettler ohne Talon');
	});
});

describe('talon, discarding and raising', () => {
	it('lets Vorhand choose the talon when everyone passed', () => {
		const state = act(
			biddingGame({ ...deal, trump: 'herz' }),
			['player', pass],
			['franz', pass],
			['resi', pass]
		);
		const view = playerView(state);
		expect(playerDecision(view)).toBe('talon');
		expect(canChooseTalon(view)).toBe(true);
	});

	const discarding = () =>
		playerView(
			act(
				biddingGame({ ...deal, trump: 'herz' }),
				['player', bid('bettler')],
				['franz', pass],
				['resi', pass]
			)
		);

	it('picks at most two cards and builds the discard', () => {
		const view = discarding();
		expect(playerDecision(view)).toBe('discard');
		expect(view.hand).toHaveLength(8);
		expect(pickableDiscards(view, []).size).toBe(8);

		let picked = togglePick(view, [], 'herz-A');
		picked = togglePick(view, picked, 'eichel-U');
		expect(picked).toEqual(['herz-A', 'eichel-U']);
		expect(pickableDiscards(view, picked)).toEqual(new Set(['herz-A', 'eichel-U']));
		// A third card is not picked; tapping a picked card puts it back.
		expect(togglePick(view, picked, 'schelle-K')).toEqual(picked);
		expect(togglePick(view, picked, 'herz-A')).toEqual(['eichel-U']);

		expect(discardAction(view, ['herz-A'])).toBeNull();
		expect(discardAction(view, picked)).toEqual({
			type: 'discard',
			cards: [card('hA'), card('eU')]
		});
	});

	it('keeps an Ass in the hand for the Ass-Bettler', () => {
		const view = playerView(
			act(
				biddingGame({ ...deal, trump: 'herz' }),
				['player', bid('assBettler')],
				['franz', pass],
				['resi', pass]
			)
		);
		expect(pickableDiscards(view, []).has('herz-A')).toBe(false);
		expect(togglePick(view, [], 'herz-A')).toEqual([]);
		expect(pickableDiscards(view, ['schelle-K']).has('herz-A')).toBe(false);
	});

	it('lists the higher contracts to raise to after discarding', () => {
		const before = discarding();
		const action = discardAction(before, ['schelle-U', 'eichel-U']);
		expect(action).not.toBeNull();
		const state = act(
			biddingGame({ ...deal, trump: 'herz' }),
			['player', bid('bettler')],
			['franz', pass],
			['resi', pass],
			['player', action!]
		);
		const view = playerView(state);
		expect(playerDecision(view)).toBe('raise');
		// No five cards of one suit in hand: no raise to Farbenringerl or Herrenschnapser.
		expect(raiseChoices(view)).toEqual([
			'assBettler',
			'schnapser',
			'gang',
			'zehnerloch',
			'bauernschnapser'
		]);
	});
});

describe('Kontra and Re', () => {
	it('asks a defender for Kontra and the declarer for Re', () => {
		const fixed = act(
			biddingGame({ ...deal, trump: 'herz' }),
			['player', bid('gang', true)],
			['franz', pass],
			['resi', pass]
		);
		expect(playerDecision(viewFor(fixed, 'franz'))).toBe('kontra');
		const doubled = act(fixed, ['franz', { type: 'kontra' }]);
		expect(playerDecision(playerView(doubled))).toBe('re');
	});
});

describe('play', () => {
	const position = () =>
		playerView(
			playPosition({
				dealer: 'resi',
				declarer: 'player',
				contract: 'normal',
				trump: 'herz',
				hands: {
					player: 'hK hO sK sO gA gU',
					franz: 'h10 hU sA s10 gK gO',
					resi: 'g10 eA e10 eK eO eU'
				}
			})
		);

	it('offers the 40 first, then the 20', () => {
		const view = position();
		expect(playerDecision(view)).toBe('play');
		expect(announceOptions(view)).toEqual([
			{ suit: 'herz', points: 40 },
			{ suit: 'schelle', points: 20 }
		]);
	});

	it('plays any card plainly, or only König and Ober of the pair being announced', () => {
		const view = position();
		expect(playableKeys(view, null).size).toBe(6);
		expect(playableKeys(view, 'herz')).toEqual(new Set(['herz-K', 'herz-O']));
		expect(actionForCard(view, card('hO'), 'herz')).toEqual({
			type: 'play',
			card: card('hO'),
			announce: true
		});
		expect(actionForCard(view, card('hO'), null)).toEqual({ type: 'play', card: card('hO') });
		expect(actionForCard(view, card('gA'), 'herz')).toBeNull();
	});

	it('only allows following suit and beating the trick when possible', () => {
		const view = playerView(
			playPosition({
				dealer: 'resi',
				declarer: 'franz',
				contract: 'gang',
				hands: {
					player: 'hK hU sK gA gU eU',
					franz: 'h10 sA s10 gK gO',
					resi: 'g10 eA e10 eK eO'
				},
				leader: 'franz',
				trick: 'hO sO'
			})
		);
		expect([...playableKeys(view, null)]).toEqual([cardKey(card('hK'))]);
	});
});
