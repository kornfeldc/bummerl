<script lang="ts">
	import CardDefs from '$lib/components/cards/card-defs.svelte';
	import { setCardArt } from '$lib/components/cards/context';
	import FrenchPip from '$lib/components/cards/french-pip.svelte';
	import SuitSign from '$lib/components/cards/suit-sign.svelte';
	import type { DeckStyle, Suit } from '$lib/schnapsen/cards';
	import { cn } from '$lib/utils';

	/** A suit sign of the chosen deck as a small inline icon (decorative). */
	let {
		suit,
		deck,
		size = 16,
		class: className
	}: { suit: Suit; deck: DeckStyle; size?: number; class?: string } = $props();

	const uid = $props.id();
	setCardArt(uid);
</script>

<svg
	viewBox="0 0 100 100"
	width={size}
	height={size}
	aria-hidden="true"
	class={cn('inline-block shrink-0', className)}
	xmlns="http://www.w3.org/2000/svg"
>
	{#if deck === 'doppeldeutsch'}
		<CardDefs />
		<SuitSign {suit} x={50} y={50} size={100} />
	{:else}
		<FrenchPip {suit} x={50} y={50} size={92} />
	{/if}
</svg>
