import { describe, expect, it } from 'vitest';
import {
	applyAction,
	bidOptions,
	cardsInGame,
	firstTricks,
	IllegalActionError,
	legalActions,
	normalValue,
	playableCards,
	raiseOptions,
	sideScore,
	type Action,
	type GameResult,
	type GameState
} from './game';
import { describeResultLine } from './match';
import type { Seat } from './rules';
import {
	act,
	bid,
	biddingGame,
	card,
	cards,
	keys,
	pass,
	play,
	playPosition,
	run
} from './test-utils';
import { cardKey } from '$lib/schnapsen/cards';

// Unless noted, Resi deals: Vorhand is the player, Mittelhand Franz, Hinterhand Resi; trump is herz.

function illegalCode(state: GameState, seat: Seat, code: string): string | null {
	try {
		applyAction(state, seat, play(code));
		return null;
	} catch (error) {
		return (error as IllegalActionError).code;
	}
}

describe('follow rules in play', () => {
	it('apply towards everyone, also the other defender', () => {
		// Normalspiel: Franz (defender) led sK; Resi (defender) must beat with sA although Franz is her partner.
		const state = playPosition({
			dealer: 'resi',
			declarer: 'player',
			contract: 'normal',
			leader: 'franz',
			trick: 'sK',
			hands: { player: 'hA h10 g10 gK gO', franz: 'hK hU eU e10', resi: 'sA sU eA eK eO' },
			tricks: [{ leader: 'player', cards: 'gA gU s10' }]
		});
		expect(state.turn).toBe('resi');
		expect(keys(playableCards(state, 'resi'))).toEqual(keys(cards('sA')));
		expect(illegalCode(state, 'resi', 'sU')).toBe('mustFollow');
		expect(illegalCode(state, 'player', 'hA')).toBe('notYourTurn');
	});

	it('no duty to trump in a Bettler', () => {
		const state = playPosition({
			dealer: 'resi',
			declarer: 'franz',
			contract: 'bettler',
			leader: 'franz',
			trick: 'sU',
			hands: { player: 'hA h10 hK gA g10 gK', franz: 'sO eA e10 eK eO', resi: 'hO hU gO gU eU sK' }
		});
		expect(keys(playableCards(state, 'resi'))).toEqual(keys(cards('sK')));
		const next = act(state, ['resi', play('sK')]);
		expect(keys(playableCards(next, 'player'))).toEqual(keys(cards('hA h10 hK gA g10 gK')));
	});

	it('the beat duty follows the Zehnerloch order', () => {
		const state = playPosition({
			dealer: 'resi',
			declarer: 'resi',
			contract: 'zehnerloch',
			leader: 'resi',
			trick: 'eK',
			hands: {
				player: 'eA e10 hA hK hO h10',
				franz: 'sA s10 sK sO sU hU',
				resi: 'gA g10 gK gO gU'
			}
		});
		expect(keys(playableCards(state, 'player'))).toEqual(keys(cards('e10')));
		expect(illegalCode(state, 'player', 'eA')).toBe('mustFollow');
	});
});

