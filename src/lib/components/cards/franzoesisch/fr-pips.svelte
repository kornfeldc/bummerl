<script lang="ts">
	import type { Suit } from '$lib/schnapsen/cards';
	import FrenchPip from '../french-pip.svelte';

	/** Ass with one large pip, Zehner in the classic 4-2-4 layout. */
	let { suit, rank }: { suit: Suit; rank: 'A' | '10' } = $props();

	const ten = [
		[80, 78],
		[80, 159],
		[80, 241],
		[80, 322],
		[170, 78],
		[170, 159],
		[170, 241],
		[170, 322],
		[125, 118],
		[125, 282]
	];
</script>

{#if rank === 'A'}
	<FrenchPip {suit} x={125} y={200} size={112} />
{:else}
	{#each ten as [x, y] (`${x}-${y}`)}
		<FrenchPip {suit} {x} {y} size={46} rotate={y > 200 ? 180 : 0} />
	{/each}
{/if}
