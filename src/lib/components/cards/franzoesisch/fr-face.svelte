<script lang="ts">
	import type { Card } from '$lib/schnapsen/cards';
	import FrCourt from './fr-court.svelte';
	import FrIndex from './fr-index.svelte';
	import FrPips from './fr-pips.svelte';

	let { card }: { card: Card } = $props();
</script>

{#if card.rank === 'A' || card.rank === '10'}
	<FrPips suit={card.suit} rank={card.rank} />
{:else}
	<FrCourt suit={card.suit} rank={card.rank} />
{/if}
<FrIndex {card} />
<g transform="rotate(180 125 200)"><FrIndex {card} /></g>
