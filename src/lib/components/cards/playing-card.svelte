<script lang="ts">
	import { cardName, type Card, type DeckStyle } from '$lib/schnapsen/cards';
	import { cn } from '$lib/utils';
	import CardBack from './card-back.svelte';
	import CardDefs from './card-defs.svelte';
	import { setCardArt } from './context';
	import DdFace from './doppeldeutsch/dd-face.svelte';
	import FrFace from './franzoesisch/fr-face.svelte';
	import { CARD_HEIGHT, CARD_RADIUS, CARD_WIDTH } from './geometry';
	import { PAPER, PAPER_EDGE } from './palette';

	let {
		deck,
		card,
		faceDown = false,
		class: className
	}: { deck: DeckStyle; card?: Card; faceDown?: boolean; class?: string } = $props();

	const uid = $props.id();
	setCardArt(uid);

	const face = $derived(faceDown ? undefined : card);
	const label = $derived(face ? cardName(deck, face) : 'Verdeckte Karte');
</script>

<svg
	viewBox="0 0 {CARD_WIDTH} {CARD_HEIGHT}"
	role="img"
	aria-label={label}
	class={cn('block h-auto w-full select-none', className)}
	xmlns="http://www.w3.org/2000/svg"
>
	<CardDefs />
	<rect
		x="0.75"
		y="0.75"
		width={CARD_WIDTH - 1.5}
		height={CARD_HEIGHT - 1.5}
		rx={CARD_RADIUS}
		fill={PAPER}
		stroke={PAPER_EDGE}
		stroke-width="1.5"
	/>
	{#if !face}
		<CardBack />
	{:else if deck === 'doppeldeutsch'}
		<DdFace card={face} />
	{:else}
		<FrFace card={face} />
	{/if}
</svg>
