import { describe, expect, it } from 'vitest';
import { cardKey } from '$lib/schnapsen/cards';
import { card, position } from '$lib/schnapsen/test-utils';
import { viewFor } from '$lib/schnapsen/view';
import {
	actionForCard,
	announceOptions,
	canCloseTalon,
	canExchangeTrump,
	cardsLeft,
	playableKeys
} from './actions';

const onLead = () =>
	viewFor(
		position({
			trump: 'herz',
			hands: { player: 'hK hO eK eO hU', computer: 'sA s10 gA g10 sK' },
			talon: 'gK gO gU sO sU eA e10',
			trumpCard: 'h10',
			leader: 'player'
		}),
		'player'
	);

describe('player actions from the own view', () => {
	it('offers one announcement per pair, the 40 first', () => {
		expect(announceOptions(onLead())).toEqual([
			{ suit: 'herz', points: 40 },
			{ suit: 'eichel', points: 20 }
		]);
	});

	it('knows when Atout tauschen and Zudrehen are allowed', () => {
		const view = onLead();
		expect(canExchangeTrump(view)).toBe(true);
		expect(canCloseTalon(view)).toBe(true);
		expect(cardsLeft(view)).toBe(8);
	});

	it('plays any card plainly, and only König or Ober while announcing', () => {
		const view = onLead();
		expect(playableKeys(view, null).size).toBe(5);
		expect([...playableKeys(view, 'eichel')]).toEqual(['eichel-K', 'eichel-O']);

		expect(actionForCard(view, card('eK'), null)).toEqual({ type: 'play', card: card('eK') });
		expect(actionForCard(view, card('eO'), 'eichel')).toEqual({
			type: 'play',
			card: card('eO'),
			announce: true
		});
		expect(actionForCard(view, card('hU'), 'eichel')).toBeNull();
	});

	it('offers nothing while the computer is to play', () => {
		const view = viewFor(
			position({
				trump: 'herz',
				hands: { player: 'hK hO eK eO hU', computer: 'sA s10 gA g10 sK' },
				talon: 'gK gO gU sO sU eA e10',
				trumpCard: 'h10',
				leader: 'computer'
			}),
			'player'
		);
		expect(announceOptions(view)).toEqual([]);
		expect(canExchangeTrump(view)).toBe(false);
		expect(canCloseTalon(view)).toBe(false);
		expect(playableKeys(view, null).size).toBe(0);
	});

	it('limits plays to the cards that follow suit once the talon is closed', () => {
		const view = viewFor(
			position({
				trump: 'herz',
				hands: { player: 'sK eO hU gA', computer: 'sO hA gK' },
				talon: 'gO gU sU eA e10',
				trumpCard: 'h10',
				closed: { by: 'computer', opponentHadTrick: true },
				leader: 'computer',
				lead: 's10'
			}),
			'player'
		);
		// Schelle-Zehner led: no higher Schelle, so any Schelle — the König.
		expect([...playableKeys(view, null)]).toEqual([cardKey(card('sK'))]);
		expect(actionForCard(view, card('gA'), null)).toBeNull();
	});
});