describe('20/40', () => {
	const start = () =>
		playPosition({
			dealer: 'resi',
			declarer: 'player',
			contract: 'normal',
			hands: {
				player: 'hK hO hA h10 sA gA',
				franz: 'hU s10 sK g10 gK eK',
				resi: 'sO sU gO gU eO eU'
			},
			dead: 'eA e10'
		});

	it('is offered on lead with König or Ober of a pair, 40 in trump', () => {
		const actions = legalActions(start(), 'player');
		const announcing = actions.filter((a) => a.type === 'play' && a.announce);
		expect(announcing.map((a) => (a.type === 'play' ? cardKey(a.card) : ''))).toEqual([
			'herz-K',
			'herz-O'
		]);
		const { events } = run(start(), ['player', play('hK', true)]);
		expect(events[0]).toEqual({
			type: 'announced',
			seat: 'player',
			suit: 'herz',
			points: 40,
			card: card('hK'),
			counted: false
		});
	});

	it('waits for the side’s first trick, then counts', () => {
		const { state, events } = run(
			start(),
			['player', play('hK', true)],
			['franz', play('hU')],
			['resi', play('sO')]
		);
		expect(events.map((e) => e.type)).toContain('announcementsCounted');
		expect(events.at(-1)).toEqual({ type: 'announcementsCounted', side: 'declarer', points: 40 });
		expect(sideScore(state, 'declarer')).toEqual({
			tricks: 1,
			trickPoints: 9,
			announced: 40,
			pending: 0,
			total: 49
		});
	});

	it('is not allowed when following, or in contracts without 20/40', () => {
		const following = act(start(), ['player', play('hA')]);
		expect(legalActions(following, 'franz').some((a) => a.type === 'play' && a.announce)).toBe(
			false
		);
		const gang = playPosition({
			dealer: 'resi',
			declarer: 'player',
			contract: 'gang',
			hands: {
				player: 'hK hO hA h10 sA gA',
				franz: 'hU s10 sK g10 gK eK',
				resi: 'sO sU gO gU eO eU'
			},
			dead: 'eA e10'
		});
		expect(legalActions(gang, 'player').some((a) => a.type === 'play' && a.announce)).toBe(false);
		let error: unknown;
		try {
			applyAction(gang, 'player', play('hK', true));
		} catch (caught) {
			error = caught;
		}
		expect((error as IllegalActionError).code).toBe('cannotAnnounce');
	});
});

/**
 * Normalspiel: the player (declarer) won `sA s10 sK` and `gA gK gO` (43 Augen); Franz won the third
 * trick. Franz led g10, Resi gU; the player must trump.
 */
function normal66(defenderTrick: string, extra: Partial<Parameters<typeof playPosition>[0]> = {}) {
	return playPosition({
		dealer: 'resi',
		declarer: 'player',
		contract: 'normal',
		tricks: [
			{ leader: 'player', cards: 'sA s10 sK' },
			{ leader: 'player', cards: 'gA gK gO' },
			{ leader: 'player', cards: defenderTrick }
		],
		leader: 'franz',
		trick: 'g10 gU',
		hands: { player: 'hA h10 sO', franz: 'hK sU', resi: 'hO eU' },
		...extra
	});
}

