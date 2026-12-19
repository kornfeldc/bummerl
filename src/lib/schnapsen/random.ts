/** A source of uniformly distributed numbers in [0, 1). */
export type Rng = () => number;

/**
 * mulberry32: a small, fast 32-bit PRNG. The same seed always yields the same sequence, so a
 * deal (and every computer decision drawn from a derived seed) can be replayed exactly.
 */
export function mulberry32(seed: number): Rng {
	let state = seed >>> 0;
	return () => {
		state = (state + 0x6d2b79f5) >>> 0;
		let t = state;
		t = Math.imul(t ^ (t >>> 15), t | 1);
		t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

/**
 * Derives an independent 32-bit seed for stream `index` of a base seed (e.g. game 3 of a match).
 * Uses a murmur3-style finaliser so neighbouring indices give unrelated seeds.
 */
export function deriveSeed(seed: number, index: number): number {
	let h = (seed ^ Math.imul((index >>> 0) + 1, 0x9e3779b9)) >>> 0;
	h = Math.imul(h ^ (h >>> 16), 0x85ebca6b);
	h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
	return (h ^ (h >>> 16)) >>> 0;
}

/** A fresh random 32-bit seed for a new match (crypto when available). */
export function randomSeed(): number {
	if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
		return crypto.getRandomValues(new Uint32Array(1))[0];
	}
	return Math.floor(Math.random() * 4294967296) >>> 0;
}

/** A uniformly chosen integer in [0, n). */
export function randomInt(rng: Rng, n: number): number {
	return Math.min(n - 1, Math.floor(rng() * n));
}

/** Fisher–Yates shuffle into a new array; the input is left untouched. */
export function shuffle<T>(items: readonly T[], rng: Rng): T[] {
	const result = [...items];
	for (let i = result.length - 1; i > 0; i--) {
		const j = randomInt(rng, i + 1);
		[result[i], result[j]] = [result[j], result[i]];
	}
	return result;
}
