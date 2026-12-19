import { describe, expect, it } from 'vitest';
import { cardKey } from '$lib/schnapsen/cards';
import { card, cards } from '$lib/schnapsen/test-utils';
import {
	arrangeHand,
	isRedSuit,
	moveInOrder,
	orderedHand,
	sortHand,
	suitOrder
} from './hand-order';

const keys = (notation: string) => cards(notation).map(cardKey);

describe('suitOrder', () => {
	it('puts the trump suit first and alternates red and dark suits', () => {
		expect(suitOrder(['herz', 'schelle', 'gruen', 'eichel'], 'herz')).toEqual([
			'herz',
			'gruen',
			'schelle',
			'eichel'
		]);
		expect(suitOrder(['herz', 'schelle', 'gruen', 'eichel'], 'eichel')).toEqual([
			'eichel',
			'herz',
			'gruen',
			'schelle'
		]);
	});

	it('keeps colours alternating when a suit is missing', () => {
		// Trump Herz without Grün: the dark Eichel goes between the two red suits.
		expect(suitOrder(['herz', 'schelle', 'eichel'], 'herz')).toEqual(['herz', 'eichel', 'schelle']);
		expect(suitOrder(['gruen', 'eichel', 'herz'], 'gruen')).toEqual(['gruen', 'herz', 'eichel']);
	});

	it('starts with the next suit after the trump when the hand holds no trump', () => {
		expect(suitOrder(['schelle', 'eichel'], 'herz')).toEqual(['schelle', 'eichel']);
		expect(suitOrder(['herz', 'schelle'], 'gruen')).toEqual(['schelle', 'herz']);
	});

	it('starts with Herz while no trump is known and still alternates colours', () => {
		expect(suitOrder(['eichel', 'schelle', 'herz', 'gruen'], null)).toEqual([
			'herz',
			'gruen',
			'schelle',
			'eichel'
		]);
		expect(sortHand(cards('eU sA hO'), null).map(cardKey)).toEqual(keys('hO eU sA'));
	});

	it('maps Herz and Schelle to red, Grün and Eichel to dark', () => {
		expect(['herz', 'schelle', 'gruen', 'eichel'].map((s) => isRedSuit(s as never))).toEqual([
			true,
			true,
			false,
			false
		]);
	});
});

describe('sortHand', () => {
	it('sorts trump first, alternating colours, Ass down to Unter', () => {
		const hand = cards('sU gA hK eO h10 sA');
		expect(sortHand(hand, 'herz').map(cardKey)).toEqual(keys('h10 hK gA sA sU eO'));
	});

	it('does not change the input', () => {
		const hand = cards('sU hA');
		sortHand(hand, 'herz');
		expect(hand.map(cardKey)).toEqual(keys('sU hA'));
	});
});

describe('orderedHand', () => {
	it('follows the order and appends cards it does not know', () => {
		const hand = cards('hA sK gU');
		expect(orderedHand(keys('gU hA'), hand).map(cardKey)).toEqual(keys('gU hA sK'));
	});

	it('ignores keys of cards no longer in hand', () => {
		expect(orderedHand(keys('e10 hA'), cards('hA')).map(cardKey)).toEqual(keys('hA'));
	});
});

describe('arrangeHand', () => {
	it('sorts a fresh hand when sorting automatically', () => {
		expect(arrangeHand([], cards('sU gA hK'), { trump: 'herz', autoSort: true })).toEqual(
			keys('hK gA sU')
		);
	});

	it('keeps the deal order without automatic sorting', () => {
		expect(arrangeHand([], cards('sU gA hK'), { trump: 'herz', autoSort: false })).toEqual(
			keys('sU gA hK')
		);
	});

	it('inserts a drawn card at its sorted place and keeps a manual arrangement', () => {
		// The player moved the Schelle-Unter to the front.
		const order = keys('sU hK gA');
		const hand = cards('sU hK gA hA');
		expect(arrangeHand(order, hand, { trump: 'herz', autoSort: true })).toEqual(
			keys('sU hA hK gA')
		);
	});

	it('appends a drawn card on the right without automatic sorting', () => {
		const order = keys('hK gA');
		expect(arrangeHand(order, cards('gA hK e10'), { trump: 'herz', autoSort: false })).toEqual(
			keys('hK gA e10')
		);
	});

	it('drops played cards', () => {
		expect(
			arrangeHand(keys('hK gA sU'), cards('hK sU'), { trump: 'herz', autoSort: false })
		).toEqual(keys('hK sU'));
	});

	it('puts the exchanged trump card where the Unter was', () => {
		const order = keys('gA hU sK');
		const hand = cards('gA h10 sK');
		const replaced = [cardKey(card('hU')), cardKey(card('h10'))] as const;
		expect(arrangeHand(order, hand, { trump: 'herz', autoSort: false, replaced })).toEqual(
			keys('gA h10 sK')
		);
		expect(
			arrangeHand(keys('hU gA sK'), hand, { trump: 'herz', autoSort: true, replaced })
		).toEqual(keys('h10 gA sK'));
	});
});

describe('moveInOrder', () => {
	it('moves a card to a new position', () => {
		expect(moveInOrder(['a', 'b', 'c', 'd'], 0, 2)).toEqual(['b', 'c', 'a', 'd']);
		expect(moveInOrder(['a', 'b', 'c', 'd'], 3, 0)).toEqual(['d', 'a', 'b', 'c']);
	});

	it('clamps the target and ignores an unknown source', () => {
		expect(moveInOrder(['a', 'b'], 0, 9)).toEqual(['b', 'a']);
		expect(moveInOrder(['a', 'b'], 5, 0)).toEqual(['a', 'b']);
	});
});