describe('Normalspiel', () => {
	it('ends automatically at 66 after a trick; 2 points when the losers have under 33', () => {
		const state = normal66('eK eA eO');
		expect(keys(playableCards(state, 'player'))).toEqual(keys(cards('hA h10')));
		const notYet = act(state, ['player', play('h10')]);
		expect(notYet.result).toBeNull();
		expect(sideScore(notYet, 'declarer').total).toBe(65);

		const { state: end, events } = run(state, ['player', play('hA')]);
		expect(end.phase).toBe('done');
		expect(end.turn).toBeNull();
		expect(events.at(-1)?.type).toBe('gameOver');
		expect(end.result).toMatchObject({
			declarer: 'player',
			defenders: ['franz', 'resi'],
			won: true,
			reason: 'reached66',
			byAnnouncement: false,
			baseValue: 2,
			value: 2,
			winners: ['player'],
			written: { player: 2, franz: 0, resi: 0 },
			augen: { declarer: 66, defenders: 18 },
			tricks: { declarer: 3, defenders: 1 }
		});
	});

	it('1 point when the losers (defenders combined, with 20/40) have 33 or more', () => {
		const state = normal66('eK eA e10', {
			announcements: { resi: [{ suit: 'schelle', points: 20 }] }
		});
		const end = act(state, ['player', play('hA')]);
		expect(end.result?.augen).toEqual({ declarer: 66, defenders: 45 });
		expect(end.result?.baseValue).toBe(1);
	});

	it('adds 1 for ohne Talon and multiplies by Kontra and Re', () => {
		const end = act(normal66('eK eA eO', { withoutTalon: true, multiplier: 4 }), [
			'player',
			play('hA')
		]);
		expect(end.result).toMatchObject({ baseValue: 2, talonBonus: 1, multiplier: 4, value: 12 });
		expect(end.result?.written).toEqual({ player: 12, franz: 0, resi: 0 });
	});

	it('values 3, 2 and 1 by the losing side’s tricks and Augen', () => {
		const score = (tricks: number, total: number) => ({
			tricks,
			total,
			trickPoints: total,
			announced: 0,
			pending: 0
		});
		expect(normalValue(score(0, 0))).toBe(3);
		expect(normalValue(score(1, 32))).toBe(2);
		expect(normalValue(score(1, 33))).toBe(1);
	});

	it('ends at an announcement once the side has a trick; the card is not played', () => {
		const state = playPosition({
			dealer: 'resi',
			declarer: 'player',
			contract: 'normal',
			tricks: [
				{ leader: 'player', cards: 'sA s10 sK' },
				{ leader: 'player', cards: 'gA gK gO' }
			],
			hands: { player: 'hK hO hA eA', franz: 'h10 sO gU eK', resi: 'hU sU g10 eO' },
			dead: 'e10 eU'
		});
		const { state: end, events } = run(state, ['player', play('hK', true)]);
		expect(events.map((e) => e.type)).toEqual(['announced', 'gameOver']);
		expect(end.hands.player).toContainEqual(card('hK'));
		expect(end.trick).toEqual([]);
		expect(end.result).toMatchObject({
			won: true,
			reason: 'reached66',
			byAnnouncement: true,
			baseValue: 3,
			augen: { declarer: 83, defenders: 0 }
		});
		expect(new Set(cardsInGame(end).map(cardKey)).size).toBe(20);
	});

	it('the defenders add their Augen and 20/40; when they win, both write', () => {
		const state = playPosition({
			dealer: 'resi',
			declarer: 'player',
			contract: 'normal',
			tricks: [
				{ leader: 'player', cards: 'sK sA s10' },
				{ leader: 'franz', cards: 'gO gA gK' }
			],
			hands: { player: 'hA h10 sO gU', franz: 'hU sU g10 eK', resi: 'hK hO eA eU' },
			dead: 'e10 eO'
		});
		expect(state.tricks.franz).toHaveLength(1);
		expect(state.tricks.resi).toHaveLength(1);
		expect(state.turn).toBe('resi');
		const end = act(state, ['resi', play('hK', true)]);
		expect(end.result).toMatchObject({
			won: false,
			reason: 'reached66',
			byAnnouncement: true,
			baseValue: 3,
			value: 3,
			winners: ['franz', 'resi'],
			written: { player: 0, franz: 3, resi: 3 },
			augen: { declarer: 0, defenders: 83 },
			tricks: { declarer: 0, defenders: 2 }
		});
	});

	it('without 66 the last trick wins 1 point (+1 ohne Talon); the dead cards count for nobody', () => {
		const state = playPosition({
			dealer: 'resi',
			declarer: 'player',
			contract: 'normal',
			withoutTalon: true,
			tricks: [
				{ leader: 'player', cards: 'hA hU hO' },
				{ leader: 'player', cards: 'eA eU eO' },
				{ leader: 'player', cards: 's10 sK sO' },
				{ leader: 'player', cards: 'gU g10 gK' },
				{ leader: 'franz', cards: 'e10 eK sU' }
			],
			leader: 'franz',
			trick: 'hK h10',
			hands: { player: 'gO', franz: '', resi: '' },
			dead: 'sA gA'
		});
		expect(state.talon).toEqual(cards('sA gA'));
		const end = act(state, ['player', play('gO')]);
		expect(end.result).toMatchObject({
			won: false,
			reason: 'lastTrick',
			trickBy: 'resi',
			baseValue: 1,
			talonBonus: 1,
			value: 2,
			written: { player: 0, franz: 2, resi: 2 },
			augen: { declarer: 49, defenders: 49 },
			tricks: { declarer: 3, defenders: 3 }
		});
	});
});

