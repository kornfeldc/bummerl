import { describe, expect, it } from 'vitest';
import { ALL_CARDS, SUITS } from '$lib/schnapsen/cards';
import { deriveSeed, mulberry32, shuffle } from '$lib/schnapsen/random';
import { fullSuitOf, isInstantWinHand, type FullSuit } from '../rules';
import { cards } from '../test-utils';
import { fullSuitIndex, isInstantWinMask, maskOf } from './model';

describe('full-suit helpers on card masks', () => {
	it('agree with the rules on random and full-suit hands', () => {
		const hands = [
			cards('hA h10 hK hO hU sA'),
			cards('hA h10 hK hO hU s10'),
			cards('sA s10 sK sO sU hA'),
			cards('gA g10 gK gO eA eU')
		];
		for (let i = 0; i < 300; i++) {
			hands.push(shuffle(ALL_CARDS, mulberry32(deriveSeed(31, i))).slice(0, 6));
		}
		for (const hand of hands) {
			for (const mode of ['anySuit', 'trump', null] as FullSuit[]) {
				for (let trump = -1; trump < 4; trump++) {
					const suit = trump >= 0 ? SUITS[trump] : null;
					const full = fullSuitOf(hand, mode, suit);
					expect(fullSuitIndex(maskOf(hand), mode, trump)).toBe(full ? SUITS.indexOf(full) : -1);
					expect(isInstantWinMask(maskOf(hand), mode, trump)).toBe(
						isInstantWinHand(hand, mode, suit)
					);
				}
			}
		}
	});
});
