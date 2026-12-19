<script lang="ts">
	import type { Suit } from '$lib/schnapsen/cards';
	import EichelSign from './signs/eichel-sign.svelte';
	import HerzSign from './signs/herz-sign.svelte';
	import LaubSign from './signs/laub-sign.svelte';
	import SchelleSign from './signs/schelle-sign.svelte';

	/** German suit sign, centred on (x, y) and `size` units wide. */
	let {
		suit,
		x,
		y,
		size,
		rotate = 0
	}: { suit: Suit; x: number; y: number; size: number; rotate?: number } = $props();

	const signs = { herz: HerzSign, schelle: SchelleSign, gruen: LaubSign, eichel: EichelSign };
	const Sign = $derived(signs[suit]);
</script>

<g transform="translate({x} {y}) rotate({rotate}) scale({size / 100}) translate(-50 -50)">
	<Sign />
</g>