describe('Schnapser', () => {
	const schnapser = (
		spec: Omit<Parameters<typeof playPosition>[0], 'dealer' | 'declarer' | 'contract'>
	) => playPosition({ dealer: 'resi', declarer: 'player', contract: 'schnapser', ...spec });

	it('wins with 66 Augen within the first 4 tricks', () => {
		const state = schnapser({
			tricks: [
				{ leader: 'player', cards: 'sA s10 sK' },
				{ leader: 'player', cards: 'gA g10 gK' }
			],
			trick: 'eA eK',
			hands: { player: 'hA h10 sO', franz: 'hK gO sU', resi: 'eO hO hU gU' },
			dead: 'e10 eU'
		});
		const end = act(state, ['resi', play('eO')]);
		expect(end.result).toMatchObject({
			won: true,
			reason: 'schnapser66',
			baseValue: 6,
			value: 6,
			written: { player: 6, franz: 0, resi: 0 },
			tricks: { declarer: 3, defenders: 0 }
		});
	});

	it('wins with 3 tricks and an announced 20', () => {
		const state = schnapser({
			tricks: [
				{ leader: 'player', cards: 'sK sO sU' },
				{ leader: 'player', cards: 'gK gO gU' },
				{ leader: 'player', cards: 'hA hO hU' }
			],
			hands: { player: 'eK eO h10', franz: 'hK sA s10', resi: 'eA e10 eU' },
			dead: 'gA g10'
		});
		const end = act(state, ['player', play('eK', true)]);
		expect(end.result).toMatchObject({
			won: true,
			reason: 'schnapser20',
			byAnnouncement: true,
			augen: { declarer: 54, defenders: 0 }
		});
	});

	it('wins with 2 tricks and an announced 40', () => {
		const state = schnapser({
			tricks: [
				{ leader: 'player', cards: 'sK sO sU' },
				{ leader: 'player', cards: 'gK gO gU' }
			],
			hands: { player: 'hK hO hA eA', franz: 'h10 hU sA s10', resi: 'gA g10 eK eO' },
			dead: 'e10 eU'
		});
		const end = act(state, ['player', play('hO', true)]);
		expect(end.result).toMatchObject({ won: true, reason: 'schnapser40', byAnnouncement: true });
	});

	it('an announcement on the first lead counts after the first trick', () => {
		const start = schnapser({
			hands: {
				player: 'hK hO hA h10 sA gA',
				franz: 'hU s10 sK g10 gK eK',
				resi: 'sO sU gO gU eO eU'
			},
			dead: 'eA e10'
		});
		const first = act(
			start,
			['player', play('hK', true)],
			['franz', play('hU')],
			['resi', play('sO')]
		);
		expect(first.result).toBeNull();
		expect(sideScore(first, 'declarer').total).toBe(49);
		const end = act(first, ['player', play('hO')], ['franz', play('gK')], ['resi', play('gU')]);
		expect(end.result).toMatchObject({
			won: true,
			reason: 'schnapser40',
			byAnnouncement: false,
			augen: { declarer: 58, defenders: 0 }
		});
	});

	it('loses as soon as a defender wins a trick; both defenders write', () => {
		const state = schnapser({
			hands: {
				player: 'sK hK hO hA h10 gA',
				franz: 'sA hU s10 g10 gK eK',
				resi: 'sO sU gO gU eO eU'
			},
			dead: 'eA e10'
		});
		const end = act(state, ['player', play('sK')], ['franz', play('sA')], ['resi', play('sU')]);
		expect(end.result).toMatchObject({
			won: false,
			reason: 'defenderTrick',
			trickBy: 'franz',
			value: 6,
			written: { player: 0, franz: 6, resi: 6 }
		});
	});

	it('loses when 4 tricks are done without reaching a goal', () => {
		const state = schnapser({
			tricks: [
				{ leader: 'player', cards: 'sK sO sU' },
				{ leader: 'player', cards: 'gK gO gU' },
				{ leader: 'player', cards: 'eK eO eU' }
			],
			hands: { player: 'hA sA gA', franz: 'h10 s10 g10', resi: 'hK hO eA' },
			dead: 'hU e10'
		});
		const end = act(state, ['player', play('hA')], ['franz', play('h10')], ['resi', play('hK')]);
		expect(end.result).toMatchObject({
			won: false,
			reason: 'schnapserFailed',
			trickBy: null,
			augen: { declarer: 52, defenders: 0 },
			written: { player: 0, franz: 6, resi: 6 }
		});
	});

	it('Kontraschnapser: Vorhand leads against Mittelhand, same goals, value 12', () => {
		const state = playPosition({
			dealer: 'resi',
			declarer: 'franz',
			contract: 'kontraschnapser',
			tricks: [
				{ leader: 'player', cards: 'sU sK sO' },
				{ leader: 'franz', cards: 'gK gO gU' }
			],
			hands: { franz: 'hK hO hA eA', player: 'h10 hU sA s10', resi: 'gA g10 eK eO' },
			dead: 'e10 eU'
		});
		expect(state.tricks.franz).toHaveLength(2);
		expect(state.turn).toBe('franz');
		const end = act(state, ['franz', play('hK', true)]);
		expect(end.result).toMatchObject({
			declarer: 'franz',
			won: true,
			reason: 'schnapser40',
			value: 12,
			written: { player: 0, franz: 12, resi: 0 }
		});
	});
});

