<script lang="ts">
	import type { Suit } from '$lib/schnapsen/cards';
	import type { Component } from 'svelte';
	import DoubleHeaded from '../double-headed.svelte';
	import { INK, SERIF } from '../palette';
	import SuitSign from '../suit-sign.svelte';
	import { SEASONS } from './characters';
	import Fruehling from './seasons/fruehling.svelte';
	import Herbst from './seasons/herbst.svelte';
	import Sommer from './seasons/sommer.svelte';
	import Winter from './seasons/winter.svelte';

	/** Daus: a season scene, with the season's name between two large suit signs. */
	let { suit }: { suit: Suit } = $props();

	const scenes: Record<Suit, Component> = {
		herz: Fruehling,
		schelle: Sommer,
		gruen: Herbst,
		eichel: Winter
	};
	const Scene = $derived(scenes[suit]);
</script>

<DoubleHeaded clip="dd-half">
	<Scene />
	<SuitSign {suit} x={50} y={54} size={60} />
	<SuitSign {suit} x={200} y={54} size={60} />
	<text
		x="125"
		y="34"
		text-anchor="middle"
		font-family={SERIF}
		font-size="14"
		font-weight="700"
		letter-spacing="0.3"
		fill={INK}>{SEASONS[suit]}</text
	>
</DoubleHeaded>
