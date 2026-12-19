<script lang="ts">
	import type { Suit } from '$lib/schnapsen/cards';
	import { FRENCH_BLACK, FRENCH_RED } from './palette';

	/** French pip (Herz, Karo, Pik, Treff), centred on (x, y) and `size` units wide. */
	let {
		suit,
		x,
		y,
		size,
		rotate = 0
	}: { suit: Suit; x: number; y: number; size: number; rotate?: number } = $props();

	const shapes: Record<Suit, string> = {
		herz: 'M50 95C38 80 6 62 6 33 6 17 18 6 31 6c9 0 16 5 19 14 3-9 10-14 19-14 13 0 25 11 25 27 0 29-32 47-44 62Z',
		schelle: 'M50 3c9 17 21 33 38 47-17 14-29 30-38 47-9-17-21-33-38-47C29 36 41 20 50 3Z',
		gruen:
			'M50 4c10 18 42 32 42 57 0 14-10 22-21 22-8 0-14-4-17-10 1 11 5 18 13 23H33c8-5 12-12 13-23-3 6-9 10-17 10-11 0-21-8-21-22C8 36 40 22 50 4Z',
		eichel:
			'M50 5c11 0 20 9 20 20 0 6-2 10-5 14 2-1 5-2 8-2 11 0 20 9 20 20s-9 20-20 20c-9 0-15-5-19-12 1 11 5 18 13 24H33c8-6 12-13 13-24-4 7-10 12-19 12-11 0-20-9-20-20s9-20 20-20c3 0 6 1 8 2-3-4-5-8-5-14 0-11 9-20 20-20Z'
	};
	const fill = $derived(suit === 'herz' || suit === 'schelle' ? FRENCH_RED : FRENCH_BLACK);
</script>

<g transform="translate({x} {y}) rotate({rotate}) scale({size / 100}) translate(-50 -50)">
	<path d={shapes[suit]} {fill} />
</g>
