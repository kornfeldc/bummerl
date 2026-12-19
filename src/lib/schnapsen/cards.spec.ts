import { describe, expect, it } from 'vitest';
import { ALL_CARDS, CARD_POINTS, cardKey, cardName, cardPoints, rankName, suitName } from './cards';

describe('ALL_CARDS', () => {
	it('holds the 20 Schnapsen cards without duplicates', () => {
		expect(ALL_CARDS).toHaveLength(20);
		expect(new Set(ALL_CARDS.map(cardKey)).size).toBe(20);
	});

	it('adds up to 120 points', () => {
		expect(ALL_CARDS.reduce((sum, card) => sum + cardPoints(card), 0)).toBe(120);
	});
});

describe('card points', () => {
	it('values Ass 11, Zehner 10, König 4, Ober 3 and Unter 2', () => {
		expect(CARD_POINTS).toEqual({ A: 11, '10': 10, K: 4, O: 3, U: 2 });
		expect(cardPoints({ suit: 'eichel', rank: 'O' })).toBe(3);
	});
});

describe('cardName', () => {
	it('names Doppeldeutsch cards', () => {
		expect(cardName('doppeldeutsch', { suit: 'gruen', rank: 'O' })).toBe('Grün-Ober');
		expect(cardName('doppeldeutsch', { suit: 'schelle', rank: 'A' })).toBe('Schelle-Ass');
		expect(cardName('doppeldeutsch', { suit: 'eichel', rank: 'U' })).toBe('Eichel-Unter');
		expect(cardName('doppeldeutsch', { suit: 'herz', rank: '10' })).toBe('Herz-Zehner');
		expect(cardName('doppeldeutsch', { suit: 'herz', rank: 'K' })).toBe('Herz-König');
	});

	it('names Französisch cards', () => {
		expect(cardName('franzoesisch', { suit: 'gruen', rank: 'O' })).toBe('Pik-Dame');
		expect(cardName('franzoesisch', { suit: 'schelle', rank: 'U' })).toBe('Karo-Bube');
		expect(cardName('franzoesisch', { suit: 'eichel', rank: 'K' })).toBe('Treff-König');
		expect(cardName('franzoesisch', { suit: 'herz', rank: 'A' })).toBe('Herz-Ass');
		expect(cardName('franzoesisch', { suit: 'herz', rank: '10' })).toBe('Herz-Zehner');
	});

	it('maps Herz↔Herz, Schelle↔Karo, Grün↔Pik and Eichel↔Treff', () => {
		expect(
			(['herz', 'schelle', 'gruen', 'eichel'] as const).map((suit) => [
				suitName('doppeldeutsch', suit),
				suitName('franzoesisch', suit)
			])
		).toEqual([
			['Herz', 'Herz'],
			['Schelle', 'Karo'],
			['Grün', 'Pik'],
			['Eichel', 'Treff']
		]);
	});

	it('maps Ober to Dame and Unter to Bube', () => {
		expect(rankName('franzoesisch', 'O')).toBe('Dame');
		expect(rankName('franzoesisch', 'U')).toBe('Bube');
		expect(rankName('doppeldeutsch', 'O')).toBe('Ober');
		expect(rankName('doppeldeutsch', 'U')).toBe('Unter');
	});
});
