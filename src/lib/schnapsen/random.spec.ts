import { describe, expect, it } from 'vitest';
import { deriveSeed, mulberry32, randomInt, randomSeed, shuffle } from './random';

describe('mulberry32', () => {
	it('repeats the same sequence for the same seed', () => {
		const a = mulberry32(42);
		const b = mulberry32(42);
		const first = Array.from({ length: 5 }, () => a());
		expect(Array.from({ length: 5 }, () => b())).toEqual(first);
		expect(first.every((n) => n >= 0 && n < 1)).toBe(true);
	});

	it('differs between seeds', () => {
		expect(mulberry32(1)()).not.toBe(mulberry32(2)());
	});
});

describe('shuffle', () => {
	it('returns a permutation and leaves the input untouched', () => {
		const items = [1, 2, 3, 4, 5, 6, 7, 8];
		const shuffled = shuffle(items, mulberry32(7));
		expect(items).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
		expect([...shuffled].sort((a, b) => a - b)).toEqual(items);
		expect(shuffle(items, mulberry32(7))).toEqual(shuffled);
	});
});

describe('deriveSeed', () => {
	it('gives distinct, stable 32-bit seeds per index', () => {
		const seeds = Array.from({ length: 50 }, (_, i) => deriveSeed(123, i));
		expect(new Set(seeds).size).toBe(50);
		expect(deriveSeed(123, 4)).toBe(seeds[4]);
		expect(seeds.every((s) => Number.isInteger(s) && s >= 0 && s < 2 ** 32)).toBe(true);
	});
});

describe('randomInt and randomSeed', () => {
	it('stays in range', () => {
		const rng = mulberry32(9);
		for (let i = 0; i < 100; i++) expect(randomInt(rng, 3)).toBeLessThan(3);
		expect(randomInt(() => 0.9999999999, 3)).toBe(2);
		const seed = randomSeed();
		expect(seed >= 0 && seed < 2 ** 32).toBe(true);
	});
});
