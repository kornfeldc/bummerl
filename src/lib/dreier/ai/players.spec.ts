import { describe, expect, it } from 'vitest';
import { ALL_CARDS, cardKey } from '$lib/schnapsen/cards';
import { LEVELS, type Level } from '$lib/schnapsen/match';
import { mulberry32 } from '$lib/schnapsen/random';
import { type Action, type GameState } from '../game';
import { rolesFor, type ContractId, type Seat } from '../rules';
import { act, bid, biddingGame, card, pass, playPosition, stackedGame } from '../test-utils';
import { viewFor } from '../view';
import { chooseDreierAction } from './index';

/** Full sampling without a time limit: the decision depends on the seed only. */
const FULL = { timeLimitMs: Infinity };

const decide = (state: GameState, seat: Seat, level: Level, seed = 1): Action =>
	chooseDreierAction(viewFor(state, seat), level, mulberry32(seed), FULL);

const SEARCHING: Level[] = ['mittel', 'schwer'];

/**
 * Normalspiel, trump Schelle. The partner leads the trump Ass, the declarer (void in trump) threw
 * the Eichel-Unter, and the deciding defender may throw anything: the Grün-Zehner brings the
 * defenders exactly to 66. Roles: declarer = Vorhand, decider = Mittelhand, partner = Hinterhand.
 */
function schmierPosition(dealer: Seat): GameState {
	const { vorhand: declarer, mittelhand: decider, hinterhand: partner } = rolesFor(dealer);
	const hands = {} as Record<Seat, string>;
	hands[declarer] = 'hA h10 hK';
	hands[decider] = 'hU g10 gU eO';
	hands[partner] = 's10 sK sO';
	return playPosition({
		dealer,
		declarer,
		contract: 'normal',
		trump: 'schelle',
		hands,
		tricks: [
			{ leader: declarer, cards: 'e10 eA eK' },
			{ leader: decider, cards: 'gK gA gO' }
		],
		trick: 'sA eU',
		dead: 'hO sU'
	});
}

describe('defenders play for their side', () => {
	it('schmiert the Zehner on the partner computer’s sure trick', () => {
		// Dealer resi: Vorhand player (declarer), Mittelhand franz (decider), Hinterhand resi.
		const state = schmierPosition('resi');
		expect(state.turn).toBe('franz');
		expect(viewFor(state, 'franz').partner).toBe('resi');
		for (const level of SEARCHING) {
			expect(decide(state, 'franz', level)).toEqual({ type: 'play', card: card('g10') });
		}
	});

	it('schmiert the Zehner on the human partner’s sure trick', () => {
		// Dealer player: Vorhand franz (declarer), Mittelhand resi (decider), Hinterhand player.
		const state = schmierPosition('player');
		expect(state.turn).toBe('resi');
		expect(viewFor(state, 'resi').partner).toBe('player');
		for (const level of SEARCHING) {
			expect(decide(state, 'resi', level)).toEqual({ type: 'play', card: card('g10') });
		}
	});
});

describe('the declarer', () => {
	it('takes the trick that reaches 66', () => {
		// franz (Vorhand, declarer) has 50 Augen; trumping with the Herz-Ass makes 66 at once.
		const state = playPosition({
			dealer: 'player',
			declarer: 'franz',
			contract: 'normal',
			trump: 'herz',
			hands: { franz: 'hA hU eA', resi: 'h10 gO', player: 'hK gU' },
			tricks: [
				{ leader: 'franz', cards: 'sA s10 sK' },
				{ leader: 'franz', cards: 'gA g10 gK' },
				{ leader: 'franz', cards: 'eU e10 eK' }
			],
			trick: 'sO sU',
			dead: 'hO eO'
		});
		expect(state.turn).toBe('franz');
		expect(viewFor(state, 'franz').sideScore?.total).toBe(50);
		for (const level of SEARCHING) {
			expect(decide(state, 'franz', level)).toEqual({ type: 'play', card: card('hA') });
		}
	});

	it('lays a certain contract down at every level', () => {
		const state = playPosition({
			dealer: 'player',
			declarer: 'franz',
			contract: 'gang',
			trump: 'herz',
			hands: {
				franz: 'hA h10 sA s10 gA g10',
				resi: 'hK hO hU sK sO sU',
				player: 'gK gO gU eA e10 eK'
			},
			dead: 'eO eU'
		});
		expect(state.turn).toBe('franz');
		for (const level of LEVELS) {
			expect(decide(state, 'franz', level)).toEqual({ type: 'claim' });
		}
	});

	it('announces a 40 that wins the game at once', () => {
		// franz has 50 Augen; leading König or Ober of Herz (trump) with the 40 makes 90.
		const state = playPosition({
			dealer: 'player',
			declarer: 'franz',
			contract: 'normal',
			trump: 'herz',
			hands: { franz: 'hK hO eU eO', resi: 'h10 sO gO eA', player: 'hA hU sU gU' },
			tricks: [
				{ leader: 'franz', cards: 'sA s10 sK' },
				{ leader: 'franz', cards: 'gA g10 gK' }
			],
			dead: 'e10 eK'
		});
		expect(state.turn).toBe('franz');
		expect(viewFor(state, 'franz').sideScore?.total).toBe(50);
		for (const level of LEVELS) {
			const action = decide(state, 'franz', level);
			expect(action).toMatchObject({ type: 'play', announce: true });
		}
	});
});