/** Resi declares; the first five tricks went to Resi; the last trick is open. */
function lastTrick(contract: 'gang' | 'zehnerloch', resi: string, player: string, franz: string) {
	return playPosition({
		dealer: 'resi',
		declarer: 'resi',
		contract,
		hands: { resi, player, franz },
		dead: 'hU sU',
		rest: 'resi'
	});
}

describe('contracts that need all 6 tricks', () => {
	it('Gang: won after the sixth trick', () => {
		const state = lastTrick('gang', 'eA', 'eK', 'eO');
		expect(state.trickCount).toBe(5);
		expect(state.turn).toBe('resi');
		const end = act(state, ['resi', play('eA')], ['player', play('eK')], ['franz', play('eO')]);
		expect(end.result).toMatchObject({
			won: true,
			reason: 'allTricks',
			value: 9,
			written: { player: 0, franz: 0, resi: 9 },
			tricks: { declarer: 6, defenders: 0 }
		});
	});

	it('Gang: lost at the first defender trick', () => {
		const state = lastTrick('gang', 'eK', 'eA', 'eO');
		const end = act(state, ['resi', play('eK')], ['player', play('eA')], ['franz', play('eO')]);
		expect(end.result).toMatchObject({
			won: false,
			reason: 'defenderTrick',
			trickBy: 'player',
			written: { player: 9, franz: 9, resi: 0 }
		});
	});

	it('Zehnerloch: the Zehner is highest and the Ass lowest', () => {
		const state = lastTrick('zehnerloch', 'e10', 'eA', 'eK');
		const end = act(state, ['resi', play('e10')], ['player', play('eA')], ['franz', play('eK')]);
		expect(end.result).toMatchObject({ won: true, reason: 'allTricks', value: 10 });
		const lost = lastTrick('zehnerloch', 'eA', 'eU', 'gK');
		const end2 = act(lost, ['resi', play('eA')], ['player', play('eU')], ['franz', play('gK')]);
		expect(end2.result).toMatchObject({ won: false, trickBy: 'player' });
	});

	it('Bauernschnapser: trump counts; one defender trick loses', () => {
		const state = playPosition({
			dealer: 'resi',
			declarer: 'player',
			contract: 'bauernschnapser',
			hands: { player: 'sA', franz: 'hU', resi: 'sK' },
			dead: 'gU eU',
			rest: 'player'
		});
		const end = act(state, ['player', play('sA')], ['franz', play('hU')], ['resi', play('sK')]);
		expect(end.result).toMatchObject({
			won: false,
			reason: 'defenderTrick',
			trickBy: 'franz',
			value: 12,
			written: { player: 0, franz: 12, resi: 12 }
		});
	});

	it('Kontrabauernschnapser: Vorhand leads; the declarer must take every trick', () => {
		const state = playPosition({
			dealer: 'resi',
			declarer: 'franz',
			contract: 'kontrabauernschnapser',
			hands: {
				player: 'sA s10 sK sO sU gA',
				franz: 'hA h10 hK hO hU g10',
				resi: 'eA e10 eK eO eU gK'
			},
			dead: 'gO gU'
		});
		expect(state.turn).toBe('player');
		const end = act(state, ['player', play('gA')], ['franz', play('g10')], ['resi', play('gK')]);
		expect(end.result).toMatchObject({
			won: false,
			reason: 'defenderTrick',
			trickBy: 'player',
			value: 24
		});
	});
});

