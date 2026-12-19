<script lang="ts">
	import type { Suit } from '$lib/schnapsen/cards';
	import type { Component } from 'svelte';
	import DoubleHeaded from '../double-headed.svelte';
	import { INK, SERIF } from '../palette';
	import SuitSign from '../suit-sign.svelte';
	import { CHARACTER_NAMES } from './characters';
	import Fuerst from './characters/fuerst.svelte';
	import Geszler from './characters/geszler.svelte';
	import Harras from './characters/harras.svelte';
	import Kuoni from './characters/kuoni.svelte';
	import Reding from './characters/reding.svelte';
	import Rudenz from './characters/rudenz.svelte';
	import Stuessi from './characters/stuessi.svelte';
	import Tell from './characters/tell.svelte';

	/** Ober or Unter: the Ober's sign sits high beside the head, the Unter's low at the waist. */
	let { suit, rank }: { suit: Suit; rank: 'O' | 'U' } = $props();

	const characters: Record<Suit, { O: Component; U: Component }> = {
		herz: { O: Geszler, U: Kuoni },
		schelle: { O: Stuessi, U: Reding },
		gruen: { O: Rudenz, U: Fuerst },
		eichel: { O: Tell, U: Harras }
	};
	const Character = $derived(characters[suit][rank]);
	const name = $derived(CHARACTER_NAMES[suit][rank]);
</script>

<DoubleHeaded clip="dd-half">
	<Character />
	{#if rank === 'O'}
		<SuitSign {suit} x={42} y={45} size={50} />
	{:else}
		<SuitSign {suit} x={42} y={163} size={48} />
	{/if}
	<text
		transform="translate(29 {rank === 'O' ? 194 : 132}) rotate(-90)"
		font-family={SERIF}
		font-size="11.5"
		font-weight="600"
		letter-spacing="0.2"
		fill={INK}>{name}</text
	>
</DoubleHeaded>