describe('bidding', () => {
	const contractOf = (action: Action) => (action.type === 'bid' ? action.contract : null);

	it('bids the Bauernschnapser with four top trumps and side Asses (no full suit)', () => {
		const state = biddingGame({
			dealer: 'player',
			trump: 'herz',
			hands: {
				franz: 'hA h10 hK hO sA gA',
				resi: 'sK sO sU gO gU eU',
				player: 'eA e10 eK eO g10 gK'
			},
			talon: 'hU s10'
		});
		expect(state.turn).toBe('franz');
		expect(decide(state, 'franz', 'leicht')).toEqual(bid('bauernschnapser'));
		for (const level of SEARCHING) {
			// Herrenschnapser would need the fifth trump from the talon: a bad gamble.
			expect(contractOf(decide(state, 'franz', level))).toBe('bauernschnapser');
		}
	});

	it('bids Gang with top cards in every suit it holds (no full suit)', () => {
		const state = act(
			biddingGame({
				dealer: 'player',
				trump: 'eichel',
				hands: {
					franz: 'hU sU gU eO eU gO',
					resi: 'hA h10 sA s10 sK gA',
					player: 'hK hO sO g10 gK eA'
				},
				talon: 'e10 eK'
			}),
			['franz', pass]
		);
		expect(state.turn).toBe('resi');
		expect(decide(state, 'resi', 'leicht')).toEqual(bid('gang'));
		for (const level of SEARCHING) {
			expect(contractOf(decide(state, 'resi', level))).toBe('gang');
		}
	});

	it('bids Herrenschnapser with all five trumps and an Ass', () => {
		const state = biddingGame({
			dealer: 'player',
			trump: 'herz',
			hands: {
				franz: 'hA h10 hK hO hU sA',
				resi: 's10 sK sO gA g10 gK',
				player: 'sU gO gU eA e10 eK'
			},
			talon: 'eO eU'
		});
		for (const level of SEARCHING) {
			expect(contractOf(decide(state, 'franz', level))).toBe('herrenschnapser');
		}
	});

	it('bids Farbenringerl with a full side suit and an Ass', () => {
		const state = act(
			biddingGame({
				dealer: 'player',
				trump: 'eichel',
				hands: {
					franz: 'hU gU eO eU gO eK',
					resi: 'sA s10 sK sO sU hA',
					player: 'h10 hK hO gA g10 gK'
				},
				talon: 'eA e10'
			}),
			['franz', pass]
		);
		for (const level of SEARCHING) {
			expect(contractOf(decide(state, 'resi', level))).toBe('farbenringerl');
		}
	});

	it('does not gamble on the talon with four cards of a suit', () => {
		// The talon really holds the Schelle-Unter, but from resi's seat that is a 1 in 7 chance.
		const state = act(
			biddingGame({
				dealer: 'player',
				trump: 'eichel',
				hands: {
					franz: 'hU gU eO eU gO eK',
					resi: 'sA s10 sK sO hA gA',
					player: 'h10 hK hO g10 gK eA'
				},
				talon: 'sU e10'
			}),
			['franz', pass]
		);
		const options = viewFor(state, 'resi').legalActions;
		expect(options).toContainEqual(bid('farbenringerl'));
		expect(options).not.toContainEqual(bid('farbenringerl', true));
		for (const level of LEVELS) {
			expect(contractOf(decide(state, 'resi', level))).toBe('gang');
		}
	});

	it('passes with a weak hand', () => {
		const state = act(
			biddingGame({
				dealer: 'player',
				trump: 'herz',
				hands: {
					franz: 'hK hO hU sK gO eU',
					resi: 'hA sA g10 eK sO gU',
					player: 'h10 s10 sU gA gK eA'
				},
				talon: 'e10 eO'
			}),
			['franz', pass]
		);
		expect(state.turn).toBe('resi');
		for (const level of LEVELS) expect(decide(state, 'resi', level)).toEqual(pass);
	});
});