describe('Bettler and Ass-Bettler', () => {
	it('Bettler: lost as soon as the declarer takes a trick', () => {
		const state = playPosition({
			dealer: 'resi',
			declarer: 'franz',
			contract: 'bettler',
			hands: {
				franz: 'sA hU gU eU eO eK',
				resi: 'sK hA h10 hK gA g10',
				player: 'sO sU gK gO hO e10'
			},
			dead: 's10 eA'
		});
		expect(state.turn).toBe('franz');
		const end = act(state, ['franz', play('sA')], ['resi', play('sK')], ['player', play('sO')]);
		expect(end.result).toMatchObject({
			won: false,
			reason: 'declarerTrick',
			trickBy: 'franz',
			value: 4,
			written: { player: 4, franz: 0, resi: 4 }
		});
	});

	it('Bettler: won after six tricks without a trick', () => {
		const state = playPosition({
			dealer: 'resi',
			declarer: 'franz',
			contract: 'assBettler',
			hands: { franz: 'sU', resi: 'sA', player: 'sK' },
			dead: 'hU gU',
			rest: 'resi',
			leader: 'franz'
		});
		const end = act(state, ['franz', play('sU')], ['resi', play('sA')], ['player', play('sK')]);
		expect(end.result).toMatchObject({
			won: true,
			reason: 'noTricks',
			value: 5,
			written: { player: 0, franz: 5, resi: 0 },
			tricks: { declarer: 0, defenders: 6 }
		});
	});
});

