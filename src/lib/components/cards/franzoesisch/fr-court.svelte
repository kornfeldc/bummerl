<script lang="ts">
	import type { Suit } from '$lib/schnapsen/cards';
	import type { Component } from 'svelte';
	import DoubleHeaded from '../double-headed.svelte';
	import FrenchPip from '../french-pip.svelte';
	import { FR_FRAME } from '../geometry';
	import { INK } from '../palette';
	import FrBube from './fr-bube.svelte';
	import FrDame from './fr-dame.svelte';
	import FrKoenig from './fr-koenig.svelte';

	/** König, Dame or Bube in the Viennese double-headed style, framed, without a centre line. */
	let { suit, rank }: { suit: Suit; rank: 'K' | 'O' | 'U' } = $props();

	const figures: Record<'K' | 'O' | 'U', Component<{ suit: Suit }>> = {
		K: FrKoenig,
		O: FrDame,
		U: FrBube
	};
	const Figure = $derived(figures[rank]);
</script>

<DoubleHeaded clip="fr-half">
	<Figure {suit} />
	<FrenchPip {suit} x={61} y={40} size={26} />
</DoubleHeaded>
<rect
	x={FR_FRAME.x}
	y={FR_FRAME.y}
	width={FR_FRAME.width}
	height={FR_FRAME.height}
	rx={FR_FRAME.radius}
	fill="none"
	stroke={INK}
	stroke-width="1.1"
/>