describe('talon and discard', () => {
	function discardState(contract: ContractId | null, hands: Record<Seat, string>, talon: string) {
		let state = biddingGame({ dealer: 'player', trump: 'herz', hands, talon });
		state =
			contract === null
				? act(
						state,
						['franz', pass],
						['resi', pass],
						['player', pass],
						['franz', { type: 'takeTalon' }]
					)
				: act(state, ['franz', bid(contract)], ['resi', pass], ['player', pass]);
		expect(state.phase).toBe('discard');
		return state;
	}

	it('keeps a pair when discarding in a Normalspiel', () => {
		const state = discardState(
			null,
			{
				franz: 'hA h10 hU sK sO gU',
				resi: 'sA s10 gA g10 eA e10',
				player: 'hK hO sU gK eK eO'
			},
			'eU gO'
		);
		for (const level of LEVELS) {
			const action = decide(state, 'franz', level);
			expect(action.type).toBe('discard');
			if (action.type !== 'discard') continue;
			const thrown = action.cards.map(cardKey);
			expect(thrown).not.toContain('schelle-K');
			expect(thrown).not.toContain('schelle-O');
		}
	});

	it('keeps the full suit of a Farbenringerl the talon completed', () => {
		const state = discardState(
			'farbenringerl',
			{
				franz: 'sA s10 sK sO hU gU',
				resi: 'hA h10 hK gA g10 gK',
				player: 'hO gO eK eO e10 eU'
			},
			'sU eA'
		);
		for (const level of LEVELS) {
			const action = decide(state, 'franz', level);
			expect(action.type).toBe('discard');
			if (action.type !== 'discard') continue;
			expect(action.cards.map((c) => c.suit)).not.toContain('schelle');
		}
	});

	it('keeps an Ass in an Ass-Bettler and throws its other high cards', () => {
		const state = discardState(
			'assBettler',
			{
				franz: 'sA hA hU sU gU eO',
				resi: 'h10 hK s10 sK gA g10',
				player: 'hO sO gK gO eA e10'
			},
			'eK eU'
		);
		for (const level of LEVELS) {
			const action = decide(state, 'franz', level);
			expect(action.type).toBe('discard');
			if (action.type !== 'discard') continue;
			const kept = state.hands.franz.filter(
				(c) => !action.cards.some((d) => cardKey(d) === cardKey(c))
			);
			expect(kept.some((c) => c.rank === 'A')).toBe(true);
			expect(action.cards.some((c) => c.rank === 'A')).toBe(true);
		}
	});
});

describe('Kontra and Re', () => {
	/** franz (Vorhand) plays a Normalspiel ohne Talon with a weak hand; resi defends first. */
	function weakNormal(): GameState {
		const state = act(
			biddingGame({
				dealer: 'player',
				trump: 'herz',
				hands: {
					franz: 'hU sU gU eU sO gO',
					resi: 'hA h10 hK sA s10 eA',
					player: 'hO gA g10 e10 eK sK'
				},
				talon: 'gK eO'
			}),
			['franz', pass],
			['resi', pass],
			['player', pass],
			['franz', { type: 'skipTalon' }]
		);
		expect(state.phase).toBe('kontra');
		expect(state.turn).toBe('resi');
		return state;
	}

	it('leicht never says Kontra, mittel and schwer do against a hopeless declarer', () => {
		const state = weakNormal();
		expect(decide(state, 'resi', 'leicht')).toEqual({ type: 'noDouble' });
		for (const level of SEARCHING) {
			expect(decide(state, 'resi', level)).toEqual({ type: 'kontra' });
		}
	});

	it('schwer says Kontra "auf Stand" when the declarer would win the Partie anyway', () => {
		const state = act(
			biddingGame({
				dealer: 'player',
				trump: 'herz',
				hands: {
					franz: 'hA h10 hK hO sA gA',
					resi: 'sK sO sU gO gU eU',
					player: 'eA e10 eK eO g10 gK'
				},
				talon: 'hU s10'
			}),
			['franz', pass],
			['resi', pass],
			['player', pass],
			['franz', { type: 'skipTalon' }]
		);
		const standing = { remaining: { player: 20, franz: 2, resi: 15 } };
		const view = viewFor(state, 'resi');
		const options = { ...FULL, standing };
		expect(chooseDreierAction(view, 'schwer', mulberry32(1), options)).toEqual({ type: 'kontra' });
		expect(chooseDreierAction(view, 'schwer', mulberry32(1), FULL)).toEqual({ type: 'noDouble' });
	});
});

describe('trump', () => {
	it('asks for a new deal with three Unter, else names a long suit or turns up', () => {
		const unter = trumpPhase('hU sU gU');
		for (const level of LEVELS) expect(decide(unter, 'franz', level)).toEqual({ type: 'redeal' });
		const long = trumpPhase('hA h10 sU');
		expect(decide(long, 'franz', 'leicht')).toEqual({ type: 'chooseTrump', suit: 'herz' });
		const flat = trumpPhase('hO sU gK');
		expect(decide(flat, 'franz', 'leicht')).toEqual({ type: 'turnUp' });
	});
});

/** A freshly dealt game (dealer player, Vorhand franz) whose first packet for franz is `first`. */
function trumpPhase(first: string): GameState {
	const codes = ALL_CARDS.map(
		(c) => ({ herz: 'h', schelle: 's', gruen: 'g', eichel: 'e' })[c.suit] + c.rank
	);
	const own = first.split(' ');
	const rest = codes.filter((c) => !own.includes(c));
	return stackedGame({
		dealer: 'player',
		hands: {
			franz: [...own, ...rest.slice(0, 3)].join(' '),
			resi: rest.slice(3, 9).join(' '),
			player: rest.slice(9, 15).join(' ')
		},
		talon: rest.slice(15, 17).join(' ')
	});
}