describe('Farbenringerl and Herrenschnapser', () => {
	/** Resi deals: the player holds all five Herz plus `sixth`, Franz all five Grün and the Eichel-Ass. */
	const deal = (sixth: 'sA' | 's10') => ({
		dealer: 'resi' as const,
		hands: {
			player: `hA h10 hK hO hU ${sixth}`,
			franz: 'gA g10 gK gO gU eA',
			resi: `${sixth === 'sA' ? 's10' : 'sA'} sK sO sU e10 eK`
		},
		talon: 'eO eU'
	});
	const discard = (a: string, b: string): Action => ({
		type: 'discard',
		cards: [card(a), card(b)]
	});
	const codeOf = (state: GameState, seat: Seat, action: Action) => {
		try {
			applyAction(state, seat, action);
			return null;
		} catch (error) {
			return (error as IllegalActionError).code;
		}
	};
	const bids = (state: GameState, seat: Seat) =>
		bidOptions(state, seat).map((a) => `${a.contract}${a.withoutTalon ? '+' : ''}`);

	it('ohne Talon only with all five cards of a suit (Herrenschnapser: of trump); mit Talon always', () => {
		const schelle = biddingGame({ ...deal('sA'), trump: 'schelle' });
		expect(bids(schelle, 'player')).toContain('farbenringerl+');
		expect(bids(schelle, 'player')).toContain('herrenschnapser');
		expect(bids(schelle, 'player')).not.toContain('herrenschnapser+');
		expect(codeOf(schelle, 'player', bid('herrenschnapser', true))).toBe('needsFullSuit');
		expect(bids(biddingGame({ ...deal('sA'), trump: 'herz' }), 'player')).toContain(
			'herrenschnapser+'
		);

		const resiOnTurn = act(schelle, ['player', pass], ['franz', pass]);
		expect(bids(resiOnTurn, 'resi')).toContain('farbenringerl');
		expect(bids(resiOnTurn, 'resi')).not.toContain('farbenringerl+');
		expect(codeOf(resiOnTurn, 'resi', bid('farbenringerl', true))).toBe('needsFullSuit');
		expect(codeOf(resiOnTurn, 'resi', bid('farbenringerl'))).toBeNull();
	});

	it('raising to them needs the full suit after discarding', () => {
		const taken = act(
			biddingGame({ ...deal('sA'), trump: 'schelle' }),
			['player', pass],
			['franz', bid('bettler')],
			['resi', pass]
		);
		expect(raiseOptions(act(taken, ['franz', discard('eO', 'eU')]))).toContain('farbenringerl');
		const broken = act(taken, ['franz', discard('gA', 'eO')]);
		expect(raiseOptions(broken)).not.toContain('farbenringerl');
		expect(raiseOptions(broken)).toContain('kontrabauernschnapser');
		expect(codeOf(broken, 'franz', { type: 'raise', contract: 'farbenringerl' })).toBe(
			'needsFullSuit'
		);

		const normal = act(
			biddingGame({ ...deal('s10'), trump: 'herz' }),
			['player', pass],
			['franz', pass],
			['resi', pass],
			['player', { type: 'takeTalon' }]
		);
		expect(raiseOptions(act(normal, ['player', discard('eO', 'eU')]))).toContain('herrenschnapser');
		const noTrumps = act(normal, ['player', discard('hU', 'eO')]);
		expect(raiseOptions(noTrumps)).not.toContain('herrenschnapser');
		expect(codeOf(noTrumps, 'player', { type: 'raise', contract: 'herrenschnapser' })).toBe(
			'needsFullSuit'
		);
	});

	it('without the full suit after the talon step the declarer loses at once', () => {
		const ready = act(
			biddingGame({ ...deal('sA'), trump: 'schelle' }),
			['player', pass],
			['franz', pass],
			['resi', bid('farbenringerl')],
			['resi', discard('eO', 'eU')]
		);
		const { state, events } = run(ready, ['resi', { type: 'keep' }]);
		const hand = cards('s10 sK sO sU e10 eK');
		expect(events.slice(2)).toEqual([
			{ type: 'ringerlMissing', seat: 'resi', contract: 'farbenringerl', hand },
			{ type: 'gameOver', result: state.result }
		]);
		expect(state.phase).toBe('done');
		expect(state.result).toMatchObject({
			declarer: 'resi',
			won: false,
			reason: 'ringerlMissing',
			value: 18,
			winners: ['player', 'franz'],
			written: { player: 18, franz: 18, resi: 0 },
			tricks: { declarer: 0, defenders: 0 },
			instantHand: hand
		});
		expect(describeResultLine(state.result as GameResult)).toBe(
			'Resi verliert das Farbenringerl – keine fünf Karten einer Farbe'
		);

		// All five Herz are no Herrenschnapser when Schelle is trump.
		const herren = act(
			biddingGame({ ...deal('sA'), trump: 'schelle' }),
			['player', bid('herrenschnapser')],
			['franz', pass],
			['resi', pass],
			['player', discard('eO', 'eU')],
			['player', { type: 'keep' }]
		);
		expect(herren.result).toMatchObject({
			reason: 'ringerlMissing',
			value: 24,
			written: { player: 0, franz: 24, resi: 24 }
		});
		expect(describeResultLine(herren.result as GameResult)).toBe(
			'Du verlierst den Herrenschnapser – keine fünf Atout'
		);
	});

	it('a bid mit Talon may gamble on the talon completing the suit', () => {
		const gamble = act(
			biddingGame({
				dealer: 'resi',
				hands: {
					player: 'hA h10 hK hO hU sA',
					franz: 'gA g10 gK gO eA e10',
					resi: 's10 sK sO sU eK eO'
				},
				talon: 'gU eU',
				trump: 'schelle'
			}),
			['player', pass],
			['franz', bid('farbenringerl')],
			['resi', pass],
			['franz', discard('e10', 'eU')],
			['franz', { type: 'keep' }]
		);
		expect(gamble.result).toMatchObject({
			declarer: 'franz',
			won: true,
			reason: 'instant',
			value: 18
		});
	});

	it('Farbenringerl: all five cards of a suit and another Ass win before the first card', () => {
		const state = act(
			biddingGame({ ...deal('sA'), trump: 'schelle' }),
			['player', pass],
			['franz', bid('farbenringerl', true)]
		);
		const { state: end, events } = run(state, ['resi', pass]);
		expect(events.map((e) => e.type)).toEqual([
			'passed',
			'auctionWon',
			'contractFixed',
			'instantWin',
			'gameOver'
		]);
		expect(events[3]).toEqual({
			type: 'instantWin',
			seat: 'franz',
			hand: cards('gA g10 gK gO gU eA')
		});
		expect(end.result).toMatchObject({
			won: true,
			reason: 'instant',
			value: 19,
			written: { player: 0, franz: 19, resi: 0 },
			instantHand: cards('gA g10 gK gO gU eA')
		});
	});

	it('Herrenschnapser: all five trumps and another Ass', () => {
		const end = act(
			biddingGame({ ...deal('sA'), trump: 'herz' }),
			['player', bid('herrenschnapser')],
			['franz', pass],
			['resi', pass],
			['player', discard('eO', 'eU')],
			['player', { type: 'keep' }]
		);
		expect(end.result).toMatchObject({ declarer: 'player', reason: 'instant', value: 24 });
	});

	it('with the full suit but no other Ass the declarer must win all 6 tricks', () => {
		const { state: herren, events } = run(
			biddingGame({ ...deal('s10'), trump: 'herz' }),
			['player', bid('herrenschnapser', true)],
			['franz', pass],
			['resi', pass]
		);
		expect(events.map((e) => e.type)).toContain('playStarted');
		expect(herren.phase).toBe('play');
		expect(herren.turn).toBe('player');
		const end = act(herren, ['player', play('s10')], ['franz', play('gA')], ['resi', play('sA')]);
		expect(end.result).toMatchObject({ won: false, reason: 'defenderTrick', trickBy: 'resi' });

		const ringerl = act(
			biddingGame({ ...deal('sA'), trump: 'gruen' }),
			['player', pass],
			['franz', bid('farbenringerl')],
			['resi', pass],
			['franz', discard('eA', 'eO')],
			['franz', { type: 'keep' }]
		);
		expect(ringerl.phase).toBe('play');
		expect(ringerl.turn).toBe('franz');
		expect(ringerl.result).toBeNull();
	});
});

describe('first tricks', () => {
	it('keeps the first trick of each side', () => {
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
			dead: 'e10 eA'
		});
		const first = firstTricks(state);
		expect(first.defenders?.index).toBe(0);
		expect(first.defenders?.winner).toBe('franz');
		expect(first.declarer?.index).toBe(2);
		expect(first.declarer?.winner).toBe('player');
	});
});
